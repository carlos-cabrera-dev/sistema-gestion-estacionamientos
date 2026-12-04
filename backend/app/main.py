"""Punto de entrada de la API de gestión de estacionamientos."""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from .config import CORS_ORIGINS
from .database import check_database_connection
from .routers import auth, entries, exits, reports, spaces, tariffs, users

app = FastAPI(title="API de gestión de estacionamientos", version="0.2.0")
app.add_middleware(CORSMiddleware, allow_origins=CORS_ORIGINS, allow_credentials=False, allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"], allow_headers=["*"])
app.include_router(auth.router)
app.include_router(spaces.router)
app.include_router(entries.router)
app.include_router(exits.router)
app.include_router(reports.router)
app.include_router(tariffs.router)
app.include_router(users.router)

@app.get("/health", tags=["sistema"])
def health() -> dict[str, str]:
    """Verifica que la API responde y que PostgreSQL está disponible."""
    try:
        check_database_connection()
    except Exception as error:
        raise HTTPException(status_code=503, detail="Base de datos no disponible") from error
    return {"status": "ok", "database": "ok"}
