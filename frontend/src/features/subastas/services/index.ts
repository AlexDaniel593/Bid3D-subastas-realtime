import { api } from "../../../lib/http";
import type { Auction, Oferta } from "../types";
export const crear = (
  token: string | null = null,
  body?: unknown,
  method?: string,
) => api<Auction>("/api/subastas/subastas", token, body, method);
export const listar = (
  offset: number,
  token: string | null = null,
  body?: unknown,
  method?: string,
) =>
  api<Auction[]>(
    `/api/subastas/subastas?offset=${offset}`,
    token,
    body,
    method,
  );
export const detalle = (
  id: string,
  token: string | null = null,
  body?: unknown,
  method?: string,
) => api<Auction>(`/api/subastas/subastas/${id}`, token, body, method);
export const ofertas = (
  id: string,
  token: string | null = null,
  body?: unknown,
  method?: string,
) => api<Oferta[]>(`/api/subastas/subastas/${id}/ofertas`, token, body, method);

import { io } from "socket.io-client";
import { gateway } from "../../../lib/config";
export const conectar = (token: string) =>
  io(gateway + "/subastas", { auth: { token }, path: "/socket.io" });
