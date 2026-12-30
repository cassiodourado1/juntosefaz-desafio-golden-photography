import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { ServiceUnavailableException } from '@nestjs/common'
import { HealthController } from './health.controller'

test('confirma a disponibilidade após consultar o banco', async () => {
  let calls = 0
  const controller = new HealthController({
    ping: async () => {
      calls++
    },
  })
  assert.deepEqual(await controller.check(), { status: 'ok' })
  assert.equal(calls, 1)
})

test('retorna 503 sem expor os detalhes da conexão', async () => {
  const controller = new HealthController({
    ping: async () => {
      throw new Error('postgresql://private')
    },
  })
  await assert.rejects(controller.check(), (error) => {
    assert.ok(error instanceof ServiceUnavailableException)
    assert.equal(error.getStatus(), 503)
    assert.doesNotMatch(JSON.stringify(error.getResponse()), /private/)
    return true
  })
})
