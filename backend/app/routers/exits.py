from datetime import datetime, timezone
from decimal import Decimal, ROUND_CEILING
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import Cobro, Estadia, Tarifa
from ..schemas import ExitQuote, ExitRequest
from ..security import current_user, require_roles

router = APIRouter(prefix="/exits", tags=["salidas y cobros"])

def _find_stay(payload: ExitRequest, db: Session, lock: bool = False) -> Estadia:
    if not payload.ticket and payload.id_estadia is None: raise HTTPException(422, "Indique ticket o id_estadia")
    query = select(Estadia).where(Estadia.codigo_ticket == payload.ticket if payload.ticket else Estadia.id_estadia == payload.id_estadia)
    if lock: query = query.with_for_update()
    stay = db.scalar(query)
    if not stay: raise HTTPException(404, "Estadía no encontrada")
    if stay.estado != "ABIERTA": raise HTTPException(409, "La estadía ya está cerrada")
    return stay

def _quote(stay: Estadia, tariff: Tarifa, when: datetime) -> ExitQuote:
    minutes = max(0, int((when - stay.fecha_hora_ingreso).total_seconds() // 60))
    charged = max(0, minutes - tariff.tolerancia_minutos)
    blocks = (Decimal(charged) / Decimal(tariff.fraccion_minutos)).to_integral_value(rounding=ROUND_CEILING) if charged else Decimal(0)
    amount = (blocks * tariff.valor_base).quantize(Decimal("0.01"))
    return ExitQuote(id_estadia=stay.id_estadia, codigo_ticket=stay.codigo_ticket, fecha_hora_ingreso=stay.fecha_hora_ingreso, fecha_hora_salida=when, minutos_permanencia=minutes, minutos_cobrados=charged, monto=amount, tolerancia_aplicada=minutes <= tariff.tolerancia_minutos)

@router.post("/quote", response_model=ExitQuote)
def quote(payload: ExitRequest, db: Session = Depends(get_db), _: object = Depends(require_roles("ADMINISTRADOR", "OPERADOR", "CAJERO", "SUPERVISOR", "GERENCIA"))):
    stay = _find_stay(payload, db); tariff = db.get(Tarifa, stay.id_tarifa)
    if not tariff: raise HTTPException(422, "La estadía no tiene tarifa válida")
    return _quote(stay, tariff, datetime.now(timezone.utc))

