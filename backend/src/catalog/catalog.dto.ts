import { ApiProperty } from '@nestjs/swagger'

export class CollectionDto {
  @ApiProperty({ format: 'uuid' })
  id!: string

  @ApiProperty({ example: 'Caatinga' })
  name!: string

  @ApiProperty({ example: 'caatinga' })
  slug!: string

  @ApiProperty({ type: String, nullable: true, example: 'O sertão em flor' })
  description!: string | null
}

export class ProductDto {
  @ApiProperty({ format: 'uuid' })
  id!: string

  @ApiProperty({ example: 'Branco sobre azul' })
  title!: string

  @ApiProperty({ example: 'branco-sobre-azul' })
  slug!: string

  @ApiProperty({ type: String, nullable: true })
  description!: string | null

  @ApiProperty({ example: 'Árvore de flores brancas sob o céu azul.' })
  altText!: string

  @ApiProperty({ description: 'Preço em reais', example: '49.90' })
  price!: string

  @ApiProperty({ example: '/images/catalog/branco-sobre-azul.webp' })
  previewUrl!: string

  @ApiProperty({ description: 'Largura original em pixels', example: 2256 })
  width!: number

  @ApiProperty({ description: 'Altura original em pixels', example: 4000 })
  height!: number

  @ApiProperty({ example: true })
  isFeatured!: boolean

  @ApiProperty({ type: [CollectionDto] })
  collections!: CollectionDto[]
}
