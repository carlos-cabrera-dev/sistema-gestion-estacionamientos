-- Toda estadía debe tener un valor base positivo, incluso dentro de la tolerancia.
ALTER TABLE tarifa DROP CONSTRAINT IF EXISTS ck_tarifa_valores;
ALTER TABLE tarifa ADD CONSTRAINT ck_tarifa_valores CHECK (valor_base > 0 AND fraccion_minutos > 0 AND tolerancia_minutos >= 0);
