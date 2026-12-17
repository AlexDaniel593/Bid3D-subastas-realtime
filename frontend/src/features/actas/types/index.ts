export interface Acta {
  id_acta: string;
  id_subasta: string;
  resultado: string;
  fecha_emision: string;
  monto_final: string | null;
  huella_sha256: string;
}
