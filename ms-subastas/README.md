# MS Subastas - Bid 3D

Microservicio en **NestJS 12, TypeScript, PostgreSQL 17, Socket.IO y Redis/BullMQ**, integrado en el `docker-compose.yml` general junto con usuarios y catálogo. No modifica frontend ni gateway.

## Requisitos y decisiones

Se revisaron Taller2.1 y Taller2.2, incluidos sus diagramas y diccionario de datos. PostgreSQL sustituye la referencia a MySQL del segundo documento por confirmación del usuario y coherencia con los servicios existentes. La estructura usa controladores, DTO, servicios y una capa SQL propia. Las consultas parametrizadas de `pg` permiten expresar los bloqueos y la auditoría directamente; no se requiere Prisma ni sincronización automática de entidades.

| Requisito                | Implementación                                                                                                                                                               |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RN-01 / RF-08 / RF-10    | Recarga simulada, comprobante, validación de saldo y retención transaccional.                                                                                                |
| RN-02                    | Liberación completa al superar al postor; débito definitivo al ganar. Desconectarse no libera la garantía.                                                                   |
| RN-03 / RF-09            | Ingreso central ordenado, timestamp del servidor en ms, secuencia de BD y Socket.IO. Una oferta empatada posterior se rechaza por no superar el mínimo.                      |
| RN-04 / RF-11            | Inicio/cierre con BullMQ, recuperación desde PostgreSQL y extensión de **120 segundos sobre el cierre vigente** si quedan **60 segundos o menos**.                           |
| RN-05                    | Solo bienes aprobados mediante REST de catálogo y compradores habilitados mediante roles vigentes de usuarios. La validación documental de identidad corresponde a usuarios. |
| RF-12                    | Acta PDF adjudicada o desierta, guardada atómicamente con el cierre y huella SHA-256 de sus bytes.                                                                           |
| RF-13                    | Notificaciones Socket.IO y bandeja persistente. El correo queda pendiente del contrato de contacto descrito abajo.                                                           |
| RF-14                    | Listado y descarga de actas para proveedor, postores del evento o administrador.                                                                                             |
| RF-15 / RNF-06           | Auditoría filtrable; ofertas, actas y movimientos protegidos contra UPDATE/DELETE/TRUNCATE por triggers.                                                                     |
| RNF-02 / RNF-03 / RNF-04 | Bloqueos de fila, orden estable al bloquear cuentas, autenticación delegada a `/auth/perfil`, roles y propiedad de recursos.                                                 |
| RNF-01 / RNF-07          | Outbox de 50 ms y salud de PostgreSQL/Redis. La meta de latencia y disponibilidad requiere medición de carga y monitoreo en el entorno de despliegue.                        |

Los identificadores de usuario y bien son referencias lógicas entre servicios. No hay acceso a sus bases de datos. El nombre y proveedor del bien aprobado quedan como instantánea de la programación.

**Saldo:** se exige el monto completo disponible antes de cada puja, conforme RN-01. Si un comprador ya es líder, también necesita ese monto disponible; después se libera su garantía anterior y se retiene la nueva en la misma transacción. La primera oferta puede igualar el precio base; las siguientes deben superar al líder por el incremento mínimo. No hay comisiones, crédito al proveedor ni pagos reales porque no están especificados.

## Instalación local (PowerShell)

Para levantar todos los servicios, ejecutar desde la raíz del repositorio, con Docker Desktop iniciado y el `.env` general configurado:

Desde esta carpeta:

```powershell
docker compose up -d --build
docker compose ps
```

Mantener `ms-usuarios` en `http://localhost:3000` y `ms-catalogo` en `http://localhost:8000`. Las URLs son configurables. Las credenciales se configuran exclusivamente en los archivos `.env`, excluidos de Git.

- API: `http://localhost:3001`
- Swagger: `http://localhost:3001/docs`
- OpenAPI: `http://localhost:3001/docs-json`
- Salud: `http://localhost:3001/health`
- Socket.IO: namespace `/subastas`, path predeterminado `/socket.io`

Para reconstruir solamente subastas desde la raíz:

```powershell
docker compose up -d --build ms-subastas
```

El Compose raíz administra `ms-subastas`, `postgres-subastas` y `redis-subastas` en el mismo proyecto y red que los otros servicios. La comunicación interna utiliza `http://ms-usuarios:3000` y `http://ms-catalogo:8000`. El contenedor ejecuta la migración antes de iniciar. No montar `01_subastas.sql` adicionalmente en `docker-entrypoint-initdb.d`: el comando de migración ya controla su versión. Las migraciones no eliminan datos y se serializan con un advisory lock.

Los contenedores son `ms-subastas-api`, `ms-subastas-postgres` y `ms-subastas-redis`. Cada microservicio mantiene su contenedor; todos aparecen agrupados bajo el mismo proyecto Compose. `SUBASTAS_DB_PASSWORD` y `SUBASTAS_DATABASE_URL` son obligatorias en el `.env` general, sin contraseñas predeterminadas. La URL del contenedor debe usar el host `postgres-subastas`, puerto `5432`, base `ms-subastas_db` y la misma contraseña de `SUBASTAS_DB_PASSWORD`. En ejecución local fuera de Docker, `ms-subastas/.env` usa `DATABASE_URL` con host `localhost` y puerto `5437`. Copiar los ejemplos y completar valores privados; no subir los `.env` a Git.

Para desarrollar la API fuera de Docker, requiere Node.js **24.9 o posterior**. Desde `ms-subastas`:

```powershell
docker compose -f ../docker-compose.yml stop ms-subastas
docker compose -f ../docker-compose.yml up -d postgres-subastas redis-subastas
npm ci
Copy-Item .env.example .env
npm run db:migrate
npm run start:dev
```

## REST

Todas las rutas de negocio requieren `Authorization: Bearer <access_token>` obtenido de `ms-usuarios`. No se aceptan `id_usuario`, roles ni timestamps proporcionados por el cliente como identidad de una operación.

| Método | Ruta                              | Permiso / resultado                                                           |
| ------ | --------------------------------- | ----------------------------------------------------------------------------- |
| POST   | `/subastas`                       | Proveedor propietario o administrador: programa un bien aprobado.             |
| GET    | `/subastas`                       | Usuario autenticado: listado y reloj oficial.                                 |
| GET    | `/subastas/:id`                   | Estado, líder, cierre vigente y reloj oficial.                                |
| GET    | `/subastas/:id/ofertas`           | Historial cronológico con estado derivado: LIDER/SUPERADA/GANADORA.           |
| POST   | `/subastas/:id/ofertas`           | Comprador: mismo motor transaccional que WS.                                  |
| GET    | `/saldos/mi-saldo`                | Comprador o administrador: su propia cuenta.                                  |
| POST   | `/saldos/recargas`                | Comprador: abono simulado y comprobante auditable.                            |
| GET    | `/actas`                          | Actas de eventos propios o participados; administrador puede consultar todas. |
| GET    | `/actas/:id/pdf`                  | Descarga protegida; cabecera `X-SHA256`.                                      |
| GET    | `/notificaciones`                 | Bandeja propia para recuperar avisos después de desconexiones.                |
| GET    | `/admin/auditoria`                | Administrador: filtro `id_subasta`, `id_usuario`, `desde`, `hasta`.           |
| GET    | `/admin/integraciones-pendientes` | Administrador: tareas bloqueadas por contratos externos faltantes.            |

Los listados devuelven hasta 100 registros; `?offset=100` obtiene la siguiente página. La auditoría es JSON exportable y se puede guardar desde un cliente REST. Fechas en ISO-8601; programación requiere `Z` u offset explícito. Montos monetarios se envían como **texto decimal de hasta dos cifras**, no como números flotantes.

Programar:

```json
{
  "id_bien": "UUID-DEL-BIEN-APROBADO",
  "precio_base": "100.00",
  "incremento_minimo": "1.00",
  "fecha_inicio": "2027-01-01T15:00:00Z",
  "fecha_fin_programada": "2027-01-01T16:00:00Z"
}
```

Recarga o puja REST:

```json
{ "monto": "500.00", "id_solicitud": "UUID-UNICO-DE-LA-OPERACION" }
```

Generar UUID con `[guid]::NewGuid().ToString()`. Reutilizar `id_solicitud` al reintentar **la misma operación**: no duplica recargas, retenciones ni extensiones. Reutilizarlo con otro monto o subasta devuelve 409. Los reintentos de puja conservan la oferta original aunque el evento ya haya terminado. Las recargas y las pujas tienen espacios de idempotencia separados.

## Socket.IO (contrato para el futuro frontend/gateway)

Ejemplo de cliente, sin implementar interfaz:

```javascript
import { io } from 'socket.io-client';
const socket = io('http://localhost:3001/subastas', {
  auth: { token: access_token },
  transports: ['websocket'],
});
socket.on('sesion.lista', async () => {
  const snapshot = await socket.emitWithAck('subasta.unirse', { id_subasta });
  const respuesta = await socket.emitWithAck('oferta.crear', {
    id_subasta,
    monto: '101.00',
    id_solicitud: crypto.randomUUID(),
  });
});
socket.on('oferta.nueva', console.log);
socket.on('subasta.cerrada', console.log);
socket.on('notificacion', console.log);
```

Entradas: `subasta.unirse`, `subasta.salir`, `oferta.crear`. Respuesta ACK: `{ok:true,datos:...}` o `{ok:false,statusCode,message}`. `sesion.lista` confirma el handshake autenticado; `sesion.error` desconecta una sesión inválida. Cada ingreso a sala y puja reconsulta permisos actuales; las conexiones se revalidan cada 30 segundos.

Eventos de sala: `subasta.programada`, `subasta.iniciada`, `oferta.nueva`, `subasta.cerrada`. `oferta.nueva` incluye `fecha_fin_programada`, `extension`, `oferta.server_timestamp_ms` y `oferta.secuencia`. La sala privada recibe `oferta.superada` y `notificacion`. Usar `id_evento` para eliminar duplicados: la outbox entrega **al menos una vez**. Tras reconectar, volver a entrar a la sala y consultar estado y bandeja. El temporizador se calcula en cliente usando el cierre y reloj del servidor, sin confiar en la hora del dispositivo.

## Cierre y concurrencia

PostgreSQL es la autoridad de vencimiento. Una puja que llega al procesamiento transaccional después del cierre se rechaza aunque BullMQ esté retrasado. Los trabajos antiguos verifican el cierre vigente, por lo que no cierran una subasta extendida. Inicio/cierre se reconstruyen periódicamente desde BD; una caída de Redis no elimina el calendario persistido. El cierre bloquea la subasta y cuenta, descuenta una sola vez e inserta un acta única en la misma transacción. Si falla la generación del PDF, toda la operación revierte y puede reintentarse.

**Desplegar una sola instancia de ingreso de la API/Socket.IO.** La cola de ingreso conserva orden antes de esperar la autenticación remota; las consultas de autenticación de diferentes pujas pueden estar en vuelo a la vez. PostgreSQL protege saldos incluso entre transacciones concurrentes, pero varias instancias de ingreso exigirían un secuenciador central y adaptador Socket.IO compartido para preservar RN-03 y distribuir los eventos correctamente. La cola admite hasta 1000 pujas pendientes; después responde 409 para reintentar. No se afirma escalado horizontal en esta implementación.

Las ofertas son append-only; su estado se calcula con `oferta_estado` para no sobrescribir la evidencia original. Los PDFs están en PostgreSQL como `bytea`, en lugar de rutas públicas, para que el acta y débito se confirmen juntos y la descarga esté autorizada.

## Límites de integración sin cambiar otros microservicios

1. **Legitimidad:** `/auth/perfil` entrega usuario activo, correo verificado y roles. `ms-subastas` exige COMPRADOR para pujar y confía en que usuarios asigne ese rol tras verificar identidad. Actualmente el registro por defecto crea LECTOR, que no puede pujar. Este servicio no sustituye la validación documental del administrador.
2. **RF-13, correo:** el perfil actual no contiene correo ni existe un contrato de notificación interno. Se guardan notificaciones y trabajos `SMTP / NOTIFICAR_PARTICIPANTE` en `integracion_pendiente`; **no se envía correo todavía**. Hace falta un endpoint interno autenticado de resolución de contactos o un servicio de notificaciones. No se adivinan correos ni se accede directamente a la BD de usuarios.
3. **RN-04, bien desierto:** catálogo no expone una operación interna para devolver un bien a BORRADOR. Se registra `ms-catalogo / DEVOLVER_BORRADOR` de forma durable; **no cambia el estado remoto del bien todavía**. Se necesita ese contrato antes de automatizar el cambio. El bien puede volver a programarse porque la subasta desierta no bloquea el índice de evento vigente.
4. **Aprobación posterior:** se verifica el modelo al programar. Catálogo puede editar el bien después sin notificar a subastas; impedirlo requiere un contrato de reserva/versionado del bien. La instantánea conserva el dato aprobado que originó la programación.

Estas filas son pendientes reales consultables por administrador, no una simulación de éxito ni un consumidor que ya exista. Se reservan para integrar en otra rama según el alcance solicitado.

## Verificación

```powershell
npm run typecheck
npm run build
npm test
```

Las pruebas automáticas usan PGlite (motor PostgreSQL embebido), HTTP real y clientes Socket.IO reales. Los contratos de catálogo y usuarios se simulan en un servidor HTTP local. Cubren saldo, retención/liberación, 50 pujas en cola, idempotencia, puja propia, permisos, anti-sniping, cierre, integridad del PDF, inmutabilidad SQL y recuperación de notificaciones. No requieren Docker. Esto no sustituye la prueba de bloqueo entre conexiones PostgreSQL ni mide carga de 100 clientes.

Prueba adicional contra **una base de pruebas PostgreSQL real**:

```powershell
$env:SUBASTAS_TEST_DATABASE_URL = Read-Host -MaskInput 'URL privada de la base PostgreSQL de pruebas'
npm run test:postgres
```

Crear antes esa base de pruebas. La suite crea un esquema temporal aislado y lo elimina al terminar. Comprueba 50 transacciones concurrentes sobre la misma cuenta en varias subastas y dos cierres simultáneos. Solo utilizar una BD de pruebas cuyo usuario pueda crear esquemas. No usa `DATABASE_URL` de producción.

La integración local con Redis/BullMQ, usuarios y catálogo reales ya fue ejecutada; consultar [el resultado de Docker](docs/integracion-docker.md). Quedan pendientes las mediciones de carga con 100 clientes (p95 <= 500 ms), sincronización horaria del host y disponibilidad del 99.5% durante 30 días.

### Prueba integrada con los tres servicios en Docker

Con usuarios (3000), catálogo (8000), Mailpit (8025) y este servicio (3001) activos y sus esquemas inicializados:

```powershell
npm run test:docker
```

`scripts/docker-smoke.cjs` prueba las APIs y Socket.IO reales, sin mocks ni cambios al reloj de la BD. Crea tres cuentas `smoke_<ejecución>_*`, obtiene sus OTP desde Mailpit y asigna roles únicamente a esos fixtures mediante el PostgreSQL local de usuarios. Carga tres modelos glTF de prueba en catálogo, verifica la aprobación y ejecuta una subasta adjudicada y otra desierta. Espera aproximadamente dos minutos y medio para comprobar el cierre real después de la extensión anti-sniping.

La prueba deja las cuentas, bienes, recargas, ofertas y actas de prueba identificados en los volúmenes locales. Las credenciales y tokens no se guardan ni se imprimen. El resumen y las dos actas PDF se guardan en `.tmp/docker-smoke-<ejecución>/`, en la raíz del repositorio. No ejecuta borrados sobre las tablas append-only.

La configuración predeterminada usa los contenedores y puertos de este repositorio. `SMOKE_USUARIOS_DB_CONTAINER` y `SMOKE_USUARIOS_DB_USER` permiten cambiar el contenedor y usuario de PostgreSQL de los fixtures. Las URLs pueden configurarse con `SMOKE_USUARIOS_URL`, `SMOKE_CATALOGO_URL`, `SMOKE_SUBASTAS_URL` y `SMOKE_MAILPIT_URL`.

**Límite actual de integración:** usuarios permite 60 consultas de perfil por minuto e IP. Subastas consulta el perfil en cada operación; varias sesiones comparten la IP del contenedor. La prueba consulta el temporizador cada tres segundos para respetar ese límite. Al superarlo, la validación remota puede responder 503 en subastas. La carga de 100 clientes requerirá acordar autenticación entre servicios y límites apropiados con usuarios, sin debilitar el control de roles.

Referencias técnicas: [Gateways de NestJS](https://docs.nestjs.com/websockets/gateways), [trabajos demorados de BullMQ](https://docs.bullmq.io/guide/jobs/delayed). BullMQ no garantiza ejecución exacta en el instante programado; por eso la aceptación de pujas depende del reloj transaccional de PostgreSQL.
