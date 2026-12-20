---
name: pie-qr-solo-con-abiertas
description: La columna del QR del pie solo existe con INSCRIPCIONES_ABIERTAS=true y su pista fija de 7rem no da para CLASE_ENCABEZADO (148 px): desborde de 14 px a 1024/1280/1536, escondido mientras la bandera está en false
metadata:
  type: project
---

Diagnosticado el 2026-12-19, sin arreglar: `Footer.tsx`, grilla `lg:grid-cols-[1fr_1fr_1fr_1fr_7rem]`
(112 px) y el `<h4>Regístrate</h4>` de la columna del QR, que con el reskin del 2026-12-06
(`CLASE_ENCABEZADO`: bold, `tracking-[0.2em]`, barra `before:` de 6 px) pide 148. Todas las
páginas desbordan 14 px a 1024, 1280 y 1536 (exceso = max(0, 14 − (ventana − container)/2)),
el texto se corta y la barra se aplasta. Fix propuesto en AGENTS.md (sección de la bandera):
con `true`, `…_9.5rem` + `lg:gap-x-4`.

**Why:** la columna estuvo apagada desde el 2026-08-25, así que el reskin no se vio con ella.

**How to apply:** cualquier cambio de estilo en el pie (o en lo que la bandera prende) se
mide también con la bandera en `true`, con un build cuyo alias apunte `inscripciones` a un
archivo del arnés (el de producción elimina la rama apagada: interceptar el JS servido no sirve).
Para hallar al culpable real de un desborde: recortar el árbol con `overflow: clip` hasta el
nodo más profundo que lo arregla y mirar sus pseudo-elementos; listar `right > innerWidth`
muestra elementos ya recortados y no muestra un texto que se sale de su propia caja.
