import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, Worker } from 'bullmq';
import { DatabaseService } from '../database/database.service';
import { SubastasService } from '../subastas/subastas.service';
import { SubastasGateway } from './subastas.gateway';

@Injectable()
export class EventosService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EventosService.name);
  private queue: Queue;
  private worker: Worker;
  private interval: ReturnType<typeof setInterval>;
  private running: Promise<void> | undefined;
  private eventInterval: ReturnType<typeof setInterval>;
  private eventRunning: Promise<void> | undefined;
  constructor(
    private readonly config: ConfigService,
    private readonly db: DatabaseService,
    private readonly subastas: SubastasService,
    private readonly gateway: SubastasGateway,
  ) {}
  async onModuleInit() {
    const url = new URL(this.config.getOrThrow<string>('REDIS_URL'));
    const connection = {
      host: url.hostname,
      port: Number(url.port || 6379),
      username: url.username ? decodeURIComponent(url.username) : undefined,
      password: url.password ? decodeURIComponent(url.password) : undefined,
      db: Number(url.pathname.slice(1) || 0),
      ...(url.protocol === 'rediss:' ? { tls: {} } : {}),
    };
    this.queue = new Queue('subastas-reloj', { connection });
    this.worker = new Worker(
      'subastas-reloj',
      async (job) => {
        await this.subastas.avanzar(job.data.id);
      },
      { connection, concurrency: 5 },
    );
    this.queue.on('error', (e) => this.logger.error(e.message));
    this.worker.on('error', (e) => this.logger.error(e.message));
    this.worker.on('failed', (job, e) => this.logger.error(`Cierre ${job?.id}: ${e.message}`));
    // Recuperación durable: reconstituye tareas desde PostgreSQL tras reinicio o caída de Redis.
    this.interval = setInterval(
      () => {
        void this.tick();
      },
      Number(this.config.get('EVENT_POLL_MS', 1000)),
    );
    this.eventInterval = setInterval(
      () => {
        if (!this.eventRunning)
          this.eventRunning = this.publicarPendientes()
            .catch((e) => this.logger.error(String(e)))
            .finally(() => {
              this.eventRunning = undefined;
            });
      },
      Number(this.config.get('OUTBOX_POLL_MS', 50)),
    );
    void this.tick();
  }
  private tick(): Promise<void> {
    if (this.running) return this.running;
    this.running = this.procesar()
      .catch((e) => this.logger.error(String(e)))
      .finally(() => {
        this.running = undefined;
      });
    return this.running;
  }
  private async procesar() {
    const rows = (
      await this.db
        .query(`SELECT id_subasta,estado_subasta,fecha_inicio,fecha_fin_programada FROM subasta
      WHERE estado_subasta IN ('PROGRAMADA','ACTIVA')
      ORDER BY CASE WHEN estado_subasta='PROGRAMADA' THEN fecha_inicio ELSE fecha_fin_programada END LIMIT 1000`)
    ).rows;
    for (const s of rows) {
      const due = s.estado_subasta === 'PROGRAMADA' ? s.fecha_inicio : s.fecha_fin_programada;
      const at = +new Date(due);
      await this.queue.add(
        'avanzar',
        { id: s.id_subasta },
        {
          jobId: `${s.id_subasta}-${at}`,
          delay: Math.max(0, at - Date.now()),
          attempts: 5,
          backoff: { type: 'exponential', delay: 1000 },
          removeOnComplete: true,
          removeOnFail: 100,
        },
      );
    }
  }
  private async publicarPendientes() {
    // SKIP LOCKED permite workers concurrentes; entrega al menos una vez.
    await this.db.transaction(async (sql) => {
      const events = (
        await sql.query(
          'SELECT * FROM evento_salida WHERE fecha_publicacion IS NULL ORDER BY id_evento LIMIT 100 FOR UPDATE SKIP LOCKED',
        )
      ).rows;
      for (const e of events) {
        const users = new Set<string>();
        if (e.id_usuario) users.add(e.id_usuario);
        if (e.tipo === 'subasta.cerrada') {
          const participants = (
            await sql.query(
              `SELECT id_usuario FROM oferta WHERE id_subasta=$1
            UNION SELECT id_proveedor AS id_usuario FROM subasta WHERE id_subasta=$1`,
              [e.id_subasta],
            )
          ).rows;
          participants.forEach((p) => users.add(p.id_usuario));
          if (e.datos.resultado === 'DESIERTA')
            await sql.query(
              `INSERT INTO integracion_pendiente(id_evento,destino,operacion,datos)
            VALUES($1,'ms-catalogo','DEVOLVER_BORRADOR',$2) ON CONFLICT DO NOTHING`,
              [e.id_evento, JSON.stringify({ id_bien: e.datos.id_bien, id_subasta: e.id_subasta })],
            );
        }
        for (const uid of users) {
          await sql.query(
            `INSERT INTO notificacion(id_evento,id_usuario,tipo,datos) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING`,
            [e.id_evento, uid, e.tipo, JSON.stringify(e.datos)],
          );
          await sql.query(
            `INSERT INTO integracion_pendiente(id_evento,destino,operacion,datos,id_usuario)
            VALUES($1,'SMTP','NOTIFICAR_PARTICIPANTE',$2,$3) ON CONFLICT DO NOTHING`,
            [e.id_evento, JSON.stringify({ id_usuario: uid, tipo: e.tipo, datos: e.datos }), uid],
          );
          this.gateway.publicar(
            'notificacion',
            e.id_subasta,
            { id_evento: e.id_evento, tipo: e.tipo, ...e.datos },
            uid,
          );
        }
        this.gateway.publicar(
          e.tipo,
          e.id_subasta,
          { ...e.datos, id_evento: e.id_evento },
          e.id_usuario ?? undefined,
        );
        await sql.query(
          'UPDATE evento_salida SET fecha_publicacion=clock_timestamp(),intentos=intentos+1 WHERE id_evento=$1',
          [e.id_evento],
        );
      }
    });
  }
  async ping() {
    return this.queue.getJobCounts('active', 'waiting', 'delayed');
  }
  async onModuleDestroy() {
    clearInterval(this.interval);
    clearInterval(this.eventInterval);
    await this.running;
    await this.eventRunning;
    await this.worker?.close();
    await this.queue?.close();
  }
}
