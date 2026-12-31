import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { PaymentStatus } from '../generated/prisma/enums'

export class PaymentDto {
  @ApiProperty({ format: 'uuid' })
  id!: string

  @ApiProperty({ enum: PaymentStatus })
  status!: PaymentStatus

  @ApiProperty({ description: 'Valor em reais', example: '0.30' })
  amount!: string

  @ApiProperty({ type: String, nullable: true, description: 'Pix copia e cola enquanto pendente.' })
  pixCode!: string | null

  @ApiPropertyOptional({ description: 'Permite simular a aprovação do Pix localmente.' })
  canSimulate?: boolean
}
