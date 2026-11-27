# Arquitectura v2

> Estado: vigente · Última revisión: 2026-11-27
> Decisiones del operador: mismo repo, monorepo con Turborepo, shell Astro conservado,
> Drizzle sobre Postgres, cola sin Redis, Playwright para Facebook.
> El problema que resuelve está en `DOMAIN.md`; las reglas de IA en `AI.md`; el motor de
> cuentas en `PROFILE-ENGINE.md`.

## 1. Principios

1. **Un contrato, una fuente.** Entidades, estados y payloads viven en `packages/contracts`
   (zod). API, worker y web importan de ahí; nadie redefine tipos.
2. **Un proceso, una responsabilidad.** La API no scrapea ni llama al modelo; el worker no
   atiende HTTP.
3. **Estado en Postgres.** Jobs, progreso, configuración y datos. Si se pierde al reiniciar,
   no estaba resuelto.
4. **Un dueño por perfil.** Toda operación de navegador toma un lock; sin lock no hay Chrome.
5. **El web no lleva secretos.** Ni API keys ni cookies; el navegador solo habla con la API.
6. **La IA es reemplazable.** Proveedor, modelo y prompts son configuración y módulos, no
   código disperso.

## 2. Layout objetivo

```
apps/
  web/          Astro + React. Shell y design system actuales. Solo presenta y llama a la API.
  api/          Hono. HTTP, SSE de progreso, auth de operador, CRUD, encola jobs.
  worker/       Procesos de fondo. Playwright (scrape) y pipeline IA (classify/extract).
packages/
  contracts/    zod: entidades, enums de estado, DTOs, eventos de progreso.
  core/         Dominio puro: parseo de precio, umbrales, clasificador, extractores y prompts.
  db/           Esquema Drizzle, migraciones, cliente y transacciones.
```

Seis unidades. Cada frontera existe por un motivo de despliegue o de test, no por capas.

## 3. Stack

| Capa | Elección | Motivo | Alternativa rechazada |
|---|---|---|---|
| Web | Astro 6 + React 19 + Tailwind 4 + shadcn | Es el shell que se quiere conservar | Reescritura en SPA: trabajo sin beneficio visual |
| API | Hono + zod | Ligero, tipos compartidos, SSE simple | NestJS: más ceremonia para una API de un operador |
| DB | Postgres + Drizzle | SQL explícito, migraciones versionadas, tipos inferidos | Prisma 7: cliente generado y configuración de entorno que ya dio fricción |
| Cola | `pg-boss` sobre Postgres | Retries y jobs persistentes sin un servicio extra | BullMQ + Redis: un servicio más para el mismo resultado a esta escala |
| Navegador | Playwright con perfiles persistentes | Único camino real a una sesión de Facebook | `<iframe>`: imposible por cabeceras |
| IA | OpenRouter con modelos configurables | Un solo proveedor, cambio de modelo por config | SDK por proveedor: más superficie sin necesidad |
| Contratos | zod | Validación en runtime y tipos en compilación | Tipos TypeScript sueltos: se desincronizan |

## 4. Flujo de un scrape

```
operador → POST /scrape { groupId, profile, maxPosts }
            api valida (contracts) → pg-boss.send("scrape")
            responde 202 { runId }

worker (scrape)
  └─ lock(profile) → contexto persistente → navegar grupo → scroll hasta maxPosts
     └─ por post: RawPost (texto + permalink + urls de imagen) → progress
     └─ al cerrar: Group.lastScraped / lastError
     └─ pg-boss.send("ai", { rawPostIds })

worker (ai)
  └─ clean → classify → umbral → extract (registry) → normalizar → persistir Listing
     └─ duplicateOf cuando corresponde; media a disco; progress
```

Progreso: tabla propia `run` (`id`, `kind`, `status`, `phase`, `current`, `total`, `error`,
`updatedAt`). La API expone `GET /runs/:id/events` (SSE) y `GET /runs/:id`. pg-boss garantiza
ejecución; `run` garantiza lectura para la UI. Un job interrumpido se marca `failed/interrupted`
al arrancar el worker.

## 5. Modelo de datos

Tablas mínimas:

| Tabla | Notas |
|---|---|
| `profile` | Nombre, estado de sesión, default. El perfil de Chrome sigue en disco; la DB guarda el índice |
| `group` | URL, `purpose`, `maxPosts`, umbrales, `lastScrapedAt`, `lastError` |
| `raw_post` | Texto limpio, permalink, imágenes (URLs), autor, fecha, `duplicateOfId` |
| `listing` | Ficha normalizada, `status`, `origin`, `confidence`, `sourceUrl`, `rawText` |
| `media` | `listingId`, ruta, mime, hash, orden |
| `run` | Progreso consultable por la UI |
| `app_setting` | Scheduler y límites; el scheduler nace desactivado |
| `operator` / `session` | Auth real: hash `scrypt`, cookie `HttpOnly` |

Estados y transiciones: ver `DOMAIN.md` §3. La base no guarda base64 ni HTML completo.

## 6. Contratos de API

| Método | Ruta | Función |
|---|---|---|
| `POST` | `/api/auth/login` · `/api/auth/logout` | Sesión de operador (cookie) |
| `GET` | `/api/profiles` · `POST` · `DELETE /:name` | Perfiles |
| `POST` | `/api/profiles/:name/check` | Verifica sesión (con lock) |
| `POST` | `/api/profiles/:name/login` | Inicia login interactivo |
| `GET` | `/api/groups` · `POST` · `PATCH /:id` · `DELETE /:id` | Grupos |
| `POST` | `/api/scrape` | Encola `scrape`; `202 { runId }` |
| `GET` | `/api/runs/:id` · `/api/runs/:id/events` | Estado y SSE |
| `GET` | `/api/listings` · `GET /:id` | Catálogo con filtros por estado |
| `PATCH` | `/api/listings/:id` | Edición manual (lista blanca de campos) |
| `POST` | `/api/listings/:id/{approve,reject,restore}` | Revisión |
| `GET` | `/api/media/:listingId/:file` | Imágenes con cache y validación de ruta |
| `GET` | `/api/health` · `/api/ready` | Salud real y readiness |

Reglas transversales: validación zod en toda entrada, errores con `code/message/requestId`,
ningún endpoint de negocio sin sesión (la API key queda solo para CLI interna).

## 7. Configuración

| Variable | Uso |
|---|---|
| `DATABASE_URL` | Postgres |
| `MEDIA_DIR` | Imágenes fuera de la DB |
| `PROFILE_DIR` | Raíz única de perfiles de Chrome |
| `CHROME_PATH` | Binario de Chrome/Chromium (autodetectado si falta) |
| `PORT` | API (default `3001`) |
| `DASHBOARD_PORT` | Web (default `4321`) |
| `AI_PROVIDER` · `AI_CLASSIFIER_MODEL` · `AI_EXTRACTOR_MODEL` · `OPENROUTER_API_KEY` | IA |
| `SESSION_SECRET` | Firma de cookie de operador |

Un solo `.env` en la raíz. `pnpm dev` lo carga y arranca API, web y worker con la TUI de
Turborepo; las URLs se imprimen al inicio.

## 8. Migración desde la implementación actual

| Activo actual | Destino | Tratamiento |
|---|---|---|
| `apps/dashboard/src/components/{layout,ui}` + `styles/global.css` + `DESIGN.md` | `apps/web` | Copia literal |
| `apps/dashboard/src/{pages,layouts}` | `apps/web` | Rutas conservadas; contenido reescrito |
| `packages/ai-processor/src/{classifier,extractors}` + `packages/shared/src/ai` | `packages/core` | Prompts y schemas literales; pipeline reescrito |
| `packages/scraper/src/{browser,extractor}.ts` | `apps/worker` | Base del motor de perfiles y del extractor DOM |
| `packages/scraper/src/services/{profile-manager,login-manager}.ts` | `apps/worker` | Se conserva la lógica; se añade lock y se corrige VNC |
| `packages/scraper/scripts/entrypoint.sh` | `apps/worker` | Se reescribe para el proceso nuevo |
| `packages/scraper/src/routes/*` | — | Se descarta; la API se reescribe |
| `packages/scraper/src/services/job-tracker.ts` | — | Se descarta; pg-boss + `run` |
| `packages/scraper/prisma/schema.prisma` | `packages/db` | Se rediseña en Drizzle |
| `apps/dashboard/src/lib/{api,types}.ts` | `apps/web` | Se reemplaza por cliente tipado de `contracts` |

Durante la transición el código actual sigue funcionando como referencia; no se borra hasta que
el vertical slice lo reemplace.

**Deuda conocida:** `pnpm build` está en rojo por errores previos en `packages/ai-processor`
(imports sin declarar y tipos de Hono en `error-handler.ts`). No se corrige: ese código se
reemplaza en la v2. Los tests existentes sí están verdes (`pnpm test`, 67 tests).

## 9. Definición de terminado del slice

1. Login de un perfil con sesión persistente y `check` real.
2. Scrape de un grupo con `maxPosts` respetado y progreso en vivo.
3. Clasificación con umbrales y extracción de inmuebles.
4. Listings en `review`, aprobables y editables desde el web.
5. Imágenes servidas desde `/api/media`, no base64.
6. Reinicio del worker: job interrumpido visible, nada perdido.
7. `pnpm test` y `pnpm typecheck` verdes en los paquetes nuevos.

## 10. Decisiones abiertas

- Mecanismo de login del navegador: CDP screencast (recomendado en `BACKLOG.md`) vs noVNC.
- Empaquetado de despliegue: `docker compose` simple vs Dokploy.
- Si `api` y `worker` comparten imagen de contenedor o van separados.
- Analítica de coste de IA por listing (P2-04).
