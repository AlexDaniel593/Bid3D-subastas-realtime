from datetime import datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field


EstadoAprobacion = Literal[
    "BORRADOR",
    "PENDIENTE_VALIDACION",
    "APROBADO",
    "RECHAZADO",
]


class BienUpdate(BaseModel):
    nombre_articulo: str | None = Field(default=None, min_length=3, max_length=150)
    categoria: str | None = Field(default=None, max_length=50)
    ficha_tecnica: str | None = None
    precio_sugerido: Decimal | None = Field(default=None, gt=0)


class ValidarBienRequest(BaseModel):
    estado_aprobacion: Literal["APROBADO", "RECHAZADO"]
    observaciones_validacion: str | None = Field(default=None, max_length=255)


class BienResponse(BaseModel):
    id_bien: UUID
    id_usuario: UUID
    nombre_articulo: str
    categoria: str | None
    ficha_tecnica: str | None
    precio_sugerido: Decimal
    archivo_3d_glb: str
    imagenes_2d: list[str]
    estado_aprobacion: str
    observaciones_validacion: str | None
    id_admin_validador: UUID | None
    fecha_validacion: datetime | None
    fecha_creacion: datetime

    model_config = ConfigDict(from_attributes=True)
