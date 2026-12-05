BEGIN;
ALTER TABLE tarifa ADD COLUMN IF NOT EXISTS activa BOOLEAN NOT NULL DEFAULT FALSE;
WITH current_rows AS (
 SELECT DISTINCT ON (tamano) id_tarifa FROM tarifa
 WHERE vigencia_desde <= CURRENT_DATE AND (vigencia_hasta IS NULL OR vigencia_hasta >= CURRENT_DATE)
 ORDER BY tamano, vigencia_desde DESC, id_tarifa DESC
)
UPDATE tarifa SET activa = id_tarifa IN (SELECT id_tarifa FROM current_rows);
CREATE UNIQUE INDEX IF NOT EXISTS uq_tarifa_actual_tamano ON tarifa(tamano) WHERE activa;
ALTER TABLE usuario DROP CONSTRAINT IF EXISTS ck_usuario_estado;
ALTER TABLE usuario ADD CONSTRAINT ck_usuario_estado CHECK (estado IN ('ACTIVO', 'INACTIVO', 'BLOQUEADO'));
DO $$
DECLARE item RECORD; next_code INTEGER; candidate TEXT;
BEGIN
 SELECT COALESCE(MAX(substring(codigo FROM 3)::INTEGER), 0) INTO next_code FROM espacio WHERE codigo ~ '^D-[0-9]+$';
 FOR item IN SELECT id_espacio FROM espacio WHERE codigo !~ '^D-[0-9]{2,}$' ORDER BY id_espacio LOOP
  next_code := next_code + 1;
  UPDATE espacio SET codigo = 'D-' || lpad(next_code::TEXT, greatest(2,length(next_code::TEXT)), '0') WHERE id_espacio = item.id_espacio;
 END LOOP;
 FOR item IN SELECT id_vehiculo FROM vehiculo WHERE placa !~ '^[A-Z]{3}[0-9]{4}$' ORDER BY id_vehiculo LOOP
  next_code := item.id_vehiculo;
  LOOP
   candidate := 'ZQA' || lpad(next_code::TEXT, 4, '0');
   EXIT WHEN NOT EXISTS (SELECT 1 FROM vehiculo WHERE placa = candidate);
   next_code := next_code + 1;
   IF next_code > 9999 THEN RAISE EXCEPTION 'No quedan placas de prueba disponibles'; END IF;
  END LOOP;
  UPDATE vehiculo SET placa = candidate WHERE id_vehiculo = item.id_vehiculo;
 END LOOP;
END $$;
COMMIT;
