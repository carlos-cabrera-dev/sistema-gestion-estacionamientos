"""Carga escenarios de presentación sin eliminar ni duplicar operaciones existentes.

Uso: python backend/db/seed_demo.py
Reutiliza el estacionamiento, las doce plazas y las tarifas actuales.
"""
from datetime import datetime, timedelta, timezone
from decimal import Decimal, ROUND_CEILING
from pathlib import Path
import sys

from sqlalchemy import select
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
from backend.app.database import SessionLocal
from backend.app.models import Auditoria, Cobro, Estadia, Espacio, Estacionamiento, Tarifa, Usuario, Vehiculo
from backend.app.security import hash_password

ECUADOR = timezone(timedelta(hours=-5))
DEMO_PASSWORD = "Demo123!"


def main():
    now = datetime.now(timezone.utc)
    today = now.astimezone(ECUADOR).date()
    created = 0
    with SessionLocal() as db:
        parking = db.scalar(select(Estacionamiento).where(Estacionamiento.nombre == "Estacionamiento Central"))
        if parking is None:
            parking = Estacionamiento(nombre="Estacionamiento Central", ubicacion="Guayaquil, zona de prueba", estado="ACTIVO")
            db.add(parking)
            db.flush()
        users = {}
        for username, name, role in [
            ("demo_admin", "Administración", "ADMINISTRADOR"),
            ("demo_operador", "Operación y caja", "OPERADOR,CAJERO"),
            ("demo_cajero", "Caja y operación", "CAJERO"),
            ("demo_supervisor", "Supervisión", "SUPERVISOR"),
            ("demo_gerencia", "Gerencia", "GERENCIA"),
        ]:
            user = db.scalar(select(Usuario).where(Usuario.username == username))
            if user is None:
                user = Usuario(username=username, nombres=name, correo=f"{username}@demo.local", rol=role, estado="ACTIVO", password_hash=hash_password(DEMO_PASSWORD))
                db.add(user)
                db.flush()
            users[username] = user

        spaces = {}
        for number in range(1, 13):
            code = f"D-{number:02d}"
            size = "MEDIANO" if number <= 8 else "GRANDE"
            space = db.scalar(select(Espacio).where(Espacio.id_estacionamiento == parking.id_estacionamiento, Espacio.codigo == code))
            if space is None:
                space = Espacio(id_estacionamiento=parking.id_estacionamiento, codigo=code, tamano=size, habilitado=number not in {8, 12})
                db.add(space)
                db.flush()
            if space.tamano != size:
                raise ValueError(f"La plaza {code} no coincide con el tamaño de presentación esperado")
            spaces[code] = space

        tariffs = {}
        for size, price in [("MEDIANO", "0.25"), ("GRANDE", "0.30")]:
            tariff = db.scalar(select(Tarifa).where(Tarifa.tamano == size, Tarifa.activa.is_(True)))
            if tariff is None:
                tariff = Tarifa(nombre=f"Tarifa {size.lower()}", tamano=size, activa=True, valor_base=Decimal(price), fraccion_minutos=15, tolerancia_minutos=0, vigencia_desde=today)
                db.add(tariff)
                db.flush()
            if tariff.vigencia_desde > today or (tariff.vigencia_hasta and tariff.vigencia_hasta < today):
                raise ValueError(f"La tarifa actual de {size} no está vigente")
            tariffs[size] = tariff

        vehicles = {}
        for plate, size in [("GAA1234","MEDIANO"),("GAB2345","MEDIANO"),("GAC3456","MEDIANO"),("GAD4567","MEDIANO"),("GAE5678","GRANDE"),("GAF6789","GRANDE"),("GAG7890","GRANDE"),("GAH8901","GRANDE")]:
            vehicle = db.scalar(select(Vehiculo).where(Vehiculo.placa == plate))
            if vehicle is None:
                vehicle = Vehiculo(placa=plate, tipo_vehiculo="AUTOMOVIL", tamano=size)
                db.add(vehicle)
                db.flush()
            if vehicle.tamano != size:
                raise ValueError(f"El tamaño de {plate} no coincide con el escenario")
            vehicles[plate] = vehicle

        def stay(ticket, plate, code, entered, exited=None, method=None):
            nonlocal created
            if db.scalar(select(Estadia.id_estadia).where(Estadia.codigo_ticket == ticket)):
                return
            space, vehicle = spaces[code], vehicles[plate]
            if space.tamano != vehicle.tamano:
                raise ValueError("Plaza y vehículo incompatibles")
            tariff = tariffs[vehicle.tamano]
            if exited is None:
                if not space.habilitado:
                    raise ValueError(f"La plaza {code} está fuera de servicio")
                active = db.scalar(select(Estadia.id_estadia).where(Estadia.estado == "ABIERTA", (Estadia.id_vehiculo == vehicle.id_vehiculo) | (Estadia.id_espacio == space.id_espacio)))
                if active:
                    raise ValueError(f"No se puede asignar {plate} a {code}: hay una estadía abierta")
            row = Estadia(codigo_ticket=ticket, id_vehiculo=vehicle.id_vehiculo, id_espacio=space.id_espacio, id_tarifa=tariff.id_tarifa, fecha_hora_ingreso=entered, fecha_hora_salida=exited, estado="CERRADA" if exited else "ABIERTA")
            db.add(row)
            db.flush()
            created += 1
            if exited:
                seconds = Decimal(str((exited - entered).total_seconds()))
                billable = max(Decimal(0), seconds - Decimal(tariff.tolerancia_minutos * 60))
                blocks = max(Decimal(1), (billable / Decimal(tariff.fraccion_minutos * 60)).to_integral_value(rounding=ROUND_CEILING))
                db.add(Cobro(id_estadia=row.id_estadia, id_usuario=users["demo_cajero"].id_usuario, monto_pagado=(blocks * tariff.valor_base).quantize(Decimal(".01")), medio_pago=method, fecha_hora_pago=exited))

        def closed(ticket, plate, code, duration, exited, method):
            stay(ticket, plate, code, exited - timedelta(minutes=duration), exited, method)

        closed("T-PRES-PAG-001", "GAC3456", "D-03", 30, now - timedelta(minutes=20), "EFECTIVO")
        closed("T-PRES-PAG-002", "GAG7890", "D-11", 45, now - timedelta(minutes=90), "TARJETA")
        closed("T-PRES-PAG-003", "GAD4567", "D-04", 65, now - timedelta(minutes=150), "TRANSFERENCIA")
        closed("T-PRES-PAG-004", "GAA1234", "D-01", 15, now - timedelta(minutes=30), "EFECTIVO")
        yesterday = datetime.combine(today - timedelta(days=1), datetime.min.time(), ECUADOR)
        closed("T-PRES-PAG-005", "GAC3456", "D-03", 90, yesterday + timedelta(hours=13, minutes=30), "TARJETA")
        closed("T-PRES-PAG-006", "GAG7890", "D-11", 120, yesterday + timedelta(hours=17), "TRANSFERENCIA")

        for number, plate, code, age in [(1,"GAA1234","D-01",5),(2,"GAB2345","D-02",35),(3,"GAE5678","D-09",20),(4,"GAF6789","D-10",70)]:
            stay(f"T-PRES-{number:03d}", plate, code, now - timedelta(minutes=age))

        if created:
            db.add(Auditoria(id_usuario=users["demo_admin"].id_usuario, accion="CARGAR_DATOS", entidad="DEMOSTRACION", entidad_id=None, detalle=f"Se cargaron {created} estadías de presentación con sus cobros de ejemplo", fecha_hora=now))
        db.commit()
    print(f"Datos de presentación preparados. Nuevas estadías: {created}.")
    print("Tickets de salida: T-PRES-001 (GAA1234), T-PRES-002 (GAB2345), T-PRES-003 (GAE5678), T-PRES-004 (GAF6789).")
    print("Cobros de ejemplo: T-PRES-PAG-001 a T-PRES-PAG-006.")


if __name__ == "__main__":
    main()
