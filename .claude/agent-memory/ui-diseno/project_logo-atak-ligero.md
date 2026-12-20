---
name: logo-atak-ligero
description: Logo de ATAK del header y del muro de patrocinadores (2026-12-19) — WebP 3:2 de 192×128 (4.232 B) en vez del PNG de 274 KB; por qué no el recorte cuadrado, y la pérdida de nitidez a DPR 1 que ningún afilado arregla
metadata:
  type: project
---

`public/assets/logo-atak-header.webp` (192×128, q90, method 6, alpha_quality 90, 4.232 B) reemplaza
a `logo-atakkgg.png` (1264×843, 274.005 B) en los dos `<img>` de Header.tsx y en el muro de
patrocinadores de Home. Sale del PNG con el MISMO encuadre 3:2: velo de alfa < 24 a 0, y después
LANCZOS. La daga queda en el 41,1 % × 73,4 % del lienzo (el PNG: 40,8 % × 73,2 %), así que no se tocó
ninguna clase. `logo-atak-recorte.webp` (128², la daga a todo lo alto) queda SOLO para el botón de /torneos.

**Why:** con el recorte en `h-7 w-auto`, la daga mide 23×28 en vez de 17×20,5 (37 % más grande), y
el ancho 1:1 movía el header y el muro. Achicarla obligaba a tocar `CLASE_LOGO_BOTON`, que comparte
el logo de Revolution505, y el `LogoPatrocinador` compartido.
- Header: `width={192} height={128}` con `h-7`/`h-9` + `w-auto` solo fijan la proporción. Las cajas
  quedan iguales (42×28; 36,8 frente a 36,7 a 768 por el 1,5 contra 1,4994).
- Patrocinador: no lleva width/height. El `<img>` es `h-full w-full object-contain`, así que su caja
  no depende del archivo (no hay CLS), y meter props obligaba a tocar el componente compartido.
- A DPR 1 la daga se ve algo más blanda que con el PNG: en h-7 el gradiente cae de 168 a 107, porque
  Chrome achica 1264→42 de un tirón, con algo de aliasing. Lossless, q100, 288 px, BOX o BICUBIC
  dan lo mismo (103–107). Un UnsharpMask solo la sube a 112–114 y sobreafila a DPR 2/3. La
  diferencia media es de 2,7/255. Si alguna vez hiciera falta, la salida es un `srcset` 1x/2x
  por caja, no afilar.

**How to apply:** si se cambia la daga, regenerar este WebP desde el PNG con la misma receta y el mismo
lienzo 3:2. No pasar el header ni el muro al recorte cuadrado. Ver [[boton-atak]].
