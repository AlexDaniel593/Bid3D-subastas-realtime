import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule, ObserveInstrument } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Bid 3D - Microservicio de Usuarios')
    .setDescription(
      'API REST para autenticación, verificación de correo, personas, roles, usuarios y asignación de roles.',
    )
    .setVersion('1.0.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Token JWT obtenido en POST /auth/login',
      },
      'bearer',
    )
    .addTag('Sistema', 'Estado del microservicio')
    .addTag('Autenticación', 'Registro, verificación, login y perfil')
    .addTag('Personas', 'Gestión de personas')
    .addTag('Roles', 'Gestión de roles')
    .addTag('Usuarios', 'Gestión de usuarios')
    .addTag('Usuario-Rol', 'Asignación de roles a usuarios')
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });

  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
