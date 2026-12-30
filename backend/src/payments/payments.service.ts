import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'
import { type PaymentStatus, Prisma } from '../generated/prisma/client'
import { GatewayClient } from './gateway.client'

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: GatewayClient,
  ) {}

  async createPix(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      select: {
        status: true,
        items: { select: { price: true } },
        payments: {
          where: { status: { in: ['PENDING', 'APPROVED'] } },
          select: { id: true, amount: true, status: true, pixCode: true },
        },
      },
    })

    if (!order) throw new NotFoundException('Pedido não encontrado.')
    const [current] = order.payments
    if (order.status !== 'PENDING' || current?.status === 'APPROVED') {
      throw new ConflictException('Este pedido não aceita pagamentos.')
    }
    if (current) {
      if (!current.pixCode) throw new ConflictException('O Pix está sendo gerado.')
      return { ...current, amount: current.amount.toFixed(2) }
    }

    const amount = order.items.reduce((sum, item) => sum.plus(item.price), new Prisma.Decimal(0))
    if (amount.lte(0)) throw new ConflictException('O pedido não possui valor para pagamento.')

    // O índice único reserva a tentativa antes da chamada externa.
    const payment = await this.reserve(orderId, amount)
    try {
      const data = await this.gateway.createPix(payment.id, amount.toNumber())
      await this.prisma.payment.update({
        where: { id: payment.id, status: 'PENDING' },
        data,
      })
      return {
        id: payment.id,
        amount: amount.toFixed(2),
        status: payment.status,
        pixCode: data.pixCode,
      }
    } catch (error) {
      await this.prisma.payment.updateMany({
        where: { id: payment.id, status: 'PENDING', gatewayId: null },
        data: { status: 'FAILED' },
      })
      throw error
    }
  }

  // Chamado pelo backend após validar o resultado da tentativa no gateway.
  async applyGatewayStatus(gatewayId: string, status: Exclude<PaymentStatus, 'PENDING'>) {
    return this.prisma.$transaction(async (tx) => {
      const now = new Date()
      const changed = await tx.payment.updateMany({
        where: {
          gatewayId,
          status: 'PENDING',
          ...(status === 'APPROVED' && { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] }),
        },
        data: { status, ...(status === 'APPROVED' && { approvedAt: now }) },
      })

      const payment = await tx.payment.findUnique({
        where: { gatewayId },
        select: { id: true, orderId: true, status: true, approvedAt: true },
      })
      if (!payment) throw new NotFoundException('Pagamento não encontrado.')
      if (payment.status !== status) {
        throw new ConflictException('Este pagamento não aceita a alteração solicitada.')
      }

      if (changed.count && status === 'APPROVED') {
        const order = await tx.order.updateMany({
          where: { id: payment.orderId, status: 'PENDING' },
          data: { status: 'PAID' },
        })
        if (!order.count) throw new ConflictException('O pedido não aceita pagamentos.')
      }
      return payment
    })
  }

  private async reserve(orderId: string, amount: Prisma.Decimal) {
    try {
      return await this.prisma.payment.create({
        data: { orderId, amount },
        select: { id: true, status: true },
      })
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Já existe um pagamento para este pedido.')
      }
      throw error
    }
  }
}
