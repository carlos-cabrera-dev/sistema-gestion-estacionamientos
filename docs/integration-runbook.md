# Integración del flujo operativo

## Arranque

```powershell
docker compose up -d db
Get-Content backend/db/migrations/001_initial_schema.sql | docker compose exec -T db psql -U admin -d estacionamientos
Get-Content backend/db/migrations/002_auth_fields.sql | docker compose exec -T db psql -U admin -d estacionamientos
python -m pip install -r backend/requirements.txt
python -m uvicorn app.main:app --app-dir backend --reload
```

## Flujo validado

1. `POST /auth/register` y `POST /auth/login` obtienen el token JWT.
2. `GET /spaces` muestra `disponible` calculado.
3. `POST /entries` registra vehículo, estadía abierta y ticket único.
4. `POST /exits/quote` calcula permanencia, tolerancia y monto.
5. `POST /exits/close` cierra atómicamente la estadía, registra el cobro cuando corresponde y libera la plaza.
6. Un segundo cierre devuelve `409`; una asignación simultánea a una plaza devuelve `409`.

La API expone documentación interactiva en `/docs`.
