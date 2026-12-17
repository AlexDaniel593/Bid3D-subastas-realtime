import { api } from "../../../lib/http";
import type { Acta } from "../types";
export const listar = (
  offset: number,
  token: string | null = null,
  body?: unknown,
  method?: string,
) => api<Acta[]>(`/api/subastas/actas?offset=${offset}`, token, body, method);

import { gateway } from "../../../lib/config";
export async function descargar(id: string, token: string | null) {
  const response = await fetch(`${gateway}/api/subastas/actas/${id}/pdf`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error("No se pudo descargar el acta");
  const blob = await response.blob(),
    bytes = await blob.arrayBuffer();
  const hash = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
  )
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  if (hash !== response.headers.get("X-SHA256"))
    throw new Error("La verificación de integridad del acta falló");
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = `acta-${id}.pdf`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
