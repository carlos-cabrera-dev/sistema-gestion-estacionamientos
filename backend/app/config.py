"""Configuración de la aplicación desde variables de entorno."""
import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[2] / ".env")
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+psycopg://estacionamientos:estacionamientos@localhost:5433/estacionamientos")
CORS_ORIGINS = [value.strip() for value in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if value.strip()]
JWT_SECRET = os.getenv("JWT_SECRET", "cambiar-secreto-local-32-caracteres-minimo")
JWT_EXPIRE_MINUTES = int(os.getenv("JWT_EXPIRE_MINUTES", "60"))
