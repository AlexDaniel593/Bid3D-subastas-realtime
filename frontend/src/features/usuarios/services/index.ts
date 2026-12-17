import { api } from "../../../lib/http";
import type { Rol, Usuario } from "../types";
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
export const asignar = (
  token: string | null = null,
  body?: unknown,
  method?: string,
) => api<unknown>("/api/usuarios/usuario-rol", token, body, method);
