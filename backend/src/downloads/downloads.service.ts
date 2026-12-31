import { constants } from 'node:fs'
import { open, type FileHandle } from 'node:fs/promises'
import { resolve } from 'node:path'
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
      fileName: this.originalName(product.originalKey),
    }))
  }

  async file(orderId: string, productId: string) {
    const order = await this.paidOrder(orderId)
    const item = order.items.find(({ product }) => product.id === productId)
    if (!item) throw new NotFoundException('Fotografia não encontrada neste pedido.')

    const fileName = this.originalName(item.product.originalKey)
    const path = resolve(__dirname, '../../storage/originals', fileName)
    let file: FileHandle | undefined
    try {
      file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
      if (!(await file.stat()).isFile()) throw new Error()
      return { stream: file.createReadStream(), fileName }
    } catch {
      await file?.close()
      throw new NotFoundException('Arquivo indisponível.')
    }
  }

  private originalName(key: string) {
    const name = /^originals\/([a-z0-9-]+\.jpg)$/.exec(key)?.[1]
    if (!name) throw new NotFoundException('Arquivo indisponível.')
    return name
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
