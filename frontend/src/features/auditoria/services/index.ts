import { api } from "../../../lib/http";
import type { Auditoria } from "../types";
export const listar = (
  offset: number,
  token: string | null = null,
  body?: unknown,
  method?: string,
) =>
  api<Auditoria[]>(
    `/api/subastas/admin/auditoria?offset=${offset}`,
    token,
    body,
    method,
  );
