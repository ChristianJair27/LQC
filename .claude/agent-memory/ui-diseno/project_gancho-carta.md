---
name: project-gancho-carta
description: Tarjeta «Arma tu carta» de Home (2026-12-17/18) — chip HUD de kicker, gancho Orbitron, apoyo en caja HUD, pasos-secuencia con hexágono; presupuesto de alto y cómo medir contraste sobre la tinta.
metadata:
  type: project
---

Tarjeta-invitación de la portada (sección «Arma tu carta de jugador», Home.tsx). Estado al
2026-12-18 (E2, «más punch»):
- **Kicker** = chip `.hud-chaflan hud-chaflan-chico` (anillo `lqc-accent/60`, relleno `/10`),
  rombo de 6 px y filete que se apaga a la derecha; mono **13 px en px** (el `text-xs` daba 10,5).
- **Gancho** `<p>` Orbitron `font-black`, sin uppercase, `tu main` en acento con `text-shadow`
  (no se toca: le gusta al dueño).
- **Apoyo** en caja `.hud-chaflan-medio`: anillo degradado cian→azul, relleno `from-lqc-accent/[0.14]`
  → `to-black/20`, barra de 3 px a la izquierda; Inter semibold BLANCA 16/17 px (Orbitron daba 3
  renglones). Acento en «tu nombre en grande» (con `whitespace-nowrap`) y «presumir».
- **Pasos** en `<ol role="list">` (el reset le quita la semántica en WebKit): hexágono 36 px
  (`HEXAGONO` local en Home.tsx, copia de Campeon.tsx), icono lucide junto al título, sublínea
  13 px gray-300 `text-balance`. Vertical con filete hasta `lg`; desde `lg` 3 columnas con
  filete + chevrón. **Orden = el del formulario de /carta: nick (PencilLine), campeón (Swords),
  PNG (ImageDown)**: con flechas se lee como secuencia y el revisor marcó que la primera versión
  (campeón primero) no era la de la herramienta.

**Why:** el dueño pidió que nada se leyera como texto suelto/párrafo gris. Topes: +15 % a 1440,
+20 % en celular. Quedó 418→473,1 (+13,2 %) a 1280/1440, 464,8 (+11,2 %) a 1024, 727,8→820,5
(+12,7 %) a 375, 750,5→842,5 (+12,3 %) a 320. **A 768 sube 366→494 (+35 %)**: la columna mide
374 px, los pasos no caben en 3 columnas y el alto deja de fijarlo el mazo. Sin tope pedido a
768, pero es la deuda visible. Agrandar el mazo solo ahí NO sirve: a lo ancho le quita columna
al texto (que crece más) y a lo alto las cartas quedan flacas (proporción ~1,9 contra 1,4).

**How to apply:**
- Margen de alto a 1440: ~8 px (los pasos pasaron a `lg:mt-5` para ganar 4). Cualquier línea nueva en la columna izquierda rompe el +15 %;
  lo que más rinde recortar: `mt` del botón y de los pasos, padding de la caja, alto del hexágono.
- Contraste de un texto DENTRO de un hexágono/chaflán: el rect del nodo de texto toca el anillo
  claro en las esquinas (daba 3,03:1 falso). Medir solo los píxeles de tinta: captura con texto
  y sin texto, máscara donde difieren (>40) dilatada 1 px, y el píxel más claro DE ESA MÁSCARA.
  Script: scratchpad `e2/medir.mjs` (puede no sobrevivir; la receta es esta).
- El arnés de capturas a 375 a veces sacaba la tarjeta invisible: lo de arriba (clasificación,
  bracket) carga después del scroll y la empuja. Remedio: volver a hacer `scrollIntoView` tras la
  espera, antes de medir.
- Máximo dos palabras en acento por bloque. Ver [[pase-visual-home]], [[bloque-compacto-hud]].
