---
name: logos-placa-clara-n1
description: N1 (2026-12-21) de la portada — logos de «Le siguen» a 44/56 con placa clara propia, zona como barra + ficha DEBAJO del logo, «EN LA PUNTA» corto; cómo se eligió la placa y qué presupuestos no se cumplen
metadata:
  type: project
---

Pedido de Oscar tras [[logos-le-siguen]]: logos chicos (36/40), oscuros perdidos en la placa,
fichas de zona diminutas sobre la esquina, «EQUIPOS EN LA PUNTA» partido a 1440.

- **Tamaños:** 44 teléfono, 56 desde md. `LogoEquipo size={56}` + `max-md:size-[44px]!
  max-md:rounded-[9px]!` y `max-md:p-[4px]!` SOLO si no es a sangre (una clase `!` le gana al
  estilo en línea). **64 desde lg se probó y se descartó**: con un solo líder «Le siguen» pasa a
  3 renglones y el bloque +36 %. Medir siempre el estado «líder» antes de agrandar.
- **Placa clara en `LogoEscalon` (`PLACA_ESCALON`), no en `LogoEquipo`** (la comparten tabla,
  cuadro, series): `bg-[radial-gradient(circle_at_50%_40%,#50617b,#2a3548)]!` (pisa el
  `bg-gradient-to-br` de la placa) + borde overlay `lqc-100/50`. La luz radial interna de
  LogoEquipo sigue encima: la base se calculó restándola. Elegida con una métrica OKLab: % de
  píxeles opacos del logo a < 0,10 de la placa debajo + mediana, sobre las 13 transparentes
  (`scratchpad/n1/visib*.py`). Contraste de luminancia NO sirve: rojo/rosa sobre azul medio da
  1:1 y se ve perfecto. El techo lo pone el monograma blanco (BR/CT/LF): más clara y baja de
  4,5:1, y el azul de Hive se empasta. Siguen flojos: Heralds (morado; arte chico), Axolotl
  (sombreado gris azulado, 24 % «perdido» aunque el escudo blanco se lee).
- **Zona debajo, no encima:** `BarraZona` (barra 4 px del color + `MarcaZona` 16/18 px centrada,
  sobresale 6–7 px arriba y abajo) a 2–3 px bajo la placa. La ficha solo pisa el relleno de la
  placa (0 px sobre el `<img>` de los transparentes; 3–4 px a los 3 a sangre). Hueco entre
  renglones 8/10/12 = holgura 2–5 px. Alternativa al costado descartada: +20 px de ancho por logo
  rompe «dos escalones de dos» a 375. En la punta, `MarcaZona` sobre la franja lateral de la fila.
  **Aro en color pleno** (`border-current` + `ZONA.texto`): al 60 % daba 2,5:1.
- **Relleno lateral del bloque 16 px bajo md** (antes 21): sin eso no entra un escalón de 4 a 320
  (240 ≤ 244) ni 2+2 a 375 (294 ≤ 299). Las cuentas de ancho están en el comentario de `LeSiguen`.
- **Altos (antes → después):** real 375 673→731 (+8,6 %), 1440 525→577 (+9,9 %), 768 +10,1 %;
  líder 375 +13 %, 768 +30 % (3 renglones, inevitable a 56 px), 1440 +12,4 %: decisión del dueño
  (chocan el mínimo de 44/56 y el tope de alto); NO bajar los logos sin que él lo decida.
- **Botón del pie `shrink-0 whitespace-nowrap`:** la barra de 24 px de la leyenda alargó la
  leyenda y a 640–768 (líder + campeón) el botón se partía. Medir el pie en 5 estados × 12 anchos.

**Why:** el dueño tiene que reconocer equipos en el celular; el tope de alto a 375 manda.
**How to apply:** si piden logos más grandes o nombres, rehacer las cuentas de ancho a 320/375/768
y medir «líder». Para medir contraste de un borde/aro en píxeles: muestrear el MÁXIMO de la franja
perpendicular (bordes en posiciones fraccionarias se reparten en 2 px) y no muestrear donde la
pieza se funde a propósito con otra del mismo color (marca sobre franja da 1:1 falso).
`/torneos` se compara por píxeles con `getAnimations().finish()` antes de capturar: sin eso, el
cuadro animado da miles de píxeles «distintos» falsos.
