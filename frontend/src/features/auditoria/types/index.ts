export interface Auditoria {
  fecha_registro: string;
  tipo_movimiento: string;
  monto: string | null;
  id_usuario: string;
  id_subasta: string | null;
  detalle: string | null;
}
