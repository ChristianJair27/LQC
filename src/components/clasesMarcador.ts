/* ESTILO «MARCADOR» (2026-12-28): las clases que comparten Acerca y Contacto y, al final, el campo de búsqueda. La idea es
   que la jerarquía se note a primera vista: frase grande en Orbitron 800 con las palabras clave en
   cian, texto de apoyo casi blanco y rótulos en mono cian; sin tarjetas alrededor. El título de
   sección es `.titulo-marcador` (index.css) y las piezas con JSX, Marcador.tsx.
   Tamaños en PX: la raíz baja a 14 px bajo 768 y en rem el texto quedaría por debajo de los 12 px.
   `tracking-normal`: la base de h1–h6 trae −0,025em, que apelmaza a Orbitron. */

/* La primera parte de un texto, en grande. Las palabras clave van con <Resalte> (HeroPagina.tsx). */
export const MARCADOR_FRASE =
  'font-heading text-[22px] font-extrabold leading-[1.32] tracking-normal text-white md:text-[28px]'

/* El texto que la sigue. */
export const MARCADOR_TEXTO = 'text-[16px] leading-[1.6] text-lqc-50 md:text-[18px]'

/* Subtítulo (<h3>) con el rombo de la marca. */
export const MARCADOR_SUBTITULO =
  'flex items-center gap-[10px] font-heading text-[18px] font-extrabold uppercase leading-[1.2] tracking-[0.04em] text-white ' +
  "before:size-[9px] before:shrink-0 before:rotate-45 before:bg-lqc-accent before:shadow-[0_0_12px_#00d4ff] before:content-[''] md:text-[22px]"

/* Rótulo chico en mono («Ubicación», «Subcampeón»). */
export const MARCADOR_ROTULO =
  'font-mono text-[12px] font-medium uppercase leading-[1.3] tracking-[0.12em] text-[#8be9ff] md:text-[13px]'

/* Nombre de una fila con icono (un valor, «Online», «Presencial») y su texto. */
export const MARCADOR_FILA_TITULO =
  'font-heading text-[18px] font-extrabold leading-[1.2] tracking-normal text-white md:text-[20px]'
export const MARCADOR_FILA_TEXTO = 'mt-[5px] text-[15px] leading-normal text-lqc-50 md:text-[16px]'

/* Campo de BÚSQUEDA (el campeón en Carta, el equipo en Registro): más alto y más claro que un campo
   normal, con el icono en un bloque azul de canto diagonal. El borde y el `pr-*` los pone cada uno.
   Sin `backdrop-blur`, que crearía un contexto de apilamiento y taparía el bloque. */
export const MARCADOR_BUSCADOR =
  'h-[58px] w-full rounded-xl border-2 bg-[#04204a] pl-[68px] text-[16px] font-semibold text-white ' +
  'placeholder:font-medium placeholder:text-lqc-100 transition-colors focus:outline-none focus:ring-4'
export const MARCADOR_BUSCADOR_OK = 'border-lqc-500 focus:border-lqc-accent focus:ring-lqc-accent/25'
export const MARCADOR_BUSCADOR_ICONO =
  'pointer-events-none absolute inset-y-[2px] left-[2px] grid w-[56px] place-items-center rounded-l-[10px] pr-[8px] ' +
  'text-white [clip-path:polygon(0_0,100%_0,calc(100%_-_12px)_100%,0_100%)]'
