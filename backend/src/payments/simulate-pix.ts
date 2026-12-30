import 'dotenv/config'
import { HttpException } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { z } from 'zod'
import { PrismaService } from '../database/prisma.service'
import { actions, GatewayClient } from './gateway.client'
import { PaymentsModule } from './payments.module'
import { PaymentsService } from './payments.service'

function isAction(value: string): value is keyof typeof actions {
  return Object.hasOwn(actions, value)
}

async function simulate() {
  const [orderId, action] = process.argv.slice(2)
  if (
    !z.uuid().safeParse(orderId).success ||
    !isAction(action) ||
    process.env.NODE_ENV === 'production'
  ) {
    console.error(
      'Uso local: yarn workspace backend pix:simulate <pedido> <approve|decline|cancel|expire>',
    )
    process.exitCode = 1
    return
  }
  const app = await NestFactory.createApplicationContext(PaymentsModule, { logger: false })
  try {
    const payment = await app.get(PrismaService).payment.findFirst({
      where: { orderId, status: 'PENDING', gatewayId: { not: null } },
      select: { gatewayId: true },
    })
    if (!payment?.gatewayId) {
      console.error('Não há Pix pendente para este pedido.')
      process.exitCode = 1
      return
    }
    const status = await app.get(GatewayClient).simulate(payment.gatewayId, action)
    const result = await app.get(PaymentsService).applyGatewayStatus(payment.gatewayId, status)
    console.log('Pedido', orderId, '— Pix', result.status)
  } finally {
    await app.close()
  }
}

simulate().catch((error) => {
  console.error(
    error instanceof HttpException
      ? error.message
      : 'Falha ao simular o Pix. Confira a configuração do backend.',
  )
  process.exitCode = 1
})
