import 'dotenv/config'
import { constants } from 'node:fs'
import { copyFile, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { PrismaService } from '../src/database/prisma.service'
import { collections, products } from './catalog'

const prisma = new PrismaService()

async function prepareSamples() {
  const storage = resolve(__dirname, '../storage')
  await mkdir(resolve(storage, 'originals'), { recursive: true })
  for (const { slug } of products) {
    const sample = resolve(storage, 'samples', slug + '.jpg')
    const target = resolve(storage, 'originals', slug + '.jpg')
    try {
      await copyFile(sample, target, constants.COPYFILE_EXCL)
    } catch (error) {
      // Preserva os originais que já existem no ambiente local.
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
    }
  }
}

async function seed() {
  if (process.env.NODE_ENV !== 'production') await prepareSamples()
  await prisma.$transaction(async (tx) => {
    for (const collection of collections) {
      await tx.collection.upsert({
        where: { slug: collection.slug },
        create: collection,
        update: {},
      })
    }

    for (const { collections: slugs, ...product } of products) {
      const links = slugs.map((slug) => ({ slug }))
      await tx.product.upsert({
        where: { slug: product.slug },
        create: {
          ...product,
          previewUrl: `/images/catalog/${product.slug}.webp`,
          originalKey: `originals/${product.slug}.jpg`,
          collections: { connect: links },
        },
        update: {
          title: product.title,
          description: product.description,
          collections: { connect: links },
        },
      })
    }
  })
  console.log(
    `Catálogo processado: ${products.length} fotografias e ${collections.length} coleções.`,
  )
}

seed()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
