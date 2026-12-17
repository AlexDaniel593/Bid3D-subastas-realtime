from decimal import Decimal
from uuid import UUID
from fastapi import APIRouter, Depends, File, Form, Query, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.schemas.bien import BienResponse, BienUpdate, ValidarBienRequest
from app.security.auth import UsuarioAutenticado, require_roles
from app.services.bien_service import BienService
from app.services.storage_service import StorageService

router = APIRouter(prefix="/bienes", tags=["Catálogo 3D"])


def get_bien_service(db: AsyncSession = Depends(get_db)) -> BienService:
    return BienService(db)


def get_storage_service() -> StorageService:
    return StorageService()


@router.get("/catalogo", response_model=list[BienResponse])
async def listar_catalogo_publico(
    categoria: str | None = Query(default=None),
    busqueda: str | None = Query(default=None),
    service: BienService = Depends(get_bien_service),
):
    return await service.listar_catalogo_publico(
        categoria=categoria,
        busqueda=busqueda,
    )


@router.get("/mis-bienes", response_model=list[BienResponse])
async def listar_mis_bienes(
    user: UsuarioAutenticado = Depends(require_roles("PROVEEDOR", "ADMINISTRADOR")),
    service: BienService = Depends(get_bien_service),
):
    return await service.listar_por_proveedor(user.id_usuario)


@router.get("/pendientes", response_model=list[BienResponse])
async def listar_bienes_pendientes(
    _: UsuarioAutenticado = Depends(require_roles("ADMINISTRADOR")),
    service: BienService = Depends(get_bien_service),
):
    return await service.listar_pendientes_validacion()


@router.get("/{id_bien}", response_model=BienResponse)
async def obtener_detalle_bien(
    id_bien: UUID,
    service: BienService = Depends(get_bien_service),
):
    return await service.obtener_por_id(id_bien)


@router.post("", response_model=BienResponse, status_code=status.HTTP_201_CREATED)
async def registrar_bien_3d(
    nombre_articulo: str = Form(..., min_length=3, max_length=150),
    precio_sugerido: Decimal = Form(..., gt=0),
    categoria: str | None = Form(default=None, max_length=50),
    ficha_tecnica: str | None = Form(default=None),
    modelo_3d: UploadFile = File(...),
    imagenes_2d: list[UploadFile] | None = File(default=None),
    user: UsuarioAutenticado = Depends(require_roles("PROVEEDOR", "ADMINISTRADOR")),
    service: BienService = Depends(get_bien_service),
    storage: StorageService = Depends(get_storage_service),
):
    ruta_modelo = await storage.guardar_modelo_3d(modelo_3d)
    rutas_imagenes = await storage.guardar_imagenes_2d(imagenes_2d)

    return await service.crear_bien(
        id_usuario=user.id_usuario,
        nombre_articulo=nombre_articulo,
        categoria=categoria,
        ficha_tecnica=ficha_tecnica,
        precio_sugerido=precio_sugerido,
        archivo_3d_glb=ruta_modelo,
        imagenes_2d=rutas_imagenes,
    )


@router.patch("/{id_bien}", response_model=BienResponse)
async def actualizar_bien(
    id_bien: UUID,
    payload: BienUpdate,
    user: UsuarioAutenticado = Depends(require_roles("PROVEEDOR", "ADMINISTRADOR")),
    service: BienService = Depends(get_bien_service),
):
    return await service.actualizar_bien(
        id_bien=id_bien,
        id_usuario=user.id_usuario,
        payload=payload,
    )


@router.patch("/{id_bien}/validar", response_model=BienResponse)
async def validar_bien_3d(
    id_bien: UUID,
    payload: ValidarBienRequest,
    admin: UsuarioAutenticado = Depends(require_roles("ADMINISTRADOR")),
    service: BienService = Depends(get_bien_service),
):
    return await service.validar_bien(
        id_bien=id_bien,
        id_admin=admin.id_usuario,
        payload=payload,
    )
