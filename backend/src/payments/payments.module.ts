import { Module } from '@nestjs/common'
import { DatabaseModule } from '../database/database.module'
import { GatewayClient } from './gateway.client'
import { PaymentsController } from './payments.controller'
import { PaymentsService } from './payments.service'

@Module({
  imports: [DatabaseModule],
  controllers: [PaymentsController],
  providers: [PaymentsService, GatewayClient],
  exports: [PaymentsService],
})
export class PaymentsModule {}
