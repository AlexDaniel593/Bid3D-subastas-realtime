const assert = require("node:assert/strict");
const base = process.env.GATEWAY_URL || "http://127.0.0.1:8080";
(async () => {
  let limited = false;
  for (let i = 0; i < 130; i++) {
    const response = await fetch(base + "/api/catalogo/health", {
      signal: AbortSignal.timeout(5000),
    });
    await response.text();
    if (response.status === 429) {
      assert.ok(Number(response.headers.get("retry-after")) > 0);
      limited = true;
      break;
    }
    assert.equal(response.status, 200);
  }
  assert.ok(limited, "Kong debe limitar a 120 peticiones/minuto por IP");
  console.log("OK límite de peticiones: HTTP 429 y Retry-After");
})().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
