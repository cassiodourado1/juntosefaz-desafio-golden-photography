import { strict as assert } from 'node:assert'
import { after, before, beforeEach, mock, test } from 'node:test'
import { INestApplication, Module, ValidationPipe } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { PrismaService } from '../database/prisma.service'
import { Prisma } from '../generated/prisma/client'
import { OrdersController } from './orders.controller'
import { OrdersService } from './orders.service'

const products = [
  { id: '655e402e-12cb-4b17-9107-33d22849607e', price: new Prisma.Decimal('0.10') },
  { id: 'b9d7fd00-0416-4f95-94d5-50f730b29ad5', price: new Prisma.Decimal('0.20') },
]
const input = {
  customerName: 'Ana Silva',
  customerEmail: 'ana@example.com',
  productIds: products.map((product) => product.id),
}
const order = {
  id: '36cd1554-97d4-4ffa-8095-bc10077c5eb4',
  status: 'PENDING',
  createdAt: new Date('2026-12-30T12:00:00Z'),
}

const tx = {
  product: {
    findMany: mock.fn(async ({ where }: { where: { id: { in: string[] } } }) =>
      products.filter((product) => where.id.in.includes(product.id)),
    ),
  },
  order: { create: mock.fn(async (_args: Prisma.OrderCreateArgs) => order) },
}
const database = { $transaction: (run: (client: typeof tx) => Promise<unknown>) => run(tx) }

@Module({
  controllers: [OrdersController],
  providers: [OrdersService, { provide: PrismaService, useValue: database }],
})
class TestModule {}

let app: INestApplication
let url: string

before(async () => {
  app = await NestFactory.create(TestModule, { logger: false })
  app.setGlobalPrefix('api')
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  )
  await app.listen(0, '127.0.0.1')
  url = (await app.getUrl()) + '/api/orders'
})

beforeEach(() => {
  tx.product.findMany.mock.resetCalls()
  tx.order.create.mock.resetCalls()
})

after(async () => {
  await app.close()
})

function post(body: unknown) {
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

test('POST /api/orders retorna 201 com pedido pendente e total em reais', async () => {
  const response = await post({ ...input, customerName: ' Ana Silva ' })
  assert.equal(response.status, 201)
  const { accessToken, ...result } = await response.json()
  assert.match(accessToken, /^[a-f0-9]{64}$/)
  assert.deepEqual(result, {
    ...order,
    createdAt: order.createdAt.toISOString(),
    total: '0.30',
  })
  assert.equal(tx.order.create.mock.callCount(), 1)
  assert.equal(tx.order.create.mock.calls[0].arguments[0].data.customerName, input.customerName)
})

test('POST /api/orders retorna 400 antes de consultar o banco para dados inválidos', async () => {
  for (const invalid of [
    { customerEmail: 'invalido' },
    { productIds: [] },
    { productIds: [products[0].id, products[0].id.toUpperCase()] },
    { total: '0.01' },
    { status: 'PAID' },
  ]) {
    const response = await post({ ...input, ...invalid })
    assert.equal(response.status, 400)
  }
  assert.equal(tx.product.findMany.mock.callCount(), 0)
  assert.equal(tx.order.create.mock.callCount(), 0)
})

test('POST /api/orders retorna 409 sem gravar pedido parcial', async () => {
  const response = await post({
    ...input,
    productIds: [products[0].id, 'c296a057-6aef-46f2-8d50-03ff4e5457be'],
  })
  assert.equal(response.status, 409)
  assert.equal((await response.json()).message, 'Uma ou mais fotografias estão indisponíveis.')
  assert.equal(tx.order.create.mock.callCount(), 0)
})
