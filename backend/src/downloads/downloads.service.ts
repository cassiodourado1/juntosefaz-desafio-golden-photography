import { createReadStream } from 'node:fs'
import { access } from 'node:fs/promises'
import { basename, resolve, sep } from 'node:path'
import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'

@Injectable()
export class DownloadsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(orderId: string) {
    const order = await this.paidOrder(orderId)
    return order.items.map(({ product }) => ({
      productId: product.id,
      title: product.title,
      fileName: basename(product.originalKey),
    }))
  }

  async file(orderId: string, productId: string) {
    const order = await this.paidOrder(orderId)
    const item = order.items.find(({ product }) => product.id === productId)
    if (!item) throw new NotFoundException('Fotografia não encontrada neste pedido.')

    const storage = resolve(__dirname, '../../storage')
    const path = resolve(storage, item.product.originalKey)
    if (!path.startsWith(storage + sep)) throw new NotFoundException('Arquivo indisponível.')
    try {
      await access(path)
    } catch {
      throw new NotFoundException('Arquivo indisponível.')
    }
    return { stream: createReadStream(path), fileName: basename(path) }
  }

  private async paidOrder(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      select: {
        status: true,
        items: {
          select: { product: { select: { id: true, title: true, originalKey: true } } },
        },
      },
    })
    if (!order) throw new NotFoundException('Pedido não encontrado.')
    if (order.status !== 'PAID') {
      throw new ForbiddenException('Download disponível após a confirmação do pagamento.')
    }
    return order
  }
}
