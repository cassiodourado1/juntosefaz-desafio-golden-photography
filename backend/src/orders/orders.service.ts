import { createHash, randomBytes } from 'node:crypto'
import { ConflictException, Injectable } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import { Prisma } from '../generated/prisma/client'
import type { CreateOrderDto } from './create-order.dto'

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  create({ customerName, customerEmail, productIds }: CreateOrderDto) {
    return this.prisma.$transaction(async (tx) => {
      const products = await tx.product.findMany({
        where: { id: { in: productIds }, isActive: true },
        select: { id: true, price: true },
      })

      if (!products.length || products.length !== productIds.length) {
        throw new ConflictException('Uma ou mais fotografias estão indisponíveis.')
      }

      const accessToken = randomBytes(32).toString('hex')
      const order = await tx.order.create({
        data: {
          accessTokenHash: createHash('sha256').update(accessToken).digest('hex'),
          customerName,
          customerEmail,
          items: {
            create: products.map(({ id, price }) => ({ productId: id, price })),
          },
        },
        select: { id: true, status: true, createdAt: true },
      })

      const total = products.reduce(
        (sum, product) => sum.plus(product.price),
        new Prisma.Decimal(0),
      )
      return { ...order, accessToken, total: total.toFixed(2) }
    })
  }
}
