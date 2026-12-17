// Prueba local de Kong contra servicios reales. Agrega fixtures gateway_*.
const assert = require("node:assert/strict");
const { randomUUID, randomBytes, createHash } = require("node:crypto");
const { execFileSync } = require("node:child_process");
const { createRequire } = require("node:module");
const { resolve } = require("node:path");
const { io } = createRequire(
  resolve(__dirname, "../../ms-subastas/package.json"),
)("socket.io-client");
const base = process.env.GATEWAY_URL || "http://127.0.0.1:8080";
const run = Date.now().toString(36),
  sockets = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function api(
  path,
  token,
  body,
  status = 200,
  method = body ? "POST" : "GET",
) {
  const multi = body instanceof FormData;
  const r = await fetch(base + path, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body && !multi ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: multi ? body : JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(10000),
  });
  assert.equal(
    r.status,
    status,
    `${method} ${path}: ${r.status}, esperado ${status}`,
  );
  return r.json();
}
async function account(suffix, roles) {
  const username = `gateway_${run}_${suffix}`,
    correo = `${username}@bid3d.test`,
    password = randomBytes(24).toString("hex");
  const u = await api(
    "/api/usuarios/auth/registro",
    null,
    {
      nombres: "Gateway",
      apellidos: "Prueba Docker",
      identificacion: `gw_${run}_${suffix}`,
      username,
      correo,
      password,
    },
    201,
  );
  assert.equal(u.correo_enviado, true);
  let codigo;
  for (let i = 0; i < 20 && !codigo; i++) {
    const search = await fetch(
      "http://127.0.0.1:8025/api/v1/search?query=" +
        encodeURIComponent(`to:${correo}`),
    ).then((r) => r.json());
    for (const m of search.messages || []) {
      const mail = await fetch(
        `http://127.0.0.1:8025/api/v1/message/${m.ID}`,
      ).then((r) => r.json());
      codigo = mail.Text?.match(/(?:Código|Codigo):\s*(\d{6})/)?.[1];
      if (codigo) break;
    }
    if (!codigo) await sleep(500);
  }
  assert.ok(codigo, "OTP en Mailpit");
  await api("/api/usuarios/auth/verificar", null, { username, codigo }, 201);
  assert.match(u.id_usuario, /^[a-f0-9-]{36}$/i);
  assert.ok(
    roles.every((r) => ["ADMINISTRADOR", "PROVEEDOR", "COMPRADOR"].includes(r)),
  );
  execFileSync(
    "docker",
    [
      "exec",
      "-i",
      "ms-usuarios-postgres",
      "psql",
      "-U",
      "dansu",
      "-d",
      "ms-usuarios_db",
      "-v",
      "ON_ERROR_STOP=1",
    ],
    {
      input: `INSERT INTO usuario_rol(id_usuario,id_rol,estado) SELECT '${u.id_usuario}'::uuid,id_rol,true FROM rol WHERE nombre IN (${roles.map((r) => `'${r}'`).join(",")}) ON CONFLICT DO NOTHING;`,
      stdio: ["pipe", "pipe", "pipe"],
    },
  );
  const login = await api(
    "/api/usuarios/auth/login",
    null,
    { username, password },
    201,
  );
  return { token: login.access_token, id: u.id_usuario };
}
async function main() {
  await api("/api/catalogo/health");
  await api("/api/subastas/health");
  await api("/api/subastas/subastas", null, null, 401);
  await api("/api/usuarios/auth/perfil", "invalid", null, 401);
  await api("/ruta-inexistente", null, null, 404);
  const preflight = await fetch(base + "/api/subastas/subastas", {
    method: "OPTIONS",
    headers: {
      Origin: "http://localhost:5173",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "authorization,content-type",
    },
  });
  assert.ok([200, 204].includes(preflight.status));
  assert.equal(
    preflight.headers.get("access-control-allow-origin"),
    "http://localhost:5173",
  );
  console.log("OK rutas, errores y CORS");
  const provider = await account("p", ["ADMINISTRADOR", "PROVEEDOR"]),
    buyer = await account("b", ["COMPRADOR"]);
  const profile = await api("/api/usuarios/auth/perfil", buyer.token);
  assert.equal(profile.id_usuario, buyer.id);
  await api("/api/subastas/admin/auditoria", buyer.token, null, 403);
  console.log("OK registro, OTP, login, token y permisos a través de Kong");
  const form = new FormData();
  form.set("nombre_articulo", `Gateway ${run}`);
  form.set("precio_sugerido", "100");
  form.set("categoria", "PRUEBA_GATEWAY");
  form.set(
    "modelo_3d",
    new Blob(
      [
        JSON.stringify({
          asset: { version: "2.0" },
          scenes: [{ nodes: [] }],
          scene: 0,
          nodes: [],
        }),
      ],
      { type: "model/gltf+json" },
    ),
    "gateway.gltf",
  );
  const bien = await api("/api/catalogo/bienes", provider.token, form, 201);
  const file = await fetch(base + bien.archivo_3d_glb);
  assert.equal(file.status, 200);
  assert.equal((await file.json()).asset.version, "2.0");
  await api(
    `/api/catalogo/bienes/${bien.id_bien}/validar`,
    provider.token,
    {
      estado_aprobacion: "APROBADO",
      observaciones_validacion: "Fixture gateway",
    },
    200,
    "PATCH",
  );
  console.log("OK multipart, archivo estático y aprobación de catálogo");
  const sub = await api(
    "/api/subastas/subastas",
    provider.token,
    {
      id_bien: bien.id_bien,
      precio_base: "100",
      incremento_minimo: "1",
      fecha_inicio: new Date(Date.now() + 3000).toISOString(),
      fecha_fin_programada: new Date(Date.now() + 300000).toISOString(),
    },
    201,
  );
  await api(
    "/api/subastas/saldos/recargas",
    buyer.token,
    { monto: "200", id_solicitud: randomUUID() },
    201,
  );
  await sleep(4000);
  // El namespace es /subastas; el transporte conserva el path /socket.io/.
  const socket = io(base + "/subastas", {
    path: "/socket.io",
    transports: ["websocket"],
    auth: { token: buyer.token },
    autoConnect: false,
  });
  sockets.push(socket);
  await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("Timeout WS")), 10000);
    socket.once("sesion.lista", () => {
      clearTimeout(t);
      resolve();
    });
    socket.once("connect_error", () => {
      clearTimeout(t);
      reject(new Error("Conexión WS fallida"));
    });
    socket.connect();
  });
  assert.equal(
    (
      await socket
        .timeout(10000)
        .emitWithAck("subasta.unirse", { id_subasta: sub.id_subasta })
    ).ok,
    true,
  );
  const broadcast = new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("Timeout broadcast")), 10000);
    socket.once("oferta.nueva", (v) => {
      clearTimeout(t);
      resolve(v);
    });
  });
  const bid = await socket
    .timeout(10000)
    .emitWithAck("oferta.crear", {
      id_subasta: sub.id_subasta,
      monto: "100",
      id_solicitud: randomUUID(),
    });
  assert.equal(bid.ok, true);
  assert.equal((await broadcast).oferta.id_usuario, buyer.id);
  assert.equal(
    (await api("/api/subastas/saldos/mi-saldo", buyer.token)).monto_retenido,
    "100.00",
  );
  socket.disconnect();
  const polling = await fetch(base + "/socket.io/?EIO=4&transport=polling");
  assert.equal(polling.status, 200);
  assert.match(await polling.text(), /^0\{/);
  console.log(
    "OK upgrade WebSocket, puja, broadcast, saldo y transporte polling",
  );
  const acts = await api("/api/subastas/actas", provider.token);
  assert.ok(
    acts.length,
    "Se requiere al menos un acta previa para comprobar descarga",
  );
  const pdf = await fetch(`${base}/api/subastas/actas/${acts[0].id_acta}/pdf`, {
    headers: { Authorization: `Bearer ${provider.token}` },
  });
  assert.equal(pdf.status, 200);
  const bytes = Buffer.from(await pdf.arrayBuffer());
  assert.equal(bytes.subarray(0, 4).toString(), "%PDF");
  assert.equal(
    createHash("sha256").update(bytes).digest("hex"),
    pdf.headers.get("x-sha256"),
  );
  console.log("OK descarga PDF y cabecera SHA-256; prueba Kong completada");
}
main()
  .catch((e) => {
    console.error("FALLO:", e.message);
    process.exitCode = 1;
  })
  .finally(() => sockets.forEach((s) => s.disconnect()));
