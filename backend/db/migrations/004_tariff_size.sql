BEGIN;
ALTER TABLE tarifa ADD COLUMN IF NOT EXISTS tamano VARCHAR(10);
UPDATE tarifa SET tamano = CASE WHEN lower(nombre) LIKE '%camioneta%' OR lower(nombre) LIKE '%grande%' THEN 'GRANDE' ELSE 'MEDIANO' END WHERE tamano IS NULL;
ALTER TABLE tarifa ALTER COLUMN tamano SET NOT NULL;
ALTER TABLE tarifa DROP CONSTRAINT IF EXISTS ck_tarifa_tamano;
ALTER TABLE tarifa ADD CONSTRAINT ck_tarifa_tamano CHECK (tamano IN ('MEDIANO','GRANDE'));
COMMIT;
