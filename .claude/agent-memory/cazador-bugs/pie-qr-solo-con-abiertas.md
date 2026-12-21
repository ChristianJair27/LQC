---
name: pie-qr-solo-con-abiertas
description: La columna del QR del pie solo existe con INSCRIPCIONES_ABIERTAS=true; su pista de 7rem no alojaba CLASE_ENCABEZADO (148 px) y desbordaba 14 px. Resuelto el 2026-12-20 con DOS grillas según la bandera
metadata:
  type: project
---

Diagnosticado el 2026-12-19, arreglado el 2026-12-20 (L1, sin commitear al cierre de la sesión: el
commit lo hace el coordinador). `Footer.tsx` usa ahora un ternario sobre la bandera: abiertas →
`lg:grid-cols-[1fr_1fr_1fr_1fr_9.5rem] … lg:gap-x-4` (152 de pista, 194 por columna contra los 188
de la botonera de «Conectar»); cerradas → la cadena de siempre, `…_7rem] … lg:gap-x-6`, idéntica
carácter por carácter (el dead-code de producción elimina la otra rama del JS).
Medido: 0 desbordes en 67 anchos × 5 páginas × 2 estados; «REGÍSTRATE» termina 4,3 px antes del
borde de su columna y la barra `before:` pasó de 0 a 6 px. Capturas del pie en cerradas: 0 px
distintos contra HEAD.

**Why:** la columna estuvo apagada desde el 2026-08-25, así que el reskin del 2026-12-06 no se vio con ella.
Los márgenes que quedan son chicos (4 px en el encabezado, 6 px en la botonera): cualquier cambio de
CLASE_ENCABEZADO, del texto «Regístrate» o del tamaño de los íconos los puede comer.

**How to apply:** cualquier cambio de estilo en el pie (o en lo que la bandera prende) se mide también
con la bandera en `true`, con un build cuyo alias apunte `inscripciones` a un archivo del arnés (el de
producción elimina la rama apagada: interceptar el JS servido no sirve). Si hay otro agente editando
el árbol en paralelo, construir el «después» desde `git archive HEAD` + el archivo propio, con un
junction a node_modules (borrarlo con `cmd /c rmdir`, nunca `rm -rf`). Ver también
[[fuentes-externas-cambian-medidas]] y [[ruido-de-raster-en-capturas]].
