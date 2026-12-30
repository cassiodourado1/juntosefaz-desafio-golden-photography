import { z } from 'zod'

const environment = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  FRONTEND_URL: z.url({ protocol: /^https?$/ }).transform((url) => new URL(url).origin),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
})

export function readEnvironment(source: NodeJS.ProcessEnv) {
  const result = environment.safeParse(source)
  if (!result.success) {
    const fields = result.error.issues.map((issue) => issue.path.join('.'))
    throw new Error('Variáveis de ambiente inválidas ou ausentes: ' + fields.join(', '))
  }
  return result.data
}

const gateway = z.object({
  GATEWAY_API_URL: z
    .string()
    .trim()
    .transform((url) => url.replace(/\/$/, ''))
    .pipe(z.literal('https://www.juntosefaz.com.br/gateway/api/v1')),
  GATEWAY_API_TOKEN: z.string().trim().regex(/^\S+$/),
})

export function readGatewayEnvironment(source: NodeJS.ProcessEnv) {
  const result = gateway.safeParse(source)
  return result.success ? result.data : null
}
