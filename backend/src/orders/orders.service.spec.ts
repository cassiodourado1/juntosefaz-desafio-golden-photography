import { createHash } from 'node:crypto'
import { strict as assert } from 'node:assert'
import { mock, test } from 'node:test'
import { ConflictException } from '@nestjs/common'
import type { PrismaService } from '../database/prisma.service'
import { Prisma } from '../generated/prisma/client'
import { OrdersService } from './orders.service'

const products = [
  { id: 'a', price: new Prisma.Decimal('89.90') },
  { id: 'b', price: new Prisma.Decimal('59.90') },
]
const input = {
  customerName: 'Ana Silva',
  customerEmail: 'ana@example.com',
  productIds: ['a', 'b'],
}
const order = { id: 'order-id', status: 'PENDING', createdAt: new Date() }

function setup(available: typeof products) {
  const findMany = mock.fn(async (_args: Prisma.ProductFindManyArgs) => available)
  const create = mock.fn(async (_args: Prisma.OrderCreateArgs) => order)
  const tx = { product: { findMany }, order: { create } }
  const prisma = {
    $transaction: (run: (client: typeof tx) => Promise<unknown>) => run(tx),
  } as unknown as PrismaService
  return { service: new OrdersService(prisma), findMany, create }
}

test('grava os itens com os preços do banco e calcula o total em reais', async () => {
  const { service, findMany, create } = setup(products)
  const { accessToken, ...result } = await service.create(input)
  assert.deepEqual(result, { ...order, total: '149.80' })
  assert.deepEqual(findMany.mock.calls[0].arguments[0].where, {
    id: { in: input.productIds },
    isActive: true,
  })
  assert.deepEqual(create.mock.calls[0].arguments[0].data, {
    accessTokenHash: createHash('sha256').update(accessToken).digest('hex'),
    customerName: input.customerName,
    customerEmail: input.customerEmail,
    items: { create: products.map(({ id, price }) => ({ productId: id, price })) },
  })
})

test('não cria pedido parcial quando uma fotografia está inativa ou não existe', async () => {
  const { service, create } = setup(products.slice(0, 1))
  await assert.rejects(service.create(input), ConflictException)
  assert.equal(create.mock.callCount(), 0)
})

test('não grava um pedido sem itens', async () => {
  const { service, create } = setup([])
  await assert.rejects(service.create({ ...input, productIds: [] }), ConflictException)
  assert.equal(create.mock.callCount(), 0)
})
