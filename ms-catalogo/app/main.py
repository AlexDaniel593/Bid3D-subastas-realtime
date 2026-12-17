from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.config import settings
from app.routers.bienes import router as bienes_router

app = FastAPI(
    title="Bid 3D - Microservicio de Catálogo 3D",
    description="Gestión de bienes subastables, validación técnica y modelos 3D (.glb/.gltf)",
    version="1.0.0",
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


@app.get("/health", tags=["Sistema"])
async def health_check():
    return {"status": "ok", "service": "ms-catalogo"}
