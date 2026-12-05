from datetime import datetime, timezone
from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import Auditoria, Estadia, Espacio, Tarifa, Vehiculo
from ..schemas import EntryRequest, EntryResponse
from ..security import require_roles
from .tariffs import local_today

router = APIRouter(prefix="/entries", tags=["ingresos"])

@router.post("", response_model=EntryResponse, status_code=201)
def register_entry(payload: EntryRequest, db: Session = Depends(get_db), user = Depends(require_roles("ADMINISTRADOR", "OPERADOR", "CAJERO"))):
    """Registra vehículo y estadía en una transacción; bloquea la plaza seleccionada."""
    try:
        space = db.scalar(select(Espacio).where(Espacio.id_espacio == payload.id_espacio).with_for_update())
        if not space or not space.habilitado: raise HTTPException(409, "La plaza no está habilitada")
        occupied = db.scalar(select(Estadia.id_estadia).where(Estadia.id_espacio == space.id_espacio, Estadia.estado == "ABIERTA").with_for_update())
        if occupied: raise HTTPException(409, "La plaza ya está ocupada")
        tariff = db.get(Tarifa, payload.id_tarifa)
        if not tariff: raise HTTPException(404, "Tarifa no encontrada")
        if not tariff.activa or tariff.vigencia_desde > local_today() or (tariff.vigencia_hasta and tariff.vigencia_hasta < local_today()):
            raise HTTPException(409, "La tarifa cambió o ya no está vigente. Actualice la disponibilidad")
        if tariff.tamano != space.tamano or payload.tamano != space.tamano: raise HTTPException(422, "El tamaño del vehículo, la plaza y la tarifa deben coincidir")
        vehicle = db.scalar(select(Vehiculo).where(func.replace(Vehiculo.placa, "-", "") == payload.placa).with_for_update())
        if not vehicle:
            vehicle = Vehiculo(placa=payload.placa.upper(), tipo_vehiculo=payload.tipo_vehiculo, tamano=payload.tamano); db.add(vehicle); db.flush()
        active_vehicle = db.scalar(select(Estadia.id_estadia).where(Estadia.id_vehiculo == vehicle.id_vehiculo, Estadia.estado == "ABIERTA").with_for_update())
        if active_vehicle: raise HTTPException(409, "El vehículo ya tiene una estadía activa")
        vehicle.tamano = payload.tamano
        vehicle.tipo_vehiculo = payload.tipo_vehiculo
        stay = Estadia(codigo_ticket=f"T-{datetime.now(timezone.utc):%Y%m%d%H%M%S}-{uuid4().hex[:6].upper()}", fecha_hora_ingreso=datetime.now(timezone.utc), estado="ABIERTA", id_vehiculo=vehicle.id_vehiculo, id_espacio=space.id_espacio, id_tarifa=tariff.id_tarifa)
        db.add(stay); db.flush(); db.add(Auditoria(id_usuario=user.id_usuario, accion="CREAR", entidad="ESTADIA", entidad_id=stay.id_estadia, detalle="Ingreso registrado", fecha_hora=datetime.now(timezone.utc))); db.commit(); db.refresh(stay)
        return stay
    except HTTPException: db.rollback(); raise
    except IntegrityError as error: db.rollback(); raise HTTPException(409, "No se pudo registrar la estadía; intente nuevamente") from error

@router.get("", response_model=list[EntryResponse])
def find_entries(placa: str | None = Query(default=None), ticket: str | None = Query(default=None), db: Session = Depends(get_db), _: object = Depends(require_roles("ADMINISTRADOR", "OPERADOR", "CAJERO", "SUPERVISOR", "GERENCIA"))):
    query = select(Estadia)
    if placa: query = query.join(Vehiculo).where(Vehiculo.placa == placa.upper())
    if ticket: query = query.where(Estadia.codigo_ticket == ticket)
    return list(db.scalars(query.order_by(Estadia.fecha_hora_ingreso.desc())))
