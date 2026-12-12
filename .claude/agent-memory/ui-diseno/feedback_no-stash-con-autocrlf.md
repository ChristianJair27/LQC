---
name: no-stash-con-autocrlf
description: En LQC core.autocrlf=true; git stash/checkout reescribe en CRLF las copias de trabajo LF y rompe la regla de "finales de línea intactos".
metadata:
  type: feedback
---

No uses `git stash` / `git checkout` para comparar contra HEAD mientras verificas finales de línea.

**Why:** el repo tiene `core.autocrlf=true` y el índice está todo en LF, pero la copia de trabajo es mixta (la mayoría LF; `Acerca.tsx` CRLF). En la tanda del 2026-12-11 un `git stash` + `stash pop` reescribió cuatro archivos LF como CRLF; `git diff` no lo mostraba (autocrlf normaliza), solo el conteo de `\r`. Hubo que devolverlos a LF con `sed -i 's/\r$//'`.

**How to apply:** cuenta `\r` antes y después de editar (`tr -cd '\r' < f | wc -c`) y usa `git ls-files --eol` para ver la columna `w/`. Para ver el estado de HEAD usa `git show HEAD:ruta`, que no toca el disco.
