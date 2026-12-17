from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    port: int = 8000
    database_url: str = "postgresql+asyncpg://catalogo:catalogo2026@localhost:5436/ms-catalogo_db"
    jwt_secret: str = "changeme_jwt_secret"
    jwt_algorithm: str = "HS256"
    usuarios_service_url: str = "http://localhost:3000"
    upload_dir: str = "./uploads"
    max_3d_size_mb: int = 15

    model_config = SettingsConfigDict(
        env_file=("../.env", ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
