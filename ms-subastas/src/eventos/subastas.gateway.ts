import { BadRequestException, HttpException, Injectable, OnModuleDestroy } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { AuthService, Usuario } from '../auth/auth.service';
import { SubastasService } from '../subastas/subastas.service';
import { PujaWsDto, SalaDto } from '../subastas/dto';

function parse<T extends object>(type: new () => T, data: unknown): T {
  if (!data || typeof data !== 'object' || Array.isArray(data))
    throw new BadRequestException('Mensaje inválido');
  const dto = plainToInstance(type, data);
  if (validateSync(dto, { whitelist: true, forbidNonWhitelisted: true }).length)
    throw new BadRequestException('Datos de evento inválidos');
  return dto;
}
@Injectable()
@WebSocketGateway({
  namespace: '/subastas',
  cors: {
    origin: (origin, callback) => {
      const allowed = (process.env.CORS_ORIGINS ?? 'http://localhost:5173')
        .split(',')
        .map((s) => s.trim());
      callback(null, !origin || allowed.includes(origin));
    },
  },
  maxHttpBufferSize: 16384,
})
export class SubastasGateway implements OnGatewayConnection, OnModuleDestroy {
  @WebSocketServer() server: Server;
  private timers = new Map<string, ReturnType<typeof setTimeout>>();
  constructor(
    private readonly auth: AuthService,
    private readonly service: SubastasService,
  ) {}
  async handleConnection(client: Socket) {
    try {
      const user = await this.usuario(client);
      if (!client.connected) return;
      client.data.user = user;
      await client.join(`usuario:${user.id_usuario}`);
      // Revalidación periódica detecta suspensión y revocación sin confiar en roles del handshake.
      const revalidate = async () => {
        try {
          await this.usuario(client);
          if (client.connected) this.timers.set(client.id, setTimeout(revalidate, 30000));
        } catch {
          client.disconnect(true);
        }
      };
      this.timers.set(client.id, setTimeout(revalidate, 30000));
      client.on('disconnect', () => {
        clearTimeout(this.timers.get(client.id));
        this.timers.delete(client.id);
      });
      client.emit('sesion.lista', { id_usuario: user.id_usuario });
    } catch {
      client.emit('sesion.error', { statusCode: 401, message: 'Sesión inválida' });
      client.disconnect(true);
    }
  }
  private usuario(client: Socket): Promise<Usuario> {
    const token = client.handshake.auth?.token;
    return this.auth.autenticar(
      typeof token === 'string' ? `Bearer ${token}` : client.handshake.headers.authorization,
    );
  }
  private async responder(work: () => Promise<unknown>) {
    try {
      return { ok: true, datos: await work() };
    } catch (error) {
      return {
        ok: false,
        statusCode: error instanceof HttpException ? error.getStatus() : 500,
        message:
          error instanceof HttpException ? error.message : 'Error interno al procesar evento',
      };
    }
  }
  @SubscribeMessage('subasta.unirse')
  unirse(@ConnectedSocket() client: Socket, @MessageBody() data: unknown) {
    return this.responder(async () => {
      await this.usuario(client);
      const dto = parse(SalaDto, data);
      const subasta = await this.service.detalle(dto.id_subasta);
      await client.join(`subasta:${dto.id_subasta}`);
      // Segunda lectura tras unirse evita perder una actualización entre snapshot y suscripción.
      return this.service.detalle(subasta.id_subasta);
    });
  }
  @SubscribeMessage('subasta.salir')
  salir(@ConnectedSocket() client: Socket, @MessageBody() data: unknown) {
    return this.responder(async () => {
      const dto = parse(SalaDto, data);
      await client.leave(`subasta:${dto.id_subasta}`);
      return { salio: true };
    });
  }
  @SubscribeMessage('oferta.crear')
  pujar(@ConnectedSocket() client: Socket, @MessageBody() data: unknown) {
    const usuario = this.usuario(client);
    void usuario.catch(() => undefined);
    return this.responder(() =>
      this.service.ingresar(async (timestamp) => {
        const dto = parse(PujaWsDto, data);
        return this.service.pujar(
          await usuario,
          dto.id_subasta,
          { monto: dto.monto, id_solicitud: dto.id_solicitud },
          timestamp,
        );
      }),
    );
  }
  publicar(tipo: string, id: string, datos: object, user?: string) {
    if (!this.server) throw new Error('Socket.IO aún no disponible');
    this.server.to(user ? `usuario:${user}` : `subasta:${id}`).emit(tipo, datos);
  }
  onModuleDestroy() {
    for (const timer of this.timers.values()) clearTimeout(timer);
  }
}
