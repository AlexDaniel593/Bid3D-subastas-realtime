import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { isUUID } from 'class-validator';

@Injectable()
export class CatalogoService {
  constructor(private readonly config: ConfigService) {}
  async aprobado(
    id: string,
  ): Promise<{ id_bien: string; id_usuario: string; nombre_articulo: string }> {
    let res: Response;
    try {
      res = await fetch(
        `${this.config.getOrThrow<string>('CATALOGO_SERVICE_URL').replace(/\/$/, '')}/bienes/${id}`,
        { signal: AbortSignal.timeout(5000) },
      );
    } catch {
      throw new ServiceUnavailableException('ms-catalogo no disponible');
    }
    if (res.status === 404) throw new NotFoundException('Bien no encontrado');
    if (!res.ok) throw new ServiceUnavailableException('No se pudo consultar el bien');
    let bien: any;
    try {
      bien = await res.json();
    } catch {
      throw new ServiceUnavailableException('Respuesta inválida de catálogo');
    }
    if (bien.id_bien !== id || !isUUID(bien.id_usuario) || typeof bien.nombre_articulo !== 'string')
      throw new ServiceUnavailableException('Contrato de catálogo inválido');
    if (bien.estado_aprobacion !== 'APROBADO')
      throw new BadRequestException('El modelo 3D debe estar aprobado');
    return bien;
  }
}
