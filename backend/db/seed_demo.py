"""Carga datos demo idempotentes para validar todos los flujos del sistema.

Uso desde la raíz del repositorio:
    python backend/db/seed_demo.py

No elimina datos existentes. Todas las filas creadas por este script usan el
prefijo ``DEMO`` y se pueden identificar fácilmente para una limpieza manual.
"""
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from pathlib import Path
import sys

from sqlalchemy import select

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

from backend.app.database import SessionLocal  # noqa: E402
from backend.app.models import Cobro, Estadia, Espacio, Estacionamiento, Tarifa, Usuario, Vehiculo  # noqa: E402
from backend.app.security import hash_password  # noqa: E402


DEMO_PASSWORD = "Demo123!"
NOW = datetime.now(timezone.utc)


def get_or_create(db, model, lookup, values):
    row = db.scalar(select(model).filter_by(**lookup))
    if row is None:
        row = model(**lookup, **values)
        db.add(row)
        db.flush()
    return row


def main() -> None:
    with SessionLocal() as db:
        users = {}
        for username, name, role in [
            ("demo_admin", "Administrador Demo", "ADMINISTRADOR"),
            ("demo_operador", "Operador Demo", "OPERADOR"),
            ("demo_cajero", "Cajero Demo", "CAJERO"),
            ("demo_supervisor", "Supervisor Demo", "SUPERVISOR"),
            ("demo_gerencia", "Gerencia Demo", "GERENCIA"),
        ]:
            users[role] = get_or_create(
                db, Usuario, {"username": username},
                {"nombres": name, "correo": f"{username}@demo.local", "rol": role, "estado": "ACTIVO", "password_hash": hash_password(DEMO_PASSWORD)},
            )

        parking = get_or_create(db, Estacionamiento, {"nombre": "DEMO Central"}, {"ubicacion": "Av. Principal 100", "estado": "ACTIVO"})
        spaces = {}
        for code, size, enabled in [("D-01", "PEQUENO", True), ("D-02", "MEDIANO", True), ("D-03", "GRANDE", True), ("D-04", "MEDIANO", True), ("D-05", "GRANDE", True), ("D-06", "PEQUENO", True), ("D-07", "MEDIANO", True), ("D-08", "GRANDE", True), ("D-09", "PEQUENO", True), ("D-10", "MEDIANO", True), ("D-11", "GRANDE", True), ("D-12", "MEDIANO", False)]:
            spaces[code] = get_or_create(db, Espacio, {"id_estacionamiento": parking.id_estacionamiento, "codigo": code}, {"tamano": size, "habilitado": enabled})

        tariffs = {}
        for name, value, size in [("DEMO Automovil", Decimal("0.50"), "MEDIANO"), ("DEMO Motocicleta", Decimal("0.25"), "PEQUENO"), ("DEMO Camioneta", Decimal("0.75"), "GRANDE")]:
            tariffs[size] = get_or_create(db, Tarifa, {"nombre": name}, {"valor_base": value, "fraccion_minutos": 30, "tolerancia_minutos": 10, "vigencia_desde": date.today()})

        vehicles = {}
        for plate, kind, size in [("DEMO001", "AUTOMOVIL", "MEDIANO"), ("DEMO002", "MOTOCICLETA", "PEQUENO"), ("DEMO003", "CAMIONETA", "GRANDE"), ("DEMO004", "SUV", "GRANDE"), ("DEMO005", "OTRO", "MEDIANO")]:
            vehicles[plate] = get_or_create(db, Vehiculo, {"placa": plate}, {"tipo_vehiculo": kind, "tamano": size})

        def stay(ticket, plate, space, size, minutes, closed=False, paid=False, medio_pago="EFECTIVO"):
            row = db.scalar(select(Estadia).where(Estadia.codigo_ticket == ticket))
            if row is not None:
                return row
            entered = NOW - timedelta(minutes=minutes)
            exited = NOW if closed else None
            row = Estadia(codigo_ticket=ticket, fecha_hora_ingreso=entered, fecha_hora_salida=exited, estado="CERRADA" if closed else "ABIERTA", id_vehiculo=vehicles[plate].id_vehiculo, id_espacio=spaces[space].id_espacio, id_tarifa=tariffs[size].id_tarifa)
            db.add(row)
            db.flush()
            if paid:
                blocks = (max(0, minutes - 10) + 29) // 30
                amount = tariffs[size].valor_base * blocks
                db.add(Cobro(id_estadia=row.id_estadia, id_usuario=users["CAJERO"].id_usuario, monto_pagado=amount, fecha_hora_pago=NOW, medio_pago=medio_pago))
            return row

        stay("DEMO-OPEN-001", "DEMO001", "D-02", "MEDIANO", 45)
        stay("DEMO-OPEN-002", "DEMO002", "D-03", "GRANDE", 5)
        stay("DEMO-OPEN-003", "DEMO004", "D-07", "GRANDE", 75)
        stay("DEMO-OPEN-004", "DEMO005", "D-08", "MEDIANO", 120)
        stay("DEMO-CLOSED-001", "DEMO003", "D-04", "MEDIANO", 95, closed=True, paid=True)
        stay("DEMO-CLOSED-002", "DEMO004", "D-05", "GRANDE", 5, closed=True, paid=False)
        stay("DEMO-CLOSED-003", "DEMO005", "D-06", "MEDIANO", 75, closed=True, paid=True)
        stay("DEMO-CLOSED-004", "DEMO001", "D-10", "MEDIANO", 65, closed=True, paid=True, medio_pago="TARJETA")
        stay("DEMO-CLOSED-005", "DEMO002", "D-12", "PEQUENO", 155, closed=True, paid=True, medio_pago="TRANSFERENCIA")
        db.commit()

    print("Datos demo cargados correctamente")
    print(f"Usuarios demo: demo_admin, demo_operador, demo_cajero, demo_supervisor, demo_gerencia")
    print(f"Contraseña demo: {DEMO_PASSWORD}")
    print("Tickets abiertos: DEMO-OPEN-001, DEMO-OPEN-002, DEMO-OPEN-003, DEMO-OPEN-004")
    print("Tickets cerrados: DEMO-CLOSED-001, DEMO-CLOSED-002, DEMO-CLOSED-003, DEMO-CLOSED-004, DEMO-CLOSED-005")


if __name__ == "__main__":
    main()
