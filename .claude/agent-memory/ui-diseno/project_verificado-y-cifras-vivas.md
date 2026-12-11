---
name: verificado-y-cifras-vivas
description: Regla del usuario para afirmaciones sin respaldo (verificado:false + filter) y el contrato de las cifras vivas de ATAK en /acerca; patrones de tarjeta reusados.
metadata:
  type: project
---

**Regla de contenido del usuario (textual):** «lo que no está verificado NO se publica, pero
tampoco se borra: se marca `verificado: false` en su dato y la interfaz lo filtra. Restaurarlo
debe ser cambiar un booleano.» Si una sección queda vacía tras filtrar, no se pinta su
encabezado ni su `<section>`.

**Why:** el sitio tenía cifras e hitos inventados (12+ temporadas, hitos 2019-2025, «24/7»,
«estudio propio»); borrar pierde el dato si después se confirma, y publicar miente.

**How to apply:**
- Un campo suelto (una descripción dentro de una tarjeta que se queda) va como
  `{ texto, verificado }`, no como string. Así se hizo con Discord en Contacto (2026-12-10).
- Grillas que pierden ítems al filtrar: columnas según la cantidad con un mapa de clases
  ENTERAS (`COLUMNAS_UBICACION` en Contacto). OJO: el mapa no cubre bien 1 ítem (queda media
  columna pegada a la izquierda desde md). En Acerca (2026-12-10, commit a68cc3e) se cambió a
  **flex-wrap justify-center + tarjeta de ancho fijo por breakpoint**: `ANCHO_CIFRA` =
  `flex-1 basis-[40%] max-w-[calc(50%_-_0.5rem)] md:basis-[25%] md:max-w-[calc((100%_-_3rem)/3)]`
  (base por debajo del tope para que el redondeo no rompa el renglón). 1, 2 o 3 quedan
  centradas y la impar en teléfono no se estira. Preferir este patrón en grillas filtrables.
- Cifras manuales vs vivas en GRUPOS separados (`FilaCifras`): manuales arriba sin rótulo,
  vivas abajo bajo «Split Otoño 2026 · datos de ATAK»; cada grupo se omite si queda vacío.
- **Cifras vivas de ATAK** (Acerca): tres destinos por cifra — esqueleto solo mientras el
  hook dice `cargando`, el número si llegó y es > 0, o nada. Nunca un 0 de respaldo. Probado
  con playwright bloqueando `atakback.revolution505.com` (`route.abort()` = caída,
  `route(() => {})` = colgada).
- Tarjetas de cifra = `TARJETA_CIFRA` de Torneos; fichas de temporada = las del historial de
  Torneos con `EmblemaEquipo` chico (quieto en el archivo, girando el del split actual). En
  Acerca están copiadas porque en Torneos son constantes locales.
- Discord (#5865F2) y Twitch (#9146FF) se leen violetas: en Contacto se pasaron a
  `lqc-300` / `lqc-accent`. La regla «sin morado» es sobre lo que se ve, no solo `purple-*`.

- **Datos compartidos entre páginas** (lib/temporadas.ts, 2026-12-10): `verificado`
  obligatorio en el tipo y el filtro exportado UNA vez (`temporadasVerificadas`); las páginas
  no leen el arreglo crudo. Un bloque con estado de selección se guarda con el ítem actual
  `| undefined` (`currentTournament && (<>…</>)`) y el `useState` inicial sale de
  `lista[0]?.x ?? ''`, nunca de un literal. Al probar la restauración, poner en `true` un
  ítem que NO sea el del literal viejo, o el test no distingue nada.
- Las tres temporadas 2025 son de la plantilla inicial (3566743); el sitio y ATAK arrancaron
  en 2026. Copy que hoy contradice eso (hero de Torneos, «Desde 2019», «12 temporadas») es
  del agente de contenido, no mía.

Relacionado: [[pase-visual-home]], [[medir-con-navegador-real]].
