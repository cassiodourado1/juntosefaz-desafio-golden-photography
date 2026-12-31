import type { IncomingMessage } from 'node:http'
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  Headers,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  HttpCode,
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

function canSimulate(request: IncomingMessage) {
  const { NODE_ENV, PIX_SIMULATION_ENABLED, FRONTEND_URL } = process.env
  if (NODE_ENV === 'production' || PIX_SIMULATION_ENABLED !== 'true' || !FRONTEND_URL) return false
  const frontend = new URL(FRONTEND_URL)
  return (
    ['localhost', '127.0.0.1', '[::1]'].includes(frontend.hostname) &&
    request.headers.origin === frontend.origin &&
    ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(request.socket.remoteAddress ?? '') &&
    !request.headers.forwarded &&
    !request.headers['x-forwarded-for']
  )
}

function present(payment: PaymentDto, request: IncomingMessage) {
  return payment.status === 'PENDING' && canSimulate(request)
    ? { ...payment, canSimulate: true }
    : payment
}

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
    @Req() request: IncomingMessage,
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
    return present(await this.payments.createPix(orderId), request)
  }

  @Post(':paymentId/simulate-approval')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Simula a aprovação do Pix no ambiente local de testes' })
  @ApiOkResponse({ type: PaymentDto })
  @ApiNotFoundResponse({ description: 'Simulação desabilitada.' })
  @ApiConflictResponse({ description: 'Pix indisponível para simulação.' })
  async simulateApproval(
    @Req() request: IncomingMessage,
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Param('paymentId', ParseUUIDPipe) paymentId: string,
    @Headers('authorization') auth: string | undefined,
  ): Promise<PaymentDto> {
    if (!canSimulate(request)) throw new NotFoundException()
    await this.payments.authorize(orderId, auth)
    return this.payments.simulateApproval(orderId, paymentId)
  }

  @Get('latest')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Retoma a última tentativa de pagamento do pedido' })
  @ApiOkResponse({ type: PaymentDto })
  @ApiNotFoundResponse({ description: 'Pedido sem tentativa de pagamento.' })
  async latest(
    @Req() request: IncomingMessage,
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Headers('authorization') auth: string | undefined,
  ): Promise<PaymentDto> {
    await this.payments.authorize(orderId, auth)
    return present(await this.payments.find(orderId), request)
  }

  @Get(':paymentId')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Consulta o pagamento registrado para este pedido' })
  @ApiOkResponse({ type: PaymentDto })
  @ApiNotFoundResponse({ description: 'Pagamento não encontrado neste pedido.' })
  async find(
    @Req() request: IncomingMessage,
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Param('paymentId', ParseUUIDPipe) paymentId: string,
    @Headers('authorization') auth: string | undefined,
  ): Promise<PaymentDto> {
    await this.payments.authorize(orderId, auth)
    return present(await this.payments.find(orderId, paymentId), request)
  }
}
