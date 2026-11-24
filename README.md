# Sistema de gestión de estacionamientos

Base inicial del Grupo 7 para la tarea SCRUM-32. Incluye React + TypeScript + Vite, un servicio FastAPI y configuración opcional de PostgreSQL con Docker. La pantalla solo comprueba la disponibilidad de la API; los módulos de negocio, autenticación, tablas y migraciones se desarrollarán en sus respectivas tareas.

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

## PostgreSQL opcional

Con Docker iniciado y `.env` configurado, desde la raíz ejecutar `docker compose up -d db`. El servicio queda disponible únicamente en localhost, puerto 5432. La configuración reserva un volumen persistente; `docker compose down` detiene el contenedor sin eliminar datos. La API inicial todavía no se conecta a PostgreSQL: la implementación de tablas, conexión y migraciones corresponde a las siguientes tareas del sprint. No usar estas contraseñas ni la configuración local en producción.

## Trabajo en equipo

- Mantener `main` estable y usar `develop` para integrar el trabajo del sprint, si el equipo acuerda este flujo.
- Crear ramas cortas desde `develop`, por ejemplo `feature/SCRUM-42-panel-operativo`.
- Subir la rama y solicitar revisión mediante un pull request hacia `develop`; comprobar ejecución y resolver observaciones antes de integrar.
- No subir `.env`, claves, archivos generados, `node_modules` ni entornos virtuales. Compartir solo `.env.example` sin secretos.
- Registrar la tarea Jira y la forma de probar cada cambio en el pull request.

La creación de ramas protegidas, invitación de integrantes y repositorio remoto requiere realizarse en la plataforma Git seleccionada por el equipo.
