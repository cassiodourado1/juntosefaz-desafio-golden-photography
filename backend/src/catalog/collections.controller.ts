import { Controller, Get } from '@nestjs/common'
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger'
import { CollectionDto } from './catalog.dto'
import { CatalogService } from './catalog.service'

@ApiTags('Coleções')
@Controller('collections')
export class CollectionsController {
  constructor(private readonly catalog: CatalogService) {}

  @Get()
  @ApiOperation({ summary: 'Lista as coleções ativas em ordem alfabética' })
  @ApiOkResponse({ type: [CollectionDto] })
  list() {
    return this.catalog.listCollections()
  }
}
