import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { DatabaseService } from '../database/database.service';
import { Usuario } from '../auth/auth.service';

@Injectable()
export class ActasService {
  constructor(private readonly db: DatabaseService) {}
  async listar(user: Usuario, offset = 0) {
    return (
      await this.db.query(
        `SELECT a.id_acta,a.id_subasta,a.id_usuario,a.monto_final,a.resultado,a.fecha_emision,a.huella_sha256
      FROM acta_adjudicacion a JOIN subasta s USING(id_subasta)
      WHERE $2::boolean OR s.id_proveedor=$1 OR EXISTS(SELECT 1 FROM oferta o WHERE o.id_subasta=a.id_subasta AND o.id_usuario=$1)
      ORDER BY a.fecha_emision DESC LIMIT 100 OFFSET $3`,
        [user.id_usuario, user.roles.includes('ADMINISTRADOR'), offset],
      )
    ).rows;
  }
  async descargar(user: Usuario, id: string) {
    const a = (
      await this.db.query(
        `SELECT a.*,s.id_proveedor FROM acta_adjudicacion a JOIN subasta s USING(id_subasta)
      WHERE a.id_acta=$1`,
        [id],
      )
    ).rows[0];
    if (!a) throw new NotFoundException('Acta no encontrada');
    if (a.id_proveedor !== user.id_usuario && !user.roles.includes('ADMINISTRADOR')) {
      const participant = (
        await this.db.query('SELECT 1 FROM oferta WHERE id_subasta=$1 AND id_usuario=$2 LIMIT 1', [
          a.id_subasta,
          user.id_usuario,
        ])
      ).rows[0];
      if (!participant) throw new ForbiddenException('Acta ajena');
    }
    if (createHash('sha256').update(a.pdf).digest('hex') !== a.huella_sha256)
      throw new Error('Integridad del PDF comprometida');
    return a;
  }
}
