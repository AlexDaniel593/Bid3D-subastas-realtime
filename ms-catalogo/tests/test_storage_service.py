import io
import json
import pytest
from fastapi import HTTPException, UploadFile
from app.services.storage_service import StorageService


def _build_upload_file(filename: str, data: bytes) -> UploadFile:
    return UploadFile(filename=filename, file=io.BytesIO(data))


@pytest.mark.asyncio
async def test_S01_guarda_archivo_glb_valido(tmp_path):
    storage = StorageService(base_dir=str(tmp_path), max_3d_size_mb=15)
    glb_valido = b"glTF" + b"\x02\x00\x00\x00" + b"\x20\x00\x00\x00" + b"\x00" * 20
    archivo = _build_upload_file("reloj_antiguo.glb", glb_valido)

    ruta = await storage.guardar_modelo_3d(archivo)

    assert ruta.startswith("/static/modelos_3d/")
    assert ruta.endswith(".glb")
    guardados = list((tmp_path / "modelos_3d").glob("*.glb"))
    assert len(guardados) == 1


@pytest.mark.asyncio
async def test_S02_guarda_archivo_gltf_json_valido(tmp_path):
    storage = StorageService(base_dir=str(tmp_path), max_3d_size_mb=15)
    gltf_json = json.dumps({"asset": {"version": "2.0"}, "scenes": []}).encode("utf-8")
    archivo = _build_upload_file("escultura.gltf", gltf_json)

    ruta = await storage.guardar_modelo_3d(archivo)

    assert ruta.endswith(".gltf")


@pytest.mark.asyncio
async def test_S03_rechaza_extension_no_permitida(tmp_path):
    storage = StorageService(base_dir=str(tmp_path), max_3d_size_mb=15)
    archivo = _build_upload_file("modelo.obj", b"v 0.0 0.0 0.0")

    with pytest.raises(HTTPException) as exc_info:
        await storage.guardar_modelo_3d(archivo)

    assert exc_info.value.status_code == 400


@pytest.mark.asyncio
async def test_S04_rechaza_archivo_glb_corrupto_sin_cabecera_gltf(tmp_path):
    storage = StorageService(base_dir=str(tmp_path), max_3d_size_mb=15)
    archivo = _build_upload_file("falso.glb", b"NO_ES_GLTF_1234567890")

    with pytest.raises(HTTPException) as exc_info:
        await storage.guardar_modelo_3d(archivo)

    assert exc_info.value.status_code == 400


@pytest.mark.asyncio
async def test_S05_rechaza_archivo_que_supera_limite_mb(tmp_path):
    storage = StorageService(base_dir=str(tmp_path), max_3d_size_mb=1)
    glb_pesado = b"glTF" + b"\x00" * (1024 * 1024 + 100)
    archivo = _build_upload_file("pesado.glb", glb_pesado)

    with pytest.raises(HTTPException) as exc_info:
        await storage.guardar_modelo_3d(archivo)

    assert exc_info.value.status_code == 413


@pytest.mark.asyncio
async def test_S06_guarda_imagenes_2d_fallback_y_rechaza_formato_invalido(tmp_path):
    storage = StorageService(base_dir=str(tmp_path))
    img_ok = _build_upload_file("foto1.png", b"\x89PNG\r\n\x1a\n1234")
    rutas = await storage.guardar_imagenes_2d([img_ok])
    assert len(rutas) == 1
    assert rutas[0].endswith(".png")

    img_bad = _build_upload_file("script.exe", b"MZ90")
    with pytest.raises(HTTPException) as exc_info:
        await storage.guardar_imagenes_2d([img_bad])
    assert exc_info.value.status_code == 400
