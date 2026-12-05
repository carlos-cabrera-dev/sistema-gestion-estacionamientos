from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import Auditoria, Usuario
from ..schemas import UserResponse, UserUpdate
from ..security import hash_password, require_roles

router = APIRouter(prefix="/users", tags=["usuarios"])
ROLES = {"ADMINISTRADOR", "OPERADOR", "CAJERO", "SUPERVISOR", "GERENCIA"}; ESTADOS = {"ACTIVO", "INACTIVO", "BLOQUEADO"}

@router.get("", response_model=list[UserResponse])
def list_users(db: Session = Depends(get_db), _: object = Depends(require_roles("ADMINISTRADOR"))): return list(db.scalars(select(Usuario).order_by(Usuario.id_usuario)))

@router.patch("/{user_id}", response_model=UserResponse)
def update_user(user_id: int, payload: UserUpdate, db: Session = Depends(get_db), user = Depends(require_roles("ADMINISTRADOR"))):
    target = db.get(Usuario, user_id)
    if not target: raise HTTPException(404, "Usuario no encontrado")
    changes = payload.model_dump(exclude_unset=True); role = changes.pop("rol", None); roles = changes.pop("roles", None); state = changes.pop("estado", None); password = changes.pop("password", None)
    if role is not None and role not in ROLES: raise HTTPException(422, "Rol inválido")
    if roles is not None and (not roles or not set(roles).issubset(ROLES)): raise HTTPException(422, "Roles inválidos")
    if state is not None and state not in ESTADOS: raise HTTPException(422, "Estado inválido")
    if target.id_usuario == user.id_usuario and state is not None and state != "ACTIVO":
        raise HTTPException(409, "No puede bloquear o desactivar su propia cuenta")
    if password is not None: target.password_hash = hash_password(password)
    if role is not None: target.rol = role
    if roles is not None: target.rol = ','.join(dict.fromkeys(roles))
    if state is not None: target.estado = state
    for key, value in changes.items(): setattr(target, key, str(value) if key == "correo" else value)
    db.add(Auditoria(id_usuario=user.id_usuario, accion="ACTUALIZAR", entidad="USUARIO", entidad_id=target.id_usuario, detalle="Usuario actualizado", fecha_hora=datetime.now(timezone.utc)))
    try: db.commit()
    except IntegrityError as error: db.rollback(); raise HTTPException(409, "No se pudo guardar el usuario. Revise el correo y los valores seleccionados") from error
    db.refresh(target); return target
