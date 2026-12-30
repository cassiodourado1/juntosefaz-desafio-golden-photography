import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { BadRequestException, ValidationPipe } from '@nestjs/common'
import { CreateOrderDto } from './create-order.dto'

const pipe = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })
const id = '655e402e-12cb-4b17-9107-33d22849607e'
const order = { customerName: 'Ana Silva', customerEmail: 'ana@example.com', productIds: [id] }

function validate(body: unknown) {
  return pipe.transform(body, { type: 'body', metatype: CreateOrderDto })
}

test('aceita fotografias distintas e remove espaços dos dados do comprador', async () => {
  const productIds = [id, 'b9d7fd00-0416-4f95-94d5-50f730b29ad5']
  const result = await validate({
    customerName: ' Ana Silva ',
    customerEmail: ' ana@example.com ',
    productIds,
  })
  assert.deepEqual({ ...result }, { ...order, productIds })
})

test('rejeita nome em branco e e-mail inválido', async () => {
  await assert.rejects(validate({ ...order, customerName: '   ' }), BadRequestException)
  await assert.rejects(validate({ ...order, customerEmail: 'ana' }), BadRequestException)
})

test('rejeita lista vazia, IDs inválidos e fotografias repetidas', async () => {
  for (const productIds of [undefined, id, [], ['abc'], [id, id], [id, id.toUpperCase()]]) {
    await assert.rejects(validate({ ...order, productIds }), BadRequestException)
  }
})

test('rejeita preço, total ou status enviados pelo cliente', async () => {
  for (const field of [{ price: 1 }, { total: 1 }, { status: 'PAID' }]) {
    await assert.rejects(validate({ ...order, ...field }), BadRequestException)
  }
})
