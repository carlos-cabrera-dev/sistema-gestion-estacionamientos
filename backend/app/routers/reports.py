from datetime import date, datetime, time, timezone
from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import Cobro, Estadia, Espacio, Estacionamiento, Vehiculo
from ..security import require_roles

router = APIRouter(prefix="/reports", tags=["reportes"])

def bounds(desde: date, hasta: date):
    return datetime.combine(desde, time.min, timezone.utc), datetime.combine(hasta, time.max, timezone.utc)

@router.get("/occupancy")
def occupancy(desde: date = Query(...), hasta: date = Query(...), db: Session = Depends(get_db), _: object = Depends(require_roles("ADMINISTRADOR", "SUPERVISOR", "GERENCIA"))):
    start, end = bounds(desde, hasta)
    total = db.scalar(select(func.count(Espacio.id_espacio))) or 0
    occupied = db.scalar(select(func.count(func.distinct(Estadia.id_espacio))).where(Estadia.fecha_hora_ingreso <= end, func.coalesce(Estadia.fecha_hora_salida, datetime.max.replace(tzinfo=timezone.utc)) >= start)) or 0
    return {"desde": desde, "hasta": hasta, "total_espacios": total, "espacios_ocupados": occupied, "porcentaje_ocupacion": round((occupied / total) * 100, 2) if total else 0}

@router.get("/movements")
def movements(desde: date = Query(...), hasta: date = Query(...), db: Session = Depends(get_db), _: object = Depends(require_roles("ADMINISTRADOR", "SUPERVISOR", "GERENCIA"))):
    start, end = bounds(desde, hasta)
    rows = db.execute(select(Estadia, Vehiculo.placa).join(Vehiculo).where(Estadia.fecha_hora_ingreso.between(start, end)).order_by(Estadia.fecha_hora_ingreso)).all()
    return {"desde": desde, "hasta": hasta, "total": len(rows), "movimientos": [{"ticket": stay.codigo_ticket, "placa": placa, "ingreso": stay.fecha_hora_ingreso, "salida": stay.fecha_hora_salida, "estado": stay.estado} for stay, placa in rows]}

@router.get("/revenue")
def revenue(desde: date = Query(...), hasta: date = Query(...), db: Session = Depends(get_db), _: object = Depends(require_roles("ADMINISTRADOR", "SUPERVISOR", "GERENCIA"))):
    start, end = bounds(desde, hasta)
    total = db.scalar(select(func.coalesce(func.sum(Cobro.monto_pagado), 0)).where(Cobro.fecha_hora_pago.between(start, end)))
    count = db.scalar(select(func.count(Cobro.id_cobro)).where(Cobro.fecha_hora_pago.between(start, end))) or 0
    return {"desde": desde, "hasta": hasta, "cantidad_cobros": count, "total_recaudado": total}
