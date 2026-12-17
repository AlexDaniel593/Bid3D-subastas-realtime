CREATE TABLE saldo (
 id_saldo uuid PRIMARY KEY DEFAULT gen_random_uuid(), id_usuario uuid NOT NULL UNIQUE,
 monto_disponible numeric(12,2) NOT NULL DEFAULT 0 CHECK (monto_disponible >= 0),
 monto_retenido numeric(12,2) NOT NULL DEFAULT 0 CHECK (monto_retenido >= 0)
);
CREATE TABLE subasta (
 id_subasta uuid PRIMARY KEY DEFAULT gen_random_uuid(), id_bien uuid NOT NULL,
 id_proveedor uuid NOT NULL, nombre_articulo varchar(150) NOT NULL,
 precio_base numeric(12,2) NOT NULL CHECK (precio_base > 0),
 incremento_minimo numeric(12,2) NOT NULL DEFAULT 1 CHECK (incremento_minimo > 0),
 fecha_inicio timestamptz NOT NULL, fecha_fin_programada timestamptz NOT NULL,
 estado_subasta varchar(20) NOT NULL DEFAULT 'PROGRAMADA'
 CHECK (estado_subasta IN ('PROGRAMADA','ACTIVA','CERRADA','DESIERTA')),
 CHECK (fecha_fin_programada > fecha_inicio),
 id_oferta_lider uuid, fecha_creacion timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE UNIQUE INDEX bien_subasta_vigente ON subasta(id_bien)
 WHERE estado_subasta IN ('PROGRAMADA','ACTIVA');
CREATE INDEX subasta_tiempo ON subasta(estado_subasta, fecha_fin_programada);
-- Las ofertas son inmutables. Su estado se deriva de la subasta y el acta.
CREATE TABLE oferta (
 id_oferta uuid PRIMARY KEY DEFAULT gen_random_uuid(), id_subasta uuid NOT NULL REFERENCES subasta,
 id_usuario uuid NOT NULL, monto_ofrecido numeric(12,2) NOT NULL CHECK(monto_ofrecido > 0),
 server_timestamp_ms bigint NOT NULL, secuencia bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
 id_solicitud uuid NOT NULL, UNIQUE(id_usuario, id_solicitud)
);
CREATE INDEX oferta_historial ON oferta(id_subasta, server_timestamp_ms, secuencia);
ALTER TABLE subasta ADD CONSTRAINT oferta_lider_fk FOREIGN KEY(id_oferta_lider) REFERENCES oferta;
CREATE TABLE acta_adjudicacion (
 id_acta uuid PRIMARY KEY, id_subasta uuid NOT NULL UNIQUE REFERENCES subasta,
 id_usuario uuid, monto_final numeric(12,2), resultado varchar(20) NOT NULL,
 fecha_emision timestamptz NOT NULL, huella_sha256 char(64) NOT NULL, pdf bytea NOT NULL,
 CHECK ((resultado = 'ADJUDICADA' AND id_usuario IS NOT NULL AND monto_final > 0)
 OR (resultado = 'DESIERTA' AND id_usuario IS NULL AND monto_final IS NULL))
);
CREATE TABLE auditoria_transaccion (
 id_auditoria uuid PRIMARY KEY DEFAULT gen_random_uuid(), id_usuario uuid NOT NULL,
 id_subasta uuid REFERENCES subasta, id_oferta uuid REFERENCES oferta,
 tipo_movimiento varchar(100) NOT NULL, monto numeric(12,2), detalle varchar(255),
 id_solicitud uuid, fecha_registro timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE UNIQUE INDEX recarga_idempotente ON auditoria_transaccion(id_usuario,id_solicitud)
 WHERE tipo_movimiento='RECARGA';
CREATE INDEX auditoria_consulta ON auditoria_transaccion(id_subasta,fecha_registro);
-- Outbox transaccional: las notificaciones sobreviven a reinicios.
CREATE TABLE evento_salida (
 id_evento bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 tipo varchar(80) NOT NULL, id_subasta uuid REFERENCES subasta, id_usuario uuid,
 datos jsonb NOT NULL, fecha_creacion timestamptz NOT NULL DEFAULT clock_timestamp(),
 fecha_publicacion timestamptz, intentos integer NOT NULL DEFAULT 0,
 ultimo_error text
);
CREATE TABLE notificacion (
 id_notificacion bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 id_evento bigint NOT NULL REFERENCES evento_salida, id_usuario uuid NOT NULL,
 tipo varchar(80) NOT NULL, datos jsonb NOT NULL, fecha_creacion timestamptz NOT NULL DEFAULT clock_timestamp(),
 UNIQUE(id_evento,id_usuario)
);
-- Pendientes que requieren contratos todavía inexistentes en los otros MS.
CREATE TABLE integracion_pendiente (
 id_integracion uuid PRIMARY KEY DEFAULT gen_random_uuid(), id_evento bigint NOT NULL REFERENCES evento_salida,
 destino varchar(30) NOT NULL, operacion varchar(80) NOT NULL, datos jsonb NOT NULL, id_usuario uuid,
 estado varchar(20) NOT NULL DEFAULT 'PENDIENTE', UNIQUE NULLS NOT DISTINCT(id_evento,destino,operacion,id_usuario)
);
CREATE FUNCTION impedir_mutacion() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Registro inmutable: operación no permitida'; END;
$$;
CREATE TRIGGER auditoria_inmutable BEFORE UPDATE OR DELETE OR TRUNCATE ON auditoria_transaccion
 FOR EACH STATEMENT EXECUTE FUNCTION impedir_mutacion();
CREATE TRIGGER oferta_inmutable BEFORE UPDATE OR DELETE OR TRUNCATE ON oferta
 FOR EACH STATEMENT EXECUTE FUNCTION impedir_mutacion();
CREATE TRIGGER acta_inmutable BEFORE UPDATE OR DELETE OR TRUNCATE ON acta_adjudicacion
 FOR EACH STATEMENT EXECUTE FUNCTION impedir_mutacion();
CREATE VIEW oferta_estado AS
 SELECT o.*, CASE WHEN s.id_oferta_lider=o.id_oferta THEN
 CASE WHEN s.estado_subasta='CERRADA' THEN 'GANADORA' ELSE 'LIDER' END
 ELSE 'SUPERADA' END AS estado_oferta
 FROM oferta o JOIN subasta s USING(id_subasta);
