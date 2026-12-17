import { ConflictException, Injectable } from '@nestjs/common';
import { DatabaseService, Sql } from '../database/database.service';
import { Usuario, requireRole } from '../auth/auth.service';
import { RecargaDto } from '../subastas/dto';
import { cents } from '../subastas/money';

export async function asegurarSaldo(sql: Sql, id: string) {
  await sql.query('INSERT INTO saldo(id_usuario) VALUES($1) ON CONFLICT(id_usuario) DO NOTHING', [
    id,
  ]);
}
export async function auditar(
  sql: Sql,
  user: string,
  tipo: string,
  monto: string | null,
  subasta: string | null = null,
  oferta: string | null = null,
  detalle: string | null = null,
  solicitud: string | null = null,
) {
  const { rows } = await sql.query(
    `INSERT INTO auditoria_transaccion
    (id_usuario,tipo_movimiento,monto,id_subasta,id_oferta,detalle,id_solicitud)
    VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
    [user, tipo, monto, subasta, oferta, detalle, solicitud],
  );
  return rows[0];
}
@Injectable()
export class SaldosService {
  constructor(private readonly db: DatabaseService) {}
  async obtener(user: Usuario) {
    requireRole(user, 'COMPRADOR', 'ADMINISTRADOR');
    await asegurarSaldo(this.db, user.id_usuario);
    return (await this.db.query('SELECT * FROM saldo WHERE id_usuario=$1', [user.id_usuario]))
      .rows[0];
  }
  async recargar(user: Usuario, dto: RecargaDto) {
    requireRole(user, 'COMPRADOR');
    cents(dto.monto);
    return this.db.transaction(async (sql) => {
      await asegurarSaldo(sql, user.id_usuario);
      await sql.query('SELECT 1 FROM saldo WHERE id_usuario=$1 FOR UPDATE', [user.id_usuario]);
      const previous = (
        await sql.query(
          `SELECT * FROM auditoria_transaccion
        WHERE id_usuario=$1 AND id_solicitud=$2 AND tipo_movimiento='RECARGA'`,
          [user.id_usuario, dto.id_solicitud],
        )
      ).rows[0];
      if (previous) {
        if (cents(previous.monto) !== cents(dto.monto))
          throw new ConflictException('id_solicitud ya utilizado con otro monto');
        return {
          comprobante: previous,
          saldo: (await sql.query('SELECT * FROM saldo WHERE id_usuario=$1', [user.id_usuario]))
            .rows[0],
        };
      }
      const saldo = (
        await sql.query(
          `UPDATE saldo SET monto_disponible=monto_disponible+$2::numeric
        WHERE id_usuario=$1 AND monto_disponible+monto_retenido+$2::numeric<=9999999999.99 RETURNING *`,
          [user.id_usuario, dto.monto],
        )
      ).rows[0];
      if (!saldo) throw new ConflictException('La recarga excede el límite de saldo');
      const comprobante = await auditar(
        sql,
        user.id_usuario,
        'RECARGA',
        dto.monto,
        null,
        null,
        'Recarga de saldo simulado',
        dto.id_solicitud,
      );
      return { comprobante, saldo };
    });
  }
}
