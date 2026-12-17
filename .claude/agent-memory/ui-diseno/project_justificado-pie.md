---
name: justificado-pie
description: Texto justificado en el pie (A3, 2026-12-16) — métrica de ríos, el Chrome de Playwright no guiona (sin diccionario), cómo medir con guionado, marca en inglés partida, sr-only que hereda uppercase
metadata:
  type: project
---

El dueño pidió justificar la descripción del bloque izquierdo del pie. Quedó **justificado hasta
`lg` y a la izquierda desde `lg`**, con `hyphens-auto` abajo y `lg:hyphens-manual` arriba.

**Why:** en las columnas de lg (196 y 260 px) el justificado solo queda sin ríos si se guiona,
y el guionado en español parte el nombre del juego («Lea-gue», «Le-gends»). Si la marca va con
`lang="en"`, no se parte, pero los huecos llegan a 3,97 y 2,45 espacios. Abajo de lg, con
guionado, el peor es 1,77.

**How to apply:**
- Métrica de «río»: en cada renglón menos el último, hueco máximo entre palabras / ancho de un
  espacio (`canvas.measureText(' ')` con la fuente computada); ≥ 2 es río. Barrer cada 4 px, no
  solo los 5 anchos de captura: los ríos aparecen en franjas estrechas (444–452 px).
- **El Chrome que lanza Playwright NO guiona**: arranca con `--disable-component-update` y un
  perfil vacío, sin diccionarios. Para medir con guionado: `launchPersistentContext` en el
  scratchpad, `ignoreDefaultArgs: ['--disable-component-update']`, copiando antes
  `%LOCALAPPDATA%\Google\Chrome\User Data\hyphen-data` al perfil (solo lectura del original).
  Detección: una palabra con 2 `getClientRects()` está partida.
- Por eso el arnés del coordinador siempre mide el peor caso (sin guionado, río de 3,64 a 375).
  Hay que reportar las dos cifras.
- Un `sr-only` dentro de un padre con `uppercase` HEREDA el `text-transform`, y Chromium lo
  expone en el árbol accesible. El `uppercase` va solo en el span visual `aria-hidden`.
- Chip de ubicación: `.hud-chaflan hud-chaflan-chico` como block `flex w-fit`. Con `inline-flex`
  se suma el hueco de la línea base.

Ver [[tira-hud-detalles]], [[emojis-pie]], [[medir-con-navegador-real]].
