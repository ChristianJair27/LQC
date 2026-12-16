import { ChevronRight, Twitch } from 'lucide-react'
import { INSCRIPCIONES_ABIERTAS } from '../../lib/inscripciones'
import { TWITCH_TEXTO } from '../../lib/enlaces'
import type { EstadoStream } from './VisorTransmision'

/* Silueta hexagonal del icono: el MISMO polígono que `HEXAGONO` de Campeon.tsx (el emblema del
   campeón), copiado porque acá lo llevan tres capas —el anillo en vivo, el borde y el relleno—
   y no vale exportarlo para esto. Si uno cambia, que cambie el otro: es la misma pieza del
   lenguaje del sitio. */
const HEXAGONO = '[clip-path:polygon(50%_0,93.3%_25%,93.3%_75%,50%_100%,6.7%_75%,6.7%_25%)]'

/* Las dos jerarquías, en clases ENTERAS (Tailwind solo genera las que encuentra escritas).
   · PRIMARIO (convocatoria cerrada): relleno azul fuerte opaco y la sombra de marca. El
     relleno va de `lqc-700` a `lqc-600` y NO llega a `lqc-500`: sobre #0066ff el blanco da
     4,8:1 y el blanco azulado del subtítulo (`lqc-50`) se queda en 4,2:1, por debajo del
     mínimo; contra `lqc-600`, que es el peor punto del degradado, dan 6,8:1 y 5,9:1.
   · SECUNDARIO (convocatoria abierta): relleno negro translúcido y solo el borde de color,
     como `CLASE_CTA_SECUNDARIO`. El subtítulo va en cian, que sobre negro pasa de sobra.
   `text-white` / `text-gray-100` explícitos: la base `a { color: #66a3ff }` de index.css
   pisaría el texto (y su `a:hover` lo pasaría a cian). */
const VARIANTE = INSCRIPCIONES_ABIERTAS
  ? {
      enlace: 'text-gray-100',
      relleno: 'bg-black/40',
      subtitulo: 'text-lqc-accent'
    }
  : {
      enlace: 'text-white shadow-lqc',
      relleno: 'bg-gradient-to-r from-lqc-700 to-lqc-600',
      subtitulo: 'text-lqc-50'
    }

/* BOTÓN «IR AL CANAL» de «Transmisión en Vivo» (en su archivo desde el 2026-12-15; diseño
   propio, en el lenguaje HUD del sitio, desde el mismo día).

   CAPAS, de atrás hacia adelante (las reglas viven en index.css, bloque «BOTÓN DE TWITCH»):
   1. El <a> NO lleva `clip-path`: es el que recibe el foco y su anillo (`ring`, un
      `box-shadow`) es rectangular alrededor del chaflán. Un `clip-path` en el <a> recortaría
      el anillo y la sombra: el foco de teclado desaparecería.
   2. `.boton-twitch-borde`: el borde de 1 px, un anillo recortado con `clip-path` en
      `evenodd` (el chaflán de afuera menos el de adentro), con el degradado cian → azul.
      Por eso el relleno puede ser translúcido en el secundario: debajo no hay un bloque de
      color que se trasluzca, solo la página.
   3. `.boton-twitch-relleno`: el fondo, a 1 px hacia adentro con el chaflán interior. Adentro
      vive la franja del barrido (`.boton-barrido-luz`), recortada por el mismo chaflán.
   4. El contenido (hexágono, textos, flecha), sin recorte.

   JERARQUÍA según la convocatoria, la misma bandera que gobierna los otros CTA de Home:
   · ABIERTA: secundario. La acción principal de la portada es «Registrarme» y este botón no
     puede competirle (era primario y la acción más destacada del sitio mandaba a Twitch).
   · CERRADA: primario, a pedido del dueño. Ojo: con la convocatoria cerrada «Crear mi carta»
     también es primario (más abajo en Home), así que la portada tiene DOS primarios, cada uno
     en su sección.

   TEXTO según el estado del canal: «Ver en vivo ahora», con un anillo hexagonal que late
   detrás del icono (solo `transform` y `opacity`), cuando `twitch-status` dijo `online`; «Ir
   al canal de Twitch» y sin anillo en 'offline' y 'cargando' —ante la duda no se promete un
   en vivo—. El `aria-label` cambia con el texto: tiene que CONTENER el título visible, y
   empezar por él (WCAG 2.5.3), o quien maneja el sitio por voz diría «Ver en vivo ahora» y no
   encontraría el botón. Debajo va la dirección del canal en mono (TWITCH_TEXTO,
   src/lib/enlaces.ts), que es un dato de apoyo y no entra en el nombre accesible.

   MOVIMIENTO (index.css): el barrido de luz y la flecha que se corre 4 px, en hover solo con
   mouse y en foco de teclado; el borde que se enciende en cian, igual; y un `scale(0.98)` al
   apretar, que también responde al toque en un teléfono. Con movimiento reducido el anillo
   en vivo queda invisible (su reposo); el texto «Ver en vivo ahora» ya dice lo mismo.

   TAMAÑO: entra en la columna de 280 px de un viewport de 320 sin desbordar. El título va en
   `text-base` hasta `sm` y en `text-lg` desde ahí; si igual no entrara, parte en dos
   renglones y el botón crece (`min-h-16`, nunca alto fijo). */
export default function BotonTwitch({ estado, canal }: { estado: EstadoStream; canal: string }) {
  const enVivo = estado === 'online'

  return (
    <a
      href={`https://www.twitch.tv/${canal}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={
        enVivo
          ? 'Ver en vivo ahora en el canal de Twitch de LQC (abre en pestaña nueva)'
          : 'Ir al canal de Twitch de LQC (abre en pestaña nueva)'
      }
      className={`boton-twitch boton-barrido relative flex [-webkit-tap-highlight-color:transparent] min-h-16 w-full items-center gap-3 px-4 py-3 after:hidden focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-lqc-accent focus-visible:ring-offset-2 focus-visible:ring-offset-black ${VARIANTE.enlace}`}
    >
      <span className="boton-twitch-borde bg-gradient-to-br from-lqc-accent to-lqc-500" aria-hidden="true">
        {/* El borde encendido: cian liso que aparece con opacidad en hover y foco. */}
        <span className="boton-twitch-borde-luz bg-lqc-accent" />
      </span>
      <span className={`boton-twitch-relleno ${VARIANTE.relleno}`} aria-hidden="true">
        <span className="boton-barrido-luz" />
      </span>

      {/* Hexágono del icono, con el borde cian por dos capas como el emblema de Campeon.tsx:
          una de color entera y otra adentro, 2 px más chica, con el relleno oscuro. */}
      <span className="relative h-11 w-11 shrink-0" aria-hidden="true">
        {enVivo && <span className={`boton-twitch-anillo absolute inset-0 bg-lqc-accent ${HEXAGONO}`} />}
        <span className={`absolute inset-0 bg-lqc-accent ${HEXAGONO}`} />
        <span
          className={`absolute inset-[2px] flex items-center justify-center bg-gradient-to-br from-lqc-700 via-lqc-900 to-black ${HEXAGONO}`}
        >
          <Twitch className="h-5 w-5 text-lqc-accent" />
        </span>
      </span>

      <span className="relative flex min-w-0 flex-1 flex-col">
        <span className="text-base font-semibold leading-snug sm:text-lg">
          {enVivo ? 'Ver en vivo ahora' : 'Ir al canal de Twitch'}
        </span>
        <span className={`mt-0.5 font-mono text-xs tracking-wide ${VARIANTE.subtitulo}`}>{TWITCH_TEXTO}</span>
      </span>

      <ChevronRight className="boton-twitch-flecha relative h-5 w-5 shrink-0" aria-hidden="true" />
    </a>
  )
}
