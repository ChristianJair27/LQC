---
name: reserva-politica-fundir
description: Oscar eligió 'fundir' (2026-12-22) para cuando una reserva de alto de <Reserva> sobra a la vista; altos ligados a los datos del split y SE_ESPERA_CUADRO
metadata:
  type: project
---

`src/components/Reserva.tsx` (tanda CLS, 2026-12-22) guarda desde el primer pintado el alto
del cuadro de playoffs, del campeón (portada y tarjeta de /torneos) y de la clasificación.
Cuando la reserva SOBRA (API caída, sin campeón, sin cuadro) y se ve, `POLITICA` decide.
**Oscar eligió 'fundir'**: fundido de 200 ms y colapso, 0 huecos, y acepta CLS solo en esos
casos de fallo (0,02–0,19 en /torneos cargando arriba; 0,2–0,95 con API caída y la tabla a la
vista). 'esperar' daba 0 CLS pero dejaba a la vista un esqueleto vacío de +233 a +397 px.

Salto AJENO a las reservas, en la portada: «Transmisión en Vivo» (Home.tsx) mide 1193 px a
375 en 'cargando' porque incluye la caja «Chat de Twitch» con esqueleto; al resolverse en
'offline' la caja se quita y baja a 904 (~1,6 s). 0,29–0,55 intermitente con recarga a media
página. Deuda registrada en AGENTS.md, no es una regresión de `Reserva`.

**Why:** el dueño prefirió 0 huecos a 0 CLS en los casos de fallo (el punto 4 del brief pedía
que con la API caída no quede una sección reservada vacía).
**How to apply:** no cambies `POLITICA` sin preguntar. Los altos de index.css («ALTOS
RESERVADOS») dependen de los datos: `.reserva-clasif-*` se re-mide al abrir un split y cuando
cambia el número de equipos (reserva SIEMPRE, no depende de `SE_ESPERA_CUADRO`); los otros tres,
al cerrar el split y poner su slug en `SPLIT_CON_CUADRO` (lib/atak.ts). Checklist completa en
AGENTS.md, «Altos reservados y `SE_ESPERA_CUADRO`». Ver [[medir-cls-en-lqc]].
