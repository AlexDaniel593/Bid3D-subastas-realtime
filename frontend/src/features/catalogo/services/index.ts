import { api } from "../../../lib/http";
import type { Bien } from "../types";
export const listar = (
  token: string | null = null,
  body?: unknown,
  method?: string,
) => api<Bien[]>("/api/catalogo/bienes/catalogo", token, body, method);
export const propios = (
  token: string | null = null,
  body?: unknown,
  method?: string,
) => api<Bien[]>("/api/catalogo/bienes/mis-bienes", token, body, method);
export const pendientes = (
  token: string | null = null,
  body?: unknown,
  method?: string,
) => api<Bien[]>("/api/catalogo/bienes/pendientes", token, body, method);
export const crear = (
  token: string | null = null,
  body?: unknown,
  method?: string,
) => api<Bien>("/api/catalogo/bienes", token, body, method);
export const detalle = (
  id: string,
  token: string | null = null,
  body?: unknown,
  method?: string,
) => api<Bien>(`/api/catalogo/bienes/${id}`, token, body, method);
export const validar = (
  id: string,
  token: string | null = null,
  body?: unknown,
  method?: string,
) => api<Bien>(`/api/catalogo/bienes/${id}/validar`, token, body, method);
export const editar = (
  id: string,
  token: string | null = null,
  body?: unknown,
  method?: string,
) => api<Bien>(`/api/catalogo/bienes/${id}`, token, body, method);
