import { BadGatewayException, Injectable, ServiceUnavailableException } from '@nestjs/common'
import { z } from 'zod'
import { readGatewayEnvironment } from '../config/environment'

export const actions = {
  approve: ['approved', 'APPROVED'],
  decline: ['declined', 'DECLINED'],
  cancel: ['cancelled', 'CANCELED'],
  expire: ['expired', 'EXPIRED'],
} as const

@Injectable()
export class GatewayClient {
  private readonly config = readGatewayEnvironment(process.env)

  async checkAuthentication(): Promise<void> {
    const result = await this.request('/payments')
    if (
      !result ||
      typeof result !== 'object' ||
      !('simulated' in result) ||
      result.simulated !== true
    ) {
      throw new BadGatewayException('Resposta inválida do ambiente de testes.')
    }
  }

  async createPix(reference: string, amount: number) {
    const response = await this.request('/payments', {
      reference,
      amount,
      currency: 'BRL',
      method: 'pix',
    })
    const result = z
      .object({
        id: z.string().trim().min(1),
        pix_code: z.string().trim().min(1),
        simulated: z.literal(true),
        environment: z.literal('staging'),
        status: z.literal('pending'),
        reference: z.literal(reference),
        amount: z.literal(amount),
        currency: z.literal('BRL'),
        method: z.literal('pix'),
      })
      .safeParse(response)
    if (!result.success) throw new BadGatewayException('Resposta inválida ao gerar o Pix.')
    return { gatewayId: result.data.id, pixCode: result.data.pix_code }
  }

  async simulate(gatewayId: string, action: keyof typeof actions) {
    const [expected, status] = actions[action]
    const response = await this.request(`/payments/${encodeURIComponent(gatewayId)}/${action}`, {})
    const result = z
      .object({
        id: z.literal(gatewayId),
        type: z.literal('payments'),
        simulated: z.literal(true),
        environment: z.literal('staging'),
        status: z.literal(expected),
      })
      .safeParse(response)
    if (!result.success) throw new BadGatewayException('O gateway não confirmou a simulação.')
    return status
  }

  private async request(path: string, body?: Record<string, unknown>): Promise<unknown> {
    if (!this.config) {
      throw new ServiceUnavailableException('Gateway de pagamento não configurado.')
    }

    const { GATEWAY_API_URL, GATEWAY_API_TOKEN } = this.config
    try {
      const response = await fetch(GATEWAY_API_URL + path, {
        method: body ? 'POST' : 'GET',
        headers: {
          Authorization: `Bearer ${GATEWAY_API_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: body ? JSON.stringify(body) : undefined,
        redirect: 'error',
        signal: AbortSignal.timeout(10000),
      })
      if (response.status === 401 || response.status === 403) {
        throw new BadGatewayException('Falha na autenticação com o gateway.')
      }
      if (!response.ok) throw new Error()
      return await response.json()
    } catch (error) {
      if (error instanceof BadGatewayException) throw error
      throw new ServiceUnavailableException('Gateway de pagamento indisponível.')
    }
  }
}
