import { Injectable, OnModuleDestroy } from '@nestjs/common'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../generated/prisma/client'
import { readEnvironment } from '../config/environment'

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor() {
    const { DATABASE_URL } = readEnvironment(process.env)
    const adapter = new PrismaPg({ connectionString: DATABASE_URL, connectionTimeoutMillis: 3000 })
    super({ adapter })
  }

  async ping() {
    await this.$queryRaw`SELECT 1`
  }

  async onModuleDestroy() {
    await this.$disconnect()
  }
}
