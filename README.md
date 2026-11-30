# Sistema de gestión de estacionamientos

Proyecto del Grupo 7 con React, TypeScript, Vite, FastAPI y configuración opcional de PostgreSQL con Docker. El frontend incluye el flujo de ingreso en modo demostración. La API expone el chequeo de salud.

## Requisitos

- Git, Python 3.12, Node.js 20.19+ o 22.12+ y npm.
- Docker Desktop con Compose, únicamente si se desea iniciar PostgreSQL mediante el archivo incluido.

## Preparar el proyecto

Clonar el repositorio cuando esté disponible y abrir una terminal en su carpeta. Si se recibió el archivo ZIP, descomprimirlo y abrir la carpeta `estacionamientos-base`. Copiar `.env.example` a `.env` en la raíz. En PowerShell:

```powershell
Copy-Item .env.example .env
```

En macOS o Linux: `cp .env.example .env`. Editar `.env` y reemplazar `CAMBIAR_EN_LOCAL` por una contraseña local propia en `POSTGRES_PASSWORD` y `DATABASE_URL`. No compartir ni subir `.env` a Git.

## Backend

Desde la carpeta raíz, en PowerShell:

```powershell
py -3.12 -m venv backend/.venv
.\backend\.venv\Scripts\Activate.ps1
python -m pip install -r backend/requirements.txt
python -m uvicorn app.main:app --app-dir backend --reload
```

En macOS/Linux activar con `source backend/.venv/bin/activate` después de `python3 -m venv backend/.venv`. Abrir http://localhost:8000/health y http://localhost:8000/docs. Si PowerShell bloquea la activación, usar directamente `backend\.venv\Scripts\python.exe` en lugar de activar el entorno.

## Frontend

En otra terminal:

```powershell
cd frontend
npm install
npm run dev
```

Abrir la URL que indique Vite, normalmente http://localhost:5173, y pulsar «Comprobar conexión con la API». Mantener el backend ejecutándose. Para comprobar la compilación: `npm run build`.

### Demostrar el flujo de ingreso (SCRUM-42 a SCRUM-46)

Desde `frontend`, activar explícitamente el modo demostración en PowerShell:

```powershell
$env:VITE_PARKING_MODE = 'demo'
npm run dev
```

En macOS o Linux, usar `VITE_PARKING_MODE=demo npm run dev`. Los datos simulados se guardan en la sesión de la pestaña del navegador. Abrir una sesión nueva o eliminar la clave `parking-guayas.demo.v1` de `sessionStorage` para reiniciar los datos de demostración.

1. Abrir el panel y verificar que muestra 12 plazas, 8 disponibles, 3 ocupadas y 1 fuera de servicio. El enlace de salida informa que el módulo está pendiente.
2. En «Registrar ingreso», probar el formulario vacío y una placa inválida como `X!2`. Registrar `GBC-1234` como automóvil en `A-04`.
3. Confirmar que el ticket muestra el identificador `DEMO-004`, los datos del vehículo, la plaza y la fecha y hora. Recargar la pestaña y comprobar que se conserva.
4. Pulsar «Consultar estadía» y comprobar la búsqueda automática por ticket. Repetir la búsqueda por placa y comprobar que `ZZZ-9999` muestra el resultado vacío. Abrir `/#/ticket?id=DEMO-999` para comprobar el mensaje de ticket inexistente.
5. Volver al panel y comprobar que `A-04` está ocupada. Registrar vehículos en las demás plazas disponibles para comprobar el mensaje de cero cupos.

Ejecutar `npm test` para verificar los servicios y validaciones. El botón de conexión consulta la API real en ambos modos.

Para repetir las pruebas de navegador desde `frontend`, instalar Chromium con `npx playwright install chromium` y ejecutar `npm run test:e2e`. La prueba inicia y cierra su propio servidor Vite en modo demostración. Comprueba el flujo en escritorio y móvil, los mensajes del formulario, los conflictos de placa y plaza, el cambio de los indicadores y el mensaje de conexión fallida mediante una solicitud interrumpida. El backend puede ejecutarse aparte para comprobar `/health` realmente.

### Integración con FastAPI

El modo normal se activa al iniciar Vite sin `VITE_PARKING_MODE=demo`. Si se configuró la variable en PowerShell, ejecutar `Remove-Item Env:VITE_PARKING_MODE` y reiniciar Vite. La compilación de producción siempre utiliza el modo normal. FastAPI documenta en `/docs` únicamente `GET /health`. El modo normal muestra que las operaciones de estacionamiento están pendientes.

Operaciones pendientes de confirmar en OpenAPI antes de conectar FastAPI:

| Operación | Datos que consume el frontend |
| --- | --- |
| Listar plazas | Identificador, etiqueta y estado de cada plaza |
| Registrar un ingreso | Envía placa, categoría e identificador de plaza. Recibe el ticket confirmado por el servidor y requiere un error de conflicto si la plaza dejó de estar disponible |
| Consultar un ticket | Busca por identificador y recibe el ticket o una respuesta de inexistencia |
| Buscar estadías | Busca por placa o ticket y recibe estadías con identificador, vehículo, plaza, fecha de ingreso y estado |

`frontend/src/parking/models.ts` describe los tipos que usan las vistas. `frontend/src/parking/service.ts` es el punto de integración para adaptar los datos cuando FastAPI publique las rutas y los esquemas.

La confirmación real requiere que el backend guarde el ingreso y marque la plaza como ocupada en la misma transacción. La API debe rechazar una segunda estadía activa para la misma placa y resolver los intentos simultáneos sobre una plaza. Cuando existan estas operaciones, repetir las pruebas de registro, consulta, duplicados, concurrencia y actualización de indicadores contra FastAPI.

## PostgreSQL opcional

Con Docker iniciado y `.env` configurado, desde la raíz ejecutar `docker compose up -d db`. El servicio queda disponible únicamente en localhost, puerto 5432. La configuración reserva un volumen persistente; `docker compose down` detiene el contenedor sin eliminar datos. La API inicial todavía no se conecta a PostgreSQL: la implementación de tablas, conexión y migraciones corresponde a las siguientes tareas del sprint. No usar estas contraseñas ni la configuración local en producción.

## Trabajo en equipo

- Mantener `main` estable y usar `develop` para integrar el trabajo del sprint, si el equipo acuerda este flujo.
- Crear ramas cortas desde `develop`, por ejemplo `feature/SCRUM-42-panel-operativo`.
- Subir la rama y solicitar revisión mediante un pull request hacia `develop`; comprobar ejecución y resolver observaciones antes de integrar.
- No subir `.env`, claves, archivos generados, `node_modules` ni entornos virtuales. Compartir solo `.env.example` sin secretos.
- Registrar la tarea Jira y la forma de probar cada cambio en el pull request.

La creación de ramas protegidas, invitación de integrantes y repositorio remoto requiere realizarse en la plataforma Git seleccionada por el equipo.
