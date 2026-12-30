import { strict as assert } from 'node:assert'
import { afterEach, beforeEach, test } from 'node:test'
import { BadGatewayException, ServiceUnavailableException } from '@nestjs/common'
import { GatewayClient } from './gateway.client'

const url = 'https://www.juntosefaz.com.br/gateway/api/v1'
const original = process.env

beforeEach(() => {
  process.env = { ...original, GATEWAY_API_URL: url + '/', GATEWAY_API_TOKEN: 'token-ficticio' }
})

afterEach(() => {
  process.env = original
})

test('consulta o sandbox com Bearer sem criar cobrança nem seguir redirecionamentos', async (t) => {
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json({ simulated: true }))
  await new GatewayClient().checkAuthentication()
  const [target, options] = request.mock.calls[0].arguments
  assert.equal(target, url + '/payments')
  assert.ok(options)
  assert.equal(options.method, 'GET')
  assert.equal(new Headers(options.headers).get('Authorization'), 'Bearer token-ficticio')
  assert.equal(options.redirect, 'error')
  assert.ok(options.signal instanceof AbortSignal)
})

test('não envia credenciais para outro destino ou com configuração incompleta', async (t) => {
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json({}))
  process.env.GATEWAY_API_URL = 'https://example.com'
  await assert.rejects(new GatewayClient().checkAuthentication(), ServiceUnavailableException)
  process.env.GATEWAY_API_URL = url
  process.env.GATEWAY_API_TOKEN = '  '
  await assert.rejects(new GatewayClient().checkAuthentication(), ServiceUnavailableException)
  assert.equal(request.mock.callCount(), 0)
})

test('trata a recusa de autenticação sem repassar a resposta do gateway', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('token-ficticio', { status: 401 }))
  await assert.rejects(new GatewayClient().checkAuthentication(), (error) => {
    assert.ok(error instanceof BadGatewayException)
    assert.doesNotMatch(error.message, /token-ficticio/)
    return true
  })
})

test('trata indisponibilidade do gateway', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 503 }))
  await assert.rejects(new GatewayClient().checkAuthentication(), ServiceUnavailableException)
})

test('recusa resposta fora do ambiente simulado', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ simulated: false }))
  await assert.rejects(new GatewayClient().checkAuthentication(), BadGatewayException)
})

test('envia a referência e o valor do Pix e valida a resposta do sandbox', async (t) => {
  const body = { reference: 'tentativa', amount: 0.01, currency: 'BRL', method: 'pix' }
  const result = {
    ...body,
    id: 'payments_demo',
    pix_code: 'codigo',
    status: 'pending',
    simulated: true,
    environment: 'staging',
  }
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json(result))
  const gateway = new GatewayClient()
  assert.deepEqual(await gateway.createPix('tentativa', 0.01), {
    gatewayId: result.id,
    pixCode: result.pix_code,
  })
  const [target, options] = request.mock.calls[0].arguments
  assert.equal(target, url + '/payments')
  assert.equal(options?.method, 'POST')
  assert.deepEqual(JSON.parse(String(options?.body)), body)
  await assert.rejects(gateway.createPix('outra', 0.01), BadGatewayException)
  await assert.rejects(gateway.createPix('tentativa', 0.02), BadGatewayException)
})

test('valida a ação, o ambiente e o identificador antes de aceitar a simulação', async (t) => {
  const data = {
    id: 'payments_demo',
    type: 'payments',
    environment: 'staging',
    simulated: true,
    status: 'cancelled',
  }
  const request = t.mock.method(globalThis, 'fetch', async () => Response.json(data))
  const gateway = new GatewayClient()
  assert.equal(await gateway.simulate(data.id, 'cancel'), 'CANCELED')
  const [target, options] = request.mock.calls[0].arguments
  assert.equal(target, url + '/payments/payments_demo/cancel')
  assert.equal(options?.method, 'POST')
  await assert.rejects(gateway.simulate(data.id, 'approve'), BadGatewayException)
  await assert.rejects(gateway.simulate('outro', 'cancel'), BadGatewayException)
  data.simulated = false
  await assert.rejects(gateway.simulate(data.id, 'cancel'), BadGatewayException)
})
