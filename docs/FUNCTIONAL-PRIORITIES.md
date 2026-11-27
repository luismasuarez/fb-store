# FB Store — Prioridades funcionales

> Estado: **histórico** · Última revisión: 2026-11-27
> Documento de ejecución de la implementación anterior. Sus hallazgos están destilados en
> [`DOMAIN.md`](./DOMAIN.md) §6 y su plan vigente vive en [`ARCHITECTURE.md`](./ARCHITECTURE.md).
> No se ejecuta contra el código actual: la v2 se construye desde cero.

## Decisiones cerradas

1. **Mercado único: Cuba.** Moneda `CUP`/`USD`/`MLC`, provincia/municipio cubanos, teléfonos `+53`, locale `es-CU`, zona `America/Havana`. Se elimina toda ambigüedad con Venezuela (`Bs`, `es-VE`, `America/Caracas`).
2. **Marketplace general, inmuebles primero.** La taxonomía deja de ser solo inmobiliaria, pero el único extractor afinado y con evidencia es inmuebles. El resto cae en un extractor genérico y pasa por revisión manual.
3. **Publicación manual por ahora.** Aprobar en el dashboard y publicar a mano en Marketplace. La automatización de publicación está en el backlog, no aquí.

## Criterio de prioridad

- **P0** — una función que el producto ya declara terminada no funciona en el entorno real (Docker), o hay una brecha de seguridad/consistencia que invalida todo lo demás.
- **P1** — impide operar el negocio con datos correctos: se pierden publicaciones, los datos salen mal, el operador no puede editar ni confiar en el estado.
- **P2** — mejora de eficiencia y calidad una vez que el flujo es confiable.

Esfuerzo: **S** ≤ 2 h · **M** 2–6 h · **L** 1–2 días.

## Índice

| ID | Prioridad | Hallazgo | Superficie | Esfuerzo |
|---|---|---|---|---|
| P0-01 | P0 | Login interactivo/VNC inoperante en Docker | `Dockerfile`, `docker-compose.yml`, `login-manager.ts` | M |
| P0-02 | P0 | API autenticada con clave estática embebida en el bundle público | `apps/dashboard/Dockerfile`, `middleware/auth.ts`, `lib/api.ts` | L |
| P0-03 | P0 | Sin exclusión mutua por perfil de navegador | `browser.ts`, `profile-manager.ts`, `login-manager.ts` | M |
| P0-04 | P0 | Jobs y scheduler en memoria; configuración no persistida | `job-tracker.ts`, `routes/schedule.ts` | L |
| P0-05 | P0 | Dashboard bloquea la request y no consume SSE | `QuickScrape.tsx`, `lib/api.ts`, `routes/scrape.ts` | M |
| P0-06 | P0 | Tres raíces distintas para `profiles/` | `browser.ts`, `routes/ai.ts`, `ai-processor/config.ts` | S |
| P1-01 | P1 | Publicaciones sin foto se descartan por completo | `extractor.ts` | M |
| P1-02 | P1 | Imágenes en base64 dentro de Postgres | `index.ts`, `ai-processor/index.ts` | L |
| P1-03 | P1 | Captura del álbum de fotos lenta y frágil | `index.ts` (`scrapeGroup`) | M |
| P1-04 | P1 | Mercado inconsistente: precio, moneda, locale | `browser.ts`, `schema.prisma`, `ai-processor/index.ts` | M |
| P1-05 | P1 | El clasificador solo conoce inmuebles | `shared/ai/registry.ts`, `ai-processor/router.ts`, `classifier.ts` | L |
| P1-06 | P1 | Campos de listing mal asignados y estado semánticamente falso | `ai-processor/index.ts` | S |
| P1-07 | P1 | `maxPosts` no se respeta; métricas de grupo nunca se escriben | `index.ts`, `scrape-runner.ts`, `groups.ts` | S |
| P1-08 | P1 | No hay worker de IA en producción | `docker-compose.yml`, `ai-processor/index.ts` | M |
| P1-09 | P1 | No se puede crear ni editar un listing | `routes/listings.ts`, `ListingDetailPage.tsx` | L |
| P1-10 | P1 | `/health` devuelve datos falsos; sin heartbeat de sesión | `routes/health.ts`, `profile-manager.ts` | M |
| P1-11 | P1 | Duplicados entre grupos se descartan en silencio | `ai-processor/index.ts`, `schema.prisma` | S |
| P2-01 | P2 | Acciones masivas, vistas guardadas, export CSV | `ListingTable.tsx`, `routes/listings.ts` | M |
| P2-02 | P2 | Historial de precios y detección de cambios | `schema.prisma`, `ai-processor` | L |
| P2-03 | P2 | Plantillas de descripción + reescritura al formato Marketplace | `ai-processor`, `ListingDetailPage.tsx` | M |
| P2-04 | P2 | Métricas de operación y negocio | dashboard, API | M |
| P2-05 | P2 | Validación de entrada, tests unificados, observabilidad | varios | M |

---

## P0 — Bloqueante

### P0-01 · Login interactivo/VNC inoperante en Docker

**Síntoma.** El botón "Login via VNC" abre una ventana en blanco o falla; en Docker no hay display, no hay servidor VNC y el puerto no está publicado. La consola de sesión nunca aparece.

**Causa.**
- `Dockerfile` no instala `xvfb`, `x11vnc`, `novnc` ni `websockify`; solo Chromium y sus librerías.
- El `CMD` es `tsx packages/scraper/dist/server.js`, no `entrypoint.sh`. El script que arranca Xvfb/VNC **nunca se ejecuta** y además no se copia a la imagen.
- `docker-compose.yml` no define `DISPLAY`, no publica `6080` y no pasa `VNC_PASSWORD`.
- `login-manager.ts` devuelve `http://scraper:6080/vnc.html?password=fbstore`: hostname interno de la red Docker, inalcanzable desde el navegador del operador, con la contraseña en la query.

**Arreglo.**
1. Añadir al stage `chromium` del `Dockerfile`: `xvfb x11vnc novnc websockify` (y `xauth` si hace falta).
2. Copiar `packages/scraper/scripts/entrypoint.sh`, `chmod +x`, `ENV DISPLAY=:99`, `ENTRYPOINT ["./entrypoint.sh"]`.
3. En el entrypoint, arrancar el server con `tsx` (no `node`), porque `dist/server.js` importa `@fb-store/ai-processor`, que se distribuye como TypeScript.
4. `docker-compose.yml`: `ports: ["3001:3001"]` y publicar `6080` (o exponerlo solo al reverse proxy); `VNC_PASSWORD` desde entorno.
5. `login-manager.ts`: construir la URL desde `VNC_PUBLIC_URL` (env) o devolver la ruta relativa que el dashboard ya proxea. Nunca hardcodear `scraper`.
6. El dashboard abre el VNC en un `<dialog>`/`<iframe>` **same-origin** proxeado, no en `window.open` a otro host.

**Aceptación.**
- `docker compose up --build` levanta el scraper y `GET /dashboard` muestra el estado de display/VNC.
- Crear perfil → Login → aparece noVNC → iniciar sesión en Facebook → cerrar → `.meta.json` con `loginStatus: "alive"`.
- Un scrape inmediato usa esa sesión sin volver a pedir credenciales.

---

### P0-02 · API autenticada con clave estática embebida en el bundle público

**Síntoma.** Cualquier persona que abra el dashboard puede leer `PUBLIC_API_KEY` en el JavaScript y llamar a la API completa (scrapear, borrar perfiles, cambiar configuración de IA). Además, la imagen del dashboard no proxea `/api`, así que en producción depende de que el proxy externo lo enrute por casualidad.

**Causa.**
- `apps/dashboard/Dockerfile` recibe `ARG PUBLIC_API_KEY` y lo hornea en el build.
- `lib/api.ts` envía `x-api-key` desde el navegador; `AiProcessCard` y `AiConfigForm` también.
- El stage final es `nginx:alpine` sin configuración: no hay `location /api`.
- Los modelos `User` y `AuthSession` existen en Prisma y no se usan en ninguna ruta.

**Arreglo (dos pasos, el primero ya deja de filtrar la clave).**
1. **BFF mínimo:** añadir `nginx.conf.template` al dashboard con `location /api/ { proxy_pass http://scraper:3001/api/; proxy_set_header x-api-key "${SCRAPER_API_KEY}"; }`. La clave vive en el servidor. Quitar `PUBLIC_API_KEY` del `Dockerfile` y del cliente. Proteger el dashboard con Basic Auth en el proxy (Dokploy/Traefik) mientras dure este paso.
2. **Auth real con lo que ya existe:** `POST /api/v1/auth/login` (email + password), hash con `node:crypto.scrypt` (sin dependencia nueva), cookie `HttpOnly; Secure; SameSite=Lax`, `POST /auth/logout`, middleware que acepte cookie de sesión **o** API key (la key queda solo para CLI/automatización interna). Rate limit por IP en login.
3. Validar cuerpo con Zod en todos los `POST/PUT` (`groups.ts` hoy hace `data: body` directo: mass assignment).

**Aceptación.**
- `grep -r "sk-\|x-api-key" apps/dashboard/dist` no encuentra la clave.
- Request a `/api/v1/profiles` sin cookie ni key → `401`.
- Rotar la clave del scraper no requiere rebuild del dashboard.
- Login/logout funcionan y `AuthSession.revokedAt` se respeta.

---

### P0-03 · Sin exclusión mutua por perfil de navegador

**Síntoma.** Un scrape en curso y un "Check session" (o un login) sobre el mismo perfil provocan `SingletonLock`, contextos corruptos o un Chromium que se cierra solo. El tipo `SessionCheckResult` contempla `"locked"` pero nunca se devuelve.

**Causa.** Cada servicio llama `createContext(profileDir)` por su cuenta: `scrape-runner`, `profile-manager.checkSession`, `login-manager.startLogin`. No hay registro de quién tiene el perfil.

**Arreglo.** Crear `packages/scraper/src/services/profile-lock.ts`:
- `acquire(profile, owner, ttlMs): Promise<Release>` — falla con `AppError("conflict", "Profile is busy: <owner>", 409)` si ya está tomado; detecta locks huérfanos por timestamp/PID y los libera.
- `withProfileLock(profile, owner, fn)` para envolver el ciclo completo.
- Usarlo en scrape, check, login y (futuro) navegador. Liberar en `finally`, en `SIGTERM` y al cerrar el contexto.
- `checkSession` devuelve `reason: "locked"` en vez de lanzar cuando el perfil está ocupado.

**Aceptación.**
- Dos scrapes simultáneos al mismo perfil: el segundo recibe `409` con el owner del primero.
- Check durante scrape: `reason: "locked"`, sin crash.
- Matar el proceso a mitad deja el lock recuperable tras el TTL.

---

### P0-04 · Jobs y scheduler en memoria; configuración no persistida

**Síntoma.** Reiniciar el contenedor pierde jobs en curso y su resultado; el scheduler arranca **activo por defecto** cada vez que inicia el server; `PUT /schedule` responde OK pero al reiniciar vuelve a `240` minutos. Con dos réplicas, cada una scrapea lo mismo.

**Causa.** `job-tracker.ts` usa un `Map`; `routes/schedule.ts` guarda en variables de módulo con `enabled: true`; `startScheduler()` se invoca en `server.ts`.

**Arreglo.**
1. Tabla `Job` (`id`, `kind`, `profile`, `status`, `progress jsonb`, `result jsonb`, `error`, `createdAt`, `updatedAt`) o un adaptador `pg-boss` si se quiere reintento. Migrar `createJob/updateJob/getJob` a Prisma; los jobs huérfanos al reiniciar se marcan `failed` con `error: "interrupted"`.
2. Tabla `AppSetting` (key/value) para la config del scheduler; default `enabled: false`.
3. Un solo ejecutor: `pg_try_advisory_lock` al arrancar el ciclo; si no se obtiene, se salta.
4. Al terminar cada grupo, actualizar `Group.lastScraped`/`lastError` (ver P1-07).

**Aceptación.**
- `PUT /schedule` + reinicio → la config se conserva.
- Job a mitad + reinicio → aparece como `failed/interrupted`, no desaparece.
- Dos instancias: solo una ejecuta el ciclo.

---

### P0-05 · Dashboard bloquea la request y no consume SSE

**Síntoma.** Un scrape de 100 posts se corta a los 60 s con `504` del proxy. Si ya hay un job activo para el perfil, la UI lanza `TypeError: Cannot read properties of undefined (reading 'postsNew')` y no muestra nada útil.

**Causa.**
- `api.scrape.run()` envía `wait: true`; `QuickScrape` espera `metrics` en la misma respuesta.
- El endpoint `GET /scrape/:jobId/events` existe, y no hay un solo `EventSource` en `apps/dashboard/src`.
- Cuando hay job activo, `routes/scrape.ts` responde `200 { jobId, alreadyRunning: true }` sin `metrics`.

**Arreglo.**
1. `api.scrape.run()` sin `wait`; devolver `{ jobId }`.
2. Cliente SSE en `lib/api.ts` (`subscribeToJob(jobId, handlers)`), con reconexión y `onerror` → fallback a polling cada 3 s.
3. `quick-scrape` muestra fases (`navigating/scrolling/extracting/downloading/saving`) y porcentaje.
4. Servidor: `X-Accel-Buffering: no` y `event: ping` cada 15 s para que ningún proxy cierre la conexión.
5. Manejar `alreadyRunning`: mostrar el job en curso y suscribirse, sin intentar leer `metrics`.

**Aceptación.**
- Scrape de 100 posts sobrevive a un proxy con timeout de 60 s y la UI progresa.
- Segundo click con job activo: mensaje "ya en curso" y progreso visible.
- Cerrar y reabrir el dashboard durante un job reengancha el stream.

---

### P0-06 · Tres raíces distintas para `profiles/`

**Síntoma.** En local, guardar la configuración de IA desde Settings no tiene efecto en el procesador: escribe un archivo que el worker no lee. También aparecen carpetas `profiles/` en `packages/scraper/` y `packages/ai-processor/` además de la del repo.

**Causa.** Cada módulo resuelve la ruta por su cuenta y con bases distintas:
- `browser.ts` → `INIT_CWD || cwd` (con pnpm, `INIT_CWD` es la raíz del repo).
- `routes/ai.ts` y `ai-processor/config.ts` → `resolve(PROFILE_DIR || "./profiles")` relativo al **cwd del paquete**.
- `routes/profiles.ts` → `PROFILE_DIR || "/app/profiles"` (hardcode de Docker).
Con `pnpm --filter` esos cwd no coinciden. En Docker coinciden por accidente (`WORKDIR /app`).

**Arreglo.** Un único helper en `packages/scraper/src/paths.ts` (o en `@fb-store/shared` para el worker):
```ts
export function profileBaseDir(): string {
  const raw = process.env.PROFILE_DIR;
  if (raw) return path.resolve(raw);
  return path.resolve(process.env.INIT_CWD || process.cwd(), "profiles");
}
export function profileFilePath(...segments: string[]): string {
  return path.join(profileBaseDir(), ...segments);
}
```
Sustituir los tres cálculos. `ai-config.json` pasa a `<profiles>/ai-config.json` en todos lados. El worker recibe `PROFILE_DIR` explícito desde compose.

**Aceptación.**
- Guardar Settings crea/actualiza un solo `profiles/ai-config.json`.
- `pnpm --filter @fb-store/ai-processor start` lee el mismo archivo (test de "AI not configured" desaparece).
- No se crean directorios `profiles/` dentro de `packages/*`.

---

## P1 — Operación con datos correctos

### P1-01 · Publicaciones sin foto se descartan

**Síntoma.** Los posts de solo texto no llegan nunca a la base. En un grupo de inmuebles hay publicaciones con el precio y el teléfono solo en texto; se pierden.

**Causa.** `extractor.ts` exige un link con `fbid=` para generar `fbPostId`; si no lo encuentra, `continue`. Además el `id` depende de la foto, no de la publicación.

**Arreglo.**
- Resolver `fbPostId` por prioridad: `permalink.php?story_fbid=...&id=...` → `/groups/<gid>/posts/<pid>` → `/share/p/<token>` → `pfbid` → hash estable de `postUrl + author + timestamp`.
- Aceptar el post si `text.length > 20`, tenga o no imágenes.
- Guardar `postUrl` absoluto (hoy puede venir relativo).
- Añadir un fixture HTML de feed (texto, una foto, álbum) y un test que verifique los 3 casos.

**Aceptación.** Fixture con 3 posts (2 sin foto) devuelve 3 `RawPost` con ids distintos y estables entre corridas.

---

### P1-02 · Imágenes en base64 dentro de Postgres

**Síntoma.** `RawPost.rawData` puede pesar decenas de MB por scrape; la DB crece rápido, las consultas se enlentecen y el `GET /listings/:id` devuelve JSON enorme.

**Causa.** `scrapeGroup` descarga cada imagen y la guarda como `{ data: base64 }` dentro del `jsonb`; `Listing.images` repite la base64; `image-downloader` hace lo mismo.

**Arreglo.**
1. En scrape: guardar solo `{ url, mime, width, height }` en `RawPost.rawData` y en `Listing.images`.
2. Descarga asíncrona del procesador a `MEDIA_DIR/<listingId>/<n>.<ext>` (volumen propio) con `sha256` para deduplicar; `Listing.images` apunta a `url: "/api/v1/media/<listingId>/<n>"`.
3. `GET /api/v1/media/:listingId/:file` con validación de path y cache headers.
4. Si más adelante hace falta, mover `MEDIA_DIR` a S3 sin cambiar el contrato.

**Aceptación.** Un scrape de 30 posts deja filas < 20 KB; el detalle renderiza imágenes desde `/api/v1/media/...`; la carpeta de media sobrevive al reinicio (volumen).

---

### P1-03 · Captura del álbum lenta y frágil

**Síntoma.** Un scrape de 30 posts con fotos puede tardar 20+ minutos. Algunas publicaciones quedan con 1–2 imágenes aunque tengan 8.

**Causa.** Por cada post: `page.goto(permalink)` (hasta 20 s), luego hasta 50 `ArrowRight` con 1 s de espera y `ArrowLeft` intercalado, y `goto` de vuelta al feed. Se ignoran `srcset`/`data-src`, que ya traen la variante grande.

**Arreglo.**
- Extraer del feed `srcset` (mayor `w`) y `data-src`, deduplicar por `url.split("?")[0]`.
- Abrir el permalink **solo** si el post tiene indicador de álbum y el conteo es menor al esperado.
- Sustituir el carrusel ciego por: máximo configurable de pasos (default 12), corte cuando la URL se repita 2 veces seguidas, sin `ArrowLeft`, y `waitForResponse`/espera por cambio de `img.currentSrc` en vez de `sleep(1000)`.
- Volver con `page.goBack()` o reutilizar una pestaña del feed, no `goto` completo.

**Aceptación.** Scrape de 30 posts < 6 min; conteo de imágenes coincide con revisión manual en 5 posts de muestra.

---

### P1-04 · Mercado inconsistente: precio, moneda, locale

**Síntoma.** El prompt de IA asume Cuba, pero el navegador se anuncia como `es-VE`/`America/Caracas`, `Listing.currency` por defecto es `"Bs"`, y un precio como `1.500 USD` se guarda como `1.5`.

**Causa.**
- `browser.ts`: `locale: "es-VE"`, `timezoneId: "America/Caracas"`.
- `schema.prisma`: `currency String @default("Bs")`.
- `ai-processor/index.ts` → `parsePrice()` quita todo salvo dígitos y punto: `"1.500"` → `1.5`, `"25,000 CUP"` → `25000` por accidente.
- `detectCurrency()` asume CUP por defecto, coherente con Cuba.

**Arreglo.**
- `browser.ts`: `locale: "es-CU"`, `timezoneId: "America/Havana"`.
- `schema.prisma`: `@default("CUP")` (migración).
- `parsePrice()` nuevo, con tests:
  - separador de miles `.` o espacio y decimal `,` (`1.500,50` → `1500.5`),
  - formato inglés (`1,500.50` → `1500.5`),
  - `"25 000"`, `"25k"`, `"25 mil"` → `25000`,
  - rechazar y devolver `null` si hay rango (`"2000-3000"`): guardar el texto crudo y marcar `price` como el mínimo, o dejar `null` con `missingInformation`. Decidir una y documentarla.
- Mantener el string original en `aiRawData.price` para no perder información.
- Revisar el prompt: ya es Cuba; alinear monedas aceptadas y no inventar provincia.

**Aceptación.** Tabla de casos en `parsePrice.spec.ts` en verde; listings nuevos con `currency` CUP/USD/MLC correcta; navegador declara `es-CU`.

---

### P1-05 · El clasificador solo conoce inmuebles

**Síntoma.** Al sumar Marketplace general, todo lo que no sea inmueble se rechaza. No hay forma de capturar un teléfono, una moto o un electrodoméstico aunque el operador los quiera.

**Causa.** `ClassificationResult.contentType` es `"inmuebles" | "rejected"`; `routeClassification()` rechaza todo lo que no sea `inmuebles`; el `StructuredPropertyListing` es exclusivamente inmobiliario; `ExtractorRegistry` existe y nadie lo registra.

**Arreglo.**
1. Ampliar el tipo compartido: `"inmuebles" | "vehiculos" | "electronica" | "hogar" | "servicios" | "otro" | "rejected"`.
2. Registrar `inmuebles` en `ExtractorRegistry` y añadir un **extractor genérico** (`title`, `price`, `currency`, `descriptionClean`, `category`, `contact`, `location`, `confidenceScore`).
3. Router: `inmuebles` → extractor inmuebles (estado según umbrales de hoy); cualquier otra categoría válida → genérico con `status: "review"` (siempre revisión humana al inicio); `rejected` solo para spam/irrelevante.
4. `Listing.propertyType`/campos inmobiliarios quedan `null` para no-inmuebles; `category` pasa a ser la categoría real (`inmuebles`, `vehiculos`, ...).
5. Ajustar el prompt del clasificador para que devuelva categoría y no binario.

**Aceptación.**
- Post de un teléfono → `Listing` en `review` con título, precio y descripción razonables.
- Post de apartamento → mismos campos inmobiliarios que hoy.
- Post de spam → `rejected`.

---

### P1-06 · Campos mal asignados y estado falso

**Síntoma.** Listings con confianza baja aparecen como `sold`; `sourceGroup` guarda el id del grupo en vez del nombre; en el detalle se ve un grupo que no existe.

**Causa.** En `aiResultToListingData()`:
- `status: confidence >= 0.3 ? "active" : "sold"` (luego se sobreescribe, pero si algún camino no lo hace, queda `sold`).
- `sourceGroup: post.groupId` y `sourceGroupId: post.groupId` (duplicado).
- `sourceUrl` puede ser relativo.

**Arreglo.**
- `status` inicial siempre `review` o `active` según la decisión del router; nunca `sold`.
- `sourceGroup` = nombre del grupo (lookup) o `null`; `sourceGroupId` = id.
- Normalizar `sourceUrl` a absoluto (`https://www.facebook.com${url}`).
- Regla explícita: `confidenceScore < 0.3` → `review`.

**Aceptación.** Tests de `aiResultToListingData` para baja confianza, post con URL relativa y grupo sin nombre.

---

### P1-07 · `maxPosts` no se respeta; métricas de grupo nunca se escriben

**Síntoma.** Pides 20 posts y guarda 60. La tabla de grupos nunca muestra "último scrape" ni el último error. `ScrapeLog.accountIndex` siempre es 0.

**Causa.** `maxScrolls = ceil(maxPosts/5)` y se extrae todo lo cargado; `saveScrapeLog` no toca `Group`; `accountIndex: 0` hardcodeado.

**Arreglo.**
- Cortar scroll cuando el extractor devuelva ≥ `maxPosts` (o al llegar a `maxScrolls`), y truncar a `maxPosts` antes de guardar.
- Tras cada grupo: `group.update({ lastScraped, lastError: null })`; en el `catch`, `lastError: message`.
- `accountIndex` = índice del perfil en `listProfiles()`.
- `postsErrors` cuenta fallos por post (hoy siempre 0).

**Aceptación.** Pedir 20 guarda ≤ 20; la página de grupos muestra fecha y error reales.

---

### P1-08 · No hay worker de IA en producción

**Síntoma.** Después de scrapear, los posts quedan `processed: false` hasta que alguien pulsa "Process Pending". Si nadie lo pulsa, el pipeline no avanza. El servicio `ai-processor` no existe en `docker-compose.yml` y el `package.json` raíz no tiene script para él.

**Causa.** `ai-processor/main()` solo corre si se ejecuta el archivo directamente; el compose solo levanta `postgres`, `scraper` y `dashboard`.

**Arreglo.**
- Servicio `ai-worker` en compose: mismo `DATABASE_URL`, `PROFILE_DIR` (P0-06) y volumen; comando `tsx packages/ai-processor/src/index.ts`; `restart: unless-stopped`.
- Flag `AI_AUTO_PROCESS` (default `true` en worker, `false` en API) para evitar doble procesamiento.
- Mantener el botón manual como "procesar ahora".
- Polling con backoff exponencial ante error de proveedor y corte del lote si el proveedor devuelve 429.

**Aceptación.** Un `RawPost` nuevo pasa a `Listing` en ≤ 15 s sin intervención; matar el worker y relanzarlo retoma pendientes.

---

### P1-09 · No se puede crear ni editar un listing

**Síntoma.** La IA se equivoca en el precio o el título y no hay forma de corregirlo desde el dashboard. Tampoco se puede publicar a mano algo que no venga de un scrape. Solo existen aprobar/rechazar/restaurar.

**Causa.** `routes/listings.ts` expone únicamente `GET`, `review`, `approve`, `reject`, `restore`, `GET :id`.

**Arreglo.**
- `PATCH /listings/:id` con lista blanca de campos (`title`, `price`, `currency`, `description`, `summaryShort`, `category`, `location`, `contact*`, `propertyType`, inmobiliarios, `images` como URLs).
- `POST /listings` para alta manual (`fbPostId` generado `manual-<uuid>`, `sourceUrl` opcional).
- `DELETE /listings/:id` como soft delete (`status: "archived"`), no borrado físico.
- Edición inline en `ListingDetailPage` con guardado y `toast`; registrar `updatedAt` ya existe.
- Acciones masivas: `POST /listings/bulk` `{ ids, action }` para aprobar/rechazar/archivar.

**Aceptación.** Editar precio y título persiste tras recargar; alta manual aparece en el listado; aprobar 10 en una acción funciona.

---

### P1-10 · `/health` falso y sin heartbeat de sesión

**Síntoma.** `/health` responde `profiles: { count: 0 }`, `chrome: "unknown"`, `display: "unknown"` siempre. Te enteras de que la cuenta se cayó cuando falla un scrape.

**Causa.** Valores hardcodeados en `routes/health.ts`; `checkSession` solo se ejecuta si el operador pulsa el botón.

**Arreglo.**
- `/health`: `SELECT 1` a Postgres, conteo real de perfiles, `existsSync(CHROME_PATH)`, `DISPLAY` presente, edad del último scrape exitoso, jobs activos.
- `/ready` distinto de `/health` (ready = DB + chrome).
- Job diario (o cada 6 h) que hace `checkSession` **con lock** (P0-03) sobre los perfiles activos y actualiza `.meta.json`; si uno pasa a `dead`, badge en el dashboard y entrada en logs.
- `checkSession` no debe marcar `alive` sin verificar el feed.

**Aceptación.** `/health` refleja la realidad (matar Postgres → `503`); al expirar la sesión el perfil aparece `dead` sin acción manual.

---

### P1-11 · Duplicados entre grupos se descartan en silencio

**Síntoma.** El mismo post publicado en dos grupos genera un `RawPost` por grupo, pero solo un `Listing`. No queda rastro de cuál se ignoró ni por qué.

**Causa.** `Listing.fbPostId` es `@unique`; en `processPost`, un `P2002` se trata como duplicado y se marca `processed` sin referencia.

**Arreglo.**
- Añadir `RawPost.duplicateOfId` (nullable, self-FK) y `duplicateReason`.
- Al capturar `P2002`, buscar el listing existente y guardar la referencia; log estructurado.
- Decisión explícita documentada: gana el primer grupo que procesa; el segundo se marca duplicado y se muestra en el detalle del listing como "visto también en X".
- Si más adelante se quiere el post en varios grupos, se cambia el índice único a `(fbPostId, sourceGroupId)` y se decide en producto.

**Aceptación.** Mismo post en 2 grupos → 1 listing, 1 rawPost marcado con `duplicateOfId`, visible en la UI.

---

## P2 — Después de estabilizar

- **P2-01 · Acciones masivas, vistas guardadas y export.** Filtros actuales en query string; añadir persistencia de vistas (`localStorage` o tabla), selección múltiple en `ListingTable`, export CSV/JSON.
- **P2-02 · Historial de precios y cambios.** Tabla `ListingRevision` (o `PriceHistory`) con diff por campo; alerta cuando un post cambia de precio. Requiere re-scrape del mismo permalink.
- **P2-03 · Plantillas de descripción + reescritura IA.** Plantilla por categoría y botón "adaptar a Marketplace" que reescribe `description` sin perder datos; el original queda en `rawText`.
- **P2-04 · Métricas de negocio.** Tiempo medio scrape→publicado, tasa de aprobación, rendimiento por grupo, coste estimado de IA por listing; reemplazar los placeholders de `StatsCards`.
- **P2-05 · Higiene técnica.** Zod en todos los endpoints (hoy `groups.ts` hace mass assignment), `pnpm test` raíz que corra scraper + ai-processor (hoy solo scraper), `typecheck` del dashboard en CI, logs JSON homogéneos y `requestId` propagado al cliente.

---

## Orden de ejecución

| Bloque | Contenido | Resultado | Estimación |
|---|---|---|---|
| A | P0-01 a P0-06 | Entorno real usable, sin fuga de credenciales, sin corrupción de perfiles | 2–3 días |
| B | P1-01 a P1-07 | Datos completos y correctos para Cuba; inmuebles con evidencia | 4–6 días |
| C | P1-08 a P1-11 | Pipeline autónomo, editable, observable y auditable | 3–5 días |
| D | P2 | Eficiencia y calidad | según capacidad |

Dependencias duras: **B y C requieren A**. P1-02 depende de P1-03 (ambos tocan el mismo bucle de imágenes; hacerlos juntos evita reescribirlo dos veces). P1-05 depende de P1-04 (moneda/precio) para que el extractor genérico herede un parser correcto.

## Verificación global

```bash
pnpm --filter @fb-store/scraper test
pnpm --filter @fb-store/ai-processor test
pnpm --filter @fb-store/scraper build
pnpm --filter dashboard typecheck
docker compose up --build
```

Flujo manual de aceptación de extremo a extremo:

1. Crear perfil → Login (VNC) → sesión `alive`.
2. Crear grupo con `purpose`, `maxPosts: 20`.
3. Quick Scrape → progreso por fases → ≤ 20 posts nuevos.
4. El worker procesa sin pulsar nada; aparecen listings en `review`.
5. Editar título/precio de uno → aprobar → visible como `active`.
6. Ver imágenes servidas por `/api/v1/media`, no base64.
7. Reiniciar el contenedor → la config del scheduler y los jobs se conservan.

## Fuera de alcance de este documento

Navegador embebido con la sesión de Facebook, captura de una publicación por click, publicación automática en Marketplace y roadmap de producto: ver [`BACKLOG.md`](./BACKLOG.md). Publicar sigue siendo manual por decisión 3.
