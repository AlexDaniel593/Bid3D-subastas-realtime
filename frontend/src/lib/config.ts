export const gateway = (
  process.env.NEXT_PUBLIC_GATEWAY_URL || "http://localhost:8080"
).replace(/\/$/, "");
