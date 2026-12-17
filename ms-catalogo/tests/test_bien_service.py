from decimal import Decimal
from unittest.mock import AsyncMock, MagicMock
from uuid import uuid4
import pytest
from fastapi import HTTPException
from app.models.bien import Bien
from app.schemas.bien import BienUpdate, ValidarBienRequest
from app.services.bien_service import BienService


def _mock_db() -> AsyncMock:
    db = AsyncMock()
    db.add = MagicMock()
    return db


def _bien_ejemplo(estado: str = "PENDIENTE_VALIDACION") -> Bien:
    return Bien(
        id_bien=uuid4(),
        id_usuario=uuid4(),
        nombre_articulo="Cámara Leica M3 Vintage",
        categoria="Fotografía",
        ficha_tecnica="Lente 50mm f/2, estado de colección",
        precio_sugerido=Decimal("1250.00"),
        archivo_3d_glb="/static/modelos_3d/leica.glb",
        imagenes_2d=["/static/imagenes_2d/leica_1.jpg"],
        estado_aprobacion=estado,
    )


@pytest.mark.asyncio
async def test_B01_crear_bien_en_estado_pendiente_validacion():
    db = _mock_db()
    service = BienService(db)
    id_proveedor = uuid4()

    bien = await service.crear_bien(
        id_usuario=id_proveedor,
        nombre_articulo="  Guitarra Fender Stratocaster 1965  ",
        categoria="Instrumentos",
        ficha_tecnica="Original sunburst",
        precio_sugerido=Decimal("3500.00"),
        archivo_3d_glb="/static/modelos_3d/fender.glb",
        imagenes_2d=[],
    )

    assert bien.nombre_articulo == "Guitarra Fender Stratocaster 1965"
    assert bien.estado_aprobacion == "PENDIENTE_VALIDACION"
    assert bien.id_usuario == id_proveedor
    db.add.assert_called_once()
    db.commit.assert_awaited_once()
    db.refresh.assert_awaited_once_with(bien)


@pytest.mark.asyncio
async def test_B02_rechaza_creacion_con_precio_menor_o_igual_a_cero():
    db = _mock_db()
    service = BienService(db)

    with pytest.raises(HTTPException) as exc_info:
        await service.crear_bien(
            id_usuario=uuid4(),
            nombre_articulo="Reloj",
            categoria=None,
            ficha_tecnica=None,
            precio_sugerido=Decimal("0.00"),
            archivo_3d_glb="/static/modelos_3d/reloj.glb",
            imagenes_2d=[],
        )

    assert exc_info.value.status_code == 400
    db.commit.assert_not_awaited()


@pytest.mark.asyncio
async def test_B03_obtener_por_id_lanza_404_si_no_existe():
    db = _mock_db()
    mock_result = MagicMock()
    mock_result.scalar_one_or_none.return_value = None
    db.execute.return_value = mock_result
    service = BienService(db)

    with pytest.raises(HTTPException) as exc_info:
        await service.obtener_por_id(uuid4())

    assert exc_info.value.status_code == 404


@pytest.mark.asyncio
async def test_B04_admin_aprueba_bien_3d_correctamente():
    db = _mock_db()
    bien = _bien_ejemplo()
    mock_result = MagicMock()
    mock_result.scalar_one_or_none.return_value = bien
    db.execute.return_value = mock_result

    service = BienService(db)
    admin_id = uuid4()
    payload = ValidarBienRequest(
        estado_aprobacion="APROBADO",
        observaciones_validacion="Malla y texturas verificadas sin deformaciones",
    )

    actualizado = await service.validar_bien(
        id_bien=bien.id_bien,
        id_admin=admin_id,
        payload=payload,
    )

    assert actualizado.estado_aprobacion == "APROBADO"
    assert actualizado.id_admin_validador == admin_id
    assert actualizado.fecha_validacion is not None
    db.commit.assert_awaited_once()


@pytest.mark.asyncio
async def test_B05_admin_rechaza_sin_observaciones_lanza_400():
    db = _mock_db()
    bien = _bien_ejemplo()
    mock_result = MagicMock()
    mock_result.scalar_one_or_none.return_value = bien
    db.execute.return_value = mock_result

    service = BienService(db)
    payload = ValidarBienRequest(
        estado_aprobacion="RECHAZADO",
        observaciones_validacion="   ",
    )

    with pytest.raises(HTTPException) as exc_info:
        await service.validar_bien(
            id_bien=bien.id_bien,
            id_admin=uuid4(),
            payload=payload,
        )

    assert exc_info.value.status_code == 400
    db.commit.assert_not_awaited()


@pytest.mark.asyncio
async def test_B06_actualizar_bien_por_otro_usuario_lanza_403():
    db = _mock_db()
    bien = _bien_ejemplo(estado="APROBADO")
    mock_result = MagicMock()
    mock_result.scalar_one_or_none.return_value = bien
    db.execute.return_value = mock_result

    service = BienService(db)
    otro_usuario = uuid4()

    with pytest.raises(HTTPException) as exc_info:
        await service.actualizar_bien(
            id_bien=bien.id_bien,
            id_usuario=otro_usuario,
            payload=BienUpdate(precio_sugerido=Decimal("1500.00")),
        )

    assert exc_info.value.status_code == 403


@pytest.mark.asyncio
async def test_B07_actualizar_bien_aprobado_lo_devuelve_a_pendiente_validacion():
    db = _mock_db()
    bien = _bien_ejemplo(estado="APROBADO")
    bien.id_admin_validador = uuid4()
    mock_result = MagicMock()
    mock_result.scalar_one_or_none.return_value = bien
    db.execute.return_value = mock_result

    service = BienService(db)
    actualizado = await service.actualizar_bien(
        id_bien=bien.id_bien,
        id_usuario=bien.id_usuario,
        payload=BienUpdate(nombre_articulo="Cámara Leica M3 Edición Especial"),
    )

    assert actualizado.estado_aprobacion == "PENDIENTE_VALIDACION"
    assert actualizado.id_admin_validador is None
    assert actualizado.fecha_validacion is None
    db.commit.assert_awaited_once()
