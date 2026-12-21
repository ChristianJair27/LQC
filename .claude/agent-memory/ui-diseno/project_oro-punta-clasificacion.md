---
name: oro-punta-clasificacion
description: Clasificación (Tanda I1, 2026-12-20) — oro de excepción para el GRUPO de la punta, nunca una fila; trofeo del campeón en el acento de su equipo; leyenda a 12 px; trampas del sr-only
metadata:
  type: project
---

El dueño pidió que «el primero» se distinguiera con un color «superior» (dijo verde o amarillo).
Quedó **oro** (`amber-300`, texto `amber-200/100`, barras `amber-500 → amber-200`) en
Clasificacion.tsx, en las dos variantes, como EXCEPCIÓN de paleta comentada junto a
`ORO_FRANJA_TABLA`.

**Why (lo que no se ve en el código):**
- Oro y no verde: el verde ya dice «estado OK» en el sitio (insignia «abiertas» esmeralda,
  pasos de /registro); en una tabla se leería «clasificado». Oro = primer puesto sin leyenda.
  Matiz 85–92°, lejos de los rojos (346–360°: estado, ATAK, rose de errores).
- **Regla de empates llevada al color:** el oro va al grupo de PUNTOS más alto entero
  (`grupoPuntos === 0`); con 4 a 27 pts, los 4. Si TODA la tabla comparte el puntaje, no hay
  punta y no se pinta (`hayPunta`). Ni «1.º» ni corona.
- El campeón NO va de oro: `MarcaCampeon` = trofeo + «Campeón» (desde sm) en el acento de su
  equipo (`datosDeEquipo`), el mismo del bloque del campeón. Llega por prop `campeon` desde la
  página (`campeonDe`), no se infiere de la tabla.
- **Revisor (2026-12-20):** la compacta pintaba oro SIEMPRE; ahora usa el mismo `hayPunta` que la
  tabla y sin punta (todos empatados, o un solo equipo) vuelve entera al cian de antes. Toda
  regla de color de una variante tiene que estar en la otra: revisar las DOS con los casos raros.
- Campeón por `mismoEquipo` (lib/equipos.ts, slug: espacios, mayúsculas, acentos), no por `===`;
  lo usa también el cuadro (I2 depende de I1 por eso).
- Pie del bloque compacto: desde la tanda K, sigla y texto a 12 px; se parte solo bajo ~340 px
  (ver [[leyenda-compacta-y-12px]]).
- `sr-only` de la marca: «(campeón del split)» entre paréntesis. Con «, campeón…» el árbol
  quedaba «2 DOPE , campeón»: un `sr-only` es absoluto y Chromium le antepone un espacio.
- Chip en la fila: `-my-px py-0 align-middle` o la fila crece 3,5 px en móvil.
- Textos recoloreados o nuevos a 12 px en px (leyenda entera, rótulos del bloque compacto,
  «en la punta»); la caja «en la punta» del teléfono pasó a `max-w-[11rem]`.
- Contraste medido (píxel más claro, halos al pico): mínimo 5,83:1 (el «CAMPEÓN» rosa);
  textos de oro 10–16:1. Alturas: bloque de portada +0,2–0,5 %; tabla +2,3 % (≥768) a +4,9 %
  (320), casi todo por la leyenda (dos chips nuevos y 12 px).

**How to apply:** cualquier «destacar al primero» en otra tabla del sitio debe respetar el
grupo, no la fila. Ver [[bloque-compacto-hud]], [[verificado-y-cifras-vivas]],
[[cuadro-con-vida]].
