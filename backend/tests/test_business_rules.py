"""Pruebas de aceptación del flujo de ingreso, salida y permisos.

Se ejecutan contra la base local levantada por Docker:
    PYTHONPATH=. pytest backend/tests/test_business_rules.py
"""
from datetime import date, timedelta
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete, select

from backend.app.database import SessionLocal
from backend.app.main import app
from backend.app.models import Cobro, Estadia, Espacio, Estacionamiento, Tarifa, Vehiculo


@pytest.fixture()
def scenario(isolated_db):
    db = isolated_db
    suffix = uuid4().hex[:8].upper()
    parking = Estacionamiento(nombre=f"QA {suffix}", ubicacion="Local", estado="ACTIVO")
    db.add(parking)
    db.flush()
    space = Espacio(id_estacionamiento=parking.id_estacionamiento, codigo="D-99", tamano="MEDIANO", habilitado=True)
    for row in db.scalars(select(Tarifa).where(Tarifa.tamano == "MEDIANO", Tarifa.activa.is_(True))):
        row.activa = False
    db.flush()
    tariff = Tarifa(nombre=f"QA {suffix}", tamano="MEDIANO", activa=True, valor_base=0.50, fraccion_minutos=30, tolerancia_minutos=10, vigencia_desde=date.today())
    db.add_all([space, tariff])
    db.commit()
    yield parking.id_estacionamiento, space.id_espacio, tariff.id_tarifa


def token(client: TestClient) -> str:
    response = client.post("/auth/login", json={"username": "demo_operador", "password": "Demo123!"})
    assert response.status_code == 200, response.text
    return response.json()["access_token"]


def test_acceptance_flow_and_business_rules(scenario):
    _, space_id, tariff_id = scenario
    with TestClient(app) as client:
        auth = {"Authorization": f"Bearer {token(client)}"}
        entry = {"placa": f"QAT{uuid4().int % 10000:04d}", "tipo_vehiculo": "AUTOMOVIL", "tamano": "MEDIANO", "id_espacio": space_id, "id_tarifa": tariff_id}
        created = client.post("/entries", json=entry, headers=auth)
        assert created.status_code == 201, created.text
        ticket = created.json()["codigo_ticket"]

        occupied = client.post("/entries", json={**entry, "placa": f"QAT{uuid4().int % 10000:04d}"}, headers=auth)
        assert occupied.status_code == 409

        quote = client.post("/exits/quote", json={"ticket": ticket}, headers=auth)
        assert quote.status_code == 200
        assert quote.json()["monto"] == "0.50"
        assert quote.json()["minutos_cobrados"] == 0
        by_plate = client.post("/exits/quote", json={"placa": entry["placa"]}, headers=auth)
        assert by_plate.status_code == 200
        assert by_plate.json()["id_estadia"] == created.json()["id_estadia"]
        assert by_plate.json()["monto"] == "0.50"

        negative = client.post("/exits/close", json={"ticket": ticket, "monto_recibido": -1}, headers=auth)
        assert negative.status_code == 422

        closed = client.post("/exits/close", json={"ticket": ticket, "medio_pago": "EFECTIVO"}, headers=auth)
        assert closed.status_code == 200, closed.text
        duplicate = client.post("/exits/close", json={"ticket": ticket, "medio_pago": "EFECTIVO"}, headers=auth)
        assert duplicate.status_code == 409

        forbidden = client.get("/spaces")
        assert forbidden.status_code == 401
