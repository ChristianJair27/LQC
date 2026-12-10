/* Las dos clases de los CTA del sitio con forma de botón, con el canon de AGENTS.md («Canon del
   CTA primario»). Antes estaban copiadas en Home.tsx y Torneos.tsx con un aviso de «si se
   retoca una hay que mirar la otra»; desde el 2026-12-10 viven acá y las usan Home, Torneos,
   Acerca y la 404 (App.tsx).

   Lo que un <a>/<Link> necesita y un <button> no:
   - `text-white` (o `text-gray-200`) explícito, porque la regla base `a { color: #66a3ff }` de
     index.css le pisaría el texto y el contraste sobre azul se caería;
   - el anillo de foco, que index.css solo le da a <button>;
   - `after:hidden`, que mata la barra de gradiente de `a::after` —pensada para enlaces de
     texto— que en un botón queda colgando.
   `outline-hidden` y no `outline-none`: en Tailwind 4 este último compila a `outline-style:
   none` a secas, y como el anillo es un `box-shadow` que el modo de alto contraste forzado de
   Windows no pinta, el foco desaparecería del todo ahí. `outline-hidden` deja un outline
   transparente que ese modo sí convierte en visible. */
export const CLASE_CTA_PRIMARIO =
  'after:hidden inline-flex items-center justify-center gap-3 px-8 py-4 rounded-xl ' +
  'bg-gradient-to-r from-lqc-700 to-lqc-500 hover:from-lqc-600 hover:to-lqc-400 ' +
  'font-medium text-white transition-all duration-300 shadow-lg shadow-blue-900/30 ' +
  'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-lqc-accent/60 ' +
  'focus-visible:ring-offset-2 focus-visible:ring-offset-black'

/* Secundario. `bg-none` en un <a> no hace nada —el gradiente que AGENTS.md manda desactivar en
   los secundarios vive en `button { background: var(--gradient-primary) }` de index.css, y a
   un <a> la base solo le toca `color` y el `::after`—, pero va puesto porque la constante es
   compartida y salva el día que alguien se la pegue a un <button>, que es el caso que el
   documento describe. Lo que sí hace falta en un <a> es `text-gray-200`. */
export const CLASE_CTA_SECUNDARIO =
  'after:hidden inline-flex items-center justify-center gap-3 px-8 py-4 rounded-xl ' +
  'bg-none bg-black/40 border border-blue-800/40 text-gray-200 ' +
  'hover:bg-blue-950/40 hover:border-blue-600/60 hover:text-white ' +
  'font-medium transition-all duration-300 ' +
  'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-lqc-accent/60 ' +
  'focus-visible:ring-offset-2 focus-visible:ring-offset-black'
