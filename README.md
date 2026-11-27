# FB Store

Pipeline de grupos de Facebook a catálogo revisable, para un operador único en Cuba.
Inmuebles primero, publicación manual.

> **Estado:** reimplementación v2 en curso. El código actual es la implementación de referencia
> y sigue funcionando; las decisiones vigentes viven en `docs/`. No se añaden funciones nuevas
> al código viejo.

## Requisitos

- Node >= 22.13 y pnpm 10
- PostgreSQL en `localhost:5432`
- Chrome o Chromium instalado (`google-chrome`, `chromium`, o `npx playwright install chromium`)

## Arranque

```bash
pnpm install
cp .env.example .env                                     # ajusta DATABASE_URL si hace falta
cp packages/scraper/profiles/ai-config.json profiles/    # opcional: provider/model/key de IA
pnpm db:push                                             # solo si la base está vacía
pnpm dev
```

`pnpm dev` carga el `.env` de la raíz y arranca todo con la TUI de Turborepo: scraper/API y
dashboard en paralelo. Las URLs quedan impresas en el primer panel.

## Accesos

| Servicio | URL |
|---|---|
| Dashboard | http://localhost:4322 |
| API | http://localhost:3001/api/v1 |
| Dashboard del scraper (htmx) | http://localhost:3001/dashboard |
| Health | http://localhost:3001/health |

El puerto del dashboard se controla con `DASHBOARD_PORT` (default `4321`); este repo usa `4322`
porque `4321` está ocupado por otro servidor local. La API exige `x-api-key` con el valor de
`SCRAPER_API_KEY` (por defecto `dev-key`). La v2 reemplaza esta autenticación por sesión de operador.

## TUI de Turborepo

| Tecla | Acción |
|---|---|
| `↑`/`↓` o `j`/`k` | Cambiar de tarea |
| `h` | Mostrar/ocultar la lista de tareas |
| `p` | Fijar la tarea seleccionada |
| `u`/`d` | Desplazar los logs |
| `m` | Ver todos los atajos |
| `Ctrl+C` | Detener todo |

## Scripts

| Comando | Qué hace |
|---|---|
| `pnpm dev` | Stack completo con TUI |
| `pnpm dev:scraper` | Solo el scraper/API (hot reload) |
| `pnpm dev:dashboard` | Solo el dashboard |
| `pnpm build` | Compila el scraper (rojo por deuda conocida en `ai-processor`, ver `docs/ARCHITECTURE.md`) |
| `pnpm test` | Tests del scraper |
| `pnpm db:generate` / `db:push` / `db:migrate` / `db:studio` | Prisma |

## Documentación

| Documento | Contenido |
|---|---|
| [`docs/DOMAIN.md`](docs/DOMAIN.md) | El problema: mercado, objetos, pipeline, reglas, restricciones de Facebook |
| [`PRODUCT.md`](PRODUCT.md) | Concepto y alcance del producto |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Stack, layout objetivo, contratos, migración desde el código actual |
| [`docs/AI.md`](docs/AI.md) | Clasificación, destilado, prompts vigentes, eval set |
| [`docs/PROFILE-ENGINE.md`](docs/PROFILE-ENGINE.md) | Motor de perfiles y sesión de Facebook |
| [`DESIGN.md`](DESIGN.md) | Sistema de diseño y shell visual |
| [`docs/FUNCTIONAL-PRIORITIES.md`](docs/FUNCTIONAL-PRIORITIES.md) · [`docs/BACKLOG.md`](docs/BACKLOG.md) | Histórico: hallazgos de la implementación anterior |

## Problemas frecuentes

| Síntoma | Solución |
|---|---|
| `Port 4321 is already in use` | `DASHBOARD_PORT=4323 pnpm dev`, o libera el puerto |
| `Can't reach database server` | Arranca Postgres (`docker start postgres`) y revisa `DATABASE_URL` |
| El scrape devuelve sesión caducada | Reloguea: `google-chrome --user-data-dir=./profiles/<perfil>`, entra a Facebook y cierra |
| `SCRAPER_API_KEY environment variable is required` | Usa `pnpm dev`; no ejecutes `tsx src/server.ts` a mano |
| La IA responde error de configuración | Revisa `profiles/ai-config.json` o guárdala desde `/settings` |
