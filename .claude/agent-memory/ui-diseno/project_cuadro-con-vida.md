---
name: cuadro-con-vida
description: Playoffs animados (Tanda I2, 2026-12-20) — entrada por tarjeta disparada por `scroll` (no IntersectionObserver, que parpadeaba), ganador lleno/perdedor vacío, camino del campeón, trofeo y chispas; reducido con animation:none por los retrasos
metadata:
  type: project
---

El dueño pidió los playoffs «casi animados totalmente» y más vida en los finalistas. Quedó en
BracketPlayoffs.tsx + TarjetaSerie.tsx + el bloque «EL CUADRO DE PLAYOFFS CON VIDA» de index.css
(capa, fotogramas y reducido, cada uno entre comentarios «TANDA I2»).

**Why (decisiones medidas):**
- **IntersectionObserver PARPADEA en entradas por tarjeta:** avisa después de pintar, así que una
  tarjeta pintada entera desaparece y vuelve a entrar. Lo midió un rAF que vigila opacidad
  mientras se baja: con salto de scroll parpadeaban casi todas. Un listener `scroll` pasivo que
  revisa solo las pendientes (≤15 rects) y se suelta al terminar llega ANTES del pintado: cero
  parpadeos (lento, rápido, salto, cuadro llegando tarde). Primera revisión en `useLayoutEffect`.
  `data-visto` va directo al DOM (React no lo toca y sobrevive al sondeo).
- Retrasos: 45 ms por tarjeta; por columna (300 ms) solo dentro de la FILA visual (`--col-md`,
  `--col-lg` en media query): en el teléfono cada tarjeta entra al asomar sin esperar.
- **Reducido: `animation: none` explícito**, no la manta: la manta no anula `animation-delay` y
  con `backwards` la tarjeta quedaría oculta hasta 1,3 s.
- Ganador: caja del marcador LLENA (`bg-lqc-accent text-black`, 11,9:1) y perdedor caja VACÍA +
  nombre gray-400 (≥6,7:1) + logo al 55 %: se distingue sin color. Aplica también al historial
  de series (sin animación: no recibe `entrada`).
- Camino del campeón = filo en su acento + una luz por ronda en SUS franjas (es el mismo equipo,
  un dato); NUNCA conectores entre tarjetas. Subcampeón en la final: plateado, no apagado.
- Final: cometa doble en el mismo cónico (sin animación nueva), salto del trofeo + onda a 1,75 s
  tras `data-final-visto`, y chispas (4 rombos de 4 px, el único infinito nuevo).
- La regla de pausa de `[data-fuera-de-pantalla]` excluye `.serie-entra/.serie-filo/.serie-palomita`
  (como `.animate-fade-in`): una entrada de una vuelta en pausa queda en su `from` (opacidad 0) si
  el cuadro llega tarde o al imprimir. `revisar()` lee todos los rects y después marca.
- «Sin rival · cuenta como victoria» (suizo, historial): desde la tanda K, a 12 px con
  `tracking-[0.1em]`, sin renglones de más (ver [[leyenda-compacta-y-12px]]). En el cuadro,
  «Pasa directo» y «Por jugar» van a 12 con 0.15em.
- Costo: +4 infinitas de ~10–30 px²; Paint/estilos con y sin chispas dentro del ruido; 0 Layout.

**How to apply:** entrada de listas al hacer scroll → este patrón (scroll + layout effect), no
`<Reveal>` por elemento. Al medir con animaciones: `SeccionConPausa` PAUSA lo que se marcó fuera
de pantalla, y un `*{animation-play-state:paused}` lo congela en el `from` (opacidad 0): usar
`*{animation:none}` para medir contraste. Ver [[final-bracket-hud]], [[oro-punta-clasificacion]],
[[medir-con-navegador-real]].
