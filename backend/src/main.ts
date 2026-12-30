import 'reflect-metadata'
import 'dotenv/config'
import { ValidationPipe } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import { AppModule } from './app.module'
import { readEnvironment } from './config/environment'

async function bootstrap() {
  const { PORT, FRONTEND_URL } = readEnvironment(process.env)
  const app = await NestFactory.create(AppModule)
  app.enableShutdownHooks()
  app.enableCors({ origin: FRONTEND_URL })
  app.setGlobalPrefix('api')
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  )

  const config = new DocumentBuilder()
    .setTitle('Golden Photography')
    .setDescription('API da loja de fotografias autorais.')
    .setVersion('1.0')
    .addBearerAuth({
      type: 'http',
      scheme: 'bearer',
      description: 'Use o accessToken retornado por POST /api/orders.',
    })
    .build()
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config))

  await app.listen(PORT)
}

void bootstrap()
