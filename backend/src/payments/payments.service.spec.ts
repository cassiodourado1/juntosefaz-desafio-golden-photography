import { strict as assert } from 'node:assert'
import { mock, test } from 'node:test'
import { ConflictException, NotFoundException } from '@nestjs/common'
import type { PrismaService } from '../database/prisma.service'
import { Prisma } from '../generated/prisma/client'
import type { GatewayClient } from './gateway.client'
import { PaymentsService } from './payments.service'

const order = {
  status: 'PENDING',
  items: [{ price: new Prisma.Decimal('0.10') }, { price: new Prisma.Decimal('0.20') }],
  payments: [],
}
const payment = {
  id: 'pix',
  status: 'PENDING',
  amount: new Prisma.Decimal('0.30'),
  pixCode: 'codigo',
}
const response = { gatewayId: 'gateway-id', pixCode: 'codigo' }

function setup(record: unknown) {
  const create = mock.fn(async (_args: Prisma.PaymentCreateArgs) => ({
    id: 'pix',
    status: 'PENDING',
  }))
  const update = mock.fn(async (_args: Prisma.PaymentUpdateArgs) => payment)
  const updateMany = mock.fn(async (_args: Prisma.PaymentUpdateManyArgs) => ({ count: 1 }))
  const prisma = {
    order: { findUnique: async () => record },
    payment: { create, update, updateMany },
  } as unknown as PrismaService
  const createPix = mock.fn(async (_reference: string, _amount: number) => response)
  const service = new PaymentsService(prisma, { createPix } as unknown as GatewayClient)
  return { service, create, update, updateMany, createPix }
}

test('soma os preços do pedido e salva o código e o identificador do gateway', async () => {
  const { service, create, update, createPix } = setup(order)
  const result = await service.createPix('pedido')
  assert.deepEqual(result, { ...payment, amount: '0.30' })
  assert.deepEqual(create.mock.calls[0].arguments[0].data, {
    orderId: 'pedido',
    amount: payment.amount,
  })
  assert.deepEqual(createPix.mock.calls[0].arguments, ['pix', 0.3])
  assert.deepEqual(update.mock.calls[0].arguments[0].data, response)
})

test('reutiliza o Pix pendente sem consultar o gateway', async () => {
  const { service, create, createPix } = setup({ ...order, payments: [payment] })
  assert.deepEqual(await service.createPix('pedido'), { ...payment, amount: '0.30' })
  assert.equal(create.mock.callCount(), 0)
  assert.equal(createPix.mock.callCount(), 0)
})

test('recusa pedido inexistente, encerrado, sem valor ou com Pix em processamento', async () => {
  await assert.rejects(setup(null).service.createPix('pedido'), NotFoundException)
  for (const record of [
    { ...order, status: 'PAID' },
    { ...order, status: 'CANCELED' },
    { ...order, status: 'EXPIRED' },
    { ...order, items: [] },
    { ...order, payments: [{ ...payment, pixCode: null }] },
    { ...order, payments: [{ ...payment, status: 'APPROVED' }] },
  ]) {
    const { service, createPix } = setup(record)
    await assert.rejects(service.createPix('pedido'), ConflictException)
    assert.equal(createPix.mock.callCount(), 0)
  }
})

test('registra falha do gateway para liberar outra tentativa', async () => {
  const { service, createPix, updateMany } = setup(order)
  createPix.mock.mockImplementation(async () => {
    throw new Error('indisponível')
  })
  await assert.rejects(service.createPix('pedido'), /indisponível/)
  assert.deepEqual(updateMany.mock.calls[0].arguments[0], {
    where: { id: 'pix', status: 'PENDING', gatewayId: null },
    data: { status: 'FAILED' },
  })
})

function setupStatus(initial: string | null, orderPending = true) {
  let status = initial
  let approvedAt: Date | null = null
  const updateOrder = mock.fn(async (_args: Prisma.OrderUpdateManyArgs) => ({
    count: orderPending ? 1 : 0,
  }))
  const tx = {
    payment: {
      updateMany: async ({ where, data }: Prisma.PaymentUpdateManyArgs) => {
        assert.equal(where?.gatewayId, 'gateway-id')
        assert.equal(where?.status, 'PENDING')
        if (status !== where.status) return { count: 0 }
        status = String(data.status)
        if (data.approvedAt instanceof Date) approvedAt = data.approvedAt
        return { count: 1 }
      },
      findUnique: async () => status && { id: 'pix', orderId: 'pedido', status, approvedAt },
    },
    order: { updateMany: updateOrder },
  }
  const prisma = {
    $transaction: (run: (client: typeof tx) => Promise<unknown>) => run(tx),
  } as unknown as PrismaService
  return { service: new PaymentsService(prisma, {} as GatewayClient), updateOrder }
}

test('aprova o Pix e paga o pedido uma única vez mesmo com confirmação repetida', async () => {
  const { service, updateOrder } = setupStatus('PENDING')
  const result = await service.applyGatewayStatus('gateway-id', 'APPROVED')
  assert.ok(result.approvedAt instanceof Date)
  assert.deepEqual(await service.applyGatewayStatus('gateway-id', 'APPROVED'), result)
  assert.equal(updateOrder.mock.callCount(), 1)
  assert.deepEqual(updateOrder.mock.calls[0].arguments[0], {
    where: { id: 'pedido', status: 'PENDING' },
    data: { status: 'PAID' },
  })
  await assert.rejects(service.applyGatewayStatus('gateway-id', 'CANCELED'), ConflictException)
})

test('encerra tentativas sem pagar o pedido e recusa aprovação posterior', async () => {
  for (const status of ['DECLINED', 'CANCELED', 'FAILED', 'EXPIRED'] as const) {
    const { service, updateOrder } = setupStatus('PENDING')
    const result = await service.applyGatewayStatus('gateway-id', status)
    assert.equal(result.status, status)
    assert.equal(result.approvedAt, null)
    await assert.rejects(service.applyGatewayStatus('gateway-id', 'APPROVED'), ConflictException)
    assert.equal(updateOrder.mock.callCount(), 0)
  }
})

test('recusa pagamento desconhecido e aprovação de pedido encerrado', async () => {
  const unknown = setupStatus(null)
  await assert.rejects(
    unknown.service.applyGatewayStatus('gateway-id', 'APPROVED'),
    NotFoundException,
  )
  const closed = setupStatus('PENDING', false)
  await assert.rejects(
    closed.service.applyGatewayStatus('gateway-id', 'APPROVED'),
    ConflictException,
  )
})
