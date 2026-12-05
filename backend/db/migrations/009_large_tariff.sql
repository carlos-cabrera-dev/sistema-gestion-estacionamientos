-- Tarifa diferenciada para nuevos ingresos grandes; conserva el histórico.
INSERT INTO tarifa (nombre, tamano, valor_base, fraccion_minutos, tolerancia_minutos, vigencia_desde)
SELECT 'Grande 15 min - 0.30', 'GRANDE', 0.30, 15, 0, CURRENT_DATE
WHERE NOT EXISTS (SELECT 1 FROM tarifa WHERE nombre = 'Grande 15 min - 0.30' AND tamano = 'GRANDE');
