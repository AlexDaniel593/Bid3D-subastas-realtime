export interface Notificacion {
  id_notificacion: string;
  tipo: string;
  fecha_creacion: string;
  datos: { id_subasta?: string; id_oferta?: string };
}
