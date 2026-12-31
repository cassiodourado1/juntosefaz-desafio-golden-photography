import { Module } from '@nestjs/common'
import { CatalogModule } from './catalog/catalog.module'
import { DatabaseModule } from './database/database.module'
import { DownloadsModule } from './downloads/downloads.module'
import { HealthController } from './health/health.controller'
import { OrdersModule } from './orders/orders.module'
import { PaymentsModule } from './payments/payments.module'

@Module({
  imports: [DatabaseModule, CatalogModule, OrdersModule, PaymentsModule, DownloadsModule],
  controllers: [HealthController],
})
export class AppModule {}
