# Sistema de gestión de estacionamientos

Aplicación React y FastAPI conectada a PostgreSQL. Incluye ingreso por placa y tamaño, asignación de plaza, salida por ticket o placa, cobro, administración y reportes.

## Inicio local

1. Copiar `.env.example` a `.env` y configurar PostgreSQL y `DATABASE_URL`.
2. Iniciar la base: `docker compose up -d db` (puerto local 5433).
3. Aplicar una sola vez las migraciones pendientes de `backend/db/migrations`, en orden numérico. No volver a ejecutar las que ya se aplicaron.
4. Instalar Python y las dependencias con `python -m pip install -r backend/requirements.txt`.
5. Opcionalmente cargar las cuentas y escenarios de prueba: `python backend/db/seed_demo.py`.
6. Iniciar la API desde la raíz: `python -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8001 --reload`.
7. En otra terminal: `cd frontend`, `npm install` y `npm run dev -- --host 127.0.0.1 --port 5173`.

Configurar `VITE_API_BASE_URL=http://127.0.0.1:8001` en `.env` y reiniciar Vite al cambiar esta variable. Abrir http://127.0.0.1:5173. La API publica documentación en http://127.0.0.1:8001/docs.

Para una base existente anterior a estas mejoras, aplicar las migraciones 010 y 011 después de las anteriores. La 010 añade una tarifa actual por tamaño, habilita el estado BLOQUEADO y normaliza identificadores de prueba. La 011 corrige la asignación de tamaño de las estadías abiertas de demostración, conservando sus condiciones de cobro. Crear una copia de la base antes de una migración de datos; están disponibles `scripts/backup-db.ps1` y `scripts/restore-db.ps1`.

Ejemplo de aplicación de una migración pendiente en PowerShell:

```powershell
Get-Content backend/db/migrations/010_current_tariffs_and_cleanup.sql |
    docker compose exec -T db psql -v ON_ERROR_STOP=1 -U admin -d estacionamientos
```

## Flujos y reglas actuales

- Placa: tres letras y cuatro números, con guion opcional al escribir; se almacena normalizada sin guion.
- Plazas: códigos D-01, D-02, etc. La disponibilidad deriva de las estadías abiertas y de la habilitación de la plaza.
- Tamaños: mediano y grande. Placa, plaza y tarifa deben ser compatibles.
- Tarifa actual: mediano $0.25 y grande $0.30 por 15 minutos; mínimo de una fracción, redondeando cada fracción iniciada.
- Administración muestra una fila por tamaño. Editar crea una versión que se aplica a nuevos ingresos; las estadías ya registradas conservan la tarifa original.
- Salida por ticket o placa. Efectivo permite indicar monto recibido y cambio; también se admiten tarjeta y transferencia.
- Si el importe cambia entre la consulta y el pago, se solicita recalcular antes de cerrar la estadía.
- Operador y cajero pueden consultar disponibilidad, registrar ingresos y cobrar. Administración es exclusiva del administrador. Supervisor y gerencia consultan disponibilidad y reportes.
- Recaudación: total y desglose por medio de pago. Movimientos: ingresos o salidas del período. Ocupación: plazas utilizadas en el período y disponibilidad actual por separado. Las fechas se interpretan en horario de Ecuador.

## Cuentas de prueba

Después de ejecutar el cargador de datos: `demo_admin`, `demo_operador`, `demo_cajero`, `demo_supervisor` y `demo_gerencia`. Contraseña local común: `Demo123!`.

El cargador es idempotente: no borra estadías ni restablece precios que ya hayan sido editados. Reutiliza las 12 plazas del estacionamiento existente y prepara cuatro estadías abiertas y seis pagadas, sin duplicarlas al repetirlo.

Para una presentación, ejecutar `python backend/db/seed_demo.py`. Las salidas preparadas son `T-PRES-001` (GAA1234, D-01, mediano), `T-PRES-002` (GAB2345, D-02, mediano), `T-PRES-003` (GAE5678, D-09, grande) y `T-PRES-004` (GAF6789, D-10, grande). Las permanencias iniciales son 5, 35, 20 y 70 minutos, respectivamente, y aumentan con el tiempo real. Los cobros `T-PRES-PAG-001` a `T-PRES-PAG-006` incluyen efectivo, tarjeta y transferencia, con operaciones del día y del día anterior.

Quedan seis plazas disponibles, cuatro ocupadas y dos fuera de servicio. Para mostrar nuevos ingresos se pueden utilizar GAC3456 (mediano) o GAG7890 (grande), que tienen historial pagado pero ninguna estadía abierta. Si los tickets ya fueron cerrados durante una presentación, repetir el cargador no vuelve a abrirlos ni duplica sus cobros.

## Verificación

### Reinicio limpio del entorno local

Después de respaldar la base y detener la API, ejecutar desde la raíz:

```powershell
python backend/db/reset_local_demo.py --reset-local
```

Este comando reemplaza los datos de la base local `estacionamientos`: un estacionamiento, 12 plazas D-01 a D-12 (10 disponibles y 2 fuera de servicio), 2 tarifas actuales y 8 vehículos de prueba sin ingreso. Deja cero tickets, estadías y cobros. Conserva las tablas y sus restricciones.

Las cinco cuentas habituales quedan activas, con contraseña local `Demo123!`. También se crean `demo_inactivo` y `demo_bloqueado`, que deben rechazar el inicio de sesión. Al volver a levantar API y frontend, recargar la aplicación e iniciar sesión nuevamente.

Desde la raíz: `python -m pytest -q backend/tests`. Las pruebas de administración utilizan una transacción externa y revierten sus cambios; requieren la base local migrada y las cuentas de prueba.

Desde `frontend`: `npm test` y `npm run build`. Los tests antiguos de servicios en memoria no sustituyen las comprobaciones contra la API. La aplicación principal utiliza la API real.

No guardar informes, capturas, copias de la base, credenciales ni archivos generados en el repositorio.
