from datetime import datetime, timedelta, timezone
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pwdlib import PasswordHash
from .config import JWT_EXPIRE_MINUTES, JWT_SECRET
from .database import SessionLocal
from .models import Usuario

password_hash = PasswordHash.recommended()
bearer = HTTPBearer(auto_error=False)

def hash_password(value: str) -> str:
    return password_hash.hash(value)

def verify_password(value: str, hashed: str) -> bool:
    return password_hash.verify(value, hashed)

def create_access_token(user_id: int, role: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {"sub": str(user_id), "role": role, "iat": now, "exp": now + timedelta(minutes=JWT_EXPIRE_MINUTES)}
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")

def current_user(credentials: HTTPAuthorizationCredentials | None = Depends(bearer)) -> Usuario:
    if not credentials:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token requerido")
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=["HS256"])
        user_id = int(payload["sub"])
    except (jwt.InvalidTokenError, KeyError, ValueError) as error:
        raise HTTPException(status_code=401, detail="Token inválido o expirado") from error
    with SessionLocal() as db:
        user = db.get(Usuario, user_id)
        if not user or user.estado != "ACTIVO":
            raise HTTPException(status_code=403, detail="Usuario inactivo o inexistente")
        db.expunge(user)
        return user

def require_roles(*roles: str):
    def dependency(user: Usuario = Depends(current_user)) -> Usuario:
        assigned = {item.strip() for item in user.rol.split(',')}
        if not assigned.intersection(roles):
            raise HTTPException(status_code=403, detail="Permisos insuficientes")
        return user
    return dependency
