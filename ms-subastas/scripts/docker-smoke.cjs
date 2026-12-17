/* Prueba local de los tres servicios reales. Solo agrega fixtures con prefijo smoke_. */
const assert = require('node:assert/strict');
const { randomUUID, randomBytes, createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { mkdirSync, writeFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { io } = require('socket.io-client');

const urls = {
  usuarios: process.env.SMOKE_USUARIOS_URL || 'http://127.0.0.1:3000',
  catalogo: process.env.SMOKE_CATALOGO_URL || 'http://127.0.0.1:8000',
  subastas: process.env.SMOKE_SUBASTAS_URL || 'http://127.0.0.1:3001',
  mailpit: process.env.SMOKE_MAILPIT_URL || 'http://127.0.0.1:8025',
};
const run = Date.now().toString(36);
const checks = [];
const sockets = [];
const out = resolve(__dirname, '../../.tmp', `docker-smoke-${run}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function check(name) {
  checks.push(name);
  console.log(`OK ${name}`);
}
async function request(service, path, { token, method = 'GET', body, status = 200 } = {}) {
  const multipart = body instanceof FormData;
  const res = await fetch(urls[service] + path, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body && !multipart ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: multipart ? body : JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(15000),
  });
  const value = await res.json();
  assert.equal(
    res.status,
    status,
    `${service} ${method} ${path}: estado ${res.status}; esperado ${status}`,
  );
  return value;
}
function sqlUsuarios(sql) {
  // Solo fixtures recién registrados, UUID verificados; no se leen contraseñas ni claves del servicio.
  return execFileSync(
    'docker',
    [
      'exec',
      '-i',
      process.env.SMOKE_USUARIOS_DB_CONTAINER || 'ms-usuarios-postgres',
      'psql',
      '-U',
      process.env.SMOKE_USUARIOS_DB_USER || 'dansu',
      '-d',
      'ms-usuarios_db',
      '-v',
      'ON_ERROR_STOP=1',
      '--single-transaction',
      '-tA',
    ],
    { input: sql, encoding: 'utf8' },
  );
}
async function cuenta(suffix, roles) {
  const username = `smoke_${run}_${suffix}`;
  const correo = `${username}@bid3d.test`;
  const password = `Smoke!${randomBytes(16).toString('hex')}`;
  const registered = await request('usuarios', '/auth/registro', {
    method: 'POST',
    status: 201,
    body: {
      nombres: 'Integracion Docker',
      apellidos: `Prueba ${suffix}`,
      identificacion: `${run}_${suffix}`,
      correo,
      username,
      password,
    },
  });
  assert.equal(registered.correo_enviado, true, 'El OTP debe llegar a Mailpit');
  let codigo;
  for (let attempt = 0; attempt < 20 && !codigo; attempt++) {
    const search = await request(
      'mailpit',
      `/api/v1/search?query=${encodeURIComponent(`to:${correo}`)}`,
    );
    for (const message of search.messages || []) {
      const mail = await request('mailpit', `/api/v1/message/${message.ID}`);
      codigo = (mail.Text || '').match(/(?:Código|Codigo):\s*(\d{6})/)?.[1];
      if (codigo) break;
    }
    if (!codigo) await sleep(500);
  }
  assert.ok(codigo, 'No se encontró el OTP en Mailpit');
  await request('usuarios', '/auth/verificar', {
    method: 'POST',
    status: 201,
    body: { username, codigo },
  });
  const id = registered.id_usuario;
  assert.match(id, /^[0-9a-f-]{36}$/i);
  assert.ok(roles.every((r) => ['ADMINISTRADOR', 'PROVEEDOR', 'COMPRADOR'].includes(r)));
  sqlUsuarios(`INSERT INTO usuario_rol(id_usuario,id_rol,estado)
    SELECT '${id}'::uuid,id_rol,TRUE FROM rol WHERE nombre IN (${roles.map((r) => `'${r}'`).join(',')})
    ON CONFLICT(id_usuario,id_rol) DO NOTHING;`);
  const session = await request('usuarios', '/auth/login', {
    method: 'POST',
    status: 201,
    body: { username, password },
  });
  const profile = await request('usuarios', '/auth/perfil', { token: session.access_token });
  roles.forEach((role) => assert.ok(profile.roles.includes(role)));
  return { id, username, token: session.access_token };
}
async function bien(admin, label, approved = true) {
  const body = new FormData();
  body.set('nombre_articulo', `SMOKE Docker ${run} ${label}`);
  body.set('precio_sugerido', '100.00');
  body.set('categoria', 'PRUEBA_INTEGRACION');
  body.set(
    'ficha_tecnica',
    'Fixture local para probar usuarios, catálogo y subastas. Sin venta real.',
  );
  body.set(
    'modelo_3d',
    new Blob(
      [
        JSON.stringify({
          asset: { version: '2.0', generator: 'Bid3D Docker smoke' },
          scene: 0,
          scenes: [{ nodes: [] }],
          nodes: [],
        }),
      ],
      { type: 'model/gltf+json' },
    ),
    'smoke.gltf',
  );
  const b = await request('catalogo', '/bienes', {
    method: 'POST',
    token: admin.token,
    body,
    status: 201,
  });
  if (approved)
    await request('catalogo', `/bienes/${b.id_bien}/validar`, {
      method: 'PATCH',
      token: admin.token,
      body: {
        estado_aprobacion: 'APROBADO',
        observaciones_validacion: 'Fixture técnico de integración local',
      },
    });
  return b;
}
async function programar(admin, b, seconds) {
  return request('subastas', '/subastas', {
    method: 'POST',
    token: admin.token,
    status: 201,
    body: {
      id_bien: b.id_bien,
      precio_base: '100.00',
      incremento_minimo: '1.00',
      fecha_inicio: new Date(Date.now() + 4000).toISOString(),
      fecha_fin_programada: new Date(Date.now() + seconds * 1000).toISOString(),
    },
  });
}
async function conectar(user) {
  const socket = io(urls.subastas + '/subastas', {
    auth: { token: user.token },
    transports: ['websocket'],
    autoConnect: false,
  });
  sockets.push(socket);
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Timeout de sesión Socket.IO')), 10000);
    socket.once('sesion.lista', () => {
      clearTimeout(timer);
      resolve();
    });
    socket.once('connect_error', () => {
      clearTimeout(timer);
      reject(new Error('Conexión Socket.IO fallida'));
    });
    socket.connect();
  });
  return socket;
}
async function esperarEstado(admin, id, estado, timeout) {
  const until = Date.now() + timeout;
  let logAt = 0;
  while (Date.now() < until) {
    const s = await request('subastas', `/subastas/${id}`, { token: admin.token });
    if (s.estado_subasta === estado) return s;
    if (Date.now() > logAt) {
      console.log(`Esperando ${estado}: ${s.estado_subasta}, cierre ${s.fecha_fin_programada}`);
      logAt = Date.now() + 20000;
    }
    // /auth/perfil tiene un límite compartido por IP de servicio: 60 peticiones/minuto.
    await sleep(3000);
  }
  throw new Error(`No se alcanzó ${estado} dentro del plazo`);
}
async function main() {
  mkdirSync(out, { recursive: true });
  await request('subastas', '/health');
  await request('catalogo', '/health');
  await request('subastas', '/subastas', { status: 401 });
  check('Salud de PostgreSQL/Redis y rechazo REST sin token');
  const admin = await cuenta('p', ['PROVEEDOR', 'ADMINISTRADOR', 'COMPRADOR']);
  const first = await cuenta('a', ['COMPRADOR']);
  const second = await cuenta('b', ['COMPRADOR']);
  check('Tres registros reales, correo OTP en Mailpit, verificación, login y roles');
  await request('subastas', '/admin/auditoria', { token: first.token, status: 403 });
  const rejected = await bien(admin, 'pendiente', false);
  await request('subastas', '/subastas', {
    method: 'POST',
    token: admin.token,
    status: 400,
    body: {
      id_bien: rejected.id_bien,
      precio_base: '100',
      incremento_minimo: '1',
      fecha_inicio: new Date(Date.now() + 60000).toISOString(),
      fecha_fin_programada: new Date(Date.now() + 120000).toISOString(),
    },
  });
  check('Un bien pendiente de aprobación no puede subastarse');
  const approved = await bien(admin, 'adjudicada');
  const deserted = await bien(admin, 'desierta');
  const s = await programar(admin, approved, 18);
  const empty = await programar(admin, deserted, 12);
  for (const u of [first, second]) {
    const body = { monto: '500.00', id_solicitud: randomUUID() };
    await request('subastas', '/saldos/recargas', {
      token: u.token,
      method: 'POST',
      body,
      status: 201,
    });
    const retry = await request('subastas', '/saldos/recargas', {
      token: u.token,
      method: 'POST',
      body,
      status: 201,
    });
    assert.equal(retry.saldo.monto_disponible, '500.00');
  }
  check('Programación con catálogo aprobado y recargas idempotentes');
  await esperarEstado(admin, s.id_subasta, 'ACTIVA', 15000);
  const socket = await conectar(first);
  const joined = await socket
    .timeout(10000)
    .emitWithAck('subasta.unirse', { id_subasta: s.id_subasta });
  assert.equal(joined.ok, true);
  let broadcast;
  socket.on('oferta.nueva', (data) => {
    broadcast = data;
  });
  const arrival = Date.now();
  const offer = await socket.timeout(10000).emitWithAck('oferta.crear', {
    id_subasta: s.id_subasta,
    monto: '100.00',
    id_solicitud: randomUUID(),
  });
  assert.equal(offer.ok, true);
  assert.equal(
    +new Date(offer.datos.subasta.fecha_fin_programada) - +new Date(s.fecha_fin_programada),
    120000,
  );
  for (let i = 0; i < 50 && !broadcast; i++) await sleep(100);
  assert.ok(broadcast, 'El worker real debe difundir la outbox por Socket.IO');
  const propagationMs = Date.now() - arrival;
  check(`Puja WebSocket, broadcast real y anti-sniping +120 s (${propagationMs} ms observados)`);
  await request('subastas', `/subastas/${s.id_subasta}/ofertas`, {
    method: 'POST',
    token: admin.token,
    status: 403,
    body: { monto: '110', id_solicitud: randomUUID() },
  });
  await request('subastas', `/subastas/${s.id_subasta}/ofertas`, {
    method: 'POST',
    token: second.token,
    status: 400,
    body: { monto: '100', id_solicitud: randomUUID() },
  });
  await request('subastas', `/subastas/${s.id_subasta}/ofertas`, {
    method: 'POST',
    token: second.token,
    status: 400,
    body: { monto: '1000', id_solicitud: randomUUID() },
  });
  const body = { monto: '120.00', id_solicitud: randomUUID() };
  const winning = await request('subastas', `/subastas/${s.id_subasta}/ofertas`, {
    method: 'POST',
    token: second.token,
    status: 201,
    body,
  });
  const retry = await request('subastas', `/subastas/${s.id_subasta}/ofertas`, {
    method: 'POST',
    token: second.token,
    status: 201,
    body,
  });
  assert.equal(winning.oferta.id_oferta, retry.oferta.id_oferta);
  assert.equal(retry.repetida, true);
  assert.equal(
    (await request('subastas', '/saldos/mi-saldo', { token: first.token })).monto_disponible,
    '500.00',
  );
  assert.equal(
    (await request('subastas', '/saldos/mi-saldo', { token: second.token })).monto_retenido,
    '120.00',
  );
  check('Puja propia, empate y saldo insuficiente rechazados; liberación y retención correctas');
  socket.disconnect();
  assert.equal(
    (await request('subastas', '/saldos/mi-saldo', { token: second.token })).monto_retenido,
    '120.00',
  );
  await esperarEstado(admin, empty.id_subasta, 'DESIERTA', 20000);
  check('BullMQ declara desierta la subasta sin ofertas');
  await esperarEstado(admin, s.id_subasta, 'CERRADA', 160000);
  const balance = await request('subastas', '/saldos/mi-saldo', { token: second.token });
  assert.equal(balance.monto_disponible, '380.00');
  assert.equal(balance.monto_retenido, '0.00');
  const actas = await request('subastas', '/actas', { token: admin.token });
  for (const auction of [s, empty]) {
    const acta = actas.find((a) => a.id_subasta === auction.id_subasta);
    assert.ok(acta);
    const res = await fetch(`${urls.subastas}/actas/${acta.id_acta}/pdf`, {
      headers: { Authorization: `Bearer ${admin.token}` },
    });
    assert.equal(res.status, 200);
    const pdf = Buffer.from(await res.arrayBuffer());
    assert.equal(pdf.subarray(0, 4).toString(), '%PDF');
    assert.equal(createHash('sha256').update(pdf).digest('hex'), res.headers.get('x-sha256'));
    writeFileSync(resolve(out, `${acta.resultado.toLowerCase()}.pdf`), pdf);
  }
  await request('subastas', `/subastas/${s.id_subasta}/ofertas`, {
    method: 'POST',
    token: first.token,
    status: 409,
    body: { monto: '130', id_solicitud: randomUUID() },
  });
  const audit = await request('subastas', `/admin/auditoria?id_subasta=${s.id_subasta}`, {
    token: admin.token,
  });
  assert.equal(audit.filter((a) => a.tipo_movimiento === 'DEBITO').length, 1);
  const notifications = await request('subastas', '/notificaciones', { token: first.token });
  assert.ok(
    notifications.some(
      (n) => n.tipo === 'oferta.superada' && n.datos.id_oferta === offer.datos.oferta.id_oferta,
    ),
  );
  check(
    'Cierre automático tras extensión, débito único, dos PDFs SHA-256 y notificaciones persistentes',
  );
  const summary = {
    fecha: new Date().toISOString(),
    run,
    checks,
    propagationMs,
    subastas: { adjudicada: s.id_subasta, desierta: empty.id_subasta },
    usuarios: [admin.username, first.username, second.username],
    saldoGanador: balance.monto_disponible,
  };
  writeFileSync(resolve(out, 'resultado.json'), JSON.stringify(summary, null, 2));
  console.log(`Prueba completada: ${checks.length} grupos de comprobaciones. Evidencia: ${out}`);
}
main()
  .catch((error) => {
    console.error(`FALLO: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => sockets.forEach((s) => s.disconnect()));
