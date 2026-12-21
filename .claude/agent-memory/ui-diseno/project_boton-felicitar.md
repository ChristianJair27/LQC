---
name: boton-felicitar
description: Botón de felicitaciones al campeón (2026-12-17) — trampas del <button> base, capa propia, foco que no enciende el hover, partículas por @keyframes alternos; rediseño con relleno del equipo (acentos claros → oscurecer en HSL), cifra que se ajusta con cqi sin CLS y bloque en tres zonas
metadata:
  type: project
---

El 2026-12-17 se agregó `BotonFelicitar` (portada y /torneos) con contador global en Supabase.
Todo el mecanismo está en AGENTS.md («Felicitaciones al campeón»); esto es lo que costó medir.

**Why:** cinco trampas que vuelven con cualquier `<button>` rico o spameable dentro de una
tarjeta con hover:
1. **`<button>` contra la base de index.css:** degradado (`background`, no solo color: hace falta
   `bg-none`), radio, borde, `letter-spacing`, `button:hover { translateY(-2px) + sombra }` y
   `outline` en foco. Y hasta 768 px una regla FUERA DE CAPA (`@media (max-width:768px) button
   { padding; font-size: 0.9em }`) que **le gana a cualquier utilidad**: el padding va en `style`
   y los tamaños de texto en `rem` dentro de spans (el `em` del botón no los toca).
   **No anular la sombra de hover con `box-shadow: none` en una regla propia:** en la misma
   capa que `focus-visible:ring-*` y después de ella, borra el anillo de foco con el mouse
   encima (lo cazó el revisor). La utilidad `shadow-none` ya gana a la base y compone el ring.
   Y Orbitron NO tiene cifras tabulares: `tabular-nums` no hace nada con `font-heading`.
2. **`scale` de `:active` sin capa propia repinta al ancestro.** Medido: 124 repintados de la
   tarjeta del campeón en 5 s spameando con mouse. `will-change: transform` en el botón → cero.
   Con toque no pasaba (Chrome casi no pone `:active` en un tap).
3. **Un clic deja el foco en el botón y `:focus-within` enciende el hover de la tarjeta** (rombos
   y vaivén en bucle). Override entre la regla de `:focus-within` y la de `:hover`, misma
   especificidad: `.campeon-tarjeta:focus-within:where(:has(.boton-aplausos:focus:not(:focus-visible)))`.
   `:where` no suma especificidad y es lista tolerante: sin `:has`, la regla no aplica a nada en
   vez de invalidarse. Con Tab (focus-visible) la tarjeta sí se enciende.
4. **Reiniciar una animación por clic sin reflow:** dos `@keyframes` idénticos con nombre
   distinto (`-a` / `-b`) y alternar la clase. Nada de `void el.offsetWidth`.
5. **«999,999,999» a 320 px** no entra en `text-2xl` dentro del panel de /torneos. Los escalones
   de tamaño de entonces los reemplazó el ajuste por `cqi` del punto 7. Sigue valiendo: medir el
   número MÁS LARGO posible antes del formato compacto, no el de hoy.

**Rediseño del mismo día (relleno del equipo + bloque en tres zonas).** Lo no obvio:
6. **Todos los acentos de la tabla son CLAROS** (L ≥ 0,39, hechos para leerse sobre la tarjeta):
   el blanco encima no pasa de 2,4:1. Para un RELLENO con texto blanco, `rellenoDeAcento`
   (lib/equipos.ts) BAJA la luminosidad HSL conservando la saturación: el rosa pastel de 2 DOPE
   vuelve a magenta vivo y el metal a petróleo. Mezclar con negro los dejaba grises. Puntas a
   9:1 y 5,5:1; medido en píxeles, peor 5,75:1 (CT&S, leyenda, /torneos 320).
7. **Cifra que se ajusta al ancho sin CLS:** botón `@container` + `font-size: min(tope,
   (100cqi − resta) / anchoEnEm)` con anchos de Orbitron 900 medidos (dígito 0,83 em, coma 0,25),
   `vertical-align: top` (la esquina de inicio no se mueve) y caja de alto fijo `h-[1em]`. Lo que
   cambia de forma (invitación del cero ↔ número) va en elementos con `key` distinta: aparecer/irse
   no es layout shift; moverse sí. Texto que se achica → `line-height` fijo, o el botón baja 3 px.
   `container-type` da tamaño intrínseco 0: el botón necesita un ancho definido (w-full).
8. **Composición:** el panel vertical de felicitaciones (opción b) era el bloque de color más
   grande de la portada, por encima del CTA de Twitch → descartado por jerarquía. Tres zonas con
   grilla (`md:row-span-2` del emblema + `md:col-start-2 lg:col-start-3 lg:row-start-1` de las
   acciones) reparten el ancho sin duplicar nodos. Eval en scratchpad, no en el repo.
9. Al apretar desde el cero el número aún no existe: latido pendiente que da el ref al montar.
10. **Lo que cazó el revisor (2026-12-18):** (a) en /torneos <640 la columna era shrink-to-fit
   (`items-center`) y el botón `container-type` aporta 0 de ancho: medía lo que «Subcampeón: …»
   (160 px con «XO», cifra a 8 px). Todo ancestro de un contenedor necesita ancho definido
   (`w-full`); probar con textos CORTOS, no solo largos. (b) Un `sr-only` (absoluto) mete un espacio
   en el nombre calculado aunque vaya dentro del span del título («2 DOPE , 12,345»): el nombre va
   en `aria-label` con el mismo texto del título. (c) El botón lee `INSCRIPCIONES_ABIERTAS`:
   abierta → secundario translúcido como Twitch (peor contraste medido 7,4:1). (d) `@supports not
   (width: 1cqi)` con tamaños fijos de respaldo, probado inyectando las reglas.

**How to apply:** ante un botón nuevo dentro de `.campeon-tarjeta` (o cualquier tarjeta con
`:focus-within`), revisar 1–3 antes de medir nada. Para spam/rendimiento: agrupar `Paint` por
capa (ver [[feedback-medir-con-navegador-real]]) y comparar contra una base de 5 s sin clics.
Contraste medido en el peor ancho: número 8,1:1, leyenda `gray-400` 6,8:1 (Tailwind 4 devuelve
`oklch(...)` en `getComputedStyle`: convertir con un canvas 1×1 antes de calcular). Ver también
[[hover-campeon]] y [[boton-chaflan-hud]].
11. **Leyenda a 12 px (L2, 2026-12-20):** el tope vive en index.css (`.aplauso-leyenda`, `min(12px, …cqi…)`), no en el .tsx. «FELICITACIONES» queda en 12 px de 320 a 1440 sin cambiar el alto (96,25 / 114 px). «TUS FELICITACIONES» (18 letras) sigue achicándose donde la columna es angosta (9,9 px a 320, 10,8 en /torneos 1440): eso es el diseño, no un error. **El contraste lo limita el barrido de hover/foco**, no el relleno: el blanco sobre el magenta de 2 DOPE con la franja en su punto más claro da 4,51:1 a 320 (4,58 a 11 px, con el mismo método de 33 posiciones). Agrandar la letra o aclarar la franja lo baja de 4,5. Medir con pasos finos: con 9 posiciones salía 4,74.
