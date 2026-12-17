-- Migración incremental para ms-catalogo (Bid 3D)
-- Ejecutar sobre la base de datos propiedad de ms-catalogo (ms-catalogo_db).

CREATE TABLE IF NOT EXISTS public.bien (
    id_bien UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    id_usuario UUID NOT NULL,
    nombre_articulo VARCHAR(150) NOT NULL,
    categoria VARCHAR(50),
    ficha_tecnica TEXT,
    precio_sugerido NUMERIC(12, 2) NOT NULL CHECK (precio_sugerido > 0),
    archivo_3d_glb VARCHAR(255) NOT NULL,
    imagenes_2d JSONB NOT NULL DEFAULT '[]'::jsonb,
    estado_aprobacion VARCHAR(50) NOT NULL DEFAULT 'PENDIENTE_VALIDACION',
    observaciones_validacion VARCHAR(255),
    id_admin_validador UUID,
    fecha_validacion TIMESTAMPTZ,
    fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_estado_aprobacion CHECK (
        estado_aprobacion IN ('BORRADOR', 'PENDIENTE_VALIDACION', 'APROBADO', 'RECHAZADO')
    )
);

CREATE INDEX IF NOT EXISTS idx_bien_estado ON public.bien(estado_aprobacion);
CREATE INDEX IF NOT EXISTS idx_bien_usuario ON public.bien(id_usuario);
CREATE INDEX IF NOT EXISTS idx_bien_categoria ON public.bien(categoria);
