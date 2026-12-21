---
name: nota-empates-hud
description: M3 (2026-12-21) — nota de empates de /torneos como caja HUD con ícono en línea, caption sin la explicación, etiquetas «Parte alta/media/baja», y trampas de medición (contraste con anillo, servidor de HEAD)
metadata:
  type: project
---

**Nota de empates** (al pie de `TablaCompleta`). Es `CajaChaflan` medio, con anillo `lqc-accent/30`, relleno `#060a14/95`, 14 px en px, `gray-200` y `text-pretty`.
- El ícono `Info` va EN LÍNEA (`inline-block align-[-3px]`) y no en una columna propia, para no restarle ancho al renglón.
- Medido: 4 renglones a 320 y 340; 3 de 360 a 414; 2 desde 640. Contraste 15,9:1 con los halos al pico; antes era 5,4:1 (`gray-400`).
- Sin `text-pretty`, a 1024–1440 «suizo.» quedaba solo en el segundo renglón.
- El texto de la nota, el caption y la leyenda vienen de `contenido`: no se reescriben.

**Caption** de la tabla: solo «Clasificación del Split Otoño 2026.». Los empates los dicen la nota y el «Empatado en el puesto N» de cada fila; con la explicación también en el caption se oía dos veces. No hay constante para el nombre del split.

**Etiquetas sin cuadro**: «Parte alta / media / baja» y no «Tercio …», porque un grupo «=» no se parte y los bloques no salen en tercios. El cálculo sí usa tercios.

**Trampas de medición:**
- **Contraste:** recortar por el rect del `<p>` incluye el anillo del chaflán, que está en el padding, y da 6:1 falso. Hay que recortar por los `Range` de los nodos de TEXTO y ocultar el svg.
- **Contar renglones:** con un svg en línea, contar por tops del `<p>` suma uno de más. Se cuentan solo los nodos de texto.
- **Servidor de HEAD sin worktree:** un config envoltorio en el scratchpad que importa `vite.config.ts` y agrega un plugin `enforce:'pre'` cuyo `load(id)` devuelve `git show HEAD:` del archivo tocado (más `cacheDir` en el scratchpad).
- **No volver a correr «antes» sobre código ya editado:** me pisó la línea base y tuve que rehacerla con ese servidor.
- **Ruido de píxeles:** HEAD contra HEAD también da diferencias (±25 en logos, ±7 en zonas con blur y miles de píxeles con capturas en paralelo). Hay que comparar contra ese control, no contra cero.

**Why:** el dueño y el revisor piden «medido, no estimado». Dos veces escribí una cifra estimada como si fuera medida (+30 % en M2, «3 a 4 renglones» acá) y hubo que corregirla.
**How to apply:** en comentarios y reportes, marcar «(por cuenta, no medido)» todo lo que no salga de una corrida. Relacionado: [[logos-le-siguen]], [[leyenda-compacta-y-12px]], [[medir-con-navegador-real]].
