---
name: project-gancho-carta
description: Patrón «kicker + gancho + apoyo» de la tarjeta de la carta en Home (2026-12-17) — Orbitron mixto como gancho, acento en 1-2 palabras, presupuesto de alto a 768.
metadata:
  type: project
---

Texto de una tarjeta-invitación de la portada (sección «Arma tu carta de jugador», Home.tsx):
kicker mono cian → **gancho** `<p>` en `font-heading font-black` (Orbitron, mayúsculas y
minúsculas, NO uppercase para no competir con el `titulo-seccion` de arriba) blanco, `text-xl
lg:text-2xl xl:text-3xl`, `text-balance`, palabra clave en `text-lqc-accent` con
`text-shadow` cian → **apoyo** `text-base text-gray-300 text-pretty`, una palabra en blanco
semibold y otra en acento.

**Why:** el dueño pidió «más vida y diseño» con jerarquía; se probó Inter bold `md:text-3xl`
(V1) y Orbitron (V2) con capturas. V1 partía en dos renglones a 768 y estiraba la tarjeta
+15,5 % (presupuesto +12 %); en md el alto lo fija el mazo (h-80 = 280 px con root 14 px) y la
columna de texto (~374 px) tiene ~10 px de holgura. Orbitron entra en un renglón ahí y es la
voz de póster. El acento en una palabra que ya es un paso (p. ej. «Tu nick» = paso 02) se leía
como dato repetido: esa va en blanco.

**How to apply:** para otra tarjeta-invitación, reusar esta escala y el gancho como `<p>`
(no encabezado: es la misma sección del `<h2>`). Medir alto a 768 antes que a 375: ahí está el
cuello. Máximo dos palabras en acento por bloque. Ver [[pase-visual-home]].
