import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import type { Prisma } from '../generated/prisma/client'
import type { CollectionDto, ProductDto } from './catalog.dto'

const collectionSelect = {
  id: true,
  name: true,
  slug: true,
  description: true,
} satisfies Prisma.CollectionSelect

const productSelect = {
  id: true,
  title: true,
  slug: true,
  description: true,
  altText: true,
  price: true,
  previewUrl: true,
  width: true,
  height: true,
  isFeatured: true,
  collections: {
    where: { isActive: true },
    select: collectionSelect,
    orderBy: { name: 'asc' },
  },
} satisfies Prisma.ProductSelect

type CatalogProduct = Prisma.ProductGetPayload<{ select: typeof productSelect }>

function toProductDto(product: CatalogProduct): ProductDto {
  return { ...product, price: product.price.toFixed(2) }
}

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async listProducts(): Promise<ProductDto[]> {
    const products = await this.prisma.product.findMany({
      where: { isActive: true },
      select: productSelect,
      orderBy: [{ isFeatured: 'desc' }, { title: 'asc' }, { slug: 'asc' }],
    })
    return products.map(toProductDto)
  }

  async findProduct(slug: string): Promise<ProductDto> {
    const product = await this.prisma.product.findUnique({
      where: { slug, isActive: true },
      select: productSelect,
    })
    if (!product) throw new NotFoundException('Fotografia não encontrada.')
    return toProductDto(product)
  }

  listCollections(): Promise<CollectionDto[]> {
    return this.prisma.collection.findMany({
      where: { isActive: true },
      select: collectionSelect,
      orderBy: [{ name: 'asc' }, { slug: 'asc' }],
    })
  }
}
