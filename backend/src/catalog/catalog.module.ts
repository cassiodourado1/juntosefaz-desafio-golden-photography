import { Module } from '@nestjs/common'
import { DatabaseModule } from '../database/database.module'
import { CatalogService } from './catalog.service'
import { CollectionsController } from './collections.controller'
import { ProductsController } from './products.controller'

@Module({
  imports: [DatabaseModule],
  controllers: [ProductsController, CollectionsController],
  providers: [CatalogService],
})
export class CatalogModule {}
