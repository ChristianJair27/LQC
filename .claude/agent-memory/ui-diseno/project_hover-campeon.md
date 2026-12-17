---
name: hover-campeon
description: Hover del campeón (2026-12-16) en BloqueCampeon y LineaCampeon — estado por variables CSS, vaivén pausado, onda en capa aparte, kerning; piezas JSX compartidas
metadata:
  type: project
---

El 2026-12-16 el dueño pidió hover en la tarjeta del campeón con cambio al acento del equipo,
vaivén, onda por letra, rombos, etc. Reposo idéntico (verificado con diff de píxeles = ruido).

**Why:** cuatro trampas medidas en Chrome que van a volver en cualquier hover rico:
1. **Letra con `transform` dentro de un padre `background-clip: text` DESAPARECE** (no se pinta
   ni el degradado ni el relleno). Solución: la onda en una capa duplicada cuyas letras llevan su
   propio relleno, y que reemplaza al texto corrido SOLO mientras dura la onda.
2. **Animación + transición de `opacity` en el mismo elemento: al quitar la animación no hay
   transición de vuelta** (cayó de 0,97 a 0 en el acto). Solución: fundido en el padre, vaivén en
   un hijo, y el vaivén se PAUSA con `animation-play-state: var(--x, paused)` en vez de quitarse.
3. **Orbitron tiene kerning** («AV», «TO», «WA»): partir en `inline-block` corre hasta 5 px a
   60 px. Se compensa midiendo una vez (Range vs letra, en `em`) tras `document.fonts.ready`.
4. Degradado vertical: ponerlo en un `<span>` EN LÍNEA (caja de contenido) tanto en la copia
   corrida (`box-decoration-break: clone`) como en cada letra; un `inline-block` mide sobre la
   caja de línea y los colores no coinciden al cambiar de capa.

**How to apply:** estado de hover = un bloque que solo define variables (`--x-on: 1` y nombres
de animación) en `:focus-within` (fuera de media) y en `:hover` dentro de
`(hover: hover) and (pointer: fine)`; las capas leen `var(--x-on, 0)` y
`animation-name: var(--x-anim, none)`. lightningcss compacta `var(...)var(...)` sin espacio y
Chrome lo acepta. `:active` táctil: subida de 0,06 s para que un toque corto se note.
Acento pintado sobre azul (franjas, halo) → reemplazar, no sumar: rosa + azul tira a morado.
Ver [[pase-visual-home]], [[logos-equipos]], [[medir-con-navegador-real]].

**Contraste en hover (corregido por el agente principal antes del commit):** el fondo de
referencia de `acentoLegible` NO es `FONDO_ACENTO` a secas sino `fondoConVelo(acento, 0.1)`:
las franjas del acento pasan DETRÁS del nombre y aclaran el fondo. Contra #01416c a secas, 2 DOPE
medía 4,31:1 a 375 px (parada del degradado vs. píxel más claro bajo el nombre). Si se sube la
opacidad de las franjas, sube `ALFA_FRANJAS_ACENTO` y el cálculo se ajusta solo.

**Extendido a `LineaCampeon` (/torneos) el mismo día, sin CSS nuevo.** Piezas compartidas en
Campeon.tsx: `hoverDelCampeon` (clase + variables del envoltorio), `CapaAcento` (padre funde,
hijo late), `franjasAcento(acento, hueco)`, `EmblemaConHover` (caja/blur del halo desde
`TAMANOS_EMBLEMA.cajaHalo/blurHalo`) y `NombreCampeon` con `tamano` grande|chico; el `glow` lo
pasa quien lo usa (la línea conserva el cian para que el reposo no cambie). El podio NO entró:
no se renderiza (`temporadasVerificadas` vacía). Contraste medido en la línea: peor 5,8:1.
**How to apply:** un tercer lugar con el hover = envolver en `hover.clase/estilo`, montar las
capas con esas piezas; medir el fondo real (la referencia de `acentoLegible` es la portada).
