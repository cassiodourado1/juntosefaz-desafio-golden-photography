import { strict as assert } from 'node:assert'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { mkdir, rm, symlink, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { after, before, beforeEach, test } from 'node:test'
import { INestApplication, Module } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { PrismaService } from '../database/prisma.service'
import { Prisma } from '../generated/prisma/client'
import { GatewayClient } from '../payments/gateway.client'
import { PaymentsService } from '../payments/payments.service'
import { DownloadsController } from './downloads.controller'
import { DownloadsService } from './downloads.service'

const orderId = randomUUID()
const productId = randomUUID()
const token = randomBytes(32).toString('hex')
const headers = { Authorization: 'Bearer ' + token }
const fileName = `teste-${randomUUID()}.jpg`
const originalKey = 'originals/' + fileName
const order = {
  status: 'PENDING',
  items: [
    {
      product: {
        id: productId,
        title: 'Branco sobre azul',
        originalKey,
      },
    },
  ],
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
      return order
    },
  },
}

@Module({
  controllers: [DownloadsController],
  providers: [
    DownloadsService,
    PaymentsService,
    { provide: PrismaService, useValue: database },
    { provide: GatewayClient, useValue: {} },
  ],
})
class TestModule {}

const original = resolve(__dirname, '../../storage', originalKey)
let app: INestApplication
let url: string
before(async () => {
  await mkdir(resolve(__dirname, '../../storage/originals'), { recursive: true })
  await writeFile(original, 'arquivo-original')
  app = await NestFactory.create(TestModule, { logger: false })
  app.setGlobalPrefix('api')
  await app.listen(0, '127.0.0.1')
  url = (await app.getUrl()) + '/api/orders/' + orderId + '/downloads'
})
after(async () => {
  await app.close()
  await rm(original, { force: true })
})

beforeEach(() => {
  order.status = 'PAID'
  order.items[0].product.originalKey = originalKey
})

test('exige a chave do pedido para listar ou baixar', async () => {
  for (const authorization of ['', 'Bearer ' + '0'.repeat(64)]) {
    const invalid = { Authorization: authorization }
    assert.equal((await fetch(url, { headers: invalid })).status, 401)
    assert.equal((await fetch(url + '/' + productId, { headers: invalid })).status, 401)
  }
})

test('nega o download enquanto o pagamento não é confirmado', async () => {
  order.status = 'PENDING'
  assert.equal((await fetch(url, { headers })).status, 403)
  assert.equal((await fetch(url + '/' + productId, { headers })).status, 403)
})

test('lista e baixa o original depois do pagamento confirmado', async () => {
  const list = await fetch(url, { headers })
  assert.equal(list.status, 200)
  assert.deepEqual(await list.json(), [
    { productId, title: 'Branco sobre azul', fileName },
  ])

  const download = await fetch(url + '/' + productId, { headers })
  assert.equal(download.status, 200)
  assert.equal(download.headers.get('content-type'), 'image/jpeg')
  assert.equal(download.headers.get('content-disposition'), `attachment; filename="${fileName}"`)
  assert.equal(await download.text(), 'arquivo-original')

  const other = await fetch(url + '/' + randomUUID(), { headers })
  assert.equal(other.status, 404)
  assert.ok(!(await other.text()).includes('storage'))
})

test('arquivo ausente retorna indisponível sem expor o caminho', async () => {
  order.items[0].product.originalKey = 'originals/nao-existe.jpg'
  const download = await fetch(url + '/' + productId, { headers })
  assert.equal(download.status, 404)
  assert.ok(!(await download.text()).includes('storage'))
})

test('recusa chaves fora do padrão dos originais na lista e no download', async () => {
  for (const key of ['outra/' + fileName, 'originals/../' + originalKey, 'originals/foto.txt']) {
    order.items[0].product.originalKey = key
    assert.equal((await fetch(url, { headers })).status, 404)
    assert.equal((await fetch(url + '/' + productId, { headers })).status, 404)
  }
})

test('não segue links simbólicos no download', async (t) => {
  const key = 'originals/' + randomUUID() + '.jpg'
  const link = resolve(__dirname, '../../storage', key)
  await symlink(original, link)
  t.after(() => rm(link, { force: true }))
  order.items[0].product.originalKey = key
  const response = await fetch(url + '/' + productId, { headers })
  assert.equal(response.status, 404)
  assert.ok(!(await response.text()).includes('storage'))
})
