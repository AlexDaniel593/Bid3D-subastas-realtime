import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  app.enableShutdownHooks();
  app.enableCors({
    origin: config.get<string>('CORS_ORIGINS', 'http://localhost:5173').split(','),
  });
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
  const swagger = new DocumentBuilder()
    .setTitle('Bid 3D - MS Subastas')
    .setDescription('Pujas, saldo simulado, cierre, actas y auditoría')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, swagger));
  await app.listen(Number(config.get('PORT', 3001)), '0.0.0.0');
}
bootstrap().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
