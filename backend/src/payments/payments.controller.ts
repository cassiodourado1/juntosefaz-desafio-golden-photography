import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  Headers,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common'
import {
  ApiBadGatewayResponse,
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { PaymentDto } from './payment.dto'
import { PaymentsService } from './payments.service'

@ApiTags('Pagamentos')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Chave ausente ou inválida para este pedido.' })
@ApiBadRequestResponse({ description: 'Identificador ou corpo da requisição inválido.' })
@Controller('orders/:orderId/payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post('pix')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary: 'Gera ou reutiliza o Pix do pedido',
    description: 'Envie a chave do pedido como Bearer, sem corpo. O valor vem dos itens do pedido.',
  })
  @ApiCreatedResponse({ type: PaymentDto })
  @ApiConflictResponse({ description: 'Pedido indisponível ou Pix em processamento.' })
  @ApiBadGatewayResponse({ description: 'Resposta inválida do gateway.' })
  @ApiServiceUnavailableResponse({ description: 'Gateway indisponível.' })
  async create(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Headers('authorization') auth: string | undefined,
    @Body() body: unknown,
  ): Promise<PaymentDto> {
    await this.payments.authorize(orderId, auth)
    if (
      body !== undefined &&
      (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length)
    ) {
      throw new BadRequestException('Envie a requisição sem dados adicionais.')
    }
    return this.payments.createPix(orderId)
  }

  @Get('latest')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Retoma a última tentativa de pagamento do pedido' })
  @ApiOkResponse({ type: PaymentDto })
  @ApiNotFoundResponse({ description: 'Pedido sem tentativa de pagamento.' })
  async latest(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Headers('authorization') auth: string | undefined,
  ): Promise<PaymentDto> {
    await this.payments.authorize(orderId, auth)
    return this.payments.find(orderId)
  }

  @Get(':paymentId')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Consulta o pagamento registrado para este pedido' })
  @ApiOkResponse({ type: PaymentDto })
  @ApiNotFoundResponse({ description: 'Pagamento não encontrado neste pedido.' })
  async find(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Param('paymentId', ParseUUIDPipe) paymentId: string,
    @Headers('authorization') auth: string | undefined,
  ): Promise<PaymentDto> {
    await this.payments.authorize(orderId, auth)
    return this.payments.find(orderId, paymentId)
  }
}
