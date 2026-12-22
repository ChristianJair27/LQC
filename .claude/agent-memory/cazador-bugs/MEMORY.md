# Memoria — cazador-bugs (LQC)

## Zonas frágiles
- [Build verde ≠ CSS válido](build-warnings-no-fallan.md) — errores de `@theme` salen como WARNING de esbuild; hay que grepear la salida.
- [Namespaces lqc en @theme](theme-lqc-namespaces.md) — `--color-lqc-*` y `--shadow-lqc*` comparten prefijo; colisión latente al agregar tokens.
- [RLS de `inscripciones`](supabase-inscripciones-rls.md) — INSERT anónimo sin SELECT: un `.select()` encadenado rompe el envío del registro.
- [Nunca lanzar al evaluar un módulo](degradar-en-runtime-avisar-en-build.md) — degradar en runtime, avisar en `vite.config.ts`; ya hay ErrorBoundary pero el contrato sigue.
- [setState síncrono en useEffect](eslint-set-state-in-effect.md) — es ERROR de ESLint (no del build); resolver con inicializador perezoso de useState.
- [Botón anidado en tarjeta colapsable](boton-anidado-tarjeta-colapsable.md) — el encabezado de TarjetaEquipo ES un `<button>`; anidar otro es HTML inválido que ni build ni ESLint cazan.
- [QR del pie solo con abiertas](pie-qr-solo-con-abiertas.md) — resuelto 2026-12-20 con dos grillas según la bandera; márgenes de 4 y 6 px, medir con true.
- [MSYS convierte rutas](msys-convierte-rutas.md) — `node x.mjs /torneos` en Git Bash navega a C:/Program Files/Git/torneos: falso negativo.
- [Fuentes externas en el arnés](fuentes-externas-cambian-medidas.md) — abortar Google Fonts cambia anchos de texto: medidas falsas de líneas y desbordes.
- [Ruido de raster en capturas](ruido-de-raster-en-capturas.md) — 1-2 px de 1 nivel entre pasadas del mismo build; hacer dos pasadas del después.
- [Medir CLS en LQC](medir-cls-en-lqc.md) — la recarga no restaura el scroll (emular), ruido de fuentes/hero, cuándo cuenta la corrección de scroll.
- [Política de Reserva: fundir](reserva-politica-fundir.md) — Oscar eligió 'fundir' el 2026-12-22; altos ligados a los datos del split; el salto de Transmisión es ajeno.
