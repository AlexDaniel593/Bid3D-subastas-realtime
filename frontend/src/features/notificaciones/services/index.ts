import { api } from "../../../lib/http";
import type { Notificacion } from "../types";
export const listar = (
  offset: number,
  token: string | null = null,
  body?: unknown,
  method?: string,
) =>
  api<Notificacion[]>(
    `/api/subastas/notificaciones?offset=${offset}`,
    token,
    body,
    method,
  );
