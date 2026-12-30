import { BadGatewayException, Injectable, ServiceUnavailableException } from '@nestjs/common'
import { readGatewayEnvironment } from '../config/environment'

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
