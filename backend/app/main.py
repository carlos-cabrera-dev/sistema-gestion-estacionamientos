"""Punto de entrada de la API; no implementa aún los módulos del negocio."""
import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

load_dotenv(Path(__file__).resolve().parents[2] / ".env")
origins = [value.strip() for value in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if value.strip()]
app = FastAPI(title="API de gestión de estacionamientos", version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=False, allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"], allow_headers=["*"])

@app.get("/health", tags=["sistema"])
def health() -> dict[str, str]:
    """Comprueba que la aplicación responde, no la conexión de base de datos."""
    return {"status": "ok"}
