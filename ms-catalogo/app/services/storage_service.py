import json
import os
import uuid
from pathlib import Path
from fastapi import HTTPException, UploadFile, status
from app.config import settings

GLB_MAGIC_HEADER = b"glTF"
ALLOWED_3D_EXTENSIONS = {".glb", ".gltf"}
ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


class StorageService:
    def __init__(self, base_dir: str | None = None, max_3d_size_mb: int | None = None):
        self.base_dir = Path(base_dir or settings.upload_dir)
        self.max_3d_bytes = (max_3d_size_mb or settings.max_3d_size_mb) * 1024 * 1024

    def _ensure_dirs(self) -> None:
        (self.base_dir / "modelos_3d").mkdir(parents=True, exist_ok=True)
        (self.base_dir / "imagenes_2d").mkdir(parents=True, exist_ok=True)

    async def guardar_modelo_3d(self, file: UploadFile) -> str:
        filename = file.filename or ""
        ext = os.path.splitext(filename)[1].lower()
        if ext not in ALLOWED_3D_EXTENSIONS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Formato 3D no soportado. Solo se permiten archivos .glb o .gltf",
            )

        content = await file.read()
        if len(content) == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="El archivo 3D está vacío",
            )

        if len(content) > self.max_3d_bytes:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"El archivo 3D supera el límite de {settings.max_3d_size_mb} MB",
            )

        if ext == ".glb":
            if len(content) < 12 or content[:4] != GLB_MAGIC_HEADER:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Archivo .glb corrupto o inválido (cabecera glTF no encontrada)",
                )
        else:
            try:
                data = json.loads(content.decode("utf-8"))
                if not isinstance(data, dict) or "asset" not in data:
                    raise ValueError("Estructura glTF inválida")
            except (UnicodeDecodeError, json.JSONDecodeError, ValueError) as exc:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Archivo .gltf JSON inválido o sin nodo 'asset'",
                ) from exc

        self._ensure_dirs()
        stored_name = f"{uuid.uuid4()}{ext}"
        dest = self.base_dir / "modelos_3d" / stored_name
        dest.write_bytes(content)
        return f"/static/modelos_3d/{stored_name}"

    async def guardar_imagenes_2d(self, files: list[UploadFile] | None) -> list[str]:
        if not files:
            return []

        self._ensure_dirs()
        rutas: list[str] = []
        for img in files:
            if not img.filename:
                continue
            ext = os.path.splitext(img.filename)[1].lower()
            if ext not in ALLOWED_IMAGE_EXTENSIONS:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Formato de imagen no permitido ({ext}). Use jpg, jpeg, png o webp",
                )
            content = await img.read()
            if not content:
                continue
            stored_name = f"{uuid.uuid4()}{ext}"
            dest = self.base_dir / "imagenes_2d" / stored_name
            dest.write_bytes(content)
            rutas.append(f"/static/imagenes_2d/{stored_name}")
        return rutas
