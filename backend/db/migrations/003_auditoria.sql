BEGIN;
CREATE TABLE IF NOT EXISTS auditoria (id_auditoria BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, id_usuario BIGINT REFERENCES usuario(id_usuario), accion VARCHAR(80) NOT NULL, entidad VARCHAR(80) NOT NULL, entidad_id BIGINT, detalle VARCHAR(1000) NOT NULL, fecha_hora TIMESTAMPTZ NOT NULL);
CREATE INDEX IF NOT EXISTS ix_auditoria_fecha ON auditoria(fecha_hora);
CREATE INDEX IF NOT EXISTS ix_auditoria_usuario ON auditoria(id_usuario);
COMMIT;
