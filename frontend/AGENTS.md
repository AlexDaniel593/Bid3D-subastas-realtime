<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Arquitectura obligatoria de Bid 3D

## Estructura

Todo el código de aplicación vive en `src/`. Esta entrega combina slices por dominio con límites ligeros de Clean Architecture; no agrega repositorios, casos de uso o contenedores de inyección vacíos.

```text
src/
  app/                       # Solo page, layout, loading y error
  widgets/platform/          # Composición de dominios, navegación y feedback
    components/              # Shell de la plataforma
    hooks/                   # Orquestación del caso de uso transversal
  features/
    auth/                    # Registro, login, sesión y roles vigentes
    catalogo/                # Bienes, visor, publicaciones y validación
    subastas/                # Sala, pujas, reloj y Socket.IO
    saldo/                   # Recargas, saldo e idempotencia de abonos
    actas/                   # Actas y verificación SHA-256
    notificaciones/          # Bandeja de eventos
    auditoria/               # Trazabilidad administrativa
    usuarios/                # Participantes, CRUD y asignación de roles
      components/            # UI específica del dominio
      hooks/                 # Acciones y efectos de cliente cuando aplican
      services/              # Adaptadores HTTP, sockets o almacenamiento
      types/                 # Modelos/DTO y contratos de presentación
      index.ts               # API pública del slice
  components/                # Field, Empty, Table y futura UI genérica
  lib/                       # Fetch base, configuración, formatos y formularios
  styles/                    # Estilos globales
```

Los dominios sin estado propio ni acciones no necesitan un directorio `hooks/` vacío. Los contratos de respuesta puros viven en `types/index.ts`; los contratos de presentación (Props) pueden usar tipos React, pero no transporte ni implementaciones de otras capas.

El catálogo de roles pertenece a `features/usuarios`: sus servicios tipados implementan POST/PATCH/DELETE; `use-roles` coordina carga, edición y eliminación; los componentes solo presentan formularios y confirmaciones. El selector de asignación usa los roles activos del backend, sin listas fijas. Crear un rol no define permisos nuevos en los microservicios. Las respuestas HTTP vacías se manejan en `lib/http`, sin forzar su conversión a JSON.

## Presentación y estados de interfaz

- `styles/globals.css` mantiene la base y `styles/interface.css` define la presentación común y las distribuciones adaptables. Ambas se cargan desde el layout; no introducir lógica en `app/`.
- Mantener texto base de 16 px y textos auxiliares de al menos 14 px, también en móvil. La identidad comercial usa violeta, coral y ciruela, con títulos Sora y texto DM Sans. La cabecera y navegación lateral por sesión viven en `widgets/platform/components/platform-header.tsx`; los iconos y selectores de vista genéricos viven en `components/`.
- Los recursos CDN se declaran en `lib/visual-assets.ts`. Google Fonts se carga con `display=swap` y fuentes de sistema de respaldo; el recurso SVG de jsDelivr usa una versión fija y `components/cdn-symbol.tsx` mantiene un icono SVG local durante la carga y ante fallos. Las funciones del negocio nunca dependen de un CDN.
- El catálogo conserva el acceso directo a artículos, sin una portada promocional extensa. La categoría se elige en un único selector de la barra de búsqueda, sin un segundo bloque duplicado y la selección cuadrícula/lista pertenece a su hook; no introducir valoraciones, descuentos, ventas o contadores ficticios.
- `components/feedback.tsx` presenta errores, confirmaciones y progreso con React Hot Toast. El widget entrega los mensajes y los consume una vez mostrados. Mantener errores locales dentro de los diálogos cuando el usuario deba corregir una operación.
- Las animaciones usan `motion/react` y respetan `prefers-reduced-motion` mediante `MotionConfig` y `useReducedMotion`. No retrasar llamadas ni acciones para mostrar animaciones.
- `components/skeleton.tsx` ofrece placeholders genéricos con estado accesible y sin cifras ficticias. No mostrar mensajes de lista vacía ni saldos en cero mientras la información sigue cargando.
- La selección de actas pertenece al hook de actas y los montos rápidos al hook de saldo. Los componentes globales no conocen esos dominios.
- La selección de la cola de validación, los filtros de publicaciones/auditoría/notificaciones y las pestañas de usuarios pertenecen a hooks de sus respectivos dominios. No inventar contadores ni movimientos. Al refrescar una vista ya cargada, conservar su componente para no perder formularios, selección ni pestañas.

## Reglas estrictas de dependencias

1. `app/` únicamente declara entradas de Next.js y compone widgets. No admite llamadas HTTP, sockets, estado de negocio, acceso a almacenamiento, validaciones de dominio ni formularios con acciones. `layout.tsx` puede declarar metadata y cargar estilos. `error.tsx` puede componer una UI genérica con el callback `reset` que entrega Next.
2. `components/` es UI genérica. No importa features/widgets/app, no conoce roles, saldos, endpoints o tokens y no realiza IO. Sus interfaces deben ser genéricas y reutilizables.
3. `lib/` no importa features/widgets/app. Contiene solo infraestructura base y utilidades compartidas. Los modelos de usuario, bien o subasta nunca se declaran aquí.
4. Cada feature mantiene UI, acciones y modelos en su dominio. Los componentes capturan/renderizan datos y delegan acciones al hook correspondiente. Las llamadas HTTP pertenecen exclusivamente a `services/`, apoyadas en `lib/http.ts`. El adaptador Socket.IO también pertenece a services. Las claves de sesión se leen/escriben mediante el adaptador de auth.
5. Los hooks del dominio coordinan acciones, errores y efectos. No introducir `fetch`, URLs `/api/...`, `axios` ni creación de sockets directamente en hooks o JSX.
6. Los adaptadores no importan componentes ni hooks. Los tipos de dominio son independientes de Next.js y de React. No exportar respuestas sin tipo desde los adaptadores.
7. Las dependencias entre features usan su `index.ts` público, nunca internals de otro slice. Se permiten contratos y operaciones públicas para flujos transversales explícitos: por ejemplo, publicaciones de catálogo puede solicitar la programación mediante el servicio público de subastas. No crear ciclos de estado ni importar widgets desde una feature.
8. `widgets/` es el composition root de la pantalla: puede importar las entradas de UI/hooks de features para ensamblarlas y coordinar navegación, carga por vista y mensajes compartidos. No implementa reglas financieras, temporizadores de subastas, algoritmos de autenticación ni clientes HTTP. Mantener la idempotencia, sesión y ciclo Socket.IO en sus dominios.
9. Mantener reglas de negocio críticas y autorización efectiva en los microservicios; el frontend solo presenta permisos y resultados de esas operaciones.

## TypeScript y contratos

- Mantener `strict: true` y `noImplicitAny` efectivo. Prohibidos `any`, `@ts-ignore`, `@ts-nocheck` y puentes `as unknown as` para ocultar errores.
- Usar `unknown` en fronteras no tipadas y estrecharlo antes de leer propiedades. `lib/http` encapsula la conversión JSON a los DTO de respuesta; no repetir conversiones inseguras en componentes.
- Usar modelos concretos (`Profile`, `Bien`, `Auction`, `Oferta`, `Saldo`, `Acta`, etc.), no buckets `Record<string, any>` para listas heterogéneas.
- Tipar inputs con `InputHTMLAttributes<HTMLInputElement>` y formularios con `FormEvent<HTMLFormElement>`. Usar `import type` cuando corresponda.
- Los datos de FormData se validan por dominio/backend; no declarar un File existente sin comprobarlo cuando se agreguen nuevas operaciones. No mezclar las solicitudes multipart con JSON.
- No guardar secretos en archivos versionados. Conservar los UUID de reintentos y la verificación de integridad de PDFs.

## Cambios y verificación

Antes de modificar una pantalla, identificar su feature. Los nuevos endpoints se incorporan primero al adaptador y sus modelos; después al hook y finalmente a la UI. Mantener la composición de rutas delgada. No volver a crear un componente monolítico de plataforma con formularios y transporte.

Ejecutar `npm run check:architecture`, `npm run test:architecture`, `npm run typecheck` y `npm run build`. Si se modifica el flujo de sesión, publicaciones o pujas, ejecutar también `npm run test:e2e` contra el código actual: detener el contenedor frontend anterior o reconstruirlo antes de reutilizar el puerto. Las pruebas E2E agregan fixtures locales identificados, nunca credenciales versionadas.

`scripts/check-architecture.mjs` comprueba las restricciones de carpetas, dependencias, transporte y tipado inseguro. Es una comprobación estática de límites, no reemplaza TypeScript, las pruebas funcionales o la revisión de responsabilidades.
