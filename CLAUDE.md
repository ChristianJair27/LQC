# CLAUDE.md

El contexto completo del proyecto vive en **[AGENTS.md](./AGENTS.md)** — leélo
primero. Es la fuente canónica: qué es el sitio, stack, estructura, sistema de
diseño y reglas de trabajo. Este archivo solo agrega lo específico de Claude Code.

## Lo esencial

- Sitio estático de la **League Querétaro Championship (LQC)**, liga de esports de
  **Revolution505** en Querétaro. React 19 + TypeScript + Vite + Tailwind 4, sin
  backend propio: todo el contenido **público** vive en los componentes. Lo que sí
  toca Supabase es `/registro` —cada jugador se registra solo, con las RPC
  `buscar_equipos` (sugerencias de equipo) y `registrar_jugador` (el envío)— y el
  panel de `/admin`, detrás de login. **El detalle del modelo está en AGENTS.md y
  cambió dos veces: leelo antes de tocar el registro.** Ojo: `inscripciones`, la
  tabla del modelo original, ya no la usa nadie.
- **⚠ Las inscripciones están CERRADAS desde el 2026-08-25** (arrancó el pareo
  suizo). El formulario de `/registro` **existe y está entero**, pero no se
  renderiza: lo apaga la bandera `INSCRIPCIONES_ABIERTAS` de
  `src/lib/inscripciones.ts`, hoy en `false`. En su lugar la página muestra un
  aviso de cierre, y conserva visibles las tarjetas de Reglamento y Aviso de
  Privacidad. El pago con la CLABE se oculta con ella (2026-12-30). La misma bandera gobierna los CTA de Home, Torneos y el pie.
  **No "arregles" el formulario porque no lo veas: no está roto, está apagado.**
  **Reabrir pide DOS cosas, y la de la base es la que manda:**
  1. `public.configuracion.inscripciones_abiertas` en `true`: es lo que hace que
     la base acepte registros. Sin esto no entra nadie, aunque el formulario se
     vea. Es un UPDATE, sin deploy; para meter a alguien tú, alcanza con esto.
  2. `INSCRIPCIONES_ABIERTAS` en `true`: solo hace visible el formulario, y pide
     build y deploy (los títulos y descripciones para Google salen de
     `src/lib/seo.ts`, que lee esta misma bandera). Solo hace falta si quieres que un capitán se registre solo.
  El detalle y el SQL están en AGENTS.md, subsección
  [«Candado de inscripciones (2026-09-18)»](./AGENTS.md#candado-de-inscripciones-2026-09-18);
  los consumidores del flag y cómo está implementado, en la sección
  [«Inscripciones CERRADAS desde el 2026-08-25»](./AGENTS.md#inscripciones-cerradas-desde-el-2026-08-25--inscripciones_abiertas).
- **Regla de color: paleta azul/negro (`#0066ff` / acento `#00d4ff` / fondo `#0a0a0f`)
  y nada de `purple-*`.**
- **`npm run build` (`tsc -b && vite build`) debe pasar antes de commitear.** Que
  pase no garantiza que el formulario funcione: sin `VITE_SUPABASE_URL` ni
  `VITE_SUPABASE_ANON_KEY` (ver `.env.example`) el build sale verde igual y
  `/registro` no guarda nada. El aviso `[LQC]` del build es la única señal.

## Subagentes

En `.claude/agents/`: `cazador-bugs` (depuración), `ui-diseno` (UI/estilo),
`contenido` (copy), `revisor` (review de solo lectura). Los tres primeros llevan
`memory: project`; `revisor` no escribe archivos por diseño.

Delegá según la tarea: bug o error de build → **cazador-bugs**; estilo, layout o
responsive → **ui-diseno**; textos → **contenido**; antes de commitear o tras un
cambio grande → **revisor**.

## Convenciones al trabajar acá

- Textos de la UI **siempre en español**, con acentos correctos.
- Al agregar o renombrar una página: actualizar la `<Route>` en `src/App.tsx`
  **y** `navItems` en `src/components/layout/Header.tsx`.
- No inventar datos de torneos, fechas, resultados ni patrocinadores. Si falta
  información, preguntá.
- Fix mínimo y verificado; nada de refactors oportunistas.
