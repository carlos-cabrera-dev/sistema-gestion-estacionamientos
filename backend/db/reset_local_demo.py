"""Reinicia exclusivamente la base local con datos de prueba, sin estadías ni cobros.

Crear una copia con scripts/backup-db.ps1 antes de ejecutar:
    python backend/db/reset_local_demo.py --reset-local
"""
import argparse
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

from sqlalchemy import text
from backend.app.database import SessionLocal, engine
from backend.app.models import Estacionamiento, Espacio, Tarifa, Usuario, Vehiculo
from backend.app.security import hash_password


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--reset-local', action='store_true', required=True,
                        help='Autoriza reemplazar todos los datos de la base local')
    parser.parse_args()
    if engine.url.host not in {'127.0.0.1', 'localhost', '::1'} or engine.url.database != 'estacionamientos':
        raise SystemExit('Este reinicio solo admite la base estacionamientos en localhost')
    today = datetime.now(timezone(timedelta(hours=-5))).date()
    with SessionLocal.begin() as db:
        # Tablas explícitas. No elimina tablas, migraciones, restricciones ni volumen.
        # Conserva secuencias para que los tokens antiguos no correspondan a nuevos usuarios.
        db.execute(text('TRUNCATE TABLE auditoria, cobro, estadia, vehiculo, espacio, tarifa, usuario, estacionamiento'))
        password_hash = hash_password('Demo123!')
        accounts = [
            ('demo_admin', 'Administración', 'ADMINISTRADOR', 'ACTIVO'),
            ('demo_operador', 'Operación y caja', 'OPERADOR,CAJERO', 'ACTIVO'),
            ('demo_cajero', 'Caja y operación', 'CAJERO', 'ACTIVO'),
            ('demo_supervisor', 'Supervisión', 'SUPERVISOR', 'ACTIVO'),
            ('demo_gerencia', 'Gerencia', 'GERENCIA', 'ACTIVO'),
            ('demo_inactivo', 'Cuenta de prueba inactiva', 'OPERADOR,CAJERO', 'INACTIVO'),
            ('demo_bloqueado', 'Cuenta de prueba bloqueada', 'OPERADOR,CAJERO', 'BLOQUEADO'),
        ]
        for username, name, role, state in accounts:
            db.add(Usuario(username=username, nombres=name, correo=f'{username}@demo.local', rol=role, estado=state, password_hash=password_hash))
        parking = Estacionamiento(nombre='Estacionamiento Central', ubicacion='Guayaquil, zona de prueba', estado='ACTIVO')
        db.add(parking)
        db.flush()
        for number in range(1, 13):
            size = 'MEDIANO' if number <= 8 else 'GRANDE'
            db.add(Espacio(id_estacionamiento=parking.id_estacionamiento, codigo=f'D-{number:02d}', tamano=size, habilitado=number not in {8, 12}))
        for size, amount in [('MEDIANO', '0.25'), ('GRANDE', '0.30')]:
            db.add(Tarifa(nombre=f'Tarifa {size.lower()}', tamano=size, valor_base=Decimal(amount), fraccion_minutos=15, tolerancia_minutos=0, vigencia_desde=today, activa=True))
        for plate, size in [('GAA1234', 'MEDIANO'), ('GAB2345', 'MEDIANO'), ('GAC3456', 'MEDIANO'), ('GAD4567', 'MEDIANO'), ('GAE5678', 'GRANDE'), ('GAF6789', 'GRANDE'), ('GAG7890', 'GRANDE'), ('GAH8901', 'GRANDE')]:
            db.add(Vehiculo(placa=plate, tipo_vehiculo='AUTOMOVIL', tamano=size))
    print('Base local reiniciada: 12 plazas (10 disponibles, 2 fuera de servicio), 2 tarifas, 8 vehículos y 7 cuentas de prueba.')
    print('Estadías: 0. Cobros: 0. Tickets anteriores: eliminados de la base activa.')


if __name__ == '__main__':
    main()
