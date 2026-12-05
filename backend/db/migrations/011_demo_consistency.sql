-- Corrige únicamente estadías de demostración abiertas con tamaños incongruentes.
-- Conserva su tarifa y todos los importes; no modifica estadías finalizadas.
BEGIN;
DO $$
DECLARE item RECORD; target BIGINT;
BEGIN
 FOR item IN
  SELECT e.id_estadia,e.id_vehiculo,e.id_espacio,e.codigo_ticket,s.tamano AS espacio_tamano,t.tamano
  FROM estadia e JOIN espacio s USING(id_espacio) JOIN tarifa t USING(id_tarifa)
  WHERE e.estado='ABIERTA' AND e.codigo_ticket LIKE 'DEMO-OPEN-%'
 LOOP
  IF item.espacio_tamano <> item.tamano THEN
   SELECT s.id_espacio INTO target FROM espacio s
   WHERE s.habilitado AND s.tamano=item.tamano
   AND NOT EXISTS (SELECT 1 FROM estadia e WHERE e.id_espacio=s.id_espacio AND e.estado='ABIERTA')
   ORDER BY s.codigo LIMIT 1 FOR UPDATE;
   IF target IS NULL THEN RAISE EXCEPTION 'No hay plaza compatible para %', item.codigo_ticket; END IF;
   UPDATE estadia SET id_espacio=target WHERE id_estadia=item.id_estadia;
   INSERT INTO auditoria (accion,entidad,entidad_id,detalle,fecha_hora)
   VALUES ('NORMALIZAR','ESTADIA',item.id_estadia,'Datos de prueba: plaza compatible con la tarifa original; anterior=' || item.id_espacio || ', nueva=' || target,now());
  END IF;
  UPDATE vehiculo SET tamano=item.tamano WHERE id_vehiculo=item.id_vehiculo;
 END LOOP;
END $$;
COMMIT;
