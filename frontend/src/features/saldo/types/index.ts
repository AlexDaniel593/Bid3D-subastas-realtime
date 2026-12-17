export interface Saldo {
  id_usuario: string;
  monto_disponible: string;
  monto_retenido: string;
}
export interface Recarga {
  saldo: Saldo;
  comprobante: { id_auditoria: string };
}
