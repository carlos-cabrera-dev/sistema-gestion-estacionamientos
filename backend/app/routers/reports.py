from datetime import date, datetime, time, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import Cobro, Estadia, Espacio, Vehiculo
from ..security import require_roles

router = APIRouter(prefix="/reports", tags=["reportes"])
ECUADOR = timezone(timedelta(hours=-5))

def bounds(desde: date, hasta: date):
    if hasta < desde:
        raise HTTPException(422, "La fecha final no puede ser anterior a la inicial")
    return datetime.combine(desde, time.min, ECUADOR), datetime.combine(hasta + timedelta(days=1), time.min, ECUADOR)

@router.get("/occupancy")
def occupancy(desde: date = Query(...), hasta: date = Query(...), db: Session = Depends(get_db), _: object = Depends(require_roles("ADMINISTRADOR", "SUPERVISOR", "GERENCIA"))):
    start, end = bounds(desde, hasta)
    total = db.scalar(select(func.count(Espacio.id_espacio))) or 0
    occupied = db.scalar(select(func.count(func.distinct(Estadia.id_espacio))).where(Estadia.fecha_hora_ingreso < end, (Estadia.fecha_hora_salida.is_(None) | (Estadia.fecha_hora_salida > start)))) or 0
    active = select(Estadia.id_estadia).where(Estadia.id_espacio == Espacio.id_espacio, Estadia.estado == "ABIERTA").exists()
    current = db.scalar(select(func.count(Espacio.id_espacio)).where(active)) or 0
    disabled = db.scalar(select(func.count(Espacio.id_espacio)).where(Espacio.habilitado.is_(False), ~active)) or 0
    return {"desde": desde, "hasta": hasta, "total_espacios": total, "espacios_ocupados": occupied, "porcentaje_ocupacion": round(occupied / total * 100, 2) if total else 0, "actual": {"ocupadas": current, "disponibles": total - current - disabled, "fuera_servicio": disabled}}

@router.get("/movements")
def movements(desde: date = Query(...), hasta: date = Query(...), db: Session = Depends(get_db), _: object = Depends(require_roles("ADMINISTRADOR", "SUPERVISOR", "GERENCIA"))):
    start, end = bounds(desde, hasta)
    # Incluye ingresos y salidas ocurridos en el período.
    rows = db.execute(select(Estadia, Vehiculo.placa, Espacio.codigo).join(Vehiculo).join(Espacio).where(
        ((Estadia.fecha_hora_ingreso >= start) & (Estadia.fecha_hora_ingreso < end)) |
        ((Estadia.fecha_hora_salida >= start) & (Estadia.fecha_hora_salida < end))
    ).order_by(Estadia.fecha_hora_ingreso.desc())).all()
    return {"desde": desde, "hasta": hasta, "total": len(rows), "movimientos": [{"ticket": stay.codigo_ticket, "placa": placa, "plaza": code, "ingreso": stay.fecha_hora_ingreso, "salida": stay.fecha_hora_salida, "estado": stay.estado} for stay, placa, code in rows]}

@router.get("/revenue")
def revenue(desde: date = Query(...), hasta: date = Query(...), db: Session = Depends(get_db), _: object = Depends(require_roles("ADMINISTRADOR", "SUPERVISOR", "GERENCIA"))):
    start, end = bounds(desde, hasta)
    rows = db.execute(select(Cobro.medio_pago, func.count(Cobro.id_cobro), func.sum(Cobro.monto_pagado)).where(Cobro.fecha_hora_pago >= start, Cobro.fecha_hora_pago < end).group_by(Cobro.medio_pago).order_by(Cobro.medio_pago)).all()
    return {"desde": desde, "hasta": hasta, "cantidad_cobros": sum(count for _, count, _ in rows), "total_recaudado": sum((amount for _, _, amount in rows), 0), "por_medio": [{"medio_pago": method, "cantidad": count, "total": amount} for method, count, amount in rows]}
