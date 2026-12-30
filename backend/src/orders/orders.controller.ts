import { Body, Controller, Post } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger'
import { CreateOrderDto } from './create-order.dto'
import { OrderDto } from './order.dto'
import { OrdersService } from './orders.service'

@ApiTags('Pedidos')
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post()
  @ApiOperation({
    summary: 'Cria um pedido com pagamento pendente',
    description:
      'Use os IDs retornados por GET /api/products. O servidor calcula o total com os preços do catálogo.',
  })
  @ApiCreatedResponse({ type: OrderDto })
  @ApiBadRequestResponse({ description: 'Dados do comprador ou lista de fotografias inválidos.' })
  @ApiConflictResponse({ description: 'Uma ou mais fotografias estão indisponíveis.' })
  create(@Body() data: CreateOrderDto): Promise<OrderDto> {
    return this.orders.create(data)
  }
}
