from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, text
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import Auditoria, Tarifa
from ..schemas import TariffCreate, TariffResponse, TariffUpdate
from ..security import require_roles

router = APIRouter(prefix="/tariffs", tags=["tarifas"])
READ = ("ADMINISTRADOR", "OPERADOR", "CAJERO", "SUPERVISOR", "GERENCIA")

def local_today():
    return datetime.now(timezone(timedelta(hours=-5))).date()

@router.get("", response_model=list[TariffResponse])
def list_tariffs(db: Session = Depends(get_db), _: object = Depends(require_roles(*READ))):
    return list(db.scalars(select(Tarifa).where(
        Tarifa.activa.is_(True), Tarifa.vigencia_desde <= local_today(),
        (Tarifa.vigencia_hasta.is_(None) | (Tarifa.vigencia_hasta >= local_today())),
    ).order_by(Tarifa.tamano)))

def save_version(db, user, values, expected_id=None):
    db.execute(text("SELECT pg_advisory_xact_lock(hashtext(:key))"), {"key": "tariff:current"})
    current = db.scalar(select(Tarifa).where(Tarifa.tamano == values["tamano"], Tarifa.activa.is_(True)))
    if expected_id is not None and (current is None or current.id_tarifa != expected_id):
        raise HTTPException(409, "La tarifa cambió. Actualice la pantalla y vuelva a editarla")
    other = db.scalar(select(Tarifa).where(Tarifa.tamano != values["tamano"], Tarifa.activa.is_(True)))
    if other:
        new_rate = values["valor_base"] / values["fraccion_minutos"]
        other_rate = other.valor_base / other.fraccion_minutos
        if (values["tamano"] == "GRANDE" and new_rate <= other_rate) or (values["tamano"] == "MEDIANO" and new_rate >= other_rate):
            raise HTTPException(422, "Para una misma duración, la tarifa de grandes debe ser mayor que la de medianos")
    if values["vigencia_desde"] > local_today() or (values.get("vigencia_hasta") and values["vigencia_hasta"] < local_today()):
        raise HTTPException(422, "La tarifa actual debe estar vigente hoy")
    if values.get("vigencia_hasta") and values["vigencia_hasta"] < values["vigencia_desde"]:
        raise HTTPException(422, "La vigencia final no puede ser anterior a la inicial")
    if current:
        current.activa = False
        db.flush()
    tariff = Tarifa(**values, activa=True)
    db.add(tariff)
    db.flush()
    db.add(Auditoria(id_usuario=user.id_usuario, accion="ACTUALIZAR" if current else "CREAR", entidad="TARIFA", entidad_id=tariff.id_tarifa, detalle=f"Tarifa actual {tariff.tamano}: {tariff.valor_base} por {tariff.fraccion_minutos} minutos", fecha_hora=datetime.now(timezone.utc)))
    db.commit()
    db.refresh(tariff)
    return tariff

@router.post("", response_model=TariffResponse, status_code=201)
def create_tariff(payload: TariffCreate, db: Session = Depends(get_db), user=Depends(require_roles("ADMINISTRADOR"))):
    return save_version(db, user, payload.model_dump())

@router.patch("/{tariff_id}", response_model=TariffResponse)
def update_tariff(tariff_id: int, payload: TariffUpdate, db: Session = Depends(get_db), user=Depends(require_roles("ADMINISTRADOR"))):
    old = db.get(Tarifa, tariff_id)
    if not old:
        raise HTTPException(404, "Tarifa no encontrada")
    changes = payload.model_dump(exclude_unset=True)
    if any(value is None for key, value in changes.items() if key != "vigencia_hasta"):
        raise HTTPException(422, "Los campos de tarifa no pueden quedar vacíos")
    if changes.get("tamano", old.tamano) != old.tamano:
        raise HTTPException(422, "Edite la tarifa del tamaño correspondiente")
    values = TariffCreate.model_validate({**TariffResponse.model_validate(old).model_dump(), **changes}).model_dump()
    values["vigencia_desde"] = local_today()
    return save_version(db, user, values, expected_id=tariff_id)
