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

ERRORES_AUTENTICACION = {
    401: {"description": "Token inválido, expirado o usuario sin roles"},
    403: {"description": "Permiso insuficiente para la operación"},
    503: {"description": "No se pudo validar la sesión con ms-usuarios"},
}


def get_bien_service(db: AsyncSession = Depends(get_db)) -> BienService:
    return BienService(db)


def get_storage_service() -> StorageService:
    return StorageService()


@router.get(
    "/catalogo",
    response_model=list[BienResponse],
    summary="Listar catálogo público",
    description="Devuelve los bienes aprobados, con filtros opcionales por categoría y nombre.",
)
async def listar_catalogo_publico(
    categoria: str | None = Query(
        default=None,
        description="Filtro por categoría exacta (sin distinguir mayúsculas)",
        examples=["Fotografía"],
    ),
    busqueda: str | None = Query(
        default=None,
        description="Búsqueda por coincidencia en el nombre del artículo",
        examples=["Leica"],
    ),
    service: BienService = Depends(get_bien_service),
):
    return await service.listar_catalogo_publico(
        categoria=categoria,
        busqueda=busqueda,
    )


@router.get(
    "/mis-bienes",
    response_model=list[BienResponse],
    summary="Listar mis bienes",
    description="Lista los bienes publicados por el proveedor autenticado.",
    responses=ERRORES_AUTENTICACION,
)
async def listar_mis_bienes(
    user: UsuarioAutenticado = Depends(require_roles("PROVEEDOR", "ADMINISTRADOR")),
    service: BienService = Depends(get_bien_service),
):
    return await service.listar_por_proveedor(user.id_usuario)


@router.get(
    "/pendientes",
    response_model=list[BienResponse],
    summary="Listar bienes pendientes de validación",
    description="Lista los bienes en estado PENDIENTE_VALIDACION. Requiere rol ADMINISTRADOR.",
    responses=ERRORES_AUTENTICACION,
)
async def listar_bienes_pendientes(
    _: UsuarioAutenticado = Depends(require_roles("ADMINISTRADOR")),
    service: BienService = Depends(get_bien_service),
):
    return await service.listar_pendientes_validacion()


@router.get(
    "/{id_bien}",
    response_model=BienResponse,
    summary="Obtener detalle de un bien",
    description="Devuelve un bien por su UUID.",
    responses={404: {"description": "No existe el bien solicitado"}},
)
async def obtener_detalle_bien(
    id_bien: UUID,
    service: BienService = Depends(get_bien_service),
):
    return await service.obtener_por_id(id_bien)


@router.post(
    "",
    response_model=BienResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Registrar un bien 3D",
    description=(
        "Registra un bien a nombre del proveedor autenticado. Acepta un modelo .glb o .gltf "
        "(máximo 15 MB) y hasta varias imágenes 2D de respaldo en formatos jpg, jpeg, png o webp."
    ),
    responses={
        400: {"description": "Datos inválidos, formato no permitido o archivo corrupto"},
        413: {"description": "El archivo 3D supera el límite permitido"},
        **ERRORES_AUTENTICACION,
    },
)
async def registrar_bien_3d(
    nombre_articulo: str = Form(
        ...,
        min_length=3,
        max_length=150,
        description="Nombre del bien subastable",
        examples=["Cámara Leica M3 Vintage"],
    ),
    precio_sugerido: Decimal = Form(
        ...,
        gt=0,
        description="Precio sugerido mayor a 0",
        examples=["1250.00"],
    ),
    categoria: str | None = Form(
        default=None,
        max_length=50,
        description="Categoría del bien",
    ),
    ficha_tecnica: str | None = Form(
        default=None,
        description="Descripción técnica o histórica del bien",
    ),
    modelo_3d: UploadFile = File(
        ...,
        description="Archivo de modelo 3D .glb o .gltf (máximo 15 MB)",
    ),
    imagenes_2d: list[UploadFile] | None = File(
        default=None,
        description="Imágenes 2D opcionales de respaldo (jpg, jpeg, png o webp)",
    ),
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


@router.patch(
    "/{id_bien}",
    response_model=BienResponse,
    summary="Actualizar un bien",
    description=(
        "Permite al proveedor propietario modificar los datos comerciales del bien. "
        "Cualquier cambio lo devuelve a PENDIENTE_VALIDACION."
    ),
    responses={
        404: {"description": "No existe el bien solicitado"},
        **ERRORES_AUTENTICACION,
    },
)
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


@router.patch(
    "/{id_bien}/validar",
    response_model=BienResponse,
    summary="Validar un bien 3D",
    description=(
        "Aprueba o rechaza técnicamente un bien. Si se rechaza, las observaciones son obligatorias. "
        "Requiere rol ADMINISTRADOR."
    ),
    responses={
        400: {"description": "Rechazo sin observaciones o payload inválido"},
        404: {"description": "No existe el bien solicitado"},
        **ERRORES_AUTENTICACION,
    },
)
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
