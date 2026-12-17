import { api } from "../../../lib/http";
import type { LoginResponse, Message, Profile } from "../types";
export const login = (
  token: string | null = null,
  body?: unknown,
  method?: string,
) => api<LoginResponse>("/api/usuarios/auth/login", token, body, method);
export const perfil = (
  token: string | null = null,
  body?: unknown,
  method?: string,
) => api<Profile>("/api/usuarios/auth/perfil", token, body, method);
export const registrar = (
  token: string | null = null,
  body?: unknown,
  method?: string,
) => api<Message>("/api/usuarios/auth/registro", token, body, method);
export const verificar = (
  token: string | null = null,
  body?: unknown,
  method?: string,
) => api<Message>("/api/usuarios/auth/verificar", token, body, method);
export const reenviar = (
  token: string | null = null,
  body?: unknown,
  method?: string,
) => api<Message>("/api/usuarios/auth/reenviar", token, body, method);

export const leerSesion = () => sessionStorage.getItem("bid3d-token");
export const guardarSesion = (token: string) =>
  sessionStorage.setItem("bid3d-token", token);
export const limpiarSesion = () => sessionStorage.removeItem("bid3d-token");
