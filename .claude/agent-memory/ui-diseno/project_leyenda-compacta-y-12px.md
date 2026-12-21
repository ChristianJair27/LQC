---
name: leyenda-compacta-y-12px
description: Tanda K (2026-12-20). La leyenda de la tabla oculta V/D/Pts bajo md; el pie de la portada y «Sin rival» pasan a 12 px. Incluye trampas de interlineado, costos medidos y cómo hacer el diff de píxeles.
metadata:
  type: project
---
**Leyenda de la tabla** (`Leyenda`, Clasificacion.tsx). Los chips «V», «D» y «Pts» llevan `max-md:hidden`.
- **Por qué:** el encabezado de la tabla ya muestra esas siglas, y el lector de pantalla oye «Victorias / Derrotas / Puntos» por el `sr-only` de `Columna`. La leyenda es `aria-hidden` entera.
- **Copy:** `contenido` acortó el «=» a «Mismo récord: comparten puesto».
- **Altos medidos:**

| Ancho | Antes | Después |
|---|---|---|
| 320 | 173,4 px | 100 px |
| 375 | 145,4 px | 72 px |
| 768 | 72 px | 72 px |
| ≥1024 | 82 px | 82 px |

- **Coherencia del copy:** el caption sr-only y la nota de abajo dicen «Los equipos con el mismo récord comparten puesto». Si se toca uno, revisar los tres.

**Pie del bloque compacto** (`Etiqueta`). Sigla y texto a 12 px en px.
- **Trampa:** cambiar `text-xs` por `text-[12px]` cambia también el interlineado. Un `text-[N]` arbitrario NO fija line-height y se hereda 1,5, así que cada etiqueta creció 4 px. Va `text-[12px]/[16px]`, el mismo interlineado que daba `text-xs` en escritorio.
- **Ancho:** las dos etiquetas suman 255 px y entran en un renglón desde ~340 px de viewport.
- **De 320 a 339 px:** la segunda etiqueta baja a su propio renglón (`gap-y-1.5`) y el pie crece +28,7 px (de 94,3 a 123).
- **Decisión:** se aceptó ese costo antes que recortar texto o apretar los rellenos. Apretando todo se ganan ~19 px y no alcanza a 320.

**«Sin rival · cuenta como victoria»** (TarjetaSerie, historial). Pasa a 12 px con `tracking-[0.1em]`; «Pasa directo» en el cuadro sigue en 0.15em.
- **Ancho del texto:** 269 px.
- **Renglones:** quedan iguales que a 11 px en todos los anchos. Un renglón desde ~375; dos renglones de 320 a ~370 y en ~640.
- **Si se acorta:** con 0.08em también entra en un renglón a 360.

**Por qué importa:** son decisiones con costo medido. Si alguien vuelve a pedir «todo a 12 px» o «que el pie no se parta», el dato ya está.

**Cómo aplicar:**
- **Diff de píxeles cuando un bloque encoge:** forzar con un estilo inyectado el alto viejo al nuevo (`height:Npx; overflow:hidden`) y comparar alineado.
  - Apagar `.lqc-lienzo::before/::after`: los halos fijos meten ruido cuando el contenido se corre.
  - Hacer controles de cada servidor contra sí mismo.
  - A 320, el worktree de HEAD contra el árbol de trabajo dio ~6900 px distintos debajo con rects idénticos al milésimo y la ampliación igual: es ruido de rasterizado entre servidores, no layout. A 375 dio 0.
- **Worktree desechable para el «antes»:**
  - `node_modules` va como junction, borrada con `[IO.Directory]::Delete` ANTES de `git worktree remove --force`.
  - Usar un config envoltorio con `cacheDir` en el scratchpad, para no escribir en `node_modules/.vite` del repo.
- **CRLF:** el árbol está en CRLF aunque HEAD tenga LF ([[no-stash-con-autocrlf]]). Al editar con un script, normalizar a `\n`, editar y volver a escribir con `\r\n`.

Relacionado: [[oro-punta-clasificacion]], [[cuadro-con-vida]], [[feedback-medir-con-navegador-real]].
