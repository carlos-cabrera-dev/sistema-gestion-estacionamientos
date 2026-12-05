from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import Usuario
from ..schemas import LoginRequest, RegisterRequest, TokenResponse, UserResponse
from ..security import create_access_token, current_user, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["autenticación"])

@router.post("/register", response_model=UserResponse, status_code=201)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    roles = [item.strip() for item in payload.rol.split(',')]
    if not roles or not set(roles).issubset({"ADMINISTRADOR", "OPERADOR", "CAJERO", "SUPERVISOR", "GERENCIA"}):
        raise HTTPException(400, "Rol inválido")
    user = Usuario(nombres=payload.nombres, correo=str(payload.correo).lower(), username=payload.username.lower(), password_hash=hash_password(payload.password), rol=','.join(dict.fromkeys(roles)), estado="ACTIVO")
    db.add(user)
    try: db.commit()
    except IntegrityError as error:
        db.rollback(); raise HTTPException(409, "Correo o username ya registrado") from error
    db.refresh(user); return user

@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.scalar(select(Usuario).where(Usuario.username == payload.username.lower()))
    if not user or not user.password_hash or not verify_password(payload.password, user.password_hash) or user.estado != "ACTIVO":
        raise HTTPException(401, "Credenciales inválidas")
    return TokenResponse(access_token=create_access_token(user.id_usuario, user.rol))

@router.get("/me", response_model=UserResponse)
def me(user: Usuario = Depends(current_user)): return user
