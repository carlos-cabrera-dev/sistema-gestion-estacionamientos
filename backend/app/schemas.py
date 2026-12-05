from datetime import date, datetime
from decimal import Decimal
from pydantic import BaseModel, ConfigDict, EmailStr, Field

class RegisterRequest(BaseModel):
    nombres: str = Field(min_length=2, max_length=120); correo: EmailStr; username: str = Field(min_length=3, max_length=50); password: str = Field(min_length=8, max_length=128); rol: str = "OPERADOR"
class LoginRequest(BaseModel):
    username: str; password: str
class TokenResponse(BaseModel):
    access_token: str; token_type: str = "bearer"
class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id_usuario: int; nombres: str; correo: str; username: str | None; rol: str; estado: str
class SpaceCreate(BaseModel):
    id_estacionamiento: int; codigo: str = Field(min_length=1, max_length=30); tamano: str; habilitado: bool = True
class SpaceUpdate(BaseModel):
    codigo: str | None = Field(default=None, min_length=1, max_length=30); tamano: str | None = None; habilitado: bool | None = None
class SpaceResponse(SpaceCreate):
    model_config = ConfigDict(from_attributes=True)
    id_espacio: int; disponible: bool = True; placa: str | None = None
class TariffCreate(BaseModel):
    nombre: str = Field(min_length=2, max_length=80); tamano: str = Field(pattern="^(MEDIANO|GRANDE)$"); valor_base: Decimal = Field(ge=0); fraccion_minutos: int = Field(gt=0); tolerancia_minutos: int = Field(ge=0); vigencia_desde: date; vigencia_hasta: date | None = None
class TariffUpdate(BaseModel):
    nombre: str | None = Field(default=None, min_length=2, max_length=80); tamano: str | None = Field(default=None, pattern="^(MEDIANO|GRANDE)$"); valor_base: Decimal | None = Field(default=None, ge=0); fraccion_minutos: int | None = Field(default=None, gt=0); tolerancia_minutos: int | None = Field(default=None, ge=0); vigencia_desde: date | None = None; vigencia_hasta: date | None = None
class TariffResponse(TariffCreate):
    model_config = ConfigDict(from_attributes=True)
    id_tarifa: int
class UserUpdate(BaseModel):
    nombres: str | None = Field(default=None, min_length=2, max_length=120); correo: EmailStr | None = None; rol: str | None = None; roles: list[str] | None = None; estado: str | None = None; password: str | None = Field(default=None, min_length=8, max_length=128)
class EntryRequest(BaseModel):
    placa: str = Field(min_length=3, max_length=10, pattern="^[A-Z0-9-]+$"); tipo_vehiculo: str = Field(pattern="^AUTOMOVIL$"); tamano: str = Field(pattern="^(MEDIANO|GRANDE)$"); id_espacio: int; id_tarifa: int
class EntryResponse(BaseModel):
    id_estadia: int; codigo_ticket: str; id_vehiculo: int; id_espacio: int; id_tarifa: int; fecha_hora_ingreso: datetime; estado: str
class ExitQuote(BaseModel):
    id_estadia: int; codigo_ticket: str; fecha_hora_ingreso: datetime; fecha_hora_salida: datetime; minutos_permanencia: int; minutos_cobrados: int; monto: Decimal; tolerancia_aplicada: bool
class ExitRequest(BaseModel):
    ticket: str | None = None; id_estadia: int | None = None
class PaymentRequest(ExitRequest):
    medio_pago: str = Field(default="EFECTIVO", pattern="^(EFECTIVO|TARJETA|TRANSFERENCIA)$")
    monto_recibido: Decimal | None = Field(default=None, ge=0)
class ReceiptResponse(ExitQuote):
    id_cobro: int | None = None; medio_pago: str | None = None; estado_pago: str; monto_recibido: Decimal | None = None; cambio: Decimal = Decimal("0.00"); placa: str | None = None; tipo_vehiculo: str | None = None; tarifa: str | None = None
