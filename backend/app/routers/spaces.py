from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import Auditoria, Espacio, Estadia, Vehiculo
from ..schemas import SpaceCreate, SpaceResponse, SpaceUpdate
from ..security import require_roles

router = APIRouter(prefix="/spaces", tags=["espacios"])

@router.get("", response_model=list[SpaceResponse])
def list_spaces(db: Session = Depends(get_db), _: object = Depends(require_roles("ADMINISTRADOR", "OPERADOR", "CAJERO", "SUPERVISOR", "GERENCIA"))):
    occupied = select(Estadia.id_estadia).where(Estadia.id_espacio == Espacio.id_espacio, Estadia.estado == "ABIERTA").exists()
    active_plate = select(Vehiculo.placa).join(Estadia, Estadia.id_vehiculo == Vehiculo.id_vehiculo).where(Estadia.id_espacio == Espacio.id_espacio, Estadia.estado == "ABIERTA").limit(1).scalar_subquery()
    rows = db.execute(select(Espacio, (~occupied).label("disponible"), active_plate.label("placa")).order_by(Espacio.id_espacio))
    return [{**space.__dict__, "disponible": bool(disponible and space.habilitado), "placa": placa} for space, disponible, placa in rows]

@router.post("", response_model=SpaceResponse, status_code=201)
def create_space(payload: SpaceCreate, db: Session = Depends(get_db), _: object = Depends(require_roles("ADMINISTRADOR", "SUPERVISOR"))):
    space = Espacio(**payload.model_dump()); db.add(space)
    try: db.commit()
    except IntegrityError as error: db.rollback(); raise HTTPException(409, "Código de espacio duplicado") from error
    db.refresh(space); return space

@router.patch("/{space_id}", response_model=SpaceResponse)
def update_space(space_id: int, payload: SpaceUpdate, db: Session = Depends(get_db), user = Depends(require_roles("ADMINISTRADOR", "SUPERVISOR"))):
    space = db.get(Espacio, space_id)
    if not space: raise HTTPException(404, "Espacio no encontrado")
    changes = payload.model_dump(exclude_unset=True)
    if changes.get("habilitado") is False:
        active = db.scalar(select(Estadia.id_estadia).where(Estadia.id_espacio == space_id, Estadia.estado == "ABIERTA"))
        if active: raise HTTPException(409, "No se puede deshabilitar una plaza con estadía activa")
    for key, value in changes.items(): setattr(space, key, value)
    try: db.commit()
    except IntegrityError as error: db.rollback(); raise HTTPException(409, "Código de espacio duplicado") from error
    db.refresh(space)
    db.add(Auditoria(id_usuario=user.id_usuario, accion="ACTUALIZAR", entidad="ESPACIO", entidad_id=space.id_espacio, detalle="Espacio actualizado", fecha_hora=datetime.now(timezone.utc)))
    db.commit()
    return space
