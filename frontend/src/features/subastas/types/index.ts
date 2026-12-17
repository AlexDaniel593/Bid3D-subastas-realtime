export interface Auction {
  id_subasta: string;
  id_bien: string;
  nombre_articulo: string;
  id_proveedor: string;
  precio_base: string;
  incremento_minimo: string;
  monto_lider: string | null;
  fecha_fin_programada: string;
  fecha_inicio: string;
  estado_subasta: string;
  server_timestamp_ms: string;
}
export interface Oferta {
  id_oferta: string;
  id_usuario: string;
  id_subasta: string;
  monto_ofrecido: string;
  server_timestamp_ms: string;
  estado_oferta: string;
}
export interface Puja {
  oferta: Oferta;
  subasta: Auction;
  repetida: boolean;
}
export type Ack<T> =
  { ok: true; datos: T } | { ok: false; message: string; statusCode: number };
