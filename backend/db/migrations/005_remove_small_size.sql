BEGIN;
UPDATE espacio SET tamano = 'MEDIANO' WHERE tamano = 'PEQUENO';
UPDATE vehiculo SET tamano = 'MEDIANO' WHERE tamano = 'PEQUENO';
ALTER TABLE espacio DROP CONSTRAINT IF EXISTS ck_espacio_tamano_literal;
ALTER TABLE espacio ADD CONSTRAINT ck_espacio_tamano_literal CHECK (tamano IN ('MEDIANO','GRANDE'));
ALTER TABLE vehiculo DROP CONSTRAINT IF EXISTS ck_vehiculo_tamano;
ALTER TABLE vehiculo ADD CONSTRAINT ck_vehiculo_tamano CHECK (tamano IN ('MEDIANO','GRANDE'));
COMMIT;
