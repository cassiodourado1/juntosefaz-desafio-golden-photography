import { strict as assert } from 'node:assert'
import { after, before, mock, test } from 'node:test'
import { INestApplication, Module } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { PrismaService } from '../database/prisma.service'
import { Prisma } from '../generated/prisma/client'
import { CatalogService } from './catalog.service'
import { CollectionsController } from './collections.controller'
import { ProductsController } from './products.controller'

const collection = { id: '1', slug: 'caatinga', name: 'Caatinga', description: null }
const product = {
  id: '2',
  title: 'Branco sobre azul',
  slug: 'branco-sobre-azul',
  price: new Prisma.Decimal('49.90'),
  collections: [collection],
}

const database = {
  product: {
    findMany: mock.fn(async (_args: Prisma.ProductFindManyArgs) => [product]),
    findUnique: mock.fn(async ({ where }: Prisma.ProductFindUniqueArgs) =>
      where.slug === product.slug && where.isActive === true ? product : null,
    ),
  },
  collection: {
    findMany: mock.fn(async (_args: Prisma.CollectionFindManyArgs) => [collection]),
  },
}

@Module({
  controllers: [ProductsController, CollectionsController],
  providers: [CatalogService, { provide: PrismaService, useValue: database }],
})
class TestModule {}

let app: INestApplication
let url: string

before(async () => {
  app = await NestFactory.create(TestModule, { logger: false })
  app.setGlobalPrefix('api')
  await app.listen(0, '127.0.0.1')
  url = (await app.getUrl()) + '/api'
})

after(async () => {
  await app.close()
})

test('lista fotos ativas com destaques primeiro e sem consultar o arquivo original', async () => {
  const response = await fetch(url + '/products')
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), [{ ...product, price: '49.90' }])
  const [query] = database.product.findMany.mock.calls[0].arguments
  assert.deepEqual(query.where, { isActive: true })
  assert.ok(Array.isArray(query.orderBy))
  assert.deepEqual(query.orderBy[0], { isFeatured: 'desc' })
  assert.ok(query.select?.previewUrl)
  assert.ok(!query.select.originalKey)
  const collections = query.select.collections
  assert.ok(collections && typeof collections === 'object')
  assert.deepEqual(collections.where, { isActive: true })
})

test('busca uma fotografia ativa pelo slug e preserva as casas decimais', async () => {
  const response = await fetch(url + '/products/' + product.slug)
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { ...product, price: '49.90' })
  const [query] = database.product.findUnique.mock.calls[0].arguments
  assert.ok(query.select?.previewUrl)
  assert.ok(!query.select.originalKey)
})

test('retorna 404 quando não encontra uma fotografia ativa', async () => {
  const response = await fetch(url + '/products/inexistente')
  assert.equal(response.status, 404)
  assert.equal((await response.json()).message, 'Fotografia não encontrada.')
})

test('lista apenas coleções ativas em ordem alfabética', async () => {
  const response = await fetch(url + '/collections')
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), [collection])
  const [query] = database.collection.findMany.mock.calls[0].arguments
  assert.deepEqual(query.where, { isActive: true })
  assert.ok(Array.isArray(query.orderBy))
  assert.deepEqual(query.orderBy[0], { name: 'asc' })
})
