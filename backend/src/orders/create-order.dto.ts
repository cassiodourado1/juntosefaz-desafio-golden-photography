import { ApiProperty } from '@nestjs/swagger'
import { Transform } from 'class-transformer'
import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsEmail,
  IsNotEmpty,
  IsString,
  IsUUID,
} from 'class-validator'

function trim({ value }: { value: unknown }) {
  return typeof value === 'string' ? value.trim() : value
}

export class CreateOrderDto {
  @ApiProperty({ example: 'Ana Silva', minLength: 1 })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  customerName!: string

  @ApiProperty({ example: 'ana@example.com', format: 'email' })
  @Transform(trim)
  @IsEmail()
  customerEmail!: string

  @ApiProperty({
    type: 'array',
    items: { type: 'string', format: 'uuid' },
    minItems: 1,
    uniqueItems: true,
    description: 'IDs das fotografias selecionadas no catálogo.',
  })
  @Transform(({ value }) =>
    Array.isArray(value)
      ? value.map((id) => (typeof id === 'string' ? id.toLowerCase() : id))
      : value,
  )
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsUUID('all', { each: true })
  productIds!: string[]
}
