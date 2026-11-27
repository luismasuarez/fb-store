# Motor de perfiles y sesión de Facebook

> Estado: vigente · Última revisión: 2026-11-27
> Este es el activo que se conserva de la implementación anterior. Aquí se fija su contrato
> para que la v2 lo mueva sin reinterpretarlo.
> Base actual: `packages/scraper/src/{browser.ts,services/profile-manager.ts,services/login-manager.ts}`.

## 1. Responsabilidad

Una cuenta de Facebook es un **perfil persistente de Chrome**. El motor:

- crea, lista, marca como default y elimina perfiles;
- verifica si la sesión sigue viva;
- inicia el login interactivo cuando está muerta;
- entrega un `BrowserContext` listo para scrapear.

No sabe nada de grupos, listings ni IA.

## 2. Contrato en disco

```
$PROFILE_DIR/
├── <perfil>/
│   ├── Default/...        # datos de Chrome (cookies, localStorage, sesión)
│   └── .meta.json
└── ai-config.json         # configuración de IA (opcional, mismo nivel)
```

`.meta.json`:

```json
{
  "createdAt": "2026-07-19T16:59:20.643Z",
  "lastUsedAt": "2026-07-20T14:00:57.263Z",
  "loginStatus": "unknown | alive | dead | locked",
  "isDefault": false
}
```

Reglas:

- `PROFILE_DIR` es único y explícito. Sin `INIT_CWD`, sin rutas relativas al cwd del paquete.
- Un directorio de perfil contiene cookies de sesión: **nunca** se versiona.
- Escribir `.meta.json` es una actualización parcial; no se reescribe el objeto completo
  (el bug actual del login pierde `createdAt` e `isDefault`).

## 3. Operaciones

| Operación | Entrada | Salida | Notas |
|---|---|---|---|
| `list` | — | `Profile[]` ordenado por nombre | Directorios sin `.meta.json` se listan como `unknown` |
| `create` | `name`, `isDefault?` | `Profile` | El primero es default automáticamente |
| `setDefault` | `name` | — | Exactamente un default |
| `delete` | `name` | — | Borra el directorio; reasigna default si hacía falta |
| `checkSession` | `name` | `SessionCheckResult` | Abre y cierra Chrome; actualiza `.meta.json` |
| `login` | `name` | `LoginSession` | Chrome headful sobre el perfil |
| `completeLogin` | `name` | — | Marca `alive` y cierra la sesión de login |

```ts
type SessionCheckResult = {
  alive: boolean
  reason: "feed-visible" | "redirected-to-login" | "network-error" | "chrome-error" | "locked"
  checkedAt: string
}
```

`locked` es parte del contrato desde la v2: si el perfil está en uso, `checkSession` no abre
Chrome, no lanza y no marca el perfil como muerto.

## 4. Fábrica de navegador

```ts
chromium.launchPersistentContext(profileDir, {
  headless: true,
  viewport: { width: 1280, height: 900 },
  locale: "es-CU",
  timezoneId: "America/Havana",
  bypassCSP: true,
  executablePath: detectChrome(),
  args: ["--disable-blink-features=AutomationControlled", "--no-sandbox"],
})
```

- `detectChrome()`: `CHROME_PATH` → `google-chrome` → `chromium` → binarios de Playwright.
- `locale`/`timezoneId` deben ser **Cuba**; el código actual aún declara `es-VE`/`America/Caracas`.
- `--no-sandbox` solo dentro de contenedor; en local se puede omitir.
- Un contexto por operación, cerrado en `finally`.

## 5. Verificación de sesión

Algoritmo vigente (se conserva):

1. Abrir `https://facebook.com` con `domcontentloaded`, timeout 30 s.
2. Esperar 5 s (el feed hidrata tarde).
3. Detectar en el DOM:
   - feed: `[role="feed"]`, `[aria-label*="Feed"]`, `[aria-label*="News Feed"]`;
   - menú de cuenta: `[aria-label="Your profile"]`, `[aria-label="Account"]`, `[data-pagelet="LeftNav"]`;
   - login: `input[name="email"]`, `input[name="pass"]`, `button[name="login"]`, `a[href*="/reg/"]`.
4. `feed` o menú ⇒ `alive` / `feed-visible`.
5. Login visible o URL `/login/` ⇒ `dead` / `redirected-to-login`.
6. Cualquier otra cosa ⇒ `dead`; error de red/Chrome ⇒ `unknown` / `network-error` o `chrome-error`.

Nunca se marca `alive` sin ver evidencia del feed o del menú.

## 6. Login interactivo

Estado actual y problemas:

- Lanza Chrome headful y devuelve una URL de noVNC **hardcodeada** (`http://scraper:6080`).
- En Docker no hay Xvfb/VNC instalado ni puerto publicado: el login no funciona.
- La contraseña viaja en la query string.
- Cerrar Chrome marca `alive` sin comprobar nada.

Requisitos de la v2:

1. **Mecanismo primario: CDP screencast.** El servidor conduce un Chromium headful sobre el
   perfil y el dashboard muestra los frames; el click se reenvía por `Input.dispatch*`. noVNC
   queda como puerta de escape para depurar. Motivo y diseño en `BACKLOG.md` §A.
2. URL de VNC/CDP construida desde configuración (`VNC_PUBLIC_URL`), nunca con hostname interno.
3. La contraseña no viaja en la URL; se inyecta por formulario o cabecera.
4. El login corre bajo el mismo lock de perfil que el scrape.
5. Al terminar, verificar sesión antes de marcar `alive` (reutilizar `checkSession`).

## 7. Lock por perfil (nuevo)

Hoy no existe: dos operaciones sobre el mismo perfil corrompen el contexto (`SingletonLock`).

Contrato:

```ts
withProfileLock(profile, owner, fn, { ttlMs })
```

- `acquire` falla con `409 conflict` e indica el `owner` actual.
- `owner` identifica el proceso y la operación (`worker:scrape:<runId>`).
- `ttlMs` por defecto 30 min; renovable mientras la operación vive.
- Un lock huérfano (proceso muerto o TTL vencido) se puede reclamar.
- Se libera en `finally` y en `SIGTERM`.
- `checkSession` devuelve `reason: "locked"` en vez de lanzar.

Persistencia: tabla `profile_lock` (`profile`, `owner`, `acquiredAt`, `expiresAt`) o
`pg_try_advisory_lock` con el nombre del perfil. La tabla es más fácil de observar desde la UI.
Ambas opciones deben impedir que dos workers usen el mismo perfil, incluso en réplicas distintas.

## 8. Seguridad

- Los perfiles son credenciales: backup cifrado, permisos `700`, nunca en git ni en logs.
- Borrar un perfil borra sus cookies; no hay papelera.
- El endpoint de login exige sesión de operador (no la API key pública).
- Nada de exponer CDP, VNC ni el puerto del navegador a Internet sin autenticación.

## 9. Tests que se conservan

| Archivo | Qué cubre |
|---|---|
| `profile-manager.spec.ts` | listar, crear, borrar, default, meta |
| `login-manager.spec.ts` | estados de sesión de login |
| `profiles.spec.ts` / `login.spec.ts` | contrato HTTP |

Fixtures a añadir en la v2: HTML de feed logueado, HTML de login, perfil sin `.meta.json`,
lock tomado por otro owner, TTL vencido.
