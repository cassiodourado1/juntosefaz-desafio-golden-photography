import { ApiProperty } from '@nestjs/swagger'
import { OrderStatus } from '../generated/prisma/enums'

export class OrderDto {
  @ApiProperty({ format: 'uuid' })
  id!: string

  @ApiProperty({ description: 'Chave de acesso aos pagamentos deste pedido. Envie como Bearer.' })
  accessToken!: string

  @ApiProperty({ enum: OrderStatus, example: OrderStatus.PENDING })
  status!: OrderStatus

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date

  @ApiProperty({ description: 'Total do pedido em reais', example: '149.80' })
  total!: string
}
