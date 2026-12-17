import { test } from "node:test";
import assert from "node:assert/strict";
import { inspect, checkArchitecture } from "./check-architecture.mjs";
import { fileURLToPath } from "node:url";
test("el árbol real respeta las capas", () =>
  assert.deepEqual(
    checkArchitecture(fileURLToPath(new URL("../src", import.meta.url))),
    [],
  ));
test("rechaza HTTP y estado de negocio en rutas", () =>
  assert.ok(
    inspect(
      "app/page.tsx",
      `import {useState} from 'react'; const x=fetch('/api/usuarios');`,
    ).length >= 2,
  ));
test("rechaza dependencia inversa desde UI global", () =>
  assert.ok(
    inspect("components/button.tsx", `import X from '../features/auth';`)
      .length,
  ));
test("rechaza transporte en componentes de dominio", () =>
  assert.ok(
    inspect(
      "features/auth/components/login.tsx",
      `fetch('/api/usuarios/auth/login');`,
    ).length,
  ));
test("rechaza escape del contrato público entre features", () =>
  assert.ok(
    inspect(
      "features/catalogo/hooks/use-items.ts",
      `import {x} from '../../subastas/services';`,
    ).length,
  ));
test("rechaza tipado inseguro", () =>
  assert.ok(inspect("features/auth/types/index.ts", `type User=any;`).length));
test("permite adaptadores y contratos públicos", () => {
  assert.deepEqual(
    inspect(
      "features/auth/services/index.ts",
      `import {api} from '../../../lib/http'; const perfil=()=>api('/api/usuarios/auth/perfil');`,
    ),
    [],
  );
  assert.deepEqual(
    inspect(
      "features/catalogo/hooks/use-items.ts",
      `import {subastasService} from '../../subastas';`,
    ),
    [],
  );
});
