from datetime import datetime, timezone
from decimal import Decimal, ROUND_CEILING
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import Auditoria, Cobro, Estadia, Tarifa, Vehiculo
from ..schemas import ExitQuote, ExitRequest, PaymentRequest, ReceiptResponse
from ..security import current_user, require_roles

router = APIRouter(prefix="/exits", tags=["salidas y cobros"])

def _find_stay(payload: ExitRequest, db: Session, lock: bool = False) -> Estadia:
    if sum(value is not None and value != '' for value in (payload.ticket, payload.id_estadia, payload.placa)) != 1:
        raise HTTPException(422, "Indique solamente ticket, placa o id_estadia")
    if payload.placa:
        query = select(Estadia).join(Vehiculo).where(func.replace(Vehiculo.placa, "-", "") == payload.placa, Estadia.estado == "ABIERTA")
    else:
        query = select(Estadia).where(Estadia.codigo_ticket == payload.ticket if payload.ticket else Estadia.id_estadia == payload.id_estadia)
    if lock: query = query.with_for_update()
    stay = db.scalar(query)
    if not stay: raise HTTPException(404, "Estadía no encontrada")
    if stay.estado != "ABIERTA": raise HTTPException(409, "La estadía ya está cerrada")
    return stay

def _quote(stay: Estadia, tariff: Tarifa, when: datetime) -> ExitQuote:
    seconds = max(Decimal(0), Decimal(str((when - stay.fecha_hora_ingreso).total_seconds())))
    minutes = int(seconds // 60)
    charged = max(0, minutes - tariff.tolerancia_minutos)
    # La tolerancia evita fracciones adicionales, pero no elimina el cargo mínimo.
    charged_seconds = max(Decimal(0), seconds - Decimal(tariff.tolerancia_minutos * 60))
    blocks = max(Decimal(1), (charged_seconds / Decimal(tariff.fraccion_minutos * 60)).to_integral_value(rounding=ROUND_CEILING))
    amount = (blocks * tariff.valor_base).quantize(Decimal("0.01"))
    return ExitQuote(id_estadia=stay.id_estadia, codigo_ticket=stay.codigo_ticket, fecha_hora_ingreso=stay.fecha_hora_ingreso, fecha_hora_salida=when, minutos_permanencia=minutes, minutos_cobrados=charged, monto=amount, tolerancia_aplicada=minutes <= tariff.tolerancia_minutos)

@router.post("/quote", response_model=ExitQuote)
def quote(payload: ExitRequest, db: Session = Depends(get_db), _: object = Depends(require_roles("ADMINISTRADOR", "OPERADOR", "CAJERO", "SUPERVISOR", "GERENCIA"))):
    stay = _find_stay(payload, db); tariff = db.get(Tarifa, stay.id_tarifa)
    if not tariff: raise HTTPException(422, "La estadía no tiene tarifa válida")
    return _quote(stay, tariff, datetime.now(timezone.utc))

@router.post("/close", response_model=ReceiptResponse)
def close_exit(payload: PaymentRequest, db: Session = Depends(get_db), user = Depends(require_roles("ADMINISTRADOR", "OPERADOR", "CAJERO"))):
    stay = _find_stay(payload, db, lock=True); tariff = db.get(Tarifa, stay.id_tarifa)
    if not tariff: raise HTTPException(422, "La estadía no tiene tarifa válida")
    when = datetime.now(timezone.utc); quote = _quote(stay, tariff, when)
    if payload.monto_esperado is not None and payload.monto_esperado != quote.monto:
        raise HTTPException(409, "El importe cambió con el tiempo transcurrido. Calcule nuevamente antes de cobrar")
    received = payload.monto_recibido if payload.monto_recibido is not None else quote.monto
    if quote.monto > 0 and payload.medio_pago == "EFECTIVO" and received < quote.monto: raise HTTPException(422, "El monto recibido es insuficiente")
    existing = db.scalar(select(Cobro).where(Cobro.id_estadia == stay.id_estadia).with_for_update())
    if existing: raise HTTPException(409, "La estadía ya tiene un cobro")
    stay.fecha_hora_salida = when; stay.estado = "CERRADA"
    cobro = None
    if quote.monto > 0:
        cobro = Cobro(id_estadia=stay.id_estadia, id_usuario=user.id_usuario, monto_pagado=quote.monto, fecha_hora_pago=when, medio_pago=payload.medio_pago); db.add(cobro)
    try:
        db.add(Auditoria(id_usuario=user.id_usuario, accion="CERRAR", entidad="ESTADIA", entidad_id=stay.id_estadia, detalle="Salida y cobro procesados", fecha_hora=when))
        db.commit()
    except IntegrityError as error:
        db.rollback()
        raise HTTPException(409, "No se pudo completar el cobro; intente nuevamente") from error
    vehicle = db.get(Vehiculo, stay.id_vehiculo)
    return ReceiptResponse(**quote.model_dump(), id_cobro=cobro.id_cobro if cobro else None, medio_pago=payload.medio_pago if cobro else None, estado_pago="PAGADO" if cobro else "TOLERANCIA", monto_recibido=received, cambio=max(Decimal("0.00"), received - quote.monto), placa=vehicle.placa if vehicle else None, tipo_vehiculo=vehicle.tipo_vehiculo if vehicle else None, tarifa=tariff.nombre)

