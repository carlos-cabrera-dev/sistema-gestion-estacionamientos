# Modelo de datos

La migración `migrations/001_initial_schema.sql` implementa SCRUM-33.

- `roles` y `tipos_vehiculo` normalizan catálogos.
- La disponibilidad se deriva de `estadias.fecha_hora_salida`; no se duplica como estado de espacio.
- La tarifa aplicada queda asociada a cada estadía para conservar el histórico.
- `cobros` es opcional (0..1) por estadía.
- Índices únicos parciales impiden dos estadías abiertas para la misma plaza o vehículo.
- Tickets, placas, correos y códigos de espacio tienen unicidad en la base.

Aplicación local:

```bash
psql "$DATABASE_URL" -f backend/db/migrations/001_initial_schema.sql
```
