import { gateway } from "./config";
async function request(
  path: string,
  token: string | null = null,
  body?: unknown,
  method = body ? "POST" : "GET",
): Promise<Response> {
  const multi = body instanceof FormData;
  const r = await fetch(gateway + path, {
    method,
    headers: {
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(body && !multi ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: multi ? body : JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) {
    const data: unknown = await r.json().catch(() => null);
    const error =
      data && typeof data === "object" ? (data as Record<string, unknown>) : {};
    const message = error.message ?? error.detail;
    throw new Error(
      Array.isArray(message)
        ? message.join(". ")
        : typeof message === "string"
          ? message
          : "Error " + r.status,
    );
  }
  return r;
}

export async function api<T>(
  path: string,
  token: string | null = null,
  body?: unknown,
  method?: string,
): Promise<T> {
  const response = await request(path, token, body, method);
  return response.json() as Promise<T>;
}

// Algunas operaciones DELETE de NestJS responden sin un cuerpo JSON.
export async function apiWithoutResponse(
  path: string,
  token: string | null,
  method: string,
): Promise<void> {
  await request(path, token, undefined, method);
}
