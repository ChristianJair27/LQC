---
name: project_cuadro-tarde-n2
description: N2 (2026-12-21) — clasificación espera al bracket ≤ 2 s desde el montaje y funde a las zonas reales; patrones de fundido sin CLS y cómo medirlo sin engañarse
metadata:
  type: project
---

Tabla de /torneos y bloque de la portada: plazo de 2 s (`ESPERA_CUADRO_MS`) desde el MONTAJE de
`<Clasificacion>`, luego respaldo por posición; si el cuadro llega después, fundido sobre la misma
geometría. Estado pegajoso `respaldoVisto` / `reservar` guardado con setState condicional durante el
render (react-hooks 7 no lo marca; un efecto pintaría un fotograma sin capas).

**Why:** con el bracket colgado la tabla quedaba en esqueleto 8,6 s; el dueño quería la tabla ya.

**How to apply (patrones reusables):**
- Color de un degradado Tailwind 4: transicionar `--tw-gradient-from/to` (registradas `<color>`);
  `transition-colors` ya las incluye. `box-shadow` (franjas inset) aparte. Duraciones por propiedad con
  `duration-[200ms,500ms,…]` para no ralentizar el hover.
- Íconos que cambian de dibujo: apilar las variantes en una celda de grilla (`col-start-1 row-start-1`)
  y cruzar opacidad. Textos que cambian de ancho: capas en una grilla de una celda (mide la más alta) +
  capa invisible de «peor caso» mientras se espera; nunca quitar la reserva (achicar también es CLS).
- Elementos nuevos: `starting:opacity-0` (= `@starting-style`) solo en el camino tardío.
- La manta de reduced-motion de index.css acorta duraciones pero NO anula `delay`: usar
  `motion-reduce:transition-none`.
- MEDIR CLS: hacer `scrollTo` en el mismo rAF del cambio da CLS ≈ 1 falso. Scrollear antes (1,2 s).
  Para aislar la sección, comparar la geometría RELATIVA de todos sus elementos antes/después
  (los `display:none` dan rect 0×0 en el origen: falso positivo). Portada con final sin jugar
  (`sin-final`) = sin bloque del campeón insertado arriba → prueba limpia.
- Deuda de página (no del componente): al llegar el bracket, /torneos inserta el cuadro y quita el
  esqueleto de emparejamientos, y la portada el bloque del campeón, arriba de la clasificación, sin
  anclaje de scroll; y el esqueleto no mide lo que la tabla. Ver [[project_verificado-y-cifras-vivas]].
- Ajustes del revisor (2026-12-21): `respaldoVisto` mira la fuente EFECTIVA (`zonas.fuente !== 'cuadro'`;
  las zonas se calculan una vez en `Clasificacion` y bajan por props); el `-my-px` del trofeo va SOLO en la
  capa de reserva (el estado final debe ser idéntico al de N1), a costa de +2 px en el pie con un solo
  líder y cuadro tardío a 320–375. La reserva nunca se quita: deuda aceptada.
