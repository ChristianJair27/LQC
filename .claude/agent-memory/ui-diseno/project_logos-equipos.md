---
name: logos-equipos
description: Logos de equipo (2026-12-11/12): por qué se autoalojan, acento derivado vs curado contra FONDO_ACENTO, placa de LogoEquipo, emblema al 60 %, 2-dope a 256 y filas que parten; decisiones validadas por el coordinador
metadata:
  type: project
---

Tanda de logos del Split Otoño 2026, hecha en 5 fases con un commit por fase o superficie. El
detalle técnico vive en AGENTS.md, subsección «Logos y color de cada equipo»; acá va el
**porqué** de cada decisión, para no volver a discutirlo.

- **Autoalojados** en `public/equipos/<slug>.webp`, convertidos con Pillow (calidad 90, alfa
  sin pérdida) de una exportación de ATAK que vive fuera del repo. No se hotlinkea atakgg: el
  split está cerrado y el dominio puede cambiar. **Desde el split siguiente** el plan es leer
  `teams[].logoUrl` de la API, con caché. Faltan BreakersStorm, CT&S y Los Forjadores, que
  usan monograma hasta que lleguen sus logos.
- **El acento se pinta como texto** (kicker del campeón), así que debe dar 4,5:1 contra
  `FONDO_ACENTO` (#01416c). Ese valor es el píxel MÁS CLARO detrás del kicker, medido con los
  halos `fixed` del lienzo forzados a su pico, porque lo que queda detrás depende del scroll.
  Es más estricto que el percentil 95 que usaba la tabla vieja.
- **Derivado:** se sube la luminosidad HSL con el mismo matiz, en el código y no en una tabla
  de resultados. **Curado:** un token de la paleta cuando el color es morado (255°–300°) o no
  hay color. De la paleta solo pasan accent, metal, 50, 100 y 200 (`lqc-300` da 3,8:1).
- **Salmones:** derivar los seis rojos con «solo subir la luminosidad» los deja casi iguales.
  El coordinador lo aceptó (opción a) porque hoy el acento solo lo usa el campeón. **Si algún
  día el acento se pinta por fila, esto deja de alcanzar:** habría que curar rojos o derivar
  en OKLCH.
- **LogoEquipo:** una placa igual para todos. El anillo va en una capa ENCIMA del `<img>`: un
  `ring` es una sombra interior y una imagen a sangre lo tapa. El fallo se recuerda por URL,
  así que no hay bucle. Mientras carga no se muestra el monograma debajo, para que no
  parpadee.
- **Emblema del campeón:** el logo va al 60 % del hexágono. El opaco va como placa redondeada.
  **A sangre lo probé y lo descarté:** el hexágono cortaba las letras de Tlacuaches y Mythical
  Dragons. Probar siempre con un logo opaco con texto en los bordes, no solo con el campeón real.
- **2-dope.webp a 256 px** (el resto, a 128): el emblema lo pinta a 100 px CSS, y en pantallas
  2x el de 128 se veía blando (comparado ampliado). Si cambia el campeón, exportar el suyo a 256.
- **Filas:** con `-my-1` / `-my-0.5` el logo no estira la fila. Cuando un nombre largo se parte
  por el ancho del logo, se ACEPTÓ (opción 1) en lugar de tocar anchos de columna o del panel.

**How to apply:** antes de tocar logos, acentos o el fondo de la tarjeta del campeón, leer esa
subsección de AGENTS.md. Si cambia el fondo de esa tarjeta o los halos del lienzo, volver a
medir `FONDO_ACENTO` igual que la primera vez. Relacionado: [[leer-json-completo]],
[[medir-con-navegador-real]], [[pase-visual-home]].
