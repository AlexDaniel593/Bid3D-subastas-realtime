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
    nombre_articulo: str | None = Field(
        default=None,
        min_length=3,
        max_length=150,
        description="Nombre del bien subastable",
        examples=["Cámara Leica M3 Edición Especial"],
    )
    categoria: str | None = Field(
        default=None,
        max_length=50,
        description="Categoría del bien",
        examples=["Fotografía"],
    )
    ficha_tecnica: str | None = Field(
        default=None,
        description="Descripción técnica o histórica del bien",
        examples=["Lente 50mm f/2, estado de colección"],
    )
    precio_sugerido: Decimal | None = Field(
        default=None,
        gt=0,
        description="Precio sugerido mayor a 0",
        examples=["1500.00"],
    )

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "nombre_articulo": "Cámara Leica M3 Edición Especial",
                "precio_sugerido": "1500.00",
            }
        }
    )


class ValidarBienRequest(BaseModel):
    estado_aprobacion: Literal["APROBADO", "RECHAZADO"] = Field(
        description="Resultado de la validación técnica",
        examples=["APROBADO"],
    )
    observaciones_validacion: str | None = Field(
        default=None,
        max_length=255,
        description="Observaciones del administrador; obligatorias al rechazar",
        examples=["Malla y texturas verificadas sin deformaciones"],
    )

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "estado_aprobacion": "APROBADO",
                "observaciones_validacion": "Malla y texturas verificadas sin deformaciones",
            }
        }
    )


class BienResponse(BaseModel):
    id_bien: UUID = Field(description="UUID del bien")
    id_usuario: UUID = Field(description="UUID del proveedor propietario")
    nombre_articulo: str = Field(description="Nombre del bien subastable")
    categoria: str | None = Field(description="Categoría del bien")
    ficha_tecnica: str | None = Field(description="Descripción técnica del bien")
    precio_sugerido: Decimal = Field(description="Precio sugerido")
    archivo_3d_glb: str = Field(description="Ruta pública del modelo 3D")
    imagenes_2d: list[str] = Field(description="Rutas públicas de imágenes 2D de respaldo")
    estado_aprobacion: str = Field(description="Estado de aprobación del bien")
    observaciones_validacion: str | None = Field(
        description="Observaciones de la validación técnica"
    )
    id_admin_validador: UUID | None = Field(
        description="UUID del administrador que validó el bien"
    )
    fecha_validacion: datetime | None = Field(description="Fecha de validación")
    fecha_creacion: datetime = Field(description="Fecha de creación")

    model_config = ConfigDict(from_attributes=True)
