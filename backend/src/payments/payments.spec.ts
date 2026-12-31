import { strict as assert } from 'node:assert'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { after, before, mock, test } from 'node:test'
import { INestApplication, Module } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { PrismaService } from '../database/prisma.service'
import { Prisma } from '../generated/prisma/client'
import { GatewayClient } from './gateway.client'
import { PaymentsController } from './payments.controller'
import { PaymentsService } from './payments.service'

const orderId = randomUUID()
const token = randomBytes(32).toString('hex')
const headers = { Authorization: 'Bearer ' + token }
const amount = new Prisma.Decimal('0.15')
const payment = { id: randomUUID(), amount, status: 'PENDING', pixCode: 'codigo' }
const gateway = {
  createPix: mock.fn(async () => ({ gatewayId: 'interno', pixCode: payment.pixCode })),
}
const database = {
  order: {
    findUnique({ where }: Prisma.OrderFindUniqueArgs) {
      if (where.id !== orderId) return null
      if ('accessTokenHash' in where) {
        return where.accessTokenHash === createHash('sha256').update(token).digest('hex')
          ? { id: orderId }
          : null
      }
      return { status: 'PENDING', items: [{ price: amount }], payments: [] }
    },
  },
  payment: {
    create: () => payment,
    update: () => payment,
    findFirst: ({ where }: Prisma.PaymentFindFirstArgs) =>
      where?.orderId === orderId && (!where.id || where.id === payment.id)
        ? { ...payment, status: 'APPROVED' }
        : null,
  },
}

@Module({
  controllers: [PaymentsController],
  providers: [
    PaymentsService,
    { provide: PrismaService, useValue: database },
    { provide: GatewayClient, useValue: gateway },
  ],
})
class TestModule {}

let app: INestApplication
let url: string
before(async () => {
  app = await NestFactory.create(TestModule, { logger: false })
  app.setGlobalPrefix('api')
  await app.listen(0, '127.0.0.1')
  url = (await app.getUrl()) + '/api/orders/' + orderId + '/payments'
})
after(() => app.close())

test('exige a chave do pedido para gerar ou consultar o Pix', async () => {
  for (const authorization of ['', 'Bearer ' + '0'.repeat(64)]) {
    const invalid = { Authorization: authorization }
    assert.equal((await fetch(url + '/pix', { method: 'POST', headers: invalid })).status, 401)
    assert.equal((await fetch(url + '/' + payment.id, { headers: invalid })).status, 401)
  }
  assert.equal(
    (await fetch(url.replace(orderId, randomUUID()) + '/pix', { method: 'POST', headers })).status,
    401,
  )
  assert.equal(gateway.createPix.mock.callCount(), 0)
})

test('rejeita valor e status enviados pelo cliente', async () => {
  for (const body of [{ amount: 0.01 }, { status: 'APPROVED' }]) {
    const response = await fetch(url + '/pix', {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    assert.equal(response.status, 400)
  }
  assert.equal(gateway.createPix.mock.callCount(), 0)
})

test('gera o Pix com o valor do pedido sem expor o identificador do gateway', async () => {
  const response = await fetch(url + '/pix', { method: 'POST', headers })
  assert.equal(response.status, 201)
  assert.deepEqual(await response.json(), { ...payment, amount: '0.15' })
  assert.deepEqual(gateway.createPix.mock.calls[0].arguments, [payment.id, 0.15])
})

test('consulta o status local e oculta o código após a aprovação', async () => {
  const response = await fetch(url + '/' + payment.id, { headers })
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await response.json(), {
    id: payment.id,
    amount: '0.15',
    status: 'APPROVED',
    pixCode: null,
  })
  assert.equal((await fetch(url + '/' + randomUUID(), { headers })).status, 404)
  assert.equal((await fetch(url + '/invalido', { headers })).status, 400)
})

test('retoma o último pagamento apenas com a chave do pedido', async () => {
  assert.equal((await fetch(url + '/latest')).status, 401)
  const result = await fetch(url + '/latest', { headers })
  assert.equal(result.status, 200)
  assert.deepEqual(await result.json(), {
    id: payment.id,
    amount: '0.15',
    status: 'APPROVED',
    pixCode: null,
  })
})

test('restringe a simulação ao Pix pendente do pedido autorizado em ambiente local', async (t) => {
  const previous = process.env
  const origin = 'http://localhost:5173'
  process.env = { ...previous, NODE_ENV: 'development', FRONTEND_URL: origin, PIX_SIMULATION_ENABLED: 'true' }
  t.after(() => { process.env = previous })
  const local = { ...headers, Origin: origin }
  const endpoint = url + '/' + payment.id + '/simulate-approval'
  const post = { method: 'POST', headers: local }
  const pix = await fetch(url + '/pix', post)
  assert.equal((await pix.json()).canSimulate, true)
  assert.equal((await fetch(endpoint, { method: 'POST', headers: { Origin: origin } })).status, 401)
  assert.equal((await fetch(endpoint, { ...post, headers })).status, 404)
  assert.equal((await fetch(endpoint.replace(payment.id, randomUUID()), post)).status, 409)
  assert.equal((await fetch(endpoint, post)).status, 409)

  process.env.PIX_SIMULATION_ENABLED = 'false'
  assert.equal((await fetch(endpoint, post)).status, 404)
  process.env.PIX_SIMULATION_ENABLED = 'true'
  process.env.NODE_ENV = 'production'
  assert.equal((await fetch(endpoint, post)).status, 404)
  assert.equal((await (await fetch(url + '/pix', post)).json()).canSimulate, undefined)
})
