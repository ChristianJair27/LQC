---
name: final-bracket-hud
description: Final del cuadro de playoffs (2026-12-16) como pieza HUD — chaflán + cometa que gira, marcos de esquina, halo que respira, barrido único y acento del campeón; qué se descartó y por qué
metadata:
  type: project
---

El 2026-12-16 el dueño pidió que la FINAL del bracket (/torneos) fuera «algo más padre que solo
una luz atrás». Quedó en `MarcoFinal` (TarjetaSerie.tsx, prop `destacada`) + la columna de la
final en BracketPlayoffs.tsx, con cero fotogramas nuevos (reusa `emblema-giro`,
`tira-hud-senal`, `carta-brillo`) y la sección pasada a `<SeccionConPausa>`.

**Why (decisiones que no se ven en el código a simple vista):**
- Tarjeta con chaflán (`.hud-chaflan-medio`, 10 px) en vez de `rounded-xl`; el borde es el
  anillo `.hud-chaflan-borde` a `lqc-accent/35` con un cónico casi transparente que gira
  encima (`final-giro`, 8 s). Con el anillo a /60 el cometa NO se veía: un cometa azul sobre
  cian es MÁS OSCURO que el anillo. Bajar la base y hacer la cola cian → cabeza blanca.
- Para recortar el contenido (fondo y filo de la franja del ganador asomaban por el chaflán)
  se partió la regla del relleno: `.hud-chaflan-recorte` = el mismo `clip-path`, para una caja
  EN FLUJO con `m-px`. Ocupa el lugar del borde de 1 px de antes: alto idéntico al px.
- Movimiento reducido: el cometa se APAGA (`opacity: 0` en el bloque de la manta), no se deja
  quieto: quieto era una mancha de luz fija en una esquina.
- Marcos de esquina por fuera en las dos esquinas SIN chaflán; el de abajo solo desde `md`: en
  teléfono la final es lo último de la pila y su «L» caía a 4 px de la del panel (DecoradoPoster)
  y se leía doble.
- Acento del campeón solo en filo y trofeo (gráficos), nombre blanco, fondo y marcador cian:
  un velo rosa sobre azul tira a morado. Peor caso medido 5,34:1 (DinoRatas hipotética).
- Sin `backdrop-blur` en la final, por precaución con el cometa al lado (no medido).
- Descartado: flotación del trofeo del encabezado (tercer movimiento perpetuo en 230 px; a
  14 px, 2 px de vaivén se lee como temblor).

**How to apply:** otra tarjeta «de llegada» = mismo `MarcoFinal`. Un cometa sobre un anillo de
1 px tiene que ser MÁS CLARO que la base del anillo. Ver [[boton-chaflan-hud]],
[[tira-hud-detalles]], [[hover-campeon]], [[medir-con-navegador-real]].
