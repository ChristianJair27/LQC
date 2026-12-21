---
name: fuentes-externas-cambian-medidas
description: Abortar fonts.googleapis.com en un arnés de Playwright cambia los anchos de texto (Inter/Orbitron → fallback más angosto) y da mediciones falsas de líneas y desbordes
metadata:
  type: feedback
---

`index.html` carga Inter, JetBrains Mono y Orbitron desde Google Fonts. Un arnés que aborta TODO lo
que no es localhost mide con la fuente de respaldo, más angosta: el 2026-12-20 «Escanéame para
registrarte» salió en 1 línea así y en 2 con Inter, que es lo que muestra la captura.

**Why:** casi dejo en Footer.tsx un comentario «entra en una línea» basado en esa medida falsa; lo
cazó mirar la captura.

**How to apply:** en los mocks, abortar solo lo que hay que abortar (Supabase, ATAK, clima, Twitch) y
dejar pasar fuentes; esperar `document.fonts.ready` antes de medir. Contrastar toda medida de texto con
la captura. Ver [[msys-convierte-rutas]] (otro falso negativo del arnés).
