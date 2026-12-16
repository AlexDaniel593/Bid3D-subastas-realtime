import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

interface RequestConUsuario {
  user?: {
    roles?: string[];
  };
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const permitidos = this.reflector.getAllAndOverride<string[]>('roles', [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!permitidos?.length) return true;

    const request = context.switchToHttp().getRequest<RequestConUsuario>();
    const usuario = request.user;

    if (permitidos.some((rol) => usuario?.roles?.includes(rol))) return true;
    throw new ForbiddenException('Permiso insuficiente');
  }
}