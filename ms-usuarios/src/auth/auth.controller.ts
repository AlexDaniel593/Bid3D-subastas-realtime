import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { RegistroDto } from './dto/registro.dto';
import { VerificarDto } from './dto/verificar.dto';
import { LoginDto } from './dto/login.dto';
import { ReenviarDto } from './dto/reenviar.dto';
import { Roles } from './roles.decorator';
import { RolesGuard } from './roles.guard';

@ApiTags('Autenticación')
@Controller('auth')
export class AuthController {
  constructor(private readonly service: AuthService) {}

  @Post('registro')
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @ApiOperation({ summary: 'Registrar un nuevo usuario' })
  @ApiCreatedResponse({
    description: 'Cuenta creada y código de verificación enviado',
    schema: {
      example: {
        id_usuario: '550e8400-e29b-41d4-a716-446655440000',
        verificado: false,
        correo_enviado: true,
        mensaje: 'Cuenta creada. Revisar Mailpit para obtener el código.',
      },
    },
  })
  @ApiTooManyRequestsResponse({ description: 'Demasiados intentos de registro' })
  registro(@Body() dto: RegistroDto) {
    return this.service.registrar(dto);
  }

  @Post('verificar')
  @Throttle({ default: { limit: 8, ttl: 60_000 } })
  @ApiOperation({ summary: 'Verificar el correo con el código OTP' })
  @ApiOkResponse({
    description: 'Correo verificado correctamente',
    schema: { example: { mensaje: 'Correo verificado; ya puede iniciar sesión' } },
  })
  @ApiTooManyRequestsResponse({ description: 'Demasiados intentos de verificación' })
  verificar(@Body() dto: VerificarDto) {
    return this.service.verificar(dto);
  }

  @Post('reenviar')
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @ApiOperation({ summary: 'Reenviar el código de verificación' })
  @ApiOkResponse({
    description: 'Solicitud de reenvío procesada',
    schema: {
      example: {
        mensaje: 'Si la cuenta está pendiente, se procesará el reenvío.',
      },
    },
  })
  @ApiTooManyRequestsResponse({ description: 'Demasiados intentos de reenvío' })
  reenviar(@Body() dto: ReenviarDto) {
    return this.service.reenviar(dto.username);
  }

  @Post('login')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Iniciar sesión y obtener un token JWT' })
  @ApiOkResponse({
    description: 'Token de acceso emitido',
    schema: {
      example: {
        access_token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        token_type: 'Bearer',
        expires_in: '30m',
      },
    },
  })
  @ApiUnauthorizedResponse({ description: 'Credenciales inválidas o correo no verificado' })
  @ApiTooManyRequestsResponse({ description: 'Demasiados intentos de inicio de sesión' })
  login(@Body() dto: LoginDto) {
    return this.service.login(dto);
  }

  @Get('perfil')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Obtener el perfil del usuario autenticado' })
  @ApiOkResponse({
    description: 'Datos del usuario y sus roles vigentes',
    schema: {
      example: {
        id_usuario: '550e8400-e29b-41d4-a716-446655440000',
        username: 'dguaman',
        roles: ['PROVEEDOR'],
      },
    },
  })
  @ApiUnauthorizedResponse({ description: 'Token inválido, expirado o usuario inactivo' })
  perfil(@Req() req: { user: unknown }) {
    return req.user;
  }

  @Get('admin/usuarios')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('ADMINISTRADOR')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Listar usuarios registrados (solo administradores)' })
  @ApiOkResponse({
    description: 'Listado de usuarios sin datos sensibles',
    schema: {
      example: [
        {
          id_usuario: '550e8400-e29b-41d4-a716-446655440000',
          username: 'dguaman',
          correo_verificado: true,
          nombres: 'Daniel',
          apellidos: 'Guaman',
        },
      ],
    },
  })
  @ApiUnauthorizedResponse({ description: 'Token inválido o expirado' })
  usuarios() {
    return this.service.listarUsuarios();
  }
}
