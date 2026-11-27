# IA: clasificación y destilado

> Estado: vigente · Última revisión: 2026-11-27
> Contrato del pipeline de IA. Los prompts son **activos**: cambiarlos cambia el producto.
> Fuente canónica actual: `packages/shared/src/ai/registry.ts` (extracción) y
> `packages/ai-processor/src/classifier.ts` (clasificación).

## 1. Etapas

```
texto limpio ─► clean ─► classify ─► umbral ─► extract ─► normalizar ─► persistir
                            │                    │
                            │                    └─ registry por categoría
                            └─ contentType + confidence
```

- **clean**: normaliza espacios, elimina ruido de Facebook (likes, "ver más", emojis repetidos),
  conserva el texto original para `rawText`.
- **classify**: decide categoría y confianza. Nunca extrae datos de negocio.
- **umbral**: aplica `rejectThreshold` / `classifyThreshold` del grupo.
- **extract**: el extractor de la categoría devuelve el objeto estructurado validado por zod.
- **normalizar**: precio, moneda, ubicación, URLs absolutas y estado inicial.

Una etapa no conoce la implementación de la siguiente: se comunican por los contratos de este
documento.

## 2. Contrato de clasificación

```ts
export interface ClassificationResult {
  contentType: "inmuebles" | "vehiculos" | "electronica" | "hogar" | "servicios" | "otro" | "rejected"
  confidence: number      // 0.0 – 1.0
  reasoning: string       // máx. 200 caracteres, solo para depurar
  detectedEntities: string[] // máx. 10
}
```

Reglas de validación de la respuesta del modelo:

- `contentType` fuera del enum → `rejected`.
- `confidence` se recorta a `[0, 1]`; ausente → `0`.
- `reasoning` se trunca a 200; `detectedEntities` se trunca a 10.
- JSON envuelto en markdown o texto: se extrae del primer `{` al último `}`.

## 3. Contrato de extracción

`StructuredPropertyListing` (zod en `core`), campos obligatorios con `null` explícito cuando el
dato no está en el texto:

| Campo | Tipo |
|---|---|
| `listingType` | `venta \| alquiler \| alquiler_temporario \| compraventa` |
| `propertyType` | `casa \| apartamento \| habitacion \| local \| terreno \| oficina \| otro` |
| `title` | string |
| `descriptionClean` | string (texto completo limpio) |
| `summaryShort` | string (1–2 oraciones) |
| `price` | string con moneda, tal como se leyó |
| `location` | `{ province, municipality, neighborhood }` con `null` |
| `propertyDetails` | `{ bedrooms, bathrooms, totalArea, floors }` con `null` |
| `features` / `includedItems` / `services` / `securityFeatures` | `string[]` |
| `contact` | `{ name, phone }` con `null` |
| `media.images` | `string[]` (URLs, nunca base64) |
| `sellerNotes` | string |
| `missingInformation` | `string[]` |
| `confidenceScore` | number 0–1 |
| `rawEntitiesDetected` | `string[]` |

El extractor **no inventa**: solo lo explícito en el texto. La validación zod es parte del
contrato; si el modelo devuelve un campo con tipo incorrecto, el post va a `review` y se
registra el error, no se descarta.

## 4. Prompts vigentes

### 4.1 Clasificador (canónico: `classifier.ts`)

```text
Eres un clasificador de anuncios. Determina si el siguiente texto describe una propiedad inmobiliaria (casa, apartamento, habitacion, terreno, local, oficina) o NO es inmobiliario.

Reglas:
- Inmueble: menciona cuartos/habitaciones, metros cuadrados, precio de venta/alquiler, direccion/provincia/municipio
- No inmueble: agua, carros, ropa, comida, muebles (a menos que sean parte de una venta de casa), electrodomesticos sueltos
- Si hay duda, responde con confidence baja (<0.5)

Responde SOLO con un objeto JSON con los campos: contentType ("inmuebles" o "rejected"), confidence (0.0-1.0), reasoning (max 200 chars), detectedEntities (array de keywords)
```

Parámetros: `temperature: 0.1`, `max_tokens: 500`, `response_format: json_object`, timeout 15 s,
2 reintentos con 3 s de espera. Texto truncado a 8000 caracteres.

### 4.2 Extractor (canónico: `registry.ts` → `getSystemPrompt()`)

```text
Eres un extractor profesional de publicaciones inmobiliarias provenientes de Facebook Marketplace y grupos de compra/venta en Cuba.

Tu tarea es analizar el texto CRUDO de una publicacion y extraer TODA la informacion estructurada posible.

## REGLAS ESTRICTAS:

1. **SOLO extrae datos EXPLICITOS en el texto.** No inventes ni asumas informacion.
2. **Precio:** Busca el precio en la moneda indicada (CUP, USD, MLC, EUR). Si no hay moneda explicita, usa "CUP" como default.
3. **Telefono:** Busca patrones de telefono cubano: +53 5XXXXXXX, 5XXXXXXX, 7XXXXXXX, etc.
4. **Ubicacion:** Extrae provincia, municipio y barrio SI estan mencionados explicitamente.
5. **Imagenes:** Si el texto menciona "foto" o "video", reflejalo.
6. **Texto original:** Incluye el texto original completo en el campo descriptionClean.
7. **Propiedad:** Si la publicacion NO es de bienes raices (ej: electrodomesticos, carros, ropa), marca propertyType como "otro".
8. **Confianza:** Asigna un confidenceScore entre 0.0 y 1.0 basado en cuanta informacion estructurada pudiste extraer. Textos muy cortos o vagos = baja confianza.

## FORMATO DE RESPUESTA:
Debes responder UNICAMENTE con un objeto JSON valido. Sin markdown, sin explicaciones, SOLO JSON.

Campos del JSON:
{
  "listingType": "venta" | "alquiler" | "alquiler_temporario" | "compraventa",
  "propertyType": "casa" | "apartamento" | "habitacion" | "local" | "terreno" | "oficina" | "otro",
  "title": "Titulo descriptivo corto",
  "descriptionClean": "Texto completo limpio sin ruido",
  "summaryShort": "Resumen de 1-2 oraciones",
  "price": "Precio con moneda (ej: 25000 CUP, 500 USD, 800 MLC)",
  "location": {
    "province": "La Habana" | null,
    "municipality": "Playa" | null,
    "neighborhood": "Miramar" | null
  },
  "propertyDetails": {
    "bedrooms": 3 | null,
    "bathrooms": 2 | null,
    "totalArea": "100 m2" | null,
    "floors": 1 | null
  },
  "features": ["lista", "de", "caracteristicas"],
  "includedItems": ["lista", "de", "items", "incluidos"],
  "services": ["agua", "electricidad", "gas"],
  "securityFeatures": ["alarma", "reja"],
  "contact": {
    "name": "Nombre del contacto" | null,
    "phone": "Telefono" | null
  },
  "media": {
    "images": ["URL1", "URL2"]
  },
  "sellerNotes": "Notas adicionales del vendedor",
  "missingInformation": ["lista de campos que no pudiste extraer"],
  "confidenceScore": 0.85,
  "rawEntitiesDetected": ["palabras clave detectadas"]
}
```

Prompt de usuario:

```text
Extrae la informacion estructurada de esta publicacion inmobiliaria:

--- INICIO DEL TEXTO ---
<texto>
--- FIN DEL TEXTO ---
```

Parámetros: `temperature: 0.1`, `max_tokens: 2000`, `response_format: json_object`, timeout 30 s,
2 reintentos con espera `2 s × intento`.

> **Deuda conocida:** `extractors/inmuebles.ts` y `shared/ai/registry.ts` contienen copias del
> prompt. La v2 deja **una sola** definición (en `core`) y un test que garantiza que la copia
> usada es la versionada.

## 5. Umbrales y routing

| Confianza de clasificación | Acción |
|---|---|
| `< rejectThreshold` (0.2) | `rejected`, sin extracción |
| entre ambos | extracción, `review` |
| `≥ classifyThreshold` (0.5) | extracción, `active` |

- `purpose = inmuebles` → extractor `inmuebles`.
- Otra categoría válida → extractor genérico, siempre `review`.
- `rejected` solo por spam o fuera de dominio; un extractor que devuelve `confidenceScore < 0.3`
  va a `review`, nunca a `rejected`.
- Post de solo imágenes o texto `< 20` caracteres → `review`.

## 6. Precio y moneda

El extractor devuelve el string leído (`"1.500.000 CUP"`); la normalización produce un número.

| Entrada | Resultado |
|---|---|
| `1.500,50` | `1500.5` |
| `1,500.50` | `1500.5` |
| `25 000` | `25000` |
| `25k` / `25 mil` | `25000` |
| `2000-3000` | `null` + `missingInformation` |
| sin moneda | `CUP` |

El texto original del precio se conserva siempre (`aiRawData.price` o `rawText`).

## 7. Configuración de modelos

| Rol | Modelo sugerido | Motivo |
|---|---|---|
| Clasificador | modelo barato (familia Flash/mini) | una decisión binaria por post |
| Extractor | modelo capaz | estructura compleja y fidelidad |

- Se configuran por separado (`classifierModel`, `extractorModel`).
- La key vive en el servidor: en la v2, en `app_setting` cifrado o en el `.env`; nunca en el web.
- Proveedor inicial: OpenRouter. La interfaz de proveedor permite cambiarlo sin tocar prompts.

## 8. Fallos y reintentos

| Caso | Comportamiento |
|---|---|
| Timeout | reintento con backoff; al agotar, el post queda pendiente con error visible |
| `429` | cortar el lote y reprogramar; no martillar al proveedor |
| JSON inválido | un reintento; si persiste, `review` con el error registrado |
| JSON válido que no pasa zod | `review`, error registrado, nada se pierde |
| Proveedor caído | el job queda en la cola; no se marca el post como procesado |

Regla: **nunca** se descarta un post por un fallo de IA. Se guarda y se reintenta.

## 9. Eval set

Los tests actuales son la línea base y se portan tal cual:

| Test | Qué fija |
|---|---|
| `classifier.spec.ts` | clasificación inmueble vs no inmueble |
| `extractor-selector.spec.ts` | selección por `purpose` |
| `purpose-routing.spec.ts` | routing por propósito |
| `router.spec.ts` | umbrales y estados resultantes |
| `extractor-registry.spec.ts` | registro y contrato de extractores |

Fixtures recomendados: 10 posts de inmuebles reales, 10 de no inmuebles, 5 ambiguos, 3 con
precio en formatos distintos. Cada fixture declara la salida esperada; el prompt no se cambia
sin volver a correr el set.

## 10. Extensibilidad

Añadir una categoría cuesta un módulo y un registro:

1. Implementar `ContentExtractor` (`contentType`, `systemPrompt`, `schema`, `classify`, `extract`).
2. Registrarlo en el registry.
3. Añadir fixtures y un test de routing.

No se toca el pipeline, ni la API, ni el web. La categoría `vehiculos` se usó como prueba de
extensibilidad y sirve de plantilla.

## 11. Coste y latencia

- Presupuesto por post: clasificador ≤ 30 % del coste total, extractor el resto.
- Clasificación < 5 s; extracción < 30 s en el percentil alto.
- El coste se registra por listing para poder responder "cuánto costó este catálogo" (P2-04).
