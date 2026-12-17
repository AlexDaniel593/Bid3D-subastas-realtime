import { api } from "../../../lib/http";
import type { Recarga, Saldo } from "../types";
export const obtener = (
  token: string | null = null,
  body?: unknown,
  method?: string,
) => api<Saldo>("/api/subastas/saldos/mi-saldo", token, body, method);
export const recargar = (
  token: string | null = null,
  body?: unknown,
  method?: string,
) => api<Recarga>("/api/subastas/saldos/recargas", token, body, method);
