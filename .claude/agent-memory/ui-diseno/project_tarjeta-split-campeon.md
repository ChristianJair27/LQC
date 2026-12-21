---
name: tarjeta-split-campeon
description: H2 de /torneos (2026-12-20) — grilla del campeón (felicitar a la derecha desde lg), ficha del subcampeón, fila de 3 piezas Fechas|Equipos|ATAK; tamaños «medio»/«mini», topes de alto y trampas de medición
metadata:
  type: project
---

Rediseño del cuerpo de la tarjeta del split (pedido del dueño: campeón chico con hueco a la
derecha, subcampeón sin peso, fichas anchas y vacías, botón de ATAK solo abajo).

- `LineaCampeon` (Campeon.tsx) es SOLO de /torneos; la portada usa `BloqueCampeon`. Se tocaron
  piezas compartidas solo AGREGANDO tamaños: `TAMANOS_EMBLEMA.medio` (105/120 px) y `.mini`
  (46 px, `cajaHalo: 'hidden'`), `TAMANOS_NOMBRE.medio` (tope 32/40/46 px en `--nombre-tope`; el tamaño real es
  `clamp(12px, 100cqi ÷ palabra más ancha en em, tope)` con la columna `@container`: ninguna palabra se
  parte; BREAKERSSTORM baja a 18–23 px). Escalón de 769 en `min-[48.0625rem]`: `min-[769px]`
  Tailwind lo ordena ANTES de `md:` y gana el de 40. Home medida igual
  (alto idéntico, diff de píxeles máx. 1).
- Grilla sin duplicar nodos, DOM = orden del teléfono (emblema → nombre → felicitar →
  subcampeón). sm: emblema `row-span` a la izquierda; lg: `[auto_minmax(0,1fr)_16rem]`, ficha
  en col 2 fila 2, felicitar col 3 `row-span-2`. Los `row-span` dependen de si hay subcampeón
  (`filas`): un `row-span-2` con la fila 2 vacía suma el `gap` como hueco.
- Fila de datos: cerradas desde lg `grid-cols-[auto_auto_minmax(0,1fr)]` (fichas al contenido,
  ATAK ≥ 300 px); abiertas 2×2 (Registrarme primero). Filete de FichaDato `lg:hidden` en cerradas, y la ficha se
  aprieta en lg (`FICHA_FILA_DE_TRES`): con «Hasta 32» el botón (mín. 300) se salía 21 px de la
  grilla, dentro del padding de la tarjeta (el `scrollWidth` NO lo ve: medir bordes de cada
  pieza contra su grilla, script `bordes.mjs`).
- Alturas: 375 +6,8 % (748 de tope 771), 320 +4,2 %; 1024/1440 −25 %. 320 sinlogo +12 % (nombre
  de prueba de 3 palabras en 3 renglones a 32 px) y 768 +6–12 %: reportados, sin tope.

**Why:** el dueño pidió jerarquía campeón > subcampeón > datos y la prioridad es el teléfono.

**How to apply:** medir contraste del rótulo «Campeón» en hover con `.campeon-rombo` oculto: los
rombos (decorativos, suben 1,6 em) cruzan el rótulo y dan 1,3:1 falso; sin ellos ≥ 4,9:1. Un
`sr-only` en <span> se funde en `ariaSnapshot` con el texto vecino: si antes era párrafo, usar
<p>. Ver [[cabecera-torneos]], [[boton-felicitar]], [[hover-campeon]].
