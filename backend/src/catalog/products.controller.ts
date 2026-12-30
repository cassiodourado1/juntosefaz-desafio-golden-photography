import { Controller, Get, Param } from '@nestjs/common'
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger'
import { ProductDto } from './catalog.dto'
import { CatalogService } from './catalog.service'

@ApiTags('Fotografias')
@Controller('products')
export class ProductsController {
  constructor(private readonly catalog: CatalogService) {}

  @Get()
  @ApiOperation({ summary: 'Lista as fotografias ativas, com os destaques primeiro' })
  @ApiOkResponse({ type: [ProductDto] })
  list() {
    return this.catalog.listProducts()
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Consulta uma fotografia pelo slug' })
  @ApiParam({ name: 'slug', example: 'branco-sobre-azul' })
  @ApiOkResponse({ type: ProductDto })
  @ApiNotFoundResponse({ description: 'Fotografia inativa ou inexistente.' })
  find(@Param('slug') slug: string) {
    return this.catalog.findProduct(slug)
  }
}
