import 'dotenv/config'
import { PrismaService } from '../src/database/prisma.service'
import { collections, products } from './catalog'

const prisma = new PrismaService()

async function seed() {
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
          price: '49.90',
          previewUrl: `/images/catalog/${product.slug}.webp`,
          originalKey: `originals/${product.slug}.jpg`,
          collections: { connect: links },
        },
        // Preserve price and other product details when re-running the seed.
        update: { collections: { connect: links } },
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
