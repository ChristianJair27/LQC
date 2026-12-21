---
name: logos-le-siguen
description: M2 (2026-12-21) del bloque compacto de la portada — «Le siguen» con logos por escalón, enlace redundante para táctil, leyenda de zonas en el pie, cabecera legible y altos medidos
metadata:
  type: project
---

Pedido de Oscar (dueño) para la portada, tanda M2. Reemplaza las cajas «18 pts / 4 equipos» y
los `cajasPorFila` de [[bloque-compacto-hud]] (ese reparto ya no existe en el código).

- **Escalones que FLUYEN**: cada escalón = ficha de cifra + sus logos; `flex-wrap` en el `<ul>` y
  dentro de cada escalón (uno de 10 equipos envuelve, nunca scroll). Con flujo, dos escalones
  de dos equipos comparten renglón a 375: ahorra un renglón (~42 px) contra una fila por escalón.
- **(SUPERADO: hoy 40×44/56, ver [[logos-placa-clara-n1]].)** **Ficha de cifra apilada** (16 px número + 12 px «pts», 40×36, chaflán chico, barra de
  proporción abajo): mide 40 de ancho contra ~56 de «18 pts» en línea. Ese ancho es lo que hace
  entrar 4 logos en un renglón a 320 (210 < 234) y 2+2 a 375 (126+17,5+126 < 289).
- **(SUPERADO por [[logos-placa-clara-n1]]: hoy 44/56, placa clara y zona debajo.)** **Logos 36 en teléfono, 40 desde md**: `LogoEquipo` fija el lado en línea, se pisa con
  `max-md:size-[36px]!`. Con 40, a 1024–1440 quedan 3+2 escalones en vez de 4+1 huérfano.
- **(SUPERADO: la ficha ya no va en la esquina; huecos 8/10/12 entre renglones.)** **Huecos de 6 px** entre logos y renglones = lo que sobresale `FichaZona` (−6 px): la ficha toca
  la esquina redondeada del vecino, que está vacía. Trofeo del campeón abajo a la derecha (−5 px).
- **Táctil: el logo es ENLACE a /torneos** (no nombres cortos: ATAK no tiene versión corta y un
  renglón de 12 px por escalón no cabía en el tope). Patrón de **enlace redundante**:
  `tabIndex={-1}` + grupo `aria-hidden` + `sr-only` con UNA frase por escalón («18 puntos:
  A (playoffs), B (playoffs) y C…», `Intl.ListFormat('es')`). Tab sigue con una sola parada (el
  botón); el árbol sigue en 17 líneas. `title` = nombre para el mouse; `alt` = nombre igual.
- **Leyenda de zonas en el pie** (reemplaza «V-D / PTS»): solo zonas VISIBLES, con la ficha redonda
  (lo que se ve en la portada), «Por posición» sin cuadro; trofeo solo si el campeón cae abajo.
  A 375 parte en 2 renglones (3 ítems = 279 px + huecos > 289); un renglón exigía apretar a 2 px.
- **Cabecera de la punta** en Inter 13 px gris-200, «Equipo / Victorias–derrotas»: en mono caja
  alta «VICTORIAS–DERROTAS» no entra a 320. Récord en chip a 14 px en px.
- **Desde md, «Le siguen» es BANDA a todo el ancho** (`md:col-span-2`) bajo las dos columnas;
  en la columna derecha se estimó más alto (cuenta de anchos, nunca medido). Con `resumir` vuelve a la columna derecha.

**Altos del bloque (antes → después):** cuadro 320 705→776 (+10 %), 375 616→673 (+9,3 %), 768
427→493 (+16 %), 1440 473→525 (+11 %); líder 375 467→585 (+25 %, 6 escalones: inevitable con
36 px); empatados 375 246→215. Para entrar en +10 % a 375 hizo falta `py-1.5` en las filas de la
punta en el teléfono (`md:py-2.5` igual que antes).

**Why:** el dueño no entendía las cifras; los logos se reconocen. El tope de alto a 375 manda.
**How to apply:** si vuelven a pedir nombres visibles en táctil, el costo es ~16 px por renglón de
logos. Si se suman escalones, medir el estado «líder». El hueco vacío de 35 px en «todos
empatados» (columna derecha sin contenido) es previo y quedó sin tocar.
