---
name: leer-json-completo
description: Antes de afirmar qué trae (o no trae) una API, imprimir el objeto completo y no solo el campo que buscaba; error real con teams[].logoUrl de ATAK
metadata:
  type: feedback
---

Antes de escribir en un comentario o en AGENTS.md qué campos trae una respuesta de API,
**imprimir el objeto completo** (por ejemplo `JSON.stringify(t.teams.slice(0, 2))`), no solo
el campo que necesitaba en ese momento.

**Why:** en la fase 2 de los logos (2026-12-11) extraje solo los `name` de `teams[]` y escribí
en `equipos.ts` que «la API no trae logos (`teams` es `name` + `checkedIn`)». Era falso: cada
equipo traía `logoUrl` y el dato ya estaba en mi propia descarga. Se descubrió en la fase 5,
con el comentario ya commiteado, y hubo que corregirlo. Además, la documentación previa
también decía «la API no trae logos»: repetí una afirmación vieja sin verificarla.

**How to apply:** cada vez que una afirmación del tipo «la API trae / no trae X» vaya a quedar
escrita, mirar las claves reales de un elemento de muestra y del objeto padre. Trato las
afirmaciones viejas de AGENTS.md sobre APIs ajenas como hipótesis: las APIs suman campos.
Ver también [[verificar-alcance-con-grep]] y [[logos-equipos]].
