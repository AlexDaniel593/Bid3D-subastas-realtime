import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DatabaseService, Sql } from '../database/database.service';
import { Usuario, requireRole } from '../auth/auth.service';
import { CatalogoService } from './catalogo.service';
import { CrearSubastaDto, OfertaDto } from './dto';
import { cents, decimal, storedCents } from './money';
import { asegurarSaldo, auditar } from '../saldos/saldos.service';
import { generarActa } from '../actas/pdf';

export async function evento(
  sql: Sql,
  tipo: string,
  id: string,
  datos: object,
  user: string | null = null,
) {
  await sql.query(
    'INSERT INTO evento_salida(tipo,id_subasta,id_usuario,datos) VALUES($1,$2,$3,$4)',
    [tipo, id, user, JSON.stringify(datos)],
  );
}
@Injectable()
export class SubastasService {
  // Cola central de ingreso: ordena antes de la consulta remota de autenticación.
  private tail: Promise<unknown> = Promise.resolve();
  private pending = 0;
  constructor(
    private readonly db: DatabaseService,
    private readonly catalogo: CatalogoService,
  ) {}
  ingresar<T>(work: (timestamp: number) => Promise<T>): Promise<T> {
    if (this.pending >= 1000)
      return Promise.reject(
        new ConflictException('Motor ocupado; reintentar con el mismo id_solicitud'),
      );
    const timestamp = Date.now();
    this.pending++;
    const result = this.tail.then(() => work(timestamp));
    this.tail = result
      .catch(() => undefined)
      .finally(() => {
        this.pending--;
      });
    return result;
  }
  async crear(user: Usuario, dto: CrearSubastaDto) {
    requireRole(user, 'PROVEEDOR', 'ADMINISTRADOR');
    cents(dto.precio_base);
    cents(dto.incremento_minimo);
    const inicio = new Date(dto.fecha_inicio),
      fin = new Date(dto.fecha_fin_programada);
    if (
      !Number.isFinite(+inicio) ||
      !Number.isFinite(+fin) ||
      +inicio < Date.now() ||
      +fin <= +inicio
    )
      throw new BadRequestException('Se requieren fechas futuras y cierre posterior al inicio');
    const bien = await this.catalogo.aprobado(dto.id_bien);
    if (bien.id_usuario !== user.id_usuario && !user.roles.includes('ADMINISTRADOR'))
      throw new ForbiddenException('El bien pertenece a otro proveedor');
    try {
      return await this.db.transaction(async (sql) => {
        const sub = (
          await sql.query(
            `INSERT INTO subasta(id_bien,id_proveedor,nombre_articulo,precio_base,incremento_minimo,fecha_inicio,fecha_fin_programada)
          VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
            [
              dto.id_bien,
              bien.id_usuario,
              bien.nombre_articulo,
              dto.precio_base,
              dto.incremento_minimo,
              inicio,
              fin,
            ],
          )
        ).rows[0];
        await auditar(
          sql,
          user.id_usuario,
          'PROGRAMACION',
          null,
          sub.id_subasta,
          null,
          'Bien aprobado consultado en ms-catalogo',
        );
        await evento(sql, 'subasta.programada', sub.id_subasta, sub);
        return sub;
      });
    } catch (error) {
      if ((error as { code?: string }).code === '23505')
        throw new ConflictException('El bien ya tiene una subasta vigente');
      throw error;
    }
  }
  async listar(offset = 0) {
    return (
      await this.db.query(
        `SELECT s.*,o.monto_ofrecido AS monto_lider,
      floor(extract(epoch from clock_timestamp())*1000)::bigint AS server_timestamp_ms
      FROM subasta s LEFT JOIN oferta o ON o.id_oferta=s.id_oferta_lider
      ORDER BY s.fecha_creacion DESC LIMIT 100 OFFSET $1`,
        [offset],
      )
    ).rows;
  }
  async detalle(id: string) {
    const row = (
      await this.db.query(
        `SELECT s.*,o.monto_ofrecido AS monto_lider,
      floor(extract(epoch from clock_timestamp())*1000)::bigint AS server_timestamp_ms
      FROM subasta s LEFT JOIN oferta o ON o.id_oferta=s.id_oferta_lider WHERE s.id_subasta=$1`,
        [id],
      )
    ).rows[0];
    if (!row) throw new NotFoundException('Subasta no encontrada');
    return row;
  }
  async ofertas(id: string, offset = 0) {
    await this.detalle(id);
    return (
      await this.db.query(
        `SELECT * FROM oferta_estado WHERE id_subasta=$1
      ORDER BY server_timestamp_ms,secuencia LIMIT 100 OFFSET $2`,
        [id, offset],
      )
    ).rows;
  }
  async pujar(user: Usuario, id: string, dto: OfertaDto, timestamp: number) {
    requireRole(user, 'COMPRADOR');
    const monto = cents(dto.monto);
    return this.db.transaction(async (sql) => {
      const s = (await sql.query('SELECT * FROM subasta WHERE id_subasta=$1 FOR UPDATE', [id]))
        .rows[0];
      if (!s) throw new NotFoundException('Subasta no encontrada');
      if (s.id_proveedor === user.id_usuario)
        throw new ForbiddenException('No puede pujar en su propia subasta');
      // Orden fijo de cuentas, también entre subastas, evita deadlocks financieros.
      const lider = s.id_oferta_lider
        ? (await sql.query('SELECT * FROM oferta WHERE id_oferta=$1', [s.id_oferta_lider])).rows[0]
        : null;
      const users = [...new Set([user.id_usuario, ...(lider ? [lider.id_usuario] : [])])].sort();
      for (const uid of users) await asegurarSaldo(sql, uid);
      await sql.query(
        'SELECT * FROM saldo WHERE id_usuario=ANY($1::uuid[]) ORDER BY id_usuario FOR UPDATE',
        [users],
      );
      const previous = (
        await sql.query('SELECT * FROM oferta WHERE id_usuario=$1 AND id_solicitud=$2', [
          user.id_usuario,
          dto.id_solicitud,
        ])
      ).rows[0];
      if (previous) {
        if (previous.id_subasta !== id || cents(previous.monto_ofrecido) !== monto)
          throw new ConflictException('id_solicitud ya utilizado');
        return { oferta: previous, subasta: s, repetida: true };
      }
      const now = new Date(
        (await sql.query('SELECT clock_timestamp() AS ahora')).rows[0].ahora,
      ).getTime();
      if (
        !['PROGRAMADA', 'ACTIVA'].includes(s.estado_subasta) ||
        now < +new Date(s.fecha_inicio) ||
        now >= +new Date(s.fecha_fin_programada)
      )
        throw new ConflictException('La subasta no está activa o ya venció');
      const minimo = lider
        ? cents(lider.monto_ofrecido) + cents(s.incremento_minimo)
        : cents(s.precio_base);
      if (monto < minimo)
        throw new BadRequestException(
          `Oferta mínima: ${decimal(minimo)}. En empate prevalece la primera recibida`,
        );
      // RN-01 exige el monto completo disponible, incluso si el postor vuelve a liderar.
      const cuenta = (await sql.query('SELECT * FROM saldo WHERE id_usuario=$1', [user.id_usuario]))
        .rows[0];
      if (storedCents(cuenta.monto_disponible) < monto)
        throw new BadRequestException('Saldo disponible insuficiente');
      const offer = (
        await sql.query(
          `INSERT INTO oferta(id_subasta,id_usuario,monto_ofrecido,server_timestamp_ms,id_solicitud)
        VALUES($1,$2,$3,$4,$5) RETURNING *`,
          [id, user.id_usuario, dto.monto, timestamp, dto.id_solicitud],
        )
      ).rows[0];
      if (lider) {
        await sql.query(
          `UPDATE saldo SET monto_disponible=monto_disponible+$2::numeric,monto_retenido=monto_retenido-$2::numeric
          WHERE id_usuario=$1`,
          [lider.id_usuario, lider.monto_ofrecido],
        );
        await auditar(
          sql,
          lider.id_usuario,
          'LIBERACION',
          lider.monto_ofrecido,
          id,
          lider.id_oferta,
        );
        if (lider.id_usuario !== user.id_usuario)
          await evento(
            sql,
            'oferta.superada',
            id,
            { id_oferta: lider.id_oferta, nueva_oferta: offer.id_oferta },
            lider.id_usuario,
          );
      }
      await sql.query(
        `UPDATE saldo SET monto_disponible=monto_disponible-$2::numeric,monto_retenido=monto_retenido+$2::numeric
        WHERE id_usuario=$1`,
        [user.id_usuario, dto.monto],
      );
      await auditar(sql, user.id_usuario, 'RETENCION', dto.monto, id, offer.id_oferta);
      const extension = +new Date(s.fecha_fin_programada) - now <= 60000;
      const updated = (
        await sql.query(
          `UPDATE subasta SET id_oferta_lider=$2,estado_subasta='ACTIVA',
        fecha_fin_programada=fecha_fin_programada+($3::integer*interval '1 millisecond') WHERE id_subasta=$1 RETURNING *`,
          [id, offer.id_oferta, extension ? 120000 : 0],
        )
      ).rows[0];
      await evento(sql, 'oferta.nueva', id, {
        oferta: offer,
        fecha_fin_programada: updated.fecha_fin_programada,
        extension,
        server_timestamp_ms: timestamp,
      });
      if (extension)
        await auditar(
          sql,
          user.id_usuario,
          'EXTENSION',
          null,
          id,
          offer.id_oferta,
          'Anti-sniping: +120 segundos',
        );
      return { oferta: offer, subasta: updated, repetida: false };
    });
  }
  async avanzar(id: string) {
    return this.db.transaction(async (sql) => {
      const s = (await sql.query('SELECT * FROM subasta WHERE id_subasta=$1 FOR UPDATE', [id]))
        .rows[0];
      if (!s || !['PROGRAMADA', 'ACTIVA'].includes(s.estado_subasta)) return;
      const now = new Date((await sql.query('SELECT clock_timestamp() AS ahora')).rows[0].ahora);
      if (+now < +new Date(s.fecha_inicio)) return;
      if (+now < +new Date(s.fecha_fin_programada)) {
        if (s.estado_subasta === 'PROGRAMADA') {
          await sql.query("UPDATE subasta SET estado_subasta='ACTIVA' WHERE id_subasta=$1", [id]);
          await evento(sql, 'subasta.iniciada', id, {
            id_subasta: id,
            fecha_fin_programada: s.fecha_fin_programada,
          });
        }
        return;
      }
      const lider = s.id_oferta_lider
        ? (await sql.query('SELECT * FROM oferta WHERE id_oferta=$1', [s.id_oferta_lider])).rows[0]
        : null;
      if (lider) {
        await sql.query('SELECT 1 FROM saldo WHERE id_usuario=$1 FOR UPDATE', [lider.id_usuario]);
        await sql.query(
          'UPDATE saldo SET monto_retenido=monto_retenido-$2::numeric WHERE id_usuario=$1',
          [lider.id_usuario, lider.monto_ofrecido],
        );
        await auditar(sql, lider.id_usuario, 'DEBITO', lider.monto_ofrecido, id, lider.id_oferta);
      }
      const acta = {
        id_acta: randomUUID(),
        id_subasta: id,
        nombre_articulo: s.nombre_articulo,
        id_proveedor: s.id_proveedor,
        id_usuario: lider?.id_usuario ?? null,
        monto_final: lider?.monto_ofrecido ?? null,
        resultado: lider ? 'ADJUDICADA' : 'DESIERTA',
        fecha_emision: now,
      };
      const document = await generarActa(acta);
      await sql.query(
        `INSERT INTO acta_adjudicacion(id_acta,id_subasta,id_usuario,monto_final,resultado,fecha_emision,huella_sha256,pdf)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8)`,
        [
          acta.id_acta,
          id,
          acta.id_usuario,
          acta.monto_final,
          acta.resultado,
          now,
          document.huella_sha256,
          document.pdf,
        ],
      );
      await sql.query('UPDATE subasta SET estado_subasta=$2 WHERE id_subasta=$1', [
        id,
        lider ? 'CERRADA' : 'DESIERTA',
      ]);
      await auditar(
        sql,
        s.id_proveedor,
        'CIERRE',
        acta.monto_final,
        id,
        lider?.id_oferta ?? null,
        acta.resultado,
      );
      await evento(sql, 'subasta.cerrada', id, {
        ...acta,
        huella_sha256: document.huella_sha256,
        id_bien: s.id_bien,
      });
      return acta;
    });
  }
}
