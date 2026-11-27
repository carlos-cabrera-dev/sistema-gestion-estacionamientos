from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import Espacio
from ..schemas import SpaceCreate, SpaceResponse, SpaceUpdate
from ..security import require_roles

router = APIRouter(prefix="/spaces", tags=["espacios"])

@router.get("", response_model=list[SpaceResponse])
def list_spaces(db: Session = Depends(get_db), _: object = Depends(require_roles("ADMINISTRADOR", "OPERADOR", "CAJERO", "SUPERVISOR", "GERENCIA"))): return list(db.scalars(select(Espacio).order_by(Espacio.id_espacio)))

@router.post("", response_model=SpaceResponse, status_code=201)
def create_space(payload: SpaceCreate, db: Session = Depends(get_db), _: object = Depends(require_roles("ADMINISTRADOR", "SUPERVISOR"))):
    space = Espacio(**payload.model_dump()); db.add(space)
    try: db.commit()
    except IntegrityError as error: db.rollback(); raise HTTPException(409, "Código de espacio duplicado") from error
    db.refresh(space); return space

@router.patch("/{space_id}", response_model=SpaceResponse)
def update_space(space_id: int, payload: SpaceUpdate, db: Session = Depends(get_db), _: object = Depends(require_roles("ADMINISTRADOR", "SUPERVISOR"))):
    space = db.get(Espacio, space_id)
    if not space: raise HTTPException(404, "Espacio no encontrado")
    for key, value in payload.model_dump(exclude_unset=True).items(): setattr(space, key, value)
    try: db.commit()
    except IntegrityError as error: db.rollback(); raise HTTPException(409, "Código de espacio duplicado") from error
    db.refresh(space); return space
