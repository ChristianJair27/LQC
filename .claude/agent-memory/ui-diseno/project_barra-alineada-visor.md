---
name: barra-alineada-visor
description: Cómo se alinea el botón de Twitch con el borde inferior del visor en «Transmisión en Vivo» (grilla con ubicación explícita desde xl, holgura medida de 15 px, y la franja lg en dos columnas).
metadata:
  type: project
---

Desde el 2026-12-18 (tarea E1), en la portada visor, chat y barra lateral son hijos DIRECTOS de la grilla y desde `xl` se ubican a mano (visor fila 1 col 1-2, chat fila 2 col 1-2, barra col 3 fila 1). La fila 1 la fija el visor, no visor + chat; la barra es `flex-col`, HorarioTransmisiones y su panel llevan `grow`, y el botón cae abajo con su alto natural. Medido: difBottom 0 y difTop 0 a 1280/1440 en offline/cargando/online/vacío.

**Why:** con el chat dentro de la columna izquierda, estirar la barra la alineaba con visor + chat. El lado a lado arranca en `xl` porque a 1024 la columna lateral (~299 px) parte el título y la barra queda ~100 px más alta que el visor: ningún margen lo absorbe. Entre 1024 y 1279 (`lg:max-xl:`) el visor va a todo el ancho y la barra pasa a una grilla de dos columnas debajo: horario a la izquierda y el botón (hasta 22rem) a la derecha, anclado abajo con `items-end`, en línea con el pie del panel. Apilado del todo, el botón medía 976 px de ancho y la sección 92 px más; esa variante la propuso el revisor y la midió el orquestador. Costo que queda: en online el horario y el botón van bajo el chat.

**How to apply:**
- La holgura es chica: barra natural 480 px contra un visor de 495 (sobran 15). Cualquier padding o renglón nuevo en el panel de horario o en el botón la consume; una 3.ª fila de horario deja el botón 60 px abajo. Remedir con la barra en `align-self:start` contra el alto de la tarjeta.
- Desde 1280 el contenedor está en `max-w-6xl`, así que 1280 y 1440 miden igual: alcanza con probar uno de los dos, pero el script los corre ambos.
- Patrón reusable para «columna lateral que termina en línea con una media»: ubicación explícita en la grilla + `flex-col` + `grow` en el bloque elástico, y el sobrante se reparte ADENTRO (`mt-auto` en la línea de pie, estado vacío centrado).
- Trampa de medición: al sacar el chat de su columna, un selector «div .rounded-2xl cuyo padre contiene el h3» empezó a encontrar el chat. El panel se toma como `h3.closest('.flex.items-start').nextElementSibling` (ya corregido en tc.mjs del scratchpad).

Relacionado: [[medir-con-navegador-real]], [[pase-visual-home]].
