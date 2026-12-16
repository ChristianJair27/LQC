---
name: tira-hud-detalles
description: Detalles de TiraHud (2026-12-16) — líneas laterales que no descentran (grilla 1fr auto 1fr), punto absoluto, dos puntos que parpadean, barrido del filo y pausa con IO propio
metadata:
  type: project
---

El 2026-12-16 el dueño pidió «más detalle» en la tira HUD sin datos nuevos ni texto fijo
(prohibido «SPLIT OTOÑO 2026»): líneas a los extremos, punto de señal, dos puntos que
parpadean y un barrido sobre el filo inferior. Pidió además texto centrado y sin desborde a
320/375/768/1440 y solo `opacity`/`transform`.

**Why:** la tira está en TODAS las páginas públicas; cualquier cosa que la descentre o la haga
envolver se nota en todo el sitio, y una animación infinita ahí corre siempre.

**How to apply:** patrones reusables para cualquier línea de texto con adornos laterales:
- Adornos a los lados SIN mover el texto: `grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]`,
  texto en el medio, líneas con `w-full max-w-* justify-self-end/start`. Si no hay sitio
  miden 0. Medido: el rect del texto quedó idéntico al de antes en las 4 anchuras.
  El `gap` sí le resta sitio al texto aunque las líneas midan 0: calcularlo a 320.
- Un adorno de un solo lado (punto antes de «QRO»): `absolute right-full` dentro de un span
  `relative`, fuera del flujo, cae en el gap.
- Animar un carácter dentro de un texto (los «:» de la hora): span `inline-block` y el grupo
  en `whitespace-nowrap`, porque un bloque atómico abre puntos de corte a sus lados.
- Pausa fuera de pantalla en algo que NO es sección: IO propio que pone
  `data-fuera-de-pantalla` en el contenedor; clases animadas dentro de `@layer utilities`
  para que la regla sin capa les gane. En la tira, sin `rootMargin`: el header sticky (64/81 px)
  ya hace de margen.

Ver [[pase-visual-home]], [[medir-con-navegador-real]], [[hero-pagina]].
