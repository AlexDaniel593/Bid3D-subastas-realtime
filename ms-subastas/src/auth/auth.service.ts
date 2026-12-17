import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { isUUID } from 'class-validator';

export interface Usuario {
  id_usuario: string;
  username: string;
  roles: string[];
}
export function requireRole(user: Usuario, ...roles: string[]) {
  if (!user.roles.some((role) => roles.includes(role)))
    throw new ForbiddenException('Permiso insuficiente');
}
@Injectable()
export class AuthService {
  constructor(private readonly config: ConfigService) {}
  async autenticar(authorization?: string): Promise<Usuario> {
    if (!authorization || !/^Bearer \S+$/i.test(authorization))
      throw new UnauthorizedException('Falta token Bearer');
    let response: Response;
    try {
      response = await fetch(
        `${this.config.getOrThrow<string>('USUARIOS_SERVICE_URL').replace(/\/$/, '')}/auth/perfil`,
        {
          headers: { Authorization: authorization },
          signal: AbortSignal.timeout(5000),
        },
      );
    } catch {
      throw new ServiceUnavailableException('No se pudo validar la sesión con ms-usuarios');
    }
    if ([401, 403].includes(response.status))
      throw new UnauthorizedException('Token expirado o inválido');
    if (!response.ok) throw new ServiceUnavailableException('Error al validar sesión');
    let user: Usuario;
    try {
      user = (await response.json()) as Usuario;
    } catch {
      throw new ServiceUnavailableException('Respuesta inválida de ms-usuarios');
    }
    if (
      !isUUID(user?.id_usuario) ||
      typeof user.username !== 'string' ||
      !Array.isArray(user.roles) ||
      !user.roles.length ||
      user.roles.some((r) => typeof r !== 'string')
    )
      throw new UnauthorizedException('Usuario inactivo o sin roles');
    return user;
  }
}
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}
  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest();
    req.user = await this.auth.autenticar(req.headers.authorization);
    return true;
  }
}
