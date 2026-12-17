# Resultado de integración Docker

Verificado el 16 de diciembre de 2026, 21:34 (America/Guayaquil), equivalente a 2026-12-17 02:34 UTC.

## Servicios activos

| Servicio       | URL local                    | Resultado                                 |
| -------------- | ---------------------------- | ----------------------------------------- |
| Usuarios       | http://localhost:3000/docs   | Registro, OTP y login reales              |
| Catálogo       | http://localhost:8000/docs   | Carga glTF y validación reales            |
| Subastas       | http://localhost:3001/docs   | API y Socket.IO funcionando               |
| Salud subastas | http://localhost:3001/health | HTTP 200, PostgreSQL y Redis disponibles  |
| Mailpit        | http://localhost:8025        | Recepción de OTP de las cuentas de prueba |

El Compose general administra los tres microservicios, incluyendo API, PostgreSQL 17 y Redis 7 de subastas. Usuarios y catálogo conservan su código. Sus bases estaban vacías y se inicializaron con los scripts existentes `database/01_schema.sql`, `02_auth.sql` y `03_catalogo.sql`.

## Evidencias

- `npm test`: **31 pruebas aprobadas**.
- `npm run test:postgres`: **2 pruebas aprobadas** sobre PostgreSQL real: 50 transacciones concurrentes sin doble gasto y dos cierres simultáneos con una sola acta y débito.
- `npm run test:docker`: **8 grupos de comprobaciones aprobados**, usando los tres servicios reales y Mailpit.
- El reinicio de la API conservó las subastas cerradas y sus actas; el healthcheck volvió a estado saludable.

La ejecución integrada `mxqy15r9` comprobó:

1. Salud de base de datos/Redis y rechazo de peticiones sin sesión.
2. Registro de tres cuentas, recepción y verificación de OTP, login y roles vigentes.
3. Rechazo de programación de un bien sin aprobación del administrador.
4. Programación de bienes aprobados y recargas idempotentes de 500.00.
5. Puja Socket.IO y difusión mediante la outbox real. Una muestra completa tardó **125 ms**; no constituye una medición p95 de carga.
6. Extensión de **120 segundos**, rechazo de puja propia, empate y saldo insuficiente; liberación de la garantía del comprador superado.
7. Cierre automático de una subasta sin ofertas como DESIERTA.
8. Cierre automático tras la extensión, débito único de **120.00**, saldo final disponible **380.00** y retenido **0.00**, notificaciones y dos PDFs cuya huella SHA-256 coincide.

Subastas de la ejecución:

- Adjudicada: `e045beb3-4b73-40a0-90ae-fbecba1cab43`.
- Desierta: `fc5782c7-726d-4dbc-a52d-a73d6cd95285`.

Resumen JSON y actas PDF: `.tmp/docker-smoke-mxqy15r9/`, en la raíz del repositorio. Los fixtures se distinguen por usuarios `smoke_*`, categoría `PRUEBA_INTEGRACION` y nombres `SMOKE Docker`. Permanecen en los volúmenes de desarrollo, incluidos los del intento de diagnóstico inicial. No se imprimieron ni guardaron contraseñas, tokens u OTP.

## Límite detectado

Usuarios limita `/auth/perfil` a **60 solicitudes por minuto por IP**. Como subastas valida cada operación contra ese endpoint, las sesiones comparten el cupo de su contenedor. Consultar el temporizador cada segundo, junto con otras operaciones, agotó ese cupo y produjo 503 durante el diagnóstico. La ejecución final consulta cada tres segundos y completó el flujo.

Este límite requiere un acuerdo de autenticación y capacidad entre microservicios antes de validar carga de 100 clientes. No se relajaron roles ni se añadió caché de autorización para ocultarlo. El correo de notificación de subastas y la devolución remota del bien desierto a borrador siguen pendientes de los contratos externos descritos en el README.

No se modificó frontend ni gateway.

## Organización del despliegue

Subastas está integrado en el `docker-compose.yml` de la raíz. Se retiró el Compose separado de `ms-subastas`. Los contenedores `ms-subastas-api`, `ms-subastas-postgres` y `ms-subastas-redis` pertenecen al proyecto `bid3d-subastas-realtime`, igual que usuarios y catálogo.

Los datos de PostgreSQL y Redis se copiaron con los servicios detenidos a los volúmenes del proyecto general. Los volúmenes originales `ms-subastas_subastas_pgdata` y `ms-subastas_subastas_redis` se conservan como respaldo de la migración; la aplicación utiliza ahora los volúmenes con prefijo `bid3d-subastas-realtime_`.

Desde la raíz, `docker compose up -d --build` administra el conjunto. Las URLs internas de subastas son `http://ms-usuarios:3000` y `http://ms-catalogo:8000`, dentro de la red del Compose general.
