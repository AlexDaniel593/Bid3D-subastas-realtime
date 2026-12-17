import { test, expect } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
test("catálogo público, navegación móvil y error de credenciales", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Catálogo de subastas" }),
  ).toBeVisible();
  await expect(page.getByText("Cargando información…")).toHaveCount(0);
  await page.screenshot({
    path: "test-results/catalogo-desktop.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 390);
  await page.getByRole("button", { name: "Ingresar ↗" }).click();
  await page.getByLabel("Nombre de usuario").fill("usuario_no_existente");
  await page.getByLabel("Contraseña", { exact: true }).fill("incorrecta");
  await page.getByRole("button", { name: "Ingresar a Bid 3D" }).click();
  await expect(page.locator(".alert.error")).toContainText(
    /Credenciales|inválid/,
  );
  await page.screenshot({
    path: "test-results/login-mobile.png",
    fullPage: true,
  });
});
test("registro, OTP real, login, saldo, puja y sesión", async ({
  page,
  request,
}) => {
  const id = Date.now().toString(36),
    username = `front_${id}`,
    password = randomBytes(18).toString("hex"),
    correo = `${username}@bid3d.test`;
  await page.goto("/");
  await page.getByRole("button", { name: "Ingresar ↗" }).click();
  await page.getByRole("button", { name: "Crear cuenta", exact: true }).click();
  await page.getByLabel("Nombres", { exact: true }).fill("Prueba Frontend");
  await page.getByLabel("Apellidos").fill("Integracion");
  await page.getByLabel("Identificación").fill(id);
  await page.getByLabel("Correo electrónico").fill(correo);
  await page.getByLabel("Nombre de usuario").fill(username);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page
    .getByRole("button", { name: "Crear cuenta", exact: true })
    .last()
    .click();
  await expect(
    page.getByRole("heading", { name: "Confirma tu correo" }),
  ).toBeVisible();
  let code = "";
  for (let i = 0; i < 20 && !code; i++) {
    const search = await request
      .get(
        "http://localhost:8025/api/v1/search?query=" +
          encodeURIComponent(`to:${correo}`),
      )
      .then((r) => r.json());
    for (const m of search.messages || []) {
      const mail = await request
        .get(`http://localhost:8025/api/v1/message/${m.ID}`)
        .then((r) => r.json());
      code = mail.Text?.match(/(?:Código|Codigo):\s*(\d{6})/)?.[1] || "";
      if (code) break;
    }
    if (!code) await new Promise((r) => setTimeout(r, 500));
  }
  expect(code).toMatch(/^\d{6}$/);
  await page.getByLabel("Nombre de usuario").fill(username);
  await page.getByLabel("Código de verificación").fill(code);
  await page
    .getByRole("button", { name: "Verificar correo", exact: true })
    .last()
    .click();
  await expect(
    page.getByRole("heading", { name: "Bienvenido de nuevo" }),
  ).toBeVisible();
  // Habilita exclusivamente el fixture recién registrado, sin modificar usuarios ajenos.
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
      input: `INSERT INTO usuario_rol(id_usuario,id_rol,estado) SELECT u.id_usuario,r.id_rol,true FROM usuario u CROSS JOIN rol r WHERE u.username='${username}' AND r.nombre IN ('COMPRADOR','ADMINISTRADOR') ON CONFLICT DO NOTHING;`,
      stdio: ["pipe", "pipe", "pipe"],
    },
  );
  await page.getByLabel("Nombre de usuario").fill(username);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Ingresar a Bid 3D" }).click();
  await expect(
    page.getByRole("button", { name: "Mi saldo", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Mi saldo", exact: true }).click();
  await page.getByLabel("Monto a recargar (USD)").fill("200.00");
  await page.getByRole("button", { name: "Confirmar recarga" }).click();
  await expect(page.locator(".alert.success")).toContainText(
    "Recarga registrada",
  );
  await expect(page.locator(".stat").first()).toContainText("200");
  await page.screenshot({
    path: "test-results/saldo-desktop.png",
    fullPage: true,
  });
  const token = await page.evaluate(() =>
    sessionStorage.getItem("bid3d-token"),
  );
  const goods = await request
    .get("http://localhost:8080/api/catalogo/bienes/catalogo")
    .then((r) => r.json());
  const good = goods.find(
    (g: { estado_aprobacion: string; nombre_articulo: string }) =>
      g.estado_aprobacion === "APROBADO" &&
      /^(SMOKE Docker |Gateway |Modelo frontend )/.test(g.nombre_articulo),
  );
  test.skip(
    !good,
    "Esta prueba requiere un bien fixture aprobado; nunca se utilizan artículos del usuario.",
  );
  const create = await request.post(
    "http://localhost:8080/api/subastas/subastas",
    {
      headers: { Authorization: "Bearer " + token },
      data: {
        id_bien: good.id_bien,
        precio_base: "100",
        incremento_minimo: "1",
        fecha_inicio: new Date(Date.now() + 2000).toISOString(),
        fecha_fin_programada: new Date(Date.now() + 300000).toISOString(),
      },
    },
  );
  // El bien de prueba puede tener otra subasta vigente: se usa si ya existe.
  expect([201, 409]).toContain(create.status());
  await new Promise((r) => setTimeout(r, 3000));
  await page.getByRole("button", { name: "Catálogo", exact: true }).click();
  await page
    .locator(".item")
    .filter({
      has: page.getByRole("heading", {
        name: good.nombre_articulo,
        exact: true,
      }),
    })
    .first()
    .getByRole("button")
    .click();
  await expect(page.getByText("● Conectado", { exact: true })).toBeVisible();
  await expect(page.locator("model-viewer")).toBeVisible();
  await page
    .getByLabel("Tu oferta (USD)")
    .fill(
      (await page.getByLabel("Tu oferta (USD)").getAttribute("min")) || "100",
    );
  await page.getByRole("button", { name: "Confirmar oferta" }).click();
  await expect(page.locator(".alert.success")).toContainText(
    "Tu oferta fue registrada",
  );
  await page.screenshot({
    path: "test-results/sala-desktop.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Mis publicaciones", exact: true })
    .click();
  const article = `Modelo frontend ${id}`;
  await page
    .getByLabel("Nombre del artículo", { exact: true })
    .first()
    .fill(article);
  await page
    .getByLabel("Categoría", { exact: true })
    .first()
    .fill("PRUEBA_FRONTEND");
  await page.getByLabel("Precio sugerido (USD)", { exact: true }).fill("100");
  const positions = Buffer.from(
    new Float32Array([-1, 0, 0, 1, 0, 0, 0, 2, 0]).buffer,
  );
  const model = {
    asset: { version: "2.0" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, material: 0 }] }],
    materials: [
      {
        doubleSided: true,
        pbrMetallicRoughness: {
          baseColorFactor: [0.1, 0.3, 0.6, 1],
          metallicFactor: 0,
          roughnessFactor: 0.8,
        },
      },
    ],
    buffers: [
      {
        uri:
          "data:application/octet-stream;base64," +
          positions.toString("base64"),
        byteLength: positions.length,
      },
    ],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: positions.length }],
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        count: 3,
        type: "VEC3",
        min: [-1, 0, 0],
        max: [1, 2, 0],
      },
    ],
  };
  await page.getByLabel("Modelo 3D").setInputFiles({
    name: "prueba.gltf",
    mimeType: "model/gltf+json",
    buffer: Buffer.from(JSON.stringify(model)),
  });
  await page.getByRole("button", { name: "Enviar a validación" }).click();
  await expect(page.locator(".alert.success")).toContainText("Bien enviado");
  const publication = page
    .locator(".publication")
    .filter({ has: page.getByRole("heading", { name: article, exact: true }) });
  await publication.getByText("Editar ficha del bien", { exact: true }).click();
  await publication
    .getByLabel("Nombre del artículo", { exact: true })
    .fill(article + " editado");
  await publication.getByRole("button", { name: "Actualizar ficha" }).click();
  await expect(page.locator(".alert.success")).toContainText(
    "Ficha actualizada",
  );
  await page.getByRole("button", { name: "Validaciones", exact: true }).click();
  const validation = page.locator("section.panel").filter({
    has: page.getByRole("heading", {
      name: article + " editado",
      exact: true,
    }),
  });
  await validation
    .getByLabel("Observaciones técnicas")
    .fill("Modelo revisado en prueba de navegador");
  await expect
    .poll(() =>
      validation
        .locator("model-viewer")
        .evaluate(
          (element) => (element as HTMLElement & { loaded: boolean }).loaded,
        ),
    )
    .toBe(true);
  await page.screenshot({
    path: "test-results/validacion-3d-desktop.png",
    fullPage: true,
  });
  await validation.getByRole("button", { name: "Guardar validación" }).click();
  await expect(page.locator(".alert.success")).toContainText(
    "Validación registrada",
  );
  await page.reload();
  await expect(page.locator(".account")).toContainText(username);
  await page.getByRole("button", { name: "Salir", exact: true }).click();
  await expect(page.getByRole("button", { name: "Ingresar ↗" })).toBeVisible();
});
