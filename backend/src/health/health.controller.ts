import { Controller, Get, Inject, ServiceUnavailableException } from '@nestjs/common'
import { PrismaService } from '../database/prisma.service'

@Controller('health')
export class HealthController {
  constructor(@Inject(PrismaService) private readonly database: Pick<PrismaService, 'ping'>) {}

  @Get()
  async check() {
    try {
      await this.database.ping()
      return { status: 'ok' }
    } catch {
      throw new ServiceUnavailableException('Banco de dados indisponível.')
    }
  }
}
