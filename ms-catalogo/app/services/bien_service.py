from datetime import datetime, timezone
from decimal import Decimal
from uuid import UUID
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.bien import Bien
from app.schemas.bien import BienUpdate, ValidarBienRequest


class BienService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def crear_bien(
        self,
        *,
        id_usuario: UUID,
        nombre_articulo: str,
        categoria: str | None,
        ficha_tecnica: str | None,
        precio_sugerido: Decimal,
        archivo_3d_glb: str,
        imagenes_2d: list[str],
    ) -> Bien:
        if precio_sugerido <= 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="El precio sugerido debe ser mayor a 0",
            )

        bien = Bien(
            id_usuario=id_usuario,
            nombre_articulo=nombre_articulo.strip(),
            categoria=categoria.strip() if categoria else None,
            ficha_tecnica=ficha_tecnica,
            precio_sugerido=precio_sugerido,
            archivo_3d_glb=archivo_3d_glb,
            imagenes_2d=imagenes_2d,
            estado_aprobacion="PENDIENTE_VALIDACION",
        )
        self.db.add(bien)
        await self.db.commit()
        await self.db.refresh(bien)
        return bien

    async def listar_catalogo_publico(
        self,
        *,
        categoria: str | None = None,
        busqueda: str | None = None,
    ) -> list[Bien]:
        stmt = select(Bien).where(Bien.estado_aprobacion == "APROBADO")
        if categoria:
            stmt = stmt.where(Bien.categoria.ilike(categoria.strip()))
        if busqueda:
            stmt = stmt.where(Bien.nombre_articulo.ilike(f"%{busqueda.strip()}%"))
        stmt = stmt.order_by(Bien.fecha_creacion.desc())
        result = await self.db.execute(stmt)
        return list(result.scalars().all())

    async def listar_pendientes_validacion(self) -> list[Bien]:
        stmt = (
            select(Bien)
            .where(Bien.estado_aprobacion == "PENDIENTE_VALIDACION")
            .order_by(Bien.fecha_creacion.asc())
        )
        result = await self.db.execute(stmt)
        return list(result.scalars().all())

    async def listar_por_proveedor(self, id_usuario: UUID) -> list[Bien]:
        stmt = (
            select(Bien)
            .where(Bien.id_usuario == id_usuario)
            .order_by(Bien.fecha_creacion.desc())
        )
        result = await self.db.execute(stmt)
        return list(result.scalars().all())

    async def obtener_por_id(self, id_bien: UUID) -> Bien:
        result = await self.db.execute(select(Bien).where(Bien.id_bien == id_bien))
        bien = result.scalar_one_or_none()
        if not bien:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"No existe el bien {id_bien}",
            )
        return bien

    async def validar_bien(
        self,
        *,
        id_bien: UUID,
        id_admin: UUID,
        payload: ValidarBienRequest,
    ) -> Bien:
        bien = await self.obtener_por_id(id_bien)

        if (
            payload.estado_aprobacion == "RECHAZADO"
            and not (payload.observaciones_validacion or "").strip()
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Debe especificar observaciones_validacion al rechazar un modelo 3D",
            )

        bien.estado_aprobacion = payload.estado_aprobacion
        bien.observaciones_validacion = (
            payload.observaciones_validacion.strip()
            if payload.observaciones_validacion
            else None
        )
        bien.id_admin_validador = id_admin
        bien.fecha_validacion = datetime.now(timezone.utc)

        await self.db.commit()
        await self.db.refresh(bien)
        return bien

    async def actualizar_bien(
        self,
        *,
        id_bien: UUID,
        id_usuario: UUID,
        payload: BienUpdate,
    ) -> Bien:
        bien = await self.obtener_por_id(id_bien)
        if bien.id_usuario != id_usuario:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Solo el proveedor propietario puede editar este bien",
            )

        cambios = payload.model_dump(exclude_unset=True)
        for campo, valor in cambios.items():
            setattr(bien, campo, valor)

        # Cualquier edición técnica requiere nueva validación del Administrador
        if cambios:
            bien.estado_aprobacion = "PENDIENTE_VALIDACION"
            bien.id_admin_validador = None
            bien.fecha_validacion = None

        await self.db.commit()
        await self.db.refresh(bien)
        return bien
