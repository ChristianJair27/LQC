---
name: boton-felicitar
description: Botón de felicitaciones al campeón (2026-12-17) — trampas del <button> base, capa propia para no repintar la tarjeta, foco que no enciende el hover, partículas por alternancia de @keyframes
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
5. **«999,999,999» a 320 px** no entra en `text-2xl` (desborda 27 px) ni holgado en `text-xl`
   dentro del panel de /torneos (columna de 127 px): escalones `text-lg` → `min-[360px]:text-xl`
   → `sm:text-2xl`. Medir el número MÁS LARGO posible antes del formato compacto, no el de hoy.

**How to apply:** ante un botón nuevo dentro de `.campeon-tarjeta` (o cualquier tarjeta con
`:focus-within`), revisar 1–3 antes de medir nada. Para spam/rendimiento: agrupar `Paint` por
capa (ver [[feedback-medir-con-navegador-real]]) y comparar contra una base de 5 s sin clics.
Contraste medido en el peor ancho: número 8,1:1, leyenda `gray-400` 6,8:1 (Tailwind 4 devuelve
`oklch(...)` en `getComputedStyle`: convertir con un canvas 1×1 antes de calcular). Ver también
[[hover-campeon]] y [[boton-chaflan-hud]].
