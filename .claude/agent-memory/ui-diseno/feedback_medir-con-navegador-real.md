---
name: feedback-medir-con-navegador-real
description: Cuando el pedido dice "medí, no estimes" sobre alturas o solapamientos, hay que medir en un navegador real; hay receta armada con playwright-core + Chrome del sistema.
metadata:
  type: feedback
---

Si la consigna pide alturas de página, dónde empieza una sección o si dos capas se solapan,
**medir en un navegador real y pegar los números**. Estimar a mano no sirve acá.

**Why:** el usuario lo pidió textualmente ("ESTO ES LO QUE MÁS ME INTERESA — medí, no
estimes") al cerrar el paso 2 del lienzo de fondo. Y tiene razón técnica: en este sitio la
aritmética a mano se cae sola porque `index.css` mete `@media (max-width: 768px) { :root {
font-size: 14px } }`, así que **a 375px todas las utilidades en `rem` de Tailwind valen 0.875×
lo esperado** (`pt-28` = 98px, no 112px). Encima el `<header>` es `sticky` y está en flujo, o
sea que el tope de `main` no es y=0 sino y=64 (móvil) / y=81 (escritorio).

**How to apply:** receta que ya funcionó, sin tocar el repo ni bajar navegadores:
1. `npm run build` y `npm run preview` (sirve `dist/` en :4173).
2. En el scratchpad, `npm i playwright-core` y lanzar con `chromium.launch({ channel: 'chrome' })`
   — usa el Chrome/Edge que ya está instalado en la máquina; `playwright` a secas se baja
   ~150 MB de navegadores al pedo.
3. Posiciones con `el.getBoundingClientRect().top + scrollY`.
4. Para saber **hasta dónde pinta** una capa decorativa: dos capturas `fullPage`, una normal y
   otra con la regla anulada por `addStyleTag`, y diff de píxeles fila por fila.

**Dos trampas del diff de píxeles, las dos me dieron falsos positivos:**
- **Congelá el movimiento antes de la PRIMERA captura** (`*{animation:none!important}`) o los
  elementos animados del fondo aparecen como "diferencias" cientos de píxeles más abajo.
- **Tirá siempre una captura de control A-vs-A.** Chrome difiere de sí mismo en 1-3 px con
  delta 1-2 (dithering de gradientes casi negros): sin control, eso se lee como que la capa
  llega mucho más lejos de lo que llega. Un umbral de `n >= 20 px && delta RGB >= 5` separa
  limpio la capa real del ruido.

**Más trampas de la receta (2026-12-10):**
- `playwright-core` ya está en `node_modules` del repo: `createRequire('C:/Dev/LQC/package.json')`
  desde un script del scratchpad, sin instalar nada.
- En Git Bash, un argumento `/contacto` se convierte en `C:/Program Files/Git/contacto`: pasar
  la ruta sin barra inicial.
- Las capturas por elemento quedan tapadas por el header `sticky`: inyectar
  `header{position:static!important}`.
- Para un toggle temporal (p. ej. `verificado: true` para probar restauración) NO usar
  `sed -i` de Git Bash en archivos CRLF: los deja en LF. Editar y revertir con un `node -e`
  que reescriba con `\r\n`, y confirmar con un conteo de `\r\n` antes de commitear.
- Bloquear una sola API de ATAK: bracket con `'**/tournaments/lqc-2026/bracket*'`, torneo con
  la regex `/\/tournaments\/lqc-2026(\?.*)?$/`. `vite preview` lista `dist/` al arrancar:
  tras rebuild, reiniciarlo.
- Medir `scrollWidth` a 768 y 1024, no solo a 375 y 1440: un `.titulo-seccion` de dos palabras
  largas («VALORES FUNDAMENTALES») no entra en media columna de `md` y abre scroll horizontal.
  Para hallar al culpable, ocultar `section` por `section` y volver a medir.

**Más recetas (2026-12-12, tanda de logos):**
- **Contraste contra un fondo con capas `fixed`:** capturar el recuadro del texto con
  `color: transparent` y forzar los halos de `.lqc-lienzo::before` a su pico con
  `addStyleTag`. Así el resultado vale para cualquier posición de scroll. Usar el píxel más
  claro, no el percentil 95.
- **Simular otro dato sin tocar el repo:** con `page.route` + `route.fetch()`, reescribir la
  respuesta (p. ej. cambiar el campeón en `/bracket`) para ver cómo queda un caso que la API
  real no tiene hoy.
- **¿Por qué crece una fila?** Clonar el nombre con `white-space:nowrap` y comparar su ancho
  con el disponible: da los px que faltan, que sirven para descartar retoques que no alcanzan.
- **Antes/después:** medir el «antes» con el build de HEAD ANTES de editar, y guardarlo en JSON.
- Un `vite preview` detenido con `taskkill` sale «failed exit 1»: es esperable, no es un error.

**Árbol accesible y Ctrl+F (2026-12-16):**
- `Accessibility.getFullAXTree` CRUDO no sirve para «idéntico»: los `generic` sin nombre entran
  o salen según scroll y según si se activó el dominio DOM (el mismo build dio 0 y 2). Comparar
  aplanando los `generic` sin nombre + `locator('body').ariaSnapshot()`; reportar el crudo aparte.
  Un `transform` (aunque sea `scale(1)`) hace que Chrome incluya el `generic` de ese div.
- `window.find` sobre copias `select-none` cuenta el match pero deja la selección en el siguiente
  texto seleccionable: no confiar en `anchorNode` para saber qué copia encontró.
- Congelar para diff: pausar solo las animaciones infinitas y `finish()` las finitas; si no, un
  `Reveal` congelado en 0 deja la tarjeta invisible en una de las dos capturas.
- Elemento pegado al borde del viewport = fila final distinta en el diff: centrar con
  `scrollIntoView({block:'center'})` antes de capturar.

**Costo de una animación (2026-12-16, final del bracket):**
- Contar `Paint` en una traza CDP es puro ruido (±15 % entre corridas). Lo que decide es
  **QUIÉN repinta**: agrupar los `Paint` por `args.data.nodeId` y resolverlos con
  `DOM.getDocument` + `DOM.pushNodesByBackendIdsToFrontend` + `DOM.describeNode` (clase del nodo).
  En /torneos todo el repintado es del `texto-barrido` preexistente; una pieza nueva que solo
  anima `transform`/`opacity` no debe aparecer (o 1 vez, al rasterizar su capa).
- NO filtrar `Paint` por rectángulo: `args.data.clip` está en coordenadas de la CAPA, no del
  viewport, y «solapa con mi tarjeta» da cientos de falsos positivos.
- Pausa fuera de pantalla: verificar con `el.getAnimations().map(a => a.playState)` → `paused`.

**Simular Supabase sin escribir en producción (2026-12-17, botón de felicitar):**
- `ctx.route('**/*')` y filtrar por el host de `VITE_SUPABASE_URL` (leído del `.env` sin
  imprimirlo): responder las rutas esperadas y ABORTAR y contar el resto. Ojo: la portada ya
  hace `GET /functions/v1/twitch-status` por su cuenta; no confundirlo con algo nuevo.
- El contador de felicitaciones ya NO usa el cliente (2026-12-18): `lib/aplausos.ts` hace
  `fetch` directo con `Accept: application/json`. Mockear la lectura como ARREGLO
  (`[{"total":N}]`) y «sin fila» como **200 `[]`** (un objeto suelto o un 406 ahora dan `null`
  y miden mal); la RPC devuelve un escalar JSON (`N` o `null`). Para contar errores de consola
  en la portada, responder `twitch-status` en vez de abortarlo: abortado deja un ERR_FAILED
  que no es del contador. (Playwright prueba primero la ruta registrada al último.)
- Donde sí se use el cliente: `.maybeSingle()` de postgrest-js pide un ARREGLO (`[]` = sin
  fila, `[{...}]` = una), y postgrest-js 2.110 reintenta solo los GET (red caída, 503, 520)
  hasta 3 veces salvo `.retry(false)`.
- Pestaña oculta: `Object.defineProperty(document,'visibilityState',{get:()=>'hidden'})` +
  `dispatchEvent(new Event('visibilitychange'))`.
- Tecla mantenida: `keyboard.down('Enter')` repetido llega con `repeat: true`.
- Git Bash reescribe un argumento `/` a `C:/Program Files/Git/`: pasar nombres, no rutas.

**Preview compartido (2026-12-17, carta de la portada):**
- Si otro agente tiene un `vite preview` sirviendo `dist/`, `npm run build` le cambia lo que
  sirve. Para el mío: `npx tsc -b` + `npx vite build --outDir <scratchpad>/dist --emptyOutDir`
  y `npx vite preview --port <otro> --strictPort --outDir <scratchpad>/dist`. Mismo chequeo que
  `npm run build`, sin pisar el `dist/` ajeno.
- No hay `pngjs` en el repo: para leer píxeles de una captura, pasar el buffer en base64 a
  `page.evaluate`, `Image` + canvas + `getImageData` (data URL, sin CORS). Un color computado
  puede venir en `oklch(...)` (gris de Tailwind 4): pintarlo en un canvas de 1 px y leer el sRGB.

**Contraste y animaciones (2026-12-20, Tanda I):**
- Texto OSCURO sobre caja clara (cifra negra en caja cian): el peor caso es el píxel MÁS OSCURO
  del fondo, no el más claro. Elegir según la luminancia del texto.
- Medir sobre el Range del NODO DE TEXTO y no del elemento: un chip con borde mete el borde en
  el rectángulo y da 2,8:1 falso. En letra de 12 px con `leading-none`, recortar 2 px arriba y
  abajo (el área del glifo pisa el padding).
- Para medir con todo quieto: `*{animation:none!important}`, NO `animation-play-state:paused`:
  lo que arrancó tarde (p. ej. pausado por `SeccionConPausa` fuera de pantalla) queda congelado
  en su `from` con opacidad 0 y el fondo sale negro.
- Brillo máximo de un barrido: `animation:none` + `transform` fijo en 4 posiciones, quedarse
  con el peor.
- Parpadeo de entradas: rAF en `addInitScript` que anota si una tarjeta se vio con opacidad
  ≥ 0,95 y ≥ 30 % en pantalla y luego bajó de 0,5.
- Junction a `node_modules` para compilar una copia parcial (verificar que el primer commit
  compila solo): crearla y BORRARLA con PowerShell (`[IO.Directory]::Delete` si `LinkType` es
  `Junction`); un `rm -rf` podría seguirla.
