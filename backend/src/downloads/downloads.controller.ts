import { Controller, Get, Header, Headers, Param, ParseUUIDPipe, StreamableFile } from '@nestjs/common'
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { PaymentsService } from '../payments/payments.service'
import { DownloadDto } from './download.dto'
import { DownloadsService } from './downloads.service'

@ApiTags('Downloads')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Chave ausente ou inválida para este pedido.' })
@ApiForbiddenResponse({ description: 'Pagamento ainda não confirmado.' })
@Controller('orders/:orderId/downloads')
export class DownloadsController {
  constructor(
    private readonly downloads: DownloadsService,
    private readonly payments: PaymentsService,
  ) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Lista os downloads do pedido pago' })
  @ApiOkResponse({ type: [DownloadDto] })
  @ApiNotFoundResponse({ description: 'Pedido não encontrado.' })
  async list(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Headers('authorization') auth: string | undefined,
  ): Promise<DownloadDto[]> {
    await this.payments.authorize(orderId, auth)
    return this.downloads.list(orderId)
  }

  @Get(':productId')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Baixa o arquivo original de uma fotografia do pedido pago' })
  @ApiOkResponse({ description: 'Arquivo original da fotografia.' })
  @ApiNotFoundResponse({ description: 'Fotografia ou arquivo indisponível neste pedido.' })
  async file(
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Headers('authorization') auth: string | undefined,
  ): Promise<StreamableFile> {
    await this.payments.authorize(orderId, auth)
    const { stream, fileName } = await this.downloads.file(orderId, productId)
    return new StreamableFile(stream, {
      type: 'image/jpeg',
      disposition: `attachment; filename="${fileName}"`,
    })
  }
}
