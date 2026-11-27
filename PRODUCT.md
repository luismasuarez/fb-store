# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Operador único / freelance** — una persona que compra y vende en grupos de Facebook en Cuba.
Trabaja desde un navegador de escritorio, en español, y hoy copia publicaciones a mano.
Necesita que el sistema le quite el trabajo repetitivo sin quitarle el control de lo que publica.

## Product Purpose

FB Store convierte publicaciones dispersas de grupos de Facebook en un catálogo estructurado,
revisable y listo para publicar a mano en Marketplace. Cubre el pipeline completo: sesión de
Facebook, scrape de grupos, clasificación, extracción con IA, bandeja de revisión y edición,
y preparación de la ficha para publicar.

## Positioning

No es un scraper con un catálogo encima: es una herramienta de operación para un vendedor.
La diferencia no está en scrapear más rápido, sino en cerrar el ciclo entre lo que se publica
en los grupos y lo que el operador decide vender, con estado visible en cada paso y revisión
humana donde la IA no alcanza.

## Operating Context

- Una sola persona opera; no hay equipos ni permisos por rol en el horizonte.
- El mercado es Cuba: precios en CUP/USD/MLC, ubicaciones y teléfonos cubanos.
- La cuenta de Facebook es un perfil persistente de navegador que vive en el servidor.
- El scrape corre contra grupos concretos, con un techo de publicaciones por corrida.
- La IA clasifica y destila; el operador revisa, corrige y aprueba.
- Publicar en Marketplace es manual; el sistema prepara la ficha y conserva el original.
- El catálogo arranca por inmuebles y se abre a otras categorías sin tocar el pipeline.

## Capabilities and Constraints

Confirme y vigente:

- Perfil de Facebook con sesión persistente y verificación de estado.
- Scrape de grupos con progreso en vivo y techo de publicaciones.
- Clasificación por categoría con umbrales configurables por grupo.
- Extracción de fichas de inmuebles con validación de esquema.
- Bandeja de revisión con aprobar, rechazar, restaurar y editar.
- Media fuera de la base de datos, servida por URL.
- Jobs persistidos: sobreviven reinicios.
- Un solo comando de desarrollo con TUI y URLs visibles.

Restricciones:

- Facebook no permite embeber `facebook.com` en un iframe.
- La sesión caduca y hay que renovarla desde el servidor.
- Publicar en volumen con una cuenta nueva dispara límites de Marketplace.
- La automatización de acciones sociales está fuera de alcance por riesgo de ban.

Explícitamente indeciso:

- Mecanismo de navegador embebido (CDP vs noVNC) para captura por click.
- Publicación automática en Marketplace.
- Multi-mercado y multiusuario.
- Empaquetado de despliegue (compose simple vs plataforma).

## Brand Commitments

- Nombre: **FB Store**.
- Interfaz en español neutro; el código y los identificadores en inglés.
- Sistema de diseño propio, documentado en `DESIGN.md`: tipografía Outfit, paleta y componentes
  shadcn/Radix/Tailwind. El shell visual actual se conserva tal cual.
- Tono operativo: denso en información, sin adornos, con estados explícitos.

## Evidence on Hand

- Shell y sistema de diseño funcionando: `apps/dashboard/` + `DESIGN.md`.
- Motor de perfiles y sesión de Facebook: `packages/scraper/src/{browser.ts,services/}`.
- Prompts, contratos y extractor de inmuebles: `packages/ai-processor/` + `packages/shared/src/ai/`.
- Dominio documentado: `docs/DOMAIN.md`, `docs/AI.md`, `docs/PROFILE-ENGINE.md`.
- Arquitectura objetivo: `docs/ARCHITECTURE.md`.
- Datos reales de prueba en la base actual (grupos y listings) como referencia, no como fuente.
- Sin usuarios externos, testimonios ni métricas de negocio todavía.

## Product Principles

1. **Eficiencia de una sola persona** — cada flujo asume un operador; el camino por defecto es el
   camino rápido. Nada de permisos, equipos ni aprobaciones múltiples.
2. **Transparencia del pipeline** — siempre se sabe en qué paso está cada publicación: capturada,
   clasificada, extraída, en revisión, aprobada o descartada.
3. **Fallar con contexto** — Facebook cambia y la IA se equivoca. El error se muestra con lo
   necesario para decidir; nunca se pierde una publicación por un fallo técnico.
4. **Automatización resistente** — los trabajos largos sobreviven reinicios y se pueden reintentar.
5. **Privacidad por defecto** — perfiles, cookies y datos scrapeados son sensibles; se guardan
   localmente, no se envían a terceros y se pueden borrar.

## Accessibility & Inclusion

Sin requisitos específicos más allá de los patrones estándar de shadcn/Radix. La interfaz es de
escritorio; móvil queda fuera de alcance mientras el stream de navegador no sea usable en pantalla
pequeña.
