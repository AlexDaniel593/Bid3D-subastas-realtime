export interface Bien {
  id_bien: string;
  nombre_articulo: string;
  categoria: string;
  ficha_tecnica: string;
  precio_sugerido: string;
  archivo_3d_glb: string;
  imagenes_2d: string[];
  estado_aprobacion: string;
  observaciones_validacion?: string;
}
