---
name: franja-legal-hud
description: Franja legal del pie en piezas HUD (A4, 2026-12-16) — placa del copyright, pastilla gris de /admin con .boton-hud, caja de aviso de Riot; una caja w-fit no se encoge al envolver
metadata:
  type: project
---

El dueño pidió convertir los tres textos legales del pie en elementos HUD sin cambiar texto ni
significado. Quedaron como tres `.hud-chaflan`: placa del copyright (chico, año en mono cian +
filete vertical), pastilla de «Acceso administradores» (chico + `.boton-hud`, TODA gris en reposo)
y caja del aviso de Riot (medio, ícono `Info`).

**Why:** la pastilla de /admin no puede competirle a los enlaces públicos: es una puerta para el
staff. Por eso es lo más tenue de la franja (gray-400, peso normal, borde blanco/15) mientras los
dos textos legales suben a gray-300.

**How to apply:**
- Un enlace convertido en caja con borde lleva `after:hidden` (la barra `a::after` cuelga); la señal
  de pulsable pasa a ser `.boton-hud` (luz cian con mouse y con foco, `:active`), cursor y texto a
  blanco con `pointer-fine:hover:`. El anillo va en el <a>, sin `clip-path`.
- **Una caja `w-fit` NO se encoge cuando su texto envuelve**: mide el ancho disponible y deja un
  hueco a la derecha del renglón corto (140 px a 1440). Si el texto nunca entra en un renglón,
  ponerle tope al texto (`max-w-[200px] text-balance`) para que la caja lo abrace.
- Texto chico del pie en px absolutos: el `text-xs` medía 10,5 px con la raíz de 14 px bajo `lg`.
- En flex, el espacio inicial de un ítem desaparece también del árbol accesible: «© | 2026 |
  League…» en vez de «© | 2026 |  League…». Lectura equivalente; si hace falta identidad exacta,
  usar el patrón sr-only + visual aria-hidden.
- Alineado por celda con `flex justify-center md:justify-start/end`, no con `text-center`, y el
  texto dentro de cada caja a la izquierda.

Ver [[tira-hud-detalles]], [[justificado-pie]], [[boton-chaflan-hud]], [[bloque-compacto-hud]].
