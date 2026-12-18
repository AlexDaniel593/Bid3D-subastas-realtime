# Frontend Bid 3D

Interfaz Next.js App Router, React y TypeScript en `frontend/`, rama `feat/frontend`. Usa exclusivamente Kong para datos de negocio y Socket.IO para la sala en vivo.

## Arquitectura por dominios

El código está organizado en `src/` con slices `auth`, `catalogo`, `subastas`, `saldo`, `actas`, `notificaciones`, `auditoria` y `usuarios`. Cada dominio mantiene su UI en `components/`, adaptadores en `services/`, contratos concretos en `types/` y acciones/efectos de cliente en `hooks/` cuando aplican. No se crean carpetas vacías para dominios que solo presentan un listado.

`src/app/` contiene únicamente las entradas de Next.js. `src/widgets/platform/` compone las pantallas y coordina navegación/cargas transversales. La sesión y su caducidad viven en auth, el ciclo Socket.IO en subastas y la idempotencia de recargas en saldo. La configuración HTTP, formatos y formularios reutilizables están en `src/lib/`, la UI genérica en `src/components/` y los estilos en `src/styles/`.

Las reglas obligatorias de dependencias y TypeScript se encuentran en [AGENTS.md](AGENTS.md). `npm run check:architecture` verifica límites estáticos y `npm run test:architecture` ejecuta las pruebas de esas reglas. La compilación ejecuta automáticamente la comprobación de arquitectura mediante `prebuild`.

Se tomó `Prototipo_Subastas_Tiempo_Real.html` como guía de pantallas, navegación y colores: azul marino, tarjetas, sala con visor a la izquierda/ofertas a la derecha, saldo, publicación, validación administrativa y actas. La tipografía, los tamaños y la distribución se adaptaron a escritorio y móvil.

## Ejecutar

Con Docker Desktop activo y el `.env` general del repositorio configurado, desde la raíz:

```powershell
docker compose up -d --build
```

Abrir **http://localhost:3002**. Next.js está en su propio contenedor dentro del Compose general; Kong sigue en 8080. El Compose agrega el origen 3002 al CORS de subastas para permitir Socket.IO. No modifica el código de los microservicios ni las rutas del gateway.

Para desarrollo, desde `frontend`:

```powershell
docker compose -f ../docker-compose.yml stop frontend
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Node.js 24 recomendado. `NEXT_PUBLIC_GATEWAY_URL` es una URL pública del navegador, no una URL de red Docker: por defecto `http://localhost:8080`. Para otro equipo, configurar la dirección alcanzable de Kong, permitir el origen correspondiente en CORS de Kong/subastas y reconstruir el frontend. En Docker este valor se pasa como argumento de build desde el Compose. No contiene claves privadas.

## Pantallas conectadas

| Pantalla          | Comportamiento                                                                                                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Catálogo          | Bienes aprobados para visitantes; subastas para usuarios autenticados; búsqueda, categoría, filtro de activas y paginación de subastas.                             |
| Acceso            | Registro real, verificación y reenvío de OTP, login por username y contraseña.                                                                                      |
| Sala en vivo      | Modelo GLB/glTF interactivo, respaldo fotográfico, historial de pujas, reloj corregido por el servidor, conexión/reconexión Socket.IO y pujas con UUID idempotente. |
| Mi saldo          | Disponible, retenido, total, recarga simulada y comprobante devuelto por backend.                                                                                   |
| Mis publicaciones | Subida multipart, límite de 15 MB, edición de ficha y programación de bienes aprobados. Las fechas locales se convierten a UTC.                                     |
| Validaciones      | Administrador revisa el modelo y aprueba/rechaza con observaciones.                                                                                                 |
| Actas             | Listado y descarga protegida de PDF con comprobación SHA-256 en el navegador.                                                                                       |
| Notificaciones    | Bandeja persistente y avisos de sala mientras se permanece conectado.                                                                                               |
| Auditoría         | Administrador consulta movimientos y trazabilidad, en páginas de 100 registros.                                                                                     |
| Usuarios y roles  | Administrador consulta participantes y asigna roles existentes.                                                                                                     |

Los datos son reales: no se precargan productos, saldos, participantes ni métricas simuladas en la interfaz. Las tarjetas sin fotografía usan un símbolo neutro; el detalle solicita el archivo 3D real. Los modelos glTF vacíos de las pruebas anteriores pueden abrir el visor sin mostrar geometría; para inspección visual usar un GLB/glTF con malla. Para glTF con recursos externos, estos deben estar disponibles desde URLs accesibles: el backend actual recibe un solo archivo.

## Sesión y correspondencia con el backend

- El registro crea LECTOR. Los compradores/proveedores son habilitados por un administrador; no se permite elegir privilegios en el formulario de registro.
- El OTP corresponde a confirmar el registro, no a un segundo paso de cada login. Esta interfaz no simula un mecanismo de autenticación inexistente en usuarios.
- El token se conserva en `sessionStorage` por pestaña y viaja como Bearer y `auth.token` de Socket.IO. Se revisa su caducidad y se cierra la sesión tras 15 minutos de inactividad de teclado/puntero. La autorización efectiva permanece en backend. Para una publicación de producción conviene migrar la sesión a cookies HttpOnly mediante un contrato BFF.
- El modelo acepta 15 MB, conforme al catálogo actual, aunque el prototipo menciona 10 MB en algunas pantallas.
- El bloqueo de botones por rol/estado es una ayuda visual; cada operación se valida nuevamente en el microservicio correspondiente.
- Las recargas conservan el UUID de un envío fallido para reintentos del mismo monto durante la sesión de la página. Las pujas hacen lo mismo para la subasta y monto; no se reenvían automáticamente al reconectar. No recargar la página para reintentar una operación de resultado incierto: consultar primero el saldo/estado.
- El reloj usa `server_timestamp_ms` y `fecha_fin_programada`; el servidor decide el cierre. Las actualizaciones de sala usan eventos, no una consulta HTTP cada segundo, respetando el límite actual de perfiles de usuarios.

## Límites de las API actuales

El prototipo también muestra métricas globales, movimientos financieros propios, una vista global de mis ofertas, retiro de saldo y documentación de identidad. No hay endpoints específicos para todos esos casos y no se inventan datos ni se accede a bases ajenas desde el frontend. Las ofertas se consultan por sala y la auditoría contable está disponible al administrador. La edición de ficha no reemplaza el archivo 3D porque catálogo no ofrece esa operación. Los correos de subasta y la devolución remota a borrador siguen dependiendo de los contratos pendientes del backend.

La navegación de la plataforma se realiza dentro de la página raíz con componentes React; al recargar se vuelve al catálogo conservando la sesión. No se implementan rutas públicas independientes ni enlaces compartibles por subasta en esta primera entrega.

## Verificación

La interfaz usa React Hot Toast para mensajes y progreso, Motion para transiciones y skeletons compartidos para los estados de carga. La distribución sigue el prototipo: catálogo con filtros, sala con visor y ofertas, saldo con resumen y recarga, publicaciones en columnas y actas con lista y detalle. El tema se encuentra en `src/styles/interface.css`; la arquitectura por dominios se conserva. Las animaciones respetan la preferencia de movimiento reducido.

El rediseño Workspace reemplaza las interfaces anteriores con una cabecera compacta, catálogo sin portada promocional, acceso en dos paneles, tarjeta de saldo, publicaciones con vistas de listado/creación, cola de validación con selección, sala con historial separado, actas con panel documental, bandeja de eventos filtrable y administración con pestañas. Los filtros se aplican a la página recibida del backend; los contadores provienen de esos registros. Las vistas conservan sus formularios y selección durante las actualizaciones de datos.

La dirección visual Market usa violeta/coral/ciruela, un único selector de categorías y vista de cuadrícula/lista. Las cuentas autenticadas disponen de navegación lateral, que se transforma en una barra desplazable en móvil. Los textos de exploración, acceso, publicaciones y saldo se orientan a participar y vender artículos sin inventar ofertas ni reseñas. Sora y DM Sans se cargan desde Google Fonts con respaldo de sistema; el icono decorativo de subastas llega desde jsDelivr (`@tabler/icons@3.34.1`) y tiene respaldo SVG local. Estos recursos se configuran en `src/lib/visual-assets.ts`.

En esta actualización visual se comprueban arquitectura, TypeScript y compilación. La revisión funcional y visual queda a cargo del usuario; no se ejecutan pruebas de navegador ni se generan capturas.

En **Usuarios y roles**, el administrador puede crear y editar nombre, descripción y estado de los roles, confirmar su eliminación y asignar cualquiera de los roles activos. Los nombres de los roles base determinan permisos en los microservicios: modificarlos puede afectar el acceso. Crear un rol personalizado no añade permisos automáticamente. La base de datos puede impedir borrar roles que todavía tengan asignaciones; la interfaz conserva el diálogo y muestra el error.

Pruebas del CRUD de roles sin alterar las bases de datos (respuestas del gateway simuladas en el navegador):

```powershell
$env:PLAYWRIGHT_PORT = '3003'
npm run test:e2e -- tests/roles.spec.ts
```

El puerto alternativo permite comprobar el código local sin reutilizar un contenedor frontend anterior. No ejecutar dos servidores `next dev` simultáneamente sobre esta misma carpeta.

```powershell
npm run typecheck
npm run test:architecture
npm run build
npx playwright install chromium
npm run test:e2e
```

La suite usa Chromium contra Kong, Mailpit y microservicios locales reales. Requiere un bien aprobado previo de otro proveedor para programar/probar una oferta. Crea un usuario `front_*`, lo verifica por correo y habilita únicamente a ese fixture como COMPRADOR y ADMINISTRADOR mediante PostgreSQL local. Comprueba catálogo/móvil sin desbordamiento, error de login, registro, OTP, recarga, sesión persistente, conexión a la sala, visor y puja. Deja cuentas, saldo y ofertas de prueba identificados en las bases. No imprime contraseñas, códigos ni tokens.

Las capturas se guardan en `frontend/test-results/` (excluido de Git). Los límites de registro/perfil de usuarios pueden impedir repetir la suite muchas veces dentro del mismo minuto. La configuración Playwright inicia el servidor de desarrollo si el puerto 3002 no está ocupado; si el contenedor frontend ya está activo, usa esa instancia.

Referencia técnica: [Next.js App Router](https://nextjs.org/docs/app/getting-started).
