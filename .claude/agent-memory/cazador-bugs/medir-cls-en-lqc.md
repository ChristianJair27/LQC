---
name: medir-cls-en-lqc
description: Cómo medir CLS en LQC sin engañarse — la recarga no restaura el scroll, ruido de fuentes y del hero, y qué cuenta Chromium cuando se corrige el scroll
metadata:
  type: project
---

Aprendido en la tanda CLS del 2026-12-22 (cuadro/campeón tardíos arriba de la clasificación).

- **Recargar NO restaura el scroll** en / ni en /torneos (Chromium, `scrollRestoration: 'auto'`):
  la ruta es `lazy()` y al cargar el documento mide 812 px, y `ScrollToTop` hace `scrollTo(0,0)`
  al montar. Para medir «el lector ya está en la clasificación» hay que EMULAR: `scrollTo(Y)`
  cada fotograma hasta alcanzar Y (la posición final de la sección, medida en una carga previa),
  sin input. Decirlo en el informe.
- **Ruido que no es tuyo:** el `<h1>` del hero y el `#text` de la portada a 320 saltan
  0,005–0,09 al cargar Google Fonts (~1,6 s), antes y después de cualquier cambio. En la
  portada con el viewport en la clasificación, el `<h2>` del esqueleto también cambia de alto
  con el swap de Orbitron (0,01–0,15 según ancho). Separarlo por `sources` y hora.
- **Chromium y la corrección de scroll:** insertar/quitar arriba + `scrollBy` en el mismo
  fotograma = 0 CLS (y el anclaje nativo ya corrige al forzar layout si el ancla es estable).
  Pero si en ESE fotograma el elemento corregido también cambió de lugar en el documento (otra
  reserva arriba, la transmisión que pasa de «cargando» a su estado), cuenta como salto. El
  anclaje nativo falla si el ancla elegida es el nodo que se reemplaza (esqueleto → contenido).
- Umbral práctico: diferencias < 1 px entre esqueleto y contenido no generan entradas.
- Arnés reutilizable: `scratchpad/cls/cls.mjs` (modos a/b, llegadas, `caida`, `sin-cuadro`,
  `DETALLE=1` para rects). El scratchpad se borra: si hace falta, reescribirlo desde esta nota.

- **Medido el 2026-12-22 (chat de Twitch):** la app monta hacia 1,5 s porque la hoja de Google
  Fonts bloquea el pintado, así que «el estado resuelve a 0,5 s» cae en ~2,1 s de la navegación:
  fijar la ventana de atribución con un MutationObserver y no con el reloj, y con holgura (el
  `layout-shift` llegó hasta 145 ms después del cambio en el DOM).
- **Resuelto el 2026-12-22:** el badge de «Transmisión en Vivo» bajaba de renglón al resolver
  (+40 px). Barrido px a px: pasaba hasta 357 (OFFLINE) y 355 (EN VIVO), no hasta 350. Para un
  salto por ancho, barrer todos los anchos con `setViewportSize` antes de elegir el corte.
- **Comparar por píxeles la portada:** el mismo build da dos renders distintos a 375 (56 000 px,
  máx 39). Hacer varias parejas y un control antes/antes antes de culpar al cambio.

Ver [[msys-convierte-rutas]] (pasar `torneos` sin barra) y [[ruido-de-raster-en-capturas]].
