from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import Auditoria, Tarifa
from ..schemas import TariffCreate, TariffResponse, TariffUpdate
from ..security import require_roles

router = APIRouter(prefix="/tariffs", tags=["tarifas"])
READ = ("ADMINISTRADOR", "OPERADOR", "CAJERO", "SUPERVISOR", "GERENCIA")

@router.get("", response_model=list[TariffResponse])
def list_tariffs(db: Session = Depends(get_db), _: object = Depends(require_roles(*READ))): return list(db.scalars(select(Tarifa).order_by(Tarifa.id_tarifa)))

@router.post("", response_model=TariffResponse, status_code=201)
def create_tariff(payload: TariffCreate, db: Session = Depends(get_db), user = Depends(require_roles("ADMINISTRADOR"))):
    if payload.vigencia_hasta and payload.vigencia_hasta < payload.vigencia_desde: raise HTTPException(422, "La vigencia final no puede ser anterior a la inicial")
    tariff = Tarifa(**payload.model_dump()); db.add(tariff); db.flush(); db.add(Auditoria(id_usuario=user.id_usuario, accion="CREAR", entidad="TARIFA", entidad_id=tariff.id_tarifa, detalle="Tarifa creada", fecha_hora=datetime.now(timezone.utc))); db.commit(); db.refresh(tariff); return tariff

@router.patch("/{tariff_id}", response_model=TariffResponse)
def update_tariff(tariff_id: int, payload: TariffUpdate, db: Session = Depends(get_db), user = Depends(require_roles("ADMINISTRADOR"))):
    tariff = db.get(Tarifa, tariff_id)
    if not tariff: raise HTTPException(404, "Tarifa no encontrada")
    changes = payload.model_dump(exclude_unset=True); start = changes.get("vigencia_desde", tariff.vigencia_desde); end = changes.get("vigencia_hasta", tariff.vigencia_hasta)
    if end and end < start: raise HTTPException(422, "La vigencia final no puede ser anterior a la inicial")
    for key, value in changes.items(): setattr(tariff, key, value)
    db.add(Auditoria(id_usuario=user.id_usuario, accion="ACTUALIZAR", entidad="TARIFA", entidad_id=tariff.id_tarifa, detalle="Tarifa actualizada", fecha_hora=datetime.now(timezone.utc))); db.commit(); db.refresh(tariff); return tariff
