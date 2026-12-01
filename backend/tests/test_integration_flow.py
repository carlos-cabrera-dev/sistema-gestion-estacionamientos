"""Smoke test manual del flujo API. Ejecutar con PostgreSQL y credenciales de prueba."""
from fastapi.testclient import TestClient
from backend.app.main import app

def test_health_contract():
    response = TestClient(app).get("/health")
    assert response.status_code in {200, 503}
    assert "status" in response.json() or "detail" in response.json()
