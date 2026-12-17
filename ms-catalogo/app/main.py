from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.config import settings
from app.routers.bienes import router as bienes_router

openapi_tags = [
    {
        "name": "Catálogo 3D",
        "description": "Gestión de bienes subastables, modelos 3D e imágenes de respaldo.",
    },
    {
        "name": "Sistema",
        "description": "Endpoints de salud y estado del microservicio.",
    },
]

app = FastAPI(
    title="Bid 3D - Microservicio de Catálogo 3D",
    description=(
        "Gestión de bienes subastables, validación técnica y modelos 3D (.glb/.gltf). "
        "La autenticación se valida contra el microservicio ms-usuarios mediante JWT Bearer."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    openapi_tags=openapi_tags,
    swagger_ui_parameters={"persistAuthorization": True},
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

upload_path = Path(settings.upload_dir)
(upload_path / "modelos_3d").mkdir(parents=True, exist_ok=True)
(upload_path / "imagenes_2d").mkdir(parents=True, exist_ok=True)
app.mount("/static", StaticFiles(directory=str(upload_path)), name="static")

app.include_router(bienes_router)


@app.get(
    "/health",
    tags=["Sistema"],
    summary="Verificar estado del microservicio",
    description="Devuelve el estado básico de salud de ms-catalogo.",
)
async def health_check():
    return {"status": "ok", "service": "ms-catalogo"}
