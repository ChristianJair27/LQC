---
name: tira-hud-detalles
description: TiraHud (2026-12-16) — cajas con chaflán y etiquetas en español, hora protagonista con la redacción del panel de horarios, recortes por ancho, trampa del container en rem; líneas laterales que no descentran y pausa con IO propio
metadata:
  type: project
---

**Rediseño A1 (2026-12-16, tarde).** El dueño encontró la línea del póster («QRO · MX · coords ·
22°C · 15:47 CST (UTC-6)») críptica y oscura. Quedó en tres cajas `.hud-chaflan hud-chaflan-chico`
(borde anillo + relleno translúcido, sin hover) separadas por rombos (`size-[5px] rotate-45`):
ubicación · temperatura · hora. La hora es la protagonista (blanca, 15/16/18 px, caja con borde
en degradado cian→azul) y su etiqueta repite «Hora de Querétaro (UTC-6)» del panel de horarios
de transmisión, para que los dos rótulos no se contradigan. «CST» se eliminó.

**Why:** pedido explícito del dueño: legible sin saber qué es QRO/CST, menos negro, contraste
≥4,5 medido, ≥12 px reales, sin partir la hora a 320–414 y sin crecer más de ~10 px de alto.

**How to apply:**
- Etiquetas en cian `#00d4ff` sin alfa (>6,6:1 sobre el relleno medido); dato en gray-100/200;
  coordenadas en gray-400 dan 5,44:1, el piso: no bajar de ahí.
- Alto fijo por caja (26/28/30 px) y `leading` del <p> igual a ese alto: el arnés mide
  «líneas» como alto del <p> / line-height, y así una envoltura se ve en la medida.
- `container` tiene topes en rem: con root 14 px mide 560 px de 640 a 767 y 672 de 768 a 1023.
  Estimé con 640/768 y las cajas envolvieron. Medir con navegador, no estimar.
- Recortes por ancho (lo que menos dice cae primero): «(UTC-6)» desde 360, «de Querétaro» y
  rombos/líneas desde sm, «, México» desde md, «Temperatura» y coordenadas desde lg. A 360 sobra
  5 px: cualquier texto nuevo en la caja de la hora rompe 360.
- Hueco de carga del clima: la caja y su rombo con `invisible` (se hereda a las capas absolutas).
- Forced-colors: `.hud-chaflan` marca la forma con `outline: 1px` + `outline-offset:-1px`, no con
  `border` (el border sumaba 2 px por caja y la tira envolvía a 360). En cajas en fila con presupuesto
  de ancho justo, todo lo que el modo agregue tiene que ir sin ocupar sitio.

Patrones previos que siguen valiendo:
- Adornos laterales SIN mover el centro: `grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]`,
  contenido con `col-start-2` (necesario si las líneas van `hidden` en móvil, o el <p> cae en la
  columna 1), líneas `w-full max-w-* justify-self-end/start`; `gap-0` donde están ocultas.
- Animar un carácter dentro de un texto (los «:»): span `inline-block` y grupo `whitespace-nowrap`.
- Pausa fuera de pantalla en algo que NO es sección: IO propio con `data-fuera-de-pantalla`, sin
  `rootMargin` (el header sticky ya hace de margen).

Ver [[boton-chaflan-hud]], [[bloque-compacto-hud]], [[medir-con-navegador-real]], [[hero-pagina]].
