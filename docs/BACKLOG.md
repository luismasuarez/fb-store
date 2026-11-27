# FB Store — Backlog de producto

> Estado: **histórico** · Última revisión: 2026-11-27
> Diseño de lo pospuesto en la implementación anterior. Se conserva como insumo para
> [`DOMAIN.md`](./DOMAIN.md) y [`ARCHITECTURE.md`](./ARCHITECTURE.md); no es el plan vigente.

## Contexto de las decisiones

- El operador trabaja **Cuba**, **inmuebles primero**, **publicación manual**.
- El flujo actual solo entra por grupos. No existe forma de capturar una publicación concreta ni de navegar con la sesión guardada.
- El navegador interactivo ya está esbozado en el código (perfiles persistentes + Xvfb + noVNC), pero roto en Docker (P0-01). **Se construye después de P0-01 y P0-03**, no antes: sin lock de perfil y sin VNC funcionando, el navegador embebido hereda los mismos fallos.

---

## A. Navegador embebido con la sesión de Facebook

### A.0 · Lo que no se puede hacer

Facebook envía `X-Frame-Options: DENY` y `frame-ancestors` en sus cabeceras de seguridad. Embeber `facebook.com` en un `<iframe>` no es una opción: el frame queda en blanco, sin workaround legítimo. El navegador tiene que ejecutarse en el servidor sobre el perfil persistente; el dashboard solo muestra píxeles y reenvía eventos. Esto además es lo que habilita la captura por click, porque el DOM queda del lado del servidor.

### A.1 · Opciones

| Opción | Qué aporta | Coste | Captura por click |
|---|---|---|---|
| **CDP screencast** (recomendada) | `Page.startScreencast` envía frames JPEG; `Input.dispatchMouseEvent/KeyEvent` reenvía la interacción | Medio | Nativa: el click pasa por nosotros y se puede interceptar |
| noVNC (lo que existe) | Escritorio remoto real vía x11vnc + websockify | Bajo | Posible, pero exige inyectar un botón flotante y seleccionar dentro del escritorio remoto |
| Extensión de navegador / bookmarklet | Captura desde el Chrome del operador | Muy bajo | Sí, pero **no** hay navegador dentro de la app |

**Decisión propuesta:** CDP como mecanismo único (login incluido), Xvfb + Chromium headful por debajo. noVNC queda como puerta de escape para depurar. Así se elimina x11vnc/websockify del camino crítico en vez de mantener dos sistemas en paralelo.

### A.2 · Componentes

**Servicio `browser-session`** (`packages/scraper/src/services/browser-session.ts`):
- Un `BrowserContext` persistente por perfil, reutilizado entre requests.
- Toma el `ProfileLock` de P0-03 al abrir y lo libera al cerrar o por inactividad (15 min).
- Estado en memoria + fila `BrowserSession` (`profile`, `status`, `startedAt`, `lastActivityAt`, `owner`) para sobrevivir reinicios y mostrar qué está abierto.
- Un solo `page` activo por sesión; pestañas nuevas solo si el producto las pide.

**Endpoints** (bajo `/api/v1`):

| Método | Ruta | Función |
|---|---|---|
| `POST` | `/browser/:profile/open` | Abre o reutiliza la sesión; devuelve `sessionId` |
| `DELETE` | `/browser/:profile` | Cierra y libera el perfil |
| `WS` | `/browser/:profile/stream` | Frames + eventos de navegación |
| `POST` | `/browser/:profile/input` | Mouse, teclado, scroll, resize normalizados |
| `POST` | `/browser/:profile/navigate` | `{ url }` con whitelist |
| `POST` | `/browser/:profile/pick` | Activa/desactiva modo captura |
| `POST` | `/capture/preview` | Analiza y devuelve la ficha IA sin persistir |
| `POST` | `/capture/commit` | Persiste `RawPost` + `Listing` en `review` |

**Whitelist de navegación obligatoria:** `*.facebook.com`, `*.messenger.com`, `fb.com`. Bloquear `file://`, `chrome://`, `view-source:`, IPs privadas y cualquier host fuera de la lista. Un campo de dirección abierto es un proxy SSRF.

**Stream:** `Page.startScreencast` con `format: "jpeg"`, `quality: 60`, `maxWidth/maxHeight` ~1280×800, tope de 12 fps. Frames binarios por WebSocket, no SSE (SSE no transporta binario). Backpressure: si el cliente no consume, se descartan frames viejos.

**Entrada:** mapear coordenadas del canvas al viewport real, escalar por `devicePixelRatio`, y emitir `mousePressed/mouseReleased/mouseMoved` + `keyDown/keyUp` + `insertText` para texto (el teclado por `dispatchKeyEvent` falla con acentos; usar `Input.insertText`).

### A.3 · Captura por click

1. El operador pulsa **"Capturar"**. El backend activa `pick` y ejecuta `addInitScript`/`evaluate` con un overlay: al mover el mouse dibuja un borde sobre `[role="article"]`, y un badge "Capturar esta publicación".
2. El siguiente click **no se reenvía** a Facebook. Se resuelve `document.elementFromPoint(x, y).closest('[role="article"]')`.
3. Si el elemento no es un post, se ignora el click y se avisa en la toolbar. Si lo es, se extrae con una versión *scopeada* del extractor: `innerText`, permalink absoluto, autor, timestamp (`abbr[title]`), `srcset` de mayor resolución y `video` si existe.
4. El DOM se envía al backend con `page.exposeBinding` (`window.__fbstore.capture(payload)`), **no** con `fetch` desde `facebook.com`: evita CORS y no expone la API a la página.
5. `POST /capture/preview` guarda un `RawPost` con `source: "manual"` y ejecuta clasificación + extracción. Devuelve la ficha con `confidenceScore`, `missingInformation` e imágenes.
6. El drawer muestra el resultado editable. "Guardar" → `commit` crea el `Listing` en `review` con `origin: "capture"`.
7. Si la IA falla, el `RawPost` queda guardado y se puede reprocesar. Nada se pierde.

**Refactor previo necesario:** hoy `processPost()` en `packages/ai-processor/src/index.ts` mezcla análisis y persistencia. Separar:
- `analyzePost(text, images, config): Promise<AnalysisResult>` — puro, testeable, sin DB.
- `persistListing(analysis, post): Promise<Listing>` — única escritura.

Eso da el preview gratis, reintentos limpios y tests sin base de datos. Es pequeño y desbloquea la captura y la reescritura IA (P2-03).

### A.4 · Modelo de datos

- `RawPost.source` (`"scrape" | "capture" | "manual"`), `RawPost.capturedFrom` (`"browser" | "permalink"`), `RawPost.captureMeta jsonb` (`profile`, `url`, `pickedAt`).
- `Listing.origin` (`"scrape" | "capture" | "manual"`).
- Reutilizar `Job` de P0-04 con `kind: "capture"` para progreso y SSE; no crear otra cola.
- Nada de HTML completo en la DB: guardar texto limpio + `postUrl` + URLs de imágenes (P1-02). El HTML crudo, si se quiere depurar, a disco con retención corta.

### A.5 · UI

- Nueva página `/browser` (Astro + React) y entrada **"Browser"** en `lib/nav.ts`.
- Selector de perfil arriba (reutiliza `profiles.list()`), indicador de sesión (`alive/dead`) y botón de cerrar.
- Canvas con el stream, barra con atrás/adelante/recargar/URL, y toggle "Capturar".
- Drawer lateral derecho con la ficha IA, imágenes, "Guardar como listing" y "Descartar".
- Fallback "pegar permalink": abre el link en la misma sesión y extrae. Sirve cuando el post está en un feed virtualizado o el click falla.
- Mobile: fuera de alcance; el stream no es usable en pantalla pequeña.

### A.6 · Riesgos y límites

- **ToS de Meta y bans:** navegar y capturar con la sesión tiene más superficie de detección que un scrape puntual. Mitigación: cuenta dedicada, una navegación a la vez por perfil, límites de ritmo y ninguna automatización de acciones sociales.
- **Memoria:** cada Chromium headful consume 300–600 MB. Una sesión a la vez; idle timeout agresivo; nunca dos perfiles abiertos si el servidor es pequeño.
- **DOM cambiante:** apoyarse en `role="article"` + fallback por `permalink.php?story_fbid=`, no en clases hasheadas. Fixtures HTML congelados para tests.
- **Latencia del stream:** aceptable en LAN/VPS cercano; con 200 ms de RTT la escritura se siente pesada. Si molesta, subir fps antes que calidad.
- **Seguridad:** el stream y el input van detrás del mismo login que el dashboard (P0-02). Nunca exponer el puerto de CDP.

### A.7 · Aceptación

- Abrir el navegador con el perfil `alive`, navegar a un grupo real y desplazarse con el mouse del dashboard.
- Activar Capturar, hacer click en una publicación, ver la ficha IA en ≤ 15 s.
- Guardar → listing en `review` con imágenes servidas por `/api/v1/media` y link original.
- Cerrar la pestaña del dashboard y reabrir dentro de 15 min: la sesión sigue viva.
- Scrape del mismo perfil mientras el navegador está abierto: `409`, no corrupción.

---

## B. Publicación automática en Marketplace

**Por qué espera.** La decisión vigente es publicar a mano hasta probar el flujo completo artesanalmente. Automatizar antes de validar el contenido produce basura publicada con la cuenta real.

**Precondiciones:** P1-09 (edición), P1-04 (precio/moneda), P1-05 (categorías) y A (navegador) cerrados.

**Diseño.**
- Con la misma sesión del navegador: navegar a "Crear publicación", rellenar título, precio, categoría, descripción, ubicación e imágenes, revisar y publicar.
- Selección de categoría de Marketplace: mapa explícito `category` → ruta de UI, versionado (`marketplace-categories.json`), porque la UI cambia y no conviene hardcodear en el código.
- `Listing.publishedAt`, `Listing.externalUrl`, `Listing.publishState` (`draft | publishing | published | failed`), `Listing.publishError`.
- Idempotencia: un `listingId` no puede publicarse dos veces; lock por listing.
- Modo ensayo (`dryRun`) que rellena y **no** publica, con captura de pantalla para verificación.
- Tras publicar: verificación de que la publicación existe (URL devuelta) y screenshot archivado.
- Si falla a mitad: no reintentar a ciegas; dejar el formulario abierto para revisión humana (evita duplicados).

**Riesgos.** Publicar en volumen con una cuenta nueva dispara límites de Marketplace. Empezar con 1–3 por día manual-asistido y subir según evidencia.

---

## C. Futuro (post-estabilización)

| Tema | Por qué |
|---|---|
| **Extractores por categoría** | El `ExtractorRegistry` ya existe: vehículos, electrónica, hogar. Primero inmuebles como evidencia, después se registran uno a uno con fixtures reales. |
| **Deduplicación entre grupos** | Ya hay base en P1-11 (referencia de duplicado). Siguiente paso: agrupar listings equivalentes y mostrar "N fuentes". |
| **Historial de precios** | P2-02: re-scrape del permalink y diff. Habilita detectar oportunidades y negociar. |
| **Reescritura IA por canal** | P2-03: adaptar la descripción al formato de Marketplace sin perder datos; el `rawText` siempre se conserva. |
| **Bandeja de mensajes / leads** | Leer Messenger con la misma sesión es tentador, pero es la función con más riesgo de ban. Solo con cuenta dedicada y ritmo humano. |
| **Multi-mercado** | Cuando Cuba esté sólido: parámetros por mercado (moneda, provincias, teléfonos, locale) en configuración, no dispersos en el código. El error actual de `Bs` vs `CUP` es la lección. |
| **Backup y cifrado de perfiles** | Los `profiles/` contienen cookies de sesión. Backup cifrado, rotación y borrado simple (P1 de privacidad cuando haya más de una cuenta). |
| **API para terceros / CLI** | La API key interna ya sirve. Exponer tokens por usuario requiere auth real (P0-02, paso 2). |

---

## Orden recomendado

| Fase | Contenido | Depende de |
|---|---|---|
| 0 | Cerrar `FUNCTIONAL-PRIORITIES.md` (bloques A–C) | — |
| 1 | Refactor `analyzePost` / `persistListing` | Fase 0, P1-08 |
| 2 | Navegador CDP + login dentro de la app | Fase 0 (P0-01, P0-03), Fase 1 |
| 3 | Captura por click + preview/commit | Fase 2, P1-02 |
| 4 | Publicación asistida (`dryRun`) y luego real | Fase 3, P1-09 |
| 5 | C (extractores, precios, mensajes) | Fase 4 validada |

**No construir la Fase 2 sobre el VNC actual**: sin P0-01 y P0-03 se depura dos veces el mismo problema.

---

## Descartes razonados

- **`<iframe>` de facebook.com** — imposible por cabeceras. No insistir.
- **Extensión de navegador como arquitectura principal** — resuelve la captura en 2 días, pero no da el "navegador dentro de la app", obliga a instalar algo en cada equipo y duplica la lógica de sesión. Queda como atajo opcional, no como base.
- **noVNC como UI principal del navegador** — funciona para login, pero seleccionar un post con precisión sobre un escritorio remoto es peor que interceptar el click por CDP. Se conserva solo como diagnóstico.
- **Scraping del feed completo para "capturar una publicación"** — absurdo: obliga a recorrer un grupo entero para extraer un post. La captura puntual es más barata y más precisa.
