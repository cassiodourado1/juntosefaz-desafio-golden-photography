import { Module } from '@nestjs/common'
import { CatalogModule } from './catalog/catalog.module'
import { DatabaseModule } from './database/database.module'
import { HealthController } from './health/health.controller'
import { OrdersModule } from './orders/orders.module'

@Module({
  imports: [DatabaseModule, CatalogModule, OrdersModule],
  controllers: [HealthController],
})
export class AppModule {}
