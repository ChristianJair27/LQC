---
name: msys-convierte-rutas
description: En Git Bash, pasar "/torneos" como argumento a node lo convierte en C:/Program Files/Git/torneos — la página no carga y la medición sale «limpia» (falso negativo)
metadata:
  type: feedback
---

Al llamar a un arnés de Playwright con una ruta de la app como argumento (`node script.mjs /torneos`),
MSYS la reescribe como ruta de Windows y el script navega a una URL rota; el desborde o el error
que se buscaba «desaparece».

**Why:** pasó el 2026-12-19: el primer barrido dio 1024 = 1024 en una página que no había cargado.

**How to apply:** `MSYS_NO_PATHCONV=1 node …`, o pasar la ruta sin la barra inicial y armarla
dentro del script. Comprobar siempre que la página cargó (un selector propio) antes de medir.
