-- Nueva configuración comercial: $0.25 por cada 15 minutos o fracción.
-- Las estadías anteriores conservan su id_tarifa y sus condiciones originales.
INSERT INTO tarifa (nombre, tamano, valor_base, fraccion_minutos, tolerancia_minutos, vigencia_desde)
SELECT 'Estándar 15 min - ' || size, size, 0.25, 15, 0, CURRENT_DATE
FROM (VALUES ('MEDIANO'), ('GRANDE')) AS sizes(size)
WHERE NOT EXISTS (
    SELECT 1 FROM tarifa WHERE nombre = 'Estándar 15 min - ' || size AND tamano = size
);
