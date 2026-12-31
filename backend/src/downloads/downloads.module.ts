import { Module } from '@nestjs/common'
import { DatabaseModule } from '../database/database.module'
import { PaymentsModule } from '../payments/payments.module'
import { DownloadsController } from './downloads.controller'
import { DownloadsService } from './downloads.service'

@Module({
  imports: [DatabaseModule, PaymentsModule],
  controllers: [DownloadsController],
  providers: [DownloadsService],
})
export class DownloadsModule {}
