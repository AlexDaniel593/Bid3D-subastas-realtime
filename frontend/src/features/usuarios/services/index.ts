import { api, apiWithoutResponse } from "../../../lib/http";
import type { Rol, RolInput, Usuario } from "../types";
export const listar = (
  token: string | null = null,
  body?: unknown,
  method?: string,
) => api<Usuario[]>("/api/usuarios/auth/admin/usuarios", token, body, method);
export const roles = (
  token: string | null = null,
  body?: unknown,
  method?: string,
) => api<Rol[]>("/api/usuarios/rol", token, body, method);
export const crearRol = (token: string | null, body: RolInput) =>
  api<Rol>("/api/usuarios/rol", token, body, "POST");
export const actualizarRol = (
  token: string | null,
  id: string,
  body: RolInput,
) =>
  api<Rol>(`/api/usuarios/rol/${encodeURIComponent(id)}`, token, body, "PATCH");
export const eliminarRol = (token: string | null, id: string) =>
  apiWithoutResponse(
    `/api/usuarios/rol/${encodeURIComponent(id)}`,
    token,
    "DELETE",
  );
export const asignar = (
  token: string | null = null,
  body?: unknown,
  method?: string,
) => api<unknown>("/api/usuarios/usuario-rol", token, body, method);
