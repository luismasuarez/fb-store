# Dominio: FB Store

> Estado: vigente · Última revisión: 2026-11-27 · Base de código de referencia: `main` @ `8c4aa3a`
> Este documento describe **el problema**, no la implementación. Destila `FUNCTIONAL-PRIORITIES.md`,
> `BACKLOG.md` y `specs/001-pipeline-classify-extract/`; esos tres quedan como histórico.
> La arquitectura que resuelve este dominio vive en `ARCHITECTURE.md`.

## 1. El negocio

Una sola persona compra y vende en grupos de Facebook en Cuba. El trabajo manual que sustituye
es: recorrer grupos, copiar publicaciones a una hoja, decidir cuáles sirven, ordenar los datos,
y publicarlas a mano en Marketplace.

El sistema convierte publicaciones heterogéneas de grupos en fichas estructuradas, revisables
y publicables manualmente. No es un scraper con un catálogo encima: es el pipeline completo
para un operador.

Decisiones de mercado (cerradas):

| Dimensión | Decisión |
|---|---|
| Mercado | Cuba exclusivamente |
| Monedas | `CUP`, `USD`, `MLC` (y `EUR` si aparece explícito) |
| Moneda por defecto | `CUP` |
| Ubicación | provincia / municipio / barrio cubanos |
| Teléfonos | formato `+53` / `5XXXXXXX` / `7XXXXXXX` |
| Locale y zona | `es-CU`, `America/Havana` |
| Taxonomía | Marketplace general, **inmuebles primero** |
| Publicación | **Manual** desde el dashboard hacia Marketplace |

## 2. Objetos del dominio

| Objeto | Qué representa | Invariantes |
|---|---|---|
| `Profile` | Cuenta de Facebook como perfil persistente de navegador | Un directorio por cuenta; una operación a la vez por perfil; nunca se versiona |
| `Group` | Grupo de Facebook a monitorear | Tiene `purpose` (dominio), `maxPosts` y umbrales de confianza |
| `RawPost` | Publicación capturada, tal como salió de Facebook | Inmutable; guarda texto limpio, permalink y URLs de imágenes (nunca base64) |
| `Listing` | Ficha normalizada derivada de un `RawPost` | `fbPostId` único; estado explícito; `rawText` siempre se conserva |
| `Job` | Unidad de trabajo persistida (`scrape`, `ai`, `capture`) | Sobrevive reinicios; progreso consultable; reintentable |
| `Media` | Archivo de imagen en disco/objeto | Direccionable por URL; deduplicado por hash; fuera de la base de datos |
| `AIConfig` | Proveedor, modelo de clasificación y de extracción, key | La key nunca sale del servidor |
| `AppSetting` | Configuración del operador (scheduler, límites) | Persistida; el scheduler arranca desactivado |

## 3. Pipeline

```
sesión FB → scrape de grupo → RawPost → limpieza → clasificación
                                                  │
                    ┌─────────────────────────────┼──────────────────────────┐
                    │ conf < rejectThreshold      │ rechazo con confianza    │
                    ▼                             ▼                          ▼
                 rejected                     review                    extracción
                                                                            │
                                                                     normalización
                                                                            │
                                                                        Listing
                                                                active / review / rejected
```

Estados de `Listing` y quién los fija:

| Estado | Significado | Lo fija |
|---|---|---|
| `review` | Requiere decisión humana | IA (confianza intermedia), captura manual, o importación |
| `active` | Aprobado, visible para publicar | Humano desde la bandeja, o IA con confianza alta según regla |
| `rejected` | Descartado | IA (fuera de dominio) o humano |
| `sold` | Vendido | **Solo humano** |
| `archived` | Retirado sin borrar | Humano |

Reglas de transición:

- Un listing nunca nace `sold`.
- `rejected` es reversible (`restore` → `review`).
- Aprobar no publica: publicar es un acto manual fuera del sistema (por ahora).
- Ningún listing se borra físicamente; se archiva.

## 4. Reglas de negocio

### 4.1 Clasificación por umbrales

Cada grupo define `rejectThreshold` (default `0.2`) y `classifyThreshold` (default `0.5`).

| Confianza | Resultado |
|---|---|
| `< rejectThreshold` | `rejected` sin extracción |
| entre ambos | extracción + `review` |
| `> classifyThreshold` | extracción + `active` |

Ambigüedad deliberada: ante la duda, `review`, nunca `rejected`. Un falso negativo cuesta una
oportunidad; un falso positivo cuesta 10 segundos de revisión.

### 4.2 Precio y moneda

- Se guarda el texto original del precio además del valor parseado.
- Formatos aceptados: `1.500,50`, `1,500.50`, `25 000`, `25k`, `25 mil`.
- Rangos (`2000-3000`): `price = null`, el texto crudo se conserva y se añade a `missingInformation`.
- Sin moneda explícita: `CUP`. Nunca `Bs` ni otra moneda heredada.
- El navegador declara `es-CU` y `America/Havana`, no `es-VE` ni `America/Caracas`.

### 4.3 Inmuebles primero

- El único extractor afinado con evidencia real es `inmuebles`.
- Cualquier otra categoría válida (vehículos, electrónica, hogar, servicios, otro) usa un
  extractor genérico y **siempre** cae en `review`.
- Spam o contenido irrelevante: `rejected`.
- Añadir una categoría no debe tocar el pipeline: se registra un extractor.

### 4.4 Duplicados entre grupos

- La misma publicación puede aparecer en varios grupos.
- Gana el primer grupo que la procesa; los siguientes se registran como duplicados
  (`duplicateOfId`) y se muestran como "visto también en…".
- Nunca se descarta en silencio.

### 4.5 Qué es una publicación válida

- Texto útil mayor a 20 caracteres (las de solo imagen van a `review`).
- `fbPostId` resuelto por prioridad: `permalink.php?story_fbid=` → `/groups/<gid>/posts/<pid>`
  → `/share/p/<token>` → `pfbid` → hash estable de `postUrl + autor + timestamp`.
- Las imágenes son opcionales; su ausencia no descarta la publicación.
- `maxPosts` es un techo duro, no una estimación.

### 4.6 Revisión y publicación

- Bandeja de revisión ordenada de más antigua a más nueva.
- Aprobar, rechazar, restaurar y editar campos.
- La edición manual es parte del producto: la IA se equivoca y el operador corrige.
- Publicar es manual; el sistema prepara la ficha y conserva el permalink original.

## 5. Restricciones de Facebook

| Restricción | Consecuencia de diseño |
|---|---|
| `X-Frame-Options: DENY` y `frame-ancestors` | `facebook.com` no se puede embeber en un `<iframe>`; el navegador corre en el servidor y se muestra por stream |
| Feed virtualizado | El scrape necesita scroll controlado; no se puede leer el DOM completo de una vez |
| DOM con clases hasheadas | Seleccionar por `role="article"`, `permalink.php`, `abbr[title]`; nunca por clases |
| Imágenes en `srcset`/`data-src` | Tomar la variante de mayor ancho del feed; abrir el permalink solo si hace falta el álbum |
| Límites de ritmo y bans | Cuenta dedicada, una operación por perfil, ritmo humano, nada de acciones sociales automatizadas |
| Sesión = cookies en disco | Los perfiles son secretos: backup cifrado, nunca en git, borrado simple |

## 6. Lecciones convertidas en reglas

Cada hallazgo de la implementación anterior se traduce en una regla que la v2 no puede repetir.

| Lección observada | Regla de diseño |
|---|---|
| Tres raíces distintas para `profiles/` | Una sola resolución de rutas, en un módulo, con `PROFILE_DIR` explícito |
| Scrape y check de sesión sobre el mismo perfil | Lock por perfil, con dueño, TTL y recuperación de huérfanos |
| Jobs y scheduler en memoria | Todo job que importa se persiste y sobrevive al reinicio |
| La clave de API viajaba en el bundle del navegador | El web no lleva secretos; la API valida sesión de usuario |
| Imágenes en base64 dentro de Postgres | Media en disco/objeto, URL en la fila |
| `maxPosts` ignorado | Techo duro aplicado en el extractor y en la persistencia |
| Estado `sold` asignado por baja confianza | `sold` es solo humano; la confianza baja va a `review` |
| `/health` con valores fijos | Salud real: DB, Chrome, perfiles, último scrape |
| Duplicados descartados en silencio | Duplicado registrado y visible |
| Mercado asumido (Bs, es-VE) | Mercado explícito en configuración y en el navegador |
| Login/VNC roto en contenedor | Login es parte del contrato del motor de perfiles, no un extra |

## 7. Glosario

| Español | Identificador en código |
|---|---|
| Perfil / cuenta | `Profile` |
| Grupo | `Group` |
| Publicación cruda | `RawPost` |
| Ficha / anuncio | `Listing` |
| Bandeja de revisión | `review` |
| Propósito del grupo | `Group.purpose` |
| Umbral de rechazo | `rejectThreshold` |
| Umbral de clasificación | `classifyThreshold` |
| Extracción | `extract` |
| Destilado / limpieza | `clean` |

## 8. Fuera de alcance del dominio

- Publicación automática en Marketplace (pospuesta hasta validar el flujo manual).
- Navegador embebido con captura por click (diseñado en `BACKLOG.md`, no construido).
- Mensajería/leads por Messenger (riesgo de ban alto).
- Multi-mercado y multiusuario.
