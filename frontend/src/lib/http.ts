import { gateway } from "./config";
export async function api<T>(
  path: string,
  token: string | null = null,
  body?: unknown,
  method = body ? "POST" : "GET",
): Promise<T> {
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
  return r.json() as Promise<T>;
}
