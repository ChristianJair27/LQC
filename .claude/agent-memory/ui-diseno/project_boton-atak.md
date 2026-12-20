---
name: boton-atak
description: Botón «Ver en ATAK.GG» de /torneos (2026-12-19) — excepción de paleta de tercero (carmesí ATAK) solo en ese botón, relleno tope #a51f28 por el barrido, variante secundaria con inscripciones abiertas, daga en placa con el corte de ATAK
metadata:
  type: project
---

F2 de /torneos: el enlace a ATAK.GG se viste con la identidad de ATAK (medida del sitio real,
referencia local en `capturas/torneos-atak/referencia/`, fuera del repo): `--td-red` #e8323c, granate #8d1a22,
tarjeta #121216, texto #f5f5f6, plateado #b6b6c0/#e2e2e8. Constantes `ATAK` y `CORTE_ATAK` en
Torneos.tsx; caja `.hud-chaflan-medio` + `.boton-hud` + `.boton-barrido` (sin CSS nuevo).

- **Cerradas** (protagonista): relleno #8d1a22 → #9a1c25 → #a51f28, filo inferior de 2 px en
  #e8323c→#ff4b57, borde plateado→rojo, título y dominio BLANCOS, `sm:min-w-[300px]`.
- **Abiertas** (secundario de Registrarme): #121216/95, borde plateado→carmesí, luz roja en
  hover/foco, dominio #b6b6c0, flecha roja.
- Daga `logo-atak-recorte.webp` (128², `width/height` declarados) en placa oscura con el corte
  de ATAK (solo abajo a la derecha, 6 px). Flecha solo desde 360 (a 320 el dominio en mono
  12 px mide 174 de 241).

**Why:** el blanco sobre #e8323c da 4,24:1 (ATAK mismo no cumple), así que el rojo puro solo
va en filo/borde/flecha. Y el `.boton-barrido-luz` (blanco 22 %) aclara el fondo en su pico:
con el relleno hasta #b8232d el dominio caía a 4,48:1. Medir contraste con la franja FORZADA en
varias posiciones (`transform` inline, `transition:none`), no a mitad de una transición.

**How to apply:** el rojo de ATAK no sale de ese botón (excepción documentada en AGENTS.md, «Sistema
de diseño», al lado de la de Registro). Tono vecino al `rose-*` de errores (356° vs 346°), se distingue por
luminosidad y uso. Ver [[boton-chaflan-hud]], [[cabecera-torneos]].
