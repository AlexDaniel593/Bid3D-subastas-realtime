from dataclasses import dataclass
from uuid import UUID
import httpx
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.config import settings

bearer_scheme = HTTPBearer(auto_error=True)


@dataclass(frozen=True)
class UsuarioAutenticado:
    id_usuario: UUID
    username: str
    roles: list[str]


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
) -> UsuarioAutenticado:
    token = credentials.credentials
    url = f"{settings.usuarios_service_url.rstrip('/')}/auth/perfil"

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.get(
                url,
                headers={"Authorization": f"Bearer {token}"},
            )
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="No se pudo validar la sesión con ms-usuarios",
        ) from exc

    if response.status_code in (
        status.HTTP_401_UNAUTHORIZED,
        status.HTTP_403_FORBIDDEN,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token expirado o inválido",
        )
    if response.status_code >= 400:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Error al validar la sesión con ms-usuarios",
        )

    try:
        data = response.json()
        id_usuario = UUID(str(data["id_usuario"]))
        username = str(data["username"])
        roles = data.get("roles") or []
    except (KeyError, TypeError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token inválido",
        ) from exc

    if not isinstance(roles, list) or not roles:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuario inactivo o sin roles asignados",
        )

    return UsuarioAutenticado(
        id_usuario=id_usuario,
        username=username,
        roles=[str(rol) for rol in roles],
    )


def require_roles(*roles_permitidos: str):
    async def role_checker(
        user: UsuarioAutenticado = Depends(get_current_user),
    ) -> UsuarioAutenticado:
        if not any(rol in user.roles for rol in roles_permitidos):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Permiso insuficiente para esta operación",
            )
        return user

    return role_checker
