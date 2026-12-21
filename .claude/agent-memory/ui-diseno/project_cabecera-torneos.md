---
name: cabecera-torneos
description: F1 y H1 de /torneos (2026-12-18/20) — descripción del hero en ficha HUD opcional (`descripcionFicha` + <Resalte>), insignia de inscripciones HUD en dos estados, fichas de dato etiqueta+dato con sr-only; por qué opcional y cómo se cuidó el alto
metadata:
  type: project
---

Pase HUD de la cabecera y la tarjeta del split de /torneos (pedido del dueño, 2026-12-18:
«todo se ve plano»). El botón «Ver en ATAK» quedó para F2 (identidad ATAK.GG en carmesí).

- **Descripción en ficha**: `HeroPagina` acepta `descripcion: ReactNode` y `descripcionFicha`
  (default false). Caja `.hud-chaflan-medio`, filetes de 3 px a ambos lados (composición
  centrada), Inter semibold blanca 16/18 px, `text-balance`, palabras clave con
  `<Resalte>` (export del mismo archivo). **Solo Torneos**: se probó global en las 7 páginas y
  con oraciones largas sin palabras clave se volvía un bloque blanco (Acerca 5 renglones a 375,
  +41 px; Carta/Registro compactos +42 px).
- **Insignia**: `.hud-chaflan-chico` con celda de icono + filete. Cerradas = slate + `Lock`;
  abiertas = esmeralda de Registro (`emerald-300`, `emerald-900/40→950/60`) con punto
  `animate-pulse` (Tailwind: SOLO opacity) + `motion-reduce:animate-none`. Mono 12 px con
  tracking 0.06em hasta sm: a 320 la tarjeta deja ~241 px útiles.
- **FichaDato** (Torneos.tsx): hexágono 30/34 px, etiqueta mono 12 px acento, dato Inter bold
  15→16(360)→17(sm). Visual `aria-hidden` + `sr-only` con la frase de antes (fuera del
  `uppercase`). Fechas de UNA fuente (`FECHAS_SPLIT` → larga y corta con `slice(0,3)`).
  Grid a todo el ancho (mismo borde que el panel del campeón); `sm:grid-cols-[1.25fr_1fr]`
  entre 640–767 porque la fecha no entra en media tarjeta; filete de relleno solo desde md.

**Why:** el `gap` del flex cuenta también para un hijo decorativo `flex-1` aunque mida 0: el
filete partía la fecha a 640 y 768. Y medir renglones como alto/line-height incluye el padding:
contar líneas con `Range.getClientRects` por carácter.

**How to apply:** alto de la tarjeta F1 entre +0,1 % (320) y +8,6 % (768 sin campeón), con
márgenes `mt-5`/`mt-7` hasta md. Queda ~6 % de holgura a 768 para el botón de F2 (el caso
más justo). Contraste peor medido: resalte cian sobre el brillo, 6,62:1. Ver
[[hero-pagina]], [[bloque-compacto-hud]], [[gancho-carta]].

**H1 (2026-12-19/20, pedido del dueño):** insignia CERRADAS pasó de `slate` a rojo de estado:
texto y candado `red-400`, borde `red-400/85 → red-500/50`, relleno `red-950/75 → /90` (casi
opaco: con `red-500/12` arriba se transparentaba el decorado azul y el texto caía a 4,22:1; así
5,63:1). `red-400` y no `red-300` (≈ `rose-300` de errores). Se separa del carmesí de ATAK por
forma y luz (contorno fino brillante vs relleno grande oscuro), no por tono. `red-*` YA estaba
en uso (pastilla ATAK del Header `red-500`, punto en vivo del pie, visor): no creer «no está en uso».
«ATAK.GG» de la descripción es `<EnlaceAtak>` (Torneos.tsx) con `URL_TORNEO_ATAK` de lib/atak.ts
(una constante para enlace y botón). Color #ff4b57: #e8323c da 3,9–4,3:1 bajo las letras; #ff4b57
5,0–5,5 (4,5–5,1 con halos forzados; margen corto a 768). `py-[3px]` en el inline = rect 26–27 px
sin mover renglones. Medir el fondo con el rect del TEXTO (Range), no con el del enlace con padding:
el padding recoge el glow cian de los <Resalte> vecinos y da cifras falsas (3,4:1).
Ojo: el Header tiene otra pastilla con el MISMO aria-label «ATAK.GG (abre en pestaña nueva)» hacia
/tournaments (otro destino).
