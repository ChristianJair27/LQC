---
name: ruido-de-raster-en-capturas
description: Capturas de Chrome del MISMO build pueden diferir en 1-2 píxeles por 1 nivel de canal (degradados del pie); un control antes-vs-antes en 0 no garantiza que no haya ruido
metadata:
  type: feedback
---

El 2026-12-20, comparando el pie en «cerradas» (que no debía cambiar), la primera pasada del después
dio 1 px distinto a 1440 y 2 px a 320 (diferencias de 1 en un canal, sobre degradados oscuros). El
control antes-vs-antes había dado 0. Una segunda pasada del después dio 0 contra el antes, y
después-vs-después2 reprodujo esos mismos 1-2 px: ruido de raster, no cambio de layout.

**Why:** una sola pasada de control puede salir limpia por suerte y hacer pasar ruido por regresión
(o al revés, si uno se acostumbra a ignorar «unos pocos píxeles»).

**How to apply:** para afirmar «idéntico por píxeles», hacer DOS pasadas del después y comparar
después-vs-después2 además de antes-vs-antes2; localizar los píxeles (x, y, RGB) y mirar el delta
antes de llamarlo ruido. Relacionado: [[pie-qr-solo-con-abiertas]].
