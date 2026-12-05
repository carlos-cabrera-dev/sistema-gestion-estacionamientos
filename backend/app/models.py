"""Modelos ORM alineados con las siete tablas del diagrama ER."""
from sqlalchemy import BigInteger, Boolean, Date, DateTime, ForeignKey, Numeric, String
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

class Base(DeclarativeBase):
    pass

class Estacionamiento(Base):
    __tablename__ = "estacionamiento"
    id_estacionamiento: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    nombre: Mapped[str] = mapped_column(String(100)); ubicacion: Mapped[str] = mapped_column(String(200)); estado: Mapped[str] = mapped_column(String(20))

class Espacio(Base):
    __tablename__ = "espacio"
    id_espacio: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    id_estacionamiento: Mapped[int] = mapped_column(ForeignKey("estacionamiento.id_estacionamiento"))
    codigo: Mapped[str] = mapped_column(String(30)); tamano: Mapped[str] = mapped_column(String(10)); habilitado: Mapped[bool] = mapped_column(Boolean)

class Vehiculo(Base):
    __tablename__ = "vehiculo"
    id_vehiculo: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    placa: Mapped[str] = mapped_column(String(10)); tipo_vehiculo: Mapped[str] = mapped_column(String(30)); tamano: Mapped[str] = mapped_column(String(10))

class Tarifa(Base):
    __tablename__ = "tarifa"
    activa: Mapped[bool] = mapped_column(Boolean, default=False)
    id_tarifa: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    nombre: Mapped[str] = mapped_column(String(80)); tamano: Mapped[str] = mapped_column(String(10)); valor_base: Mapped[float] = mapped_column(Numeric(10, 2)); fraccion_minutos: Mapped[int] = mapped_column(); tolerancia_minutos: Mapped[int] = mapped_column()
    vigencia_desde: Mapped[object] = mapped_column(Date); vigencia_hasta: Mapped[object | None] = mapped_column(Date)

class Estadia(Base):
    __tablename__ = "estadia"
    id_estadia: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    codigo_ticket: Mapped[str] = mapped_column(String(40)); fecha_hora_ingreso: Mapped[object] = mapped_column(DateTime(timezone=True)); fecha_hora_salida: Mapped[object | None] = mapped_column(DateTime(timezone=True)); estado: Mapped[str] = mapped_column(String(20))
    id_vehiculo: Mapped[int] = mapped_column(ForeignKey("vehiculo.id_vehiculo")); id_espacio: Mapped[int] = mapped_column(ForeignKey("espacio.id_espacio")); id_tarifa: Mapped[int] = mapped_column(ForeignKey("tarifa.id_tarifa"))

class Usuario(Base):
    __tablename__ = "usuario"
    id_usuario: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    nombres: Mapped[str] = mapped_column(String(120)); correo: Mapped[str] = mapped_column(String(254)); rol: Mapped[str] = mapped_column(String(30)); estado: Mapped[str] = mapped_column(String(20))
    username: Mapped[str | None] = mapped_column(String(50)); password_hash: Mapped[str | None] = mapped_column(String(255))

class Cobro(Base):
    __tablename__ = "cobro"
    id_cobro: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    id_estadia: Mapped[int] = mapped_column(ForeignKey("estadia.id_estadia")); id_usuario: Mapped[int] = mapped_column(ForeignKey("usuario.id_usuario")); monto_pagado: Mapped[float] = mapped_column(Numeric(10, 2)); fecha_hora_pago: Mapped[object] = mapped_column(DateTime(timezone=True)); medio_pago: Mapped[str] = mapped_column(String(20))

class Auditoria(Base):
    __tablename__ = "auditoria"
    id_auditoria: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    id_usuario: Mapped[int | None] = mapped_column(ForeignKey("usuario.id_usuario"), nullable=True)
    accion: Mapped[str] = mapped_column(String(80)); entidad: Mapped[str] = mapped_column(String(80)); entidad_id: Mapped[int | None] = mapped_column(BigInteger, nullable=True); detalle: Mapped[str] = mapped_column(String(1000)); fecha_hora: Mapped[object] = mapped_column(DateTime(timezone=True))
