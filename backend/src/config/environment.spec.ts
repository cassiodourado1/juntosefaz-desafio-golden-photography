import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { readEnvironment } from './environment'

const local = {
  FRONTEND_URL: 'http://localhost:5173/',
  DATABASE_URL: 'postgresql://localhost:5434/golden_photography',
}

test('normaliza a origem do frontend e usa a porta padrão', () => {
  const config = readEnvironment(local)
  assert.equal(config.FRONTEND_URL, 'http://localhost:5173')
  assert.equal(config.PORT, 3000)
})

test('recusa porta inválida e configuração de banco ausente', () => {
  assert.throws(() => readEnvironment({ ...local, PORT: '70000' }), /PORT/)
  assert.throws(() => readEnvironment({ FRONTEND_URL: local.FRONTEND_URL }), /DATABASE_URL/)
})

test('recusa protocolos incompatíveis sem incluir credenciais no erro', () => {
  assert.throws(
    () => readEnvironment({ ...local, DATABASE_URL: 'mysql://user:secret@localhost/db' }),
    (error) => {
      assert.ok(error instanceof Error)
      assert.match(error.message, /DATABASE_URL/)
      assert.doesNotMatch(error.message, /secret/)
      return true
    },
  )
})
