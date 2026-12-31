import { ApiProperty } from '@nestjs/swagger'

export class DownloadDto {
  @ApiProperty({ format: 'uuid' })
  productId!: string

  @ApiProperty({ description: 'Título da fotografia', example: 'Branco sobre azul' })
  title!: string

  @ApiProperty({ description: 'Nome do arquivo original', example: 'branco-sobre-azul.jpg' })
  fileName!: string
}
