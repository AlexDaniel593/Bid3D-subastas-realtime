import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProduces, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { AuthGuard, AuthService, Usuario, requireRole } from '../auth/auth.service';
import { DatabaseService } from '../database/database.service';
import { SubastasService } from './subastas.service';
import { CrearSubastaDto, FiltrosDto, OfertaDto, RecargaDto } from './dto';
import { SaldosService } from '../saldos/saldos.service';
import { ActasService } from '../actas/actas.service';

interface RequestUser {
  user: Usuario;
  headers: { authorization?: string };
}
@ApiTags('Subastas')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('subastas')
export class SubastasController {
  constructor(private readonly service: SubastasService) {}
  @Post()
  @ApiOperation({ summary: 'Programar una subasta de un bien aprobado' })
  crear(@Req() req: RequestUser, @Body() dto: CrearSubastaDto) {
    return this.service.crear(req.user, dto);
  }
  @Get() listar(@Query() filters: FiltrosDto) {
    return this.service.listar(Number(filters.offset ?? 0));
  }
  @Get(':id') detalle(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.detalle(id);
  }
  @Get(':id/ofertas') ofertas(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() filters: FiltrosDto,
  ) {
    return this.service.ofertas(id, Number(filters.offset ?? 0));
  }
}
// El ingreso se ordena antes de esperar ms-usuarios; no acepta identidad del cliente.
@ApiTags('Pujas')
@ApiBearerAuth()
@Controller('subastas')
export class OfertasController {
  constructor(
    private readonly service: SubastasService,
    private readonly auth: AuthService,
  ) {}
  @Post(':id/ofertas')
  @ApiOperation({ summary: 'Pujar por REST (mismo motor que Socket.IO)' })
  pujar(@Req() req: RequestUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: OfertaDto) {
    const usuario = this.auth.autenticar(req.headers.authorization);
    // Adjunta observador inmediato para evitar rechazos sin manejar mientras espera la cola.
    void usuario.catch(() => undefined);
    return this.service.ingresar(async (timestamp) =>
      this.service.pujar(await usuario, id, dto, timestamp),
    );
  }
}
@ApiTags('Saldos')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('saldos')
export class SaldosController {
  constructor(private readonly service: SaldosService) {}
  @Get('mi-saldo') saldo(@Req() req: RequestUser) {
    return this.service.obtener(req.user);
  }
  @Post('recargas') recarga(@Req() req: RequestUser, @Body() dto: RecargaDto) {
    return this.service.recargar(req.user, dto);
  }
}
@ApiTags('Actas')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('actas')
export class ActasController {
  constructor(private readonly service: ActasService) {}
  @Get() listar(@Req() req: RequestUser, @Query() filters: FiltrosDto) {
    return this.service.listar(req.user, Number(filters.offset ?? 0));
  }
  @Get(':id/pdf')
  @ApiProduces('application/pdf')
  async pdf(@Req() req: RequestUser, @Param('id', ParseUUIDPipe) id: string, @Res() res: Response) {
    const a = await this.service.descargar(req.user, id);
    res
      .set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="acta-${id}.pdf"`,
        'X-SHA256': a.huella_sha256,
        'Cache-Control': 'private, no-store',
      })
      .send(a.pdf);
  }
}
@ApiTags('Auditoría y notificaciones')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller()
export class ConsultasController {
  constructor(private readonly db: DatabaseService) {}
  @Get('notificaciones') notificaciones(@Req() req: RequestUser, @Query() f: FiltrosDto) {
    return this.db
      .query(
        'SELECT * FROM notificacion WHERE id_usuario=$1 ORDER BY id_notificacion DESC LIMIT 100 OFFSET $2',
        [req.user.id_usuario, Number(f.offset ?? 0)],
      )
      .then((r) => r.rows);
  }
  @Get('admin/auditoria')
  @ApiOperation({ summary: 'Historial append-only; exportable como JSON, paginado de 100 en 100' })
  auditoria(@Req() req: RequestUser, @Query() f: FiltrosDto) {
    requireRole(req.user, 'ADMINISTRADOR');
    return this.db
      .query(
        `SELECT a.*,o.server_timestamp_ms,o.secuencia FROM auditoria_transaccion a LEFT JOIN oferta o USING(id_oferta)
      WHERE ($1::uuid IS NULL OR a.id_subasta=$1) AND ($2::uuid IS NULL OR a.id_usuario=$2)
      AND ($3::timestamptz IS NULL OR a.fecha_registro >= $3) AND ($4::timestamptz IS NULL OR a.fecha_registro <= $4)
      ORDER BY a.fecha_registro,a.id_auditoria LIMIT 100 OFFSET $5`,
        [
          f.id_subasta ?? null,
          f.id_usuario ?? null,
          f.desde ?? null,
          f.hasta ?? null,
          Number(f.offset ?? 0),
        ],
      )
      .then((r) => r.rows);
  }
  @Get('admin/integraciones-pendientes') pendientes(
    @Req() req: RequestUser,
    @Query() f: FiltrosDto,
  ) {
    requireRole(req.user, 'ADMINISTRADOR');
    return this.db
      .query('SELECT * FROM integracion_pendiente ORDER BY id_evento LIMIT 100 OFFSET $1', [
        Number(f.offset ?? 0),
      ])
      .then((r) => r.rows);
  }
}
