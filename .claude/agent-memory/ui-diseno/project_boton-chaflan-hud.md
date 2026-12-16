---
name: boton-chaflan-hud
description: Botón HUD con chaflán (BotonTwitch, 2026-12-15) — borde 1px como anillo evenodd, foco en el <a> sin clip-path, hover solo con pointer fine; reusar si se pide otro botón con esquinas cortadas
metadata:
  type: project
---

El 2026-12-15 el dueño pidió que el botón de Twitch de Home dejara de ser el CTA genérico y
tuviera diseño propio HUD: dos esquinas opuestas en chaflán, borde 1 px cian→azul, icono en
hexágono (polígono de `HEXAGONO` de Campeon.tsx), título + subtítulo mono, flecha que se corre.

**Why:** `clip-path` recorta el anillo de foco y las sombras; la sugerencia del dueño (relleno
opaco inset 1px sobre una capa de degradado) obliga a que el relleno sea opaco, y el secundario
lo pide translúcido.

**How to apply:** si otro botón necesita esquinas cortadas, copiar la estructura de
`src/components/transmision/BotonTwitch.tsx` + bloque «BOTÓN DE TWITCH» de index.css:
- El `<a>` sin clip-path lleva el foco (`ring` rectangular) y la sombra token; `:active
  scale(0.98)` fuera de la media de hover.
- Borde = `polygon(evenodd, contorno de afuera, contorno de adentro)`; para que la diagonal mida
  1 px el vértice interior es `chaflan + 0.4142px` y el relleno (inset 1px) usa
  `chaflan − 0.5858px`. lightningcss minifica `var(--chaflan)0` sin espacio y Chrome lo acepta
  (verificado con getComputedStyle).
- `clip-path` crea contexto de apilamiento: la franja `.boton-barrido-luz` (z-index −1) vive
  dentro del relleno. `.boton-barrido` ya NO tiene `overflow: hidden`: lo recorta el `clip-path` del relleno y el
  overflow sobraba (overflow NO recorta el box-shadow ni el outline del propio elemento).
- Hover en `(hover: hover) and (pointer: fine)`; `:focus-visible` afuera (tocar un enlace no
  dispara focus-visible).
- Contraste: relleno primario `lqc-700 → lqc-600`, no hasta `lqc-500`: `lqc-50` sobre #0066ff
  da 4,2:1. Peor caso por fórmula, contra `lqc-600` (el punto más claro del relleno): blanco 6,8:1 y `lqc-50` 5,9:1. Medido en píxeles bajo el texto: 7,56:1 y 7,0:1.

**Etiqueta HUD chica** (pie del visor, 2026-12-15, VisorTransmision.tsx): esquinas rectas,
`border-lqc-accent/40`, `bg-lqc-accent/10` o `bg-black/50`, mono `text-xs tracking-wider
text-lqc-accent` (10:1 o más). Icono en su cajita con `border-r`. Lo visible va `aria-hidden` y la
frase completa en `sr-only` («Canal oficial», «Idioma: español»). En teléfono queda solo el código
(«ES»), y el círculo del icono baja a `h-10` para que no parta en dos renglones a 320.

Ver [[pase-visual-home]], [[contraste-y-reglas-base]], [[medir-con-navegador-real]].
