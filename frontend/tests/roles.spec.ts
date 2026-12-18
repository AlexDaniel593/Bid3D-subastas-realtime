import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

// Todas las peticiones API se interceptan: no se crean cuentas ni roles reales.
async function setup(page: Page, admin = true, failRoles = false) {
  const state = {
    roles: [
      {
        id_rol: "base-admin",
        nombre: "ADMINISTRADOR",
        descripcion: "Gestiona accesos",
        estado: true,
      },
      {
        id_rol: "inactive",
        nombre: "INACTIVO",
        descripcion: null,
        estado: false,
      },
    ],
    assigned: "",
    deletes: 0,
    failRoles,
  };
  await page.addInitScript(() => {
    // Sesión ficticia, válida únicamente para el adaptador HTTP simulado.
    const payload = btoa(
      JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 }),
    );
    sessionStorage.setItem("bid3d-token", `fixture.${payload}.fixture`);
  });
  await page.route("**/api/**", async (route) => {
    const { pathname } = new URL(route.request().url());
    const method = route.request().method();
    if (pathname.endsWith("/auth/perfil"))
      return route.fulfill({
        json: {
          id_usuario: "admin",
          username: "admin_fixture",
          roles: [admin ? "ADMINISTRADOR" : "LECTOR"],
        },
      });
    if (pathname.endsWith("/auth/admin/usuarios"))
      return route.fulfill({
        json: [
          {
            id_usuario: "admin",
            username: "admin_fixture",
            nombres: "Admin",
            apellidos: "Fixture",
            correo_verificado: true,
            roles: [
              "ADMINISTRADOR",
              ...(state.assigned
                ? [
                    state.roles.find((r) => r.id_rol === state.assigned)
                      ?.nombre ?? "",
                  ]
                : []),
            ],
          },
        ],
      });
    if (pathname.endsWith("/usuario-rol")) {
      state.assigned = route.request().postDataJSON().id_rol;
      return route.fulfill({ json: {} });
    }
    if (pathname.endsWith("/rol") && method === "GET") {
      if (state.failRoles)
        return route.fulfill({
          status: 503,
          json: { message: "Servicio no disponible" },
        });
      return route.fulfill({ json: state.roles });
    }
    if (pathname.endsWith("/rol") && method === "POST") {
      const body = route.request().postDataJSON();
      if (state.roles.some((r) => r.nombre === body.nombre))
        return route.fulfill({
          status: 409,
          json: { message: "El nombre del rol ya está registrado" },
        });
      const role = { ...body, id_rol: "custom-role" };
      state.roles.push(role);
      return route.fulfill({ status: 201, json: role });
    }
    if (pathname.includes("/rol/") && method === "PATCH") {
      const role = state.roles.find((r) => pathname.endsWith(r.id_rol));
      Object.assign(role ?? {}, route.request().postDataJSON());
      return route.fulfill({ json: role });
    }
    if (pathname.includes("/rol/") && method === "DELETE") {
      state.deletes++;
      if (pathname.endsWith("base-admin"))
        return route.fulfill({
          status: 500,
          json: { message: "Internal server error" },
        });
      state.roles = state.roles.filter((r) => !pathname.endsWith(r.id_rol));
      // Contrato real del controlador NestJS: respuesta exitosa sin JSON.
      return route.fulfill({ status: 200, body: "" });
    }
    return route.fulfill({ json: [] });
  });
  await page.goto("/");
  if (admin)
    await page
      .getByRole("button", { name: "Usuarios y roles", exact: true })
      .click();
  return state;
}

test("crear, editar, asignar y eliminar roles con confirmación", async ({
  page,
}) => {
  const state = await setup(page);
  await expect(
    page
      .getByLabel("Rol a incorporar")
      .getByRole("option", { name: "INACTIVO", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Crear rol", exact: true }).click();
  await page.getByLabel("Nombre del rol").fill("SUPERVISOR");
  await page
    .getByLabel("Descripción", { exact: true })
    .fill("Revisión de operaciones");
  await page.getByRole("button", { name: "Guardar rol", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Editar SUPERVISOR", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Editar SUPERVISOR", exact: true })
    .click();
  await page.getByLabel("Nombre del rol").fill("AUDITOR");
  await page.getByLabel("Rol activo", { exact: false }).uncheck();
  await page.getByRole("button", { name: "Guardar rol", exact: true }).click();
  await expect(
    page
      .getByLabel("Rol a incorporar")
      .getByRole("option", { name: "AUDITOR", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Editar AUDITOR", exact: true })
    .click();
  await page.getByLabel("Rol activo", { exact: false }).check();
  await page.getByRole("button", { name: "Guardar rol", exact: true }).click();
  await page.getByLabel("Rol a incorporar").selectOption({ label: "AUDITOR" });
  await page.getByRole("button", { name: "Asignar rol", exact: true }).click();
  await expect(
    page.locator(".users-table .role-chip", { hasText: "AUDITOR" }),
  ).toBeVisible();
  expect(state.assigned).toBe("custom-role");
  await page
    .getByRole("button", { name: "Eliminar AUDITOR", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Cancelar", exact: true })
    .click();
  expect(state.deletes).toBe(0);
  await page
    .getByRole("button", { name: "Eliminar AUDITOR", exact: true })
    .click();
  await page.getByRole("button", { name: "Confirmar eliminación" }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(
    page.getByRole("button", { name: "Editar AUDITOR", exact: true }),
  ).toHaveCount(0);
  expect(state.deletes).toBe(1);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 390);
  await page.screenshot({
    path: "test-results/roles-mobile.png",
    fullPage: true,
  });
});

test("errores de duplicado y eliminación conservan formularios y datos", async ({
  page,
}) => {
  await setup(page);
  await page.getByRole("button", { name: "Crear rol", exact: true }).click();
  await page.getByLabel("Nombre del rol").fill("ADMINISTRADOR");
  await page.getByRole("button", { name: "Guardar rol", exact: true }).click();
  await expect(page.locator(".alert.error")).toContainText(
    "ya está registrado",
  );
  await expect(page.getByLabel("Nombre del rol")).toHaveValue("ADMINISTRADOR");
  await page.getByRole("button", { name: "Cancelar edición" }).click();
  await page
    .getByRole("button", { name: "Eliminar ADMINISTRADOR", exact: true })
    .click();
  await page.getByRole("button", { name: "Confirmar eliminación" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "asignaciones",
  );
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(
    page.getByRole("button", { name: "Editar ADMINISTRADOR", exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: "test-results/roles-desktop.png",
    fullPage: true,
  });
});

test("fallo de carga permite reintentar y bloquea la asignación", async ({
  page,
}) => {
  const state = await setup(page, true, true);
  await expect(
    page.getByRole("region", { name: "Catálogo de roles" }).getByRole("alert"),
  ).toContainText("Servicio no disponible");
  await expect(
    page.getByRole("button", { name: "Asignar rol", exact: true }),
  ).toBeDisabled();
  state.failRoles = false;
  await page.getByRole("button", { name: "Reintentar", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Asignar rol", exact: true }),
  ).toBeEnabled();
});

test("un lector no tiene acceso al catálogo de roles", async ({ page }) => {
  await setup(page, false);
  await expect(
    page.getByRole("button", { name: "Catálogo", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Usuarios y roles", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Crear rol", exact: true }),
  ).toHaveCount(0);
});
