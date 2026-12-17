import uuid
from datetime import datetime, timezone
from decimal import Decimal
from sqlalchemy import DateTime, Numeric, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base


class Bien(Base):
    __tablename__ = "bien"

    id_bien: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    id_usuario: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), nullable=False)
    nombre_articulo: Mapped[str] = mapped_column(String(150), nullable=False)
    categoria: Mapped[str | None] = mapped_column(String(50), nullable=True)
    ficha_tecnica: Mapped[str | None] = mapped_column(Text, nullable=True)
    precio_sugerido: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    archivo_3d_glb: Mapped[str] = mapped_column(String(255), nullable=False)
    imagenes_2d: Mapped[list[str]] = mapped_column(JSONB, nullable=False, default=list)
    estado_aprobacion: Mapped[str] = mapped_column(
        String(50), nullable=False, default="PENDIENTE_VALIDACION"
    )
    observaciones_validacion: Mapped[str | None] = mapped_column(
        String(255), nullable=True
    )
    id_admin_validador: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), nullable=True
    )
    fecha_validacion: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    fecha_creacion: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
