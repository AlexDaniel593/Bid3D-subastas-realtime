# API Gateway Kong - Bid 3D

Gateway de usuarios, catálogo y subastas en `http://localhost:8080`. Implementado en la rama `feat/gateway`, dentro del Docker Compose general. Solo se agregan configuración y pruebas del gateway; el código de los microservicios y el frontend permanece intacto.

## Referencia y adaptación

Se revisaron `gateway/kong.yml` y el servicio `kong` del [repositorio parqueadero](https://github.com/CarlosIs2004/parqueadero). Se conserva su enfoque Kong DB-less, formato declarativo 3.0, prefijos `/api`, `strip_path`, CORS y rate limiting local de 120 peticiones por minuto por IP. Se adaptaron únicamente los destinos que existen en Bid 3D. No se agregan servicios del dominio parqueadero ni Kubernetes.

La imagen queda fijada en `kong:3.9.1`, validada localmente. La configuración se monta en solo lectura. El proxy usa el puerto externo 8080 porque catálogo ya utiliza 8000. La API administrativa queda dentro del contenedor, escuchando únicamente en loopback, sin puertos publicados. Las credenciales siguen en los `.env` privados de cada servicio; Kong no incorpora claves JWT ni contraseñas.

## Arranque

Desde la raíz, con el `.env` general configurado:

```powershell
docker compose up -d --build
docker compose ps
docker compose logs --tail 30 kong
```

Si los tres microservicios ya están activos:

```powershell
docker compose up -d --no-deps --wait kong
```

Después de editar `gateway/kong.yml`, validar y recargar:

```powershell
docker compose exec -T kong kong config parse /usr/local/kong/declarative/kong.yml
docker compose restart kong
```

## Contrato REST

Kong elimina únicamente el prefijo de microservicio; conserva el resto de la ruta, cuerpo, query string y cabecera `Authorization`.

| URL del gateway                     | Destino interno                        |
| ----------------------------------- | -------------------------------------- |
| `/api/usuarios/auth/registro`       | `ms-usuarios:3000/auth/registro`       |
| `/api/usuarios/auth/verificar`      | `ms-usuarios:3000/auth/verificar`      |
| `/api/usuarios/auth/login`          | `ms-usuarios:3000/auth/login`          |
| `/api/usuarios/auth/perfil`         | `ms-usuarios:3000/auth/perfil`         |
| `/api/catalogo/bienes`              | `ms-catalogo:8000/bienes`              |
| `/api/catalogo/bienes/catalogo`     | `ms-catalogo:8000/bienes/catalogo`     |
| `/api/catalogo/bienes/{id}/validar` | `ms-catalogo:8000/bienes/{id}/validar` |
| `/static/...`                       | `ms-catalogo:8000/static/...`          |
| `/api/subastas/subastas`            | `ms-subastas:3001/subastas`            |
| `/api/subastas/saldos/recargas`     | `ms-subastas:3001/saldos/recargas`     |
| `/api/subastas/actas/{id}/pdf`      | `ms-subastas:3001/actas/{id}/pdf`      |
| `/api/subastas/notificaciones`      | `ms-subastas:3001/notificaciones`      |
| `/api/subastas/admin/auditoria`     | `ms-subastas:3001/admin/auditoria`     |
| `/api/catalogo/health`              | Salud básica de catálogo               |
| `/api/subastas/health`              | Salud de PostgreSQL/Redis de subastas  |

Las demás rutas existentes se obtienen usando el mismo prefijo. Por ejemplo, la ruta `/persona` de usuarios queda como `/api/usuarios/persona`. Las rutas de archivos devueltas por catálogo comienzan en `/static`; pueden resolverse directamente sobre el origen del gateway. La descarga PDF conserva `Content-Disposition` y `X-SHA256`. Los modelos se suben mediante multipart con los mismos nombres de campos del catálogo.

Los documentos OpenAPI se consultan en `/api/usuarios/docs-json`, `/api/catalogo/openapi.json` y `/api/subastas/docs-json`. Las interfaces Swagger de los servicios conservan sus URLs directas de desarrollo (3000/docs, 8000/docs y 3001/docs): sus referencias internas no están adaptadas para mostrarse bajo subrutas del proxy.

## Socket.IO

El namespace es `/subastas` y el path del transporte es `/socket.io/`. Son conceptos distintos. Kong soporta el upgrade y también el polling HTTP. El frontend futuro puede conectarse así:

```javascript
import { io } from "socket.io-client";
const socket = io("http://localhost:8080/subastas", {
  path: "/socket.io",
  auth: { token: access_token },
});
socket.on("sesion.lista", () => {
  socket.emit("subasta.unirse", { id_subasta }, console.log);
});
socket.on("oferta.nueva", console.log);
socket.on("subasta.cerrada", console.log);
```

El límite del proxy cuenta las peticiones HTTP y handshakes/polling, no cada mensaje dentro de una conexión WebSocket. Los permisos de cada evento se validan en subastas. El timeout de lectura/escritura hacia subastas es de 120 segundos y el heartbeat de Socket.IO mantiene viva la conexión.

## CORS, errores y límites

Se permiten `http://localhost:5173` y `http://localhost:3002`. Para otro origen, actualizar la lista `origins` de `kong.yml`; el gateway tiene su propia configuración, independiente de `CORS_ORIGINS` de subastas. Se permiten Authorization y Content-Type y se exponen las cabeceras de descarga del PDF. El token viaja como Bearer en REST y como `auth.token` en Socket.IO.

El límite HTTP del proxy es 25 MB; catálogo mantiene su propia validación de 15 MB para el modelo 3D. Las respuestas 400/401/403/409 del backend se conservan. Kong devuelve 404 cuando ninguna ruta coincide, 429 al agotar el límite, y sus errores de proxy cuando el destino no responde. No reintenta automáticamente peticiones: las recargas y pujas se reintentan explícitamente con su `id_solicitud` original.

La autenticación y RBAC se delegan a los servicios actuales. Las rutas que usuarios expone sin guardas conservan esa característica al pasar por Kong; este gateway no convierte esas rutas en endpoints protegidos. Los puertos directos de los servicios siguen disponibles para desarrollo. Por tanto, este despliegue es una integración local, no una garantía de aislamiento de producción.

El límite de 60 consultas/minuto por IP de `/auth/perfil` en usuarios sigue vigente y puede agotarse antes que el de Kong. El proxy no elimina ese límite ni introduce caché de roles.

## Pruebas reales

Requiere los servicios y Mailpit activos, sus esquemas inicializados y al menos un acta previa de subastas para probar su descarga. El cliente de prueba usa la dependencia Socket.IO de `ms-subastas`:

```powershell
npm --prefix ms-subastas ci
node gateway/tests/smoke.cjs
node gateway/tests/rate-limit.cjs
```

La prueba smoke registra dos cuentas locales `gateway_*`, verifica sus OTP con Mailpit y les asigna roles solo a esos fixtures mediante el contenedor PostgreSQL de usuarios. Comprueba REST, permisos, carga multipart, archivo estático, programación, recarga, puja, broadcast WebSocket, polling y PDF con SHA-256. No guarda ni imprime contraseñas/tokens. Deja un bien de categoría `PRUEBA_GATEWAY`, una subasta y movimientos simulados en las bases locales; la subasta cierra automáticamente a los cinco minutos.

La prueba de límite consume el cupo de su IP. Esperar el `Retry-After` antes de volver a usar el gateway o reiniciar Kong en desarrollo; la política local reinicia los contadores junto con el proceso. Respetar también los límites de registro de usuarios si se repite smoke varias veces.

Validación inicial: configuración aceptada por Kong, contenedor saludable y ambas pruebas ejecutadas contra los tres servicios reales. No se hizo prueba de carga de 100 clientes ni se modificó frontend.

Referencias técnicas: [rutas y strip_path](https://developer.konghq.com/gateway/entities/route/), [modo DB-less](https://developer.konghq.com/gateway/db-less-mode/).
