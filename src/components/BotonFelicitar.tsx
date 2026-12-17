import { memo, useRef } from 'react'
import type { CSSProperties, KeyboardEvent } from 'react'
import { Sparkles } from 'lucide-react'
import { useAplausos } from '../hooks/useAplausos'
import { CLAVE_APLAUSOS } from '../lib/atak'
import { acentoLegible, fondoConVelo } from '../lib/equipos'

/* BOTÓN DE FELICITACIONES AL CAMPEÓN (2026-12-17). Uno solo para la portada (`BloqueCampeon`)
   y /torneos (`LineaCampeon`), los dos en Campeon.tsx; aparece con la misma condición que
   ellos, o sea solo con campeón confirmado. El motor (lotes, reintentos, tope por segundo,
   que el número nunca baje) es `useAplausos`; esto es la cara.

   AISLADO: es un `memo` con su propio estado, y los clics no tocan el de quien lo usa. Las
   props (`equipo`, `acento`) cambian solo si cambia el campeón.

   EN EL LENGUAJE HUD DEL SITIO: la caja de esquinas achaflanadas de `.hud-chaflan` y
   `.boton-hud` (index.css, «BOTÓN DE TWITCH»; la misma del botón de Clasificacion.tsx), con
   el hexágono del icono de BotonTwitch.tsx. Los colores salen del ACENTO DEL EQUIPO hecho
   legible (`acentoLegible`, contra el mismo fondo velado del hover del campeón): borde,
   hexágono, número y partículas. Nada fijo a un equipo.

   EL `<button>` CONTRA LA BASE DE index.css, que a todo botón le da degradado azul, radio,
   borde, `letter-spacing`, un salto de 2 px con sombra en hover y un `outline` en foco:
   `bg-none`, `rounded-none`, `border-0`, `tracking-normal`, `outline-hidden` y
   `.boton-aplausos:hover` (index.css) lo desarman. El PADDING va en `style`: hasta 768 px
   index.css lo pisa con una regla fuera de toda capa, que gana a cualquier utilidad.

   EL NÚMERO va en su propio renglón, solo: al crecer no empuja nada, así que no mueve el
   layout (0 CLS). El ancho del botón es fijo (`w-full`, `sm:w-80`) por lo mismo. Crece por
   escalones (`text-lg` → `text-xl` desde 360 px → `text-2xl` desde `sm`): a 320 px, en el
   panel de /torneos, la columna del texto mide 127 px, y «999,999,999» (lo más largo antes
   del compacto) en `text-2xl` la desbordaba y en `text-xl` la llenaba sin un píxel de margen
   (medido). Formato
   `es-MX` con separador de miles; desde `UMBRAL_COMPACTO` pasa a notación compacta
   («1234.6 M») y el nombre accesible lleva el número completo.

   ACCESIBILIDAD: el nombre accesible EMPIEZA por el texto visible («Felicitar a …», WCAG
   2.5.3) y sigue con el total en `sr-only`. El número visible y su leyenda van
   `aria-hidden`, para no leerse dos veces. El contador NO es región viva: un anuncio por clic
   sería ruido. Partículas, `aria-hidden`.

   CLICS: `onClick` cuenta cada clic y cada toque. El teclado activa el botón solo (Enter al
   bajar, Espacio al soltar); lo que agrega `onKeyDown` son las REPETICIONES de una tecla
   mantenida (`e.repeat`), con `preventDefault` para que Enter no las cuente dos veces.
   Sin menú contextual en la pulsación larga (`onContextMenu`); el resto de lo táctil
   (`touch-action`, sin selección ni callout) está en `.boton-aplausos`.

   ANIMACIÓN POR CLIC: un juego FIJO de `PARTICULAS.length` partículas que se reutilizan en
   rueda. Cada disparo le cambia a una la clase entre `aplauso-a` y `aplauso-b`, que corren
   el mismo recorrido con dos `@keyframes` de nombre distinto: cambiar el nombre reinicia la
   animación sin crear nodos ni forzar un reflow. Solo `transform` y `opacity`. El número late
   con el mismo truco. A lo sumo un disparo cada `ESPACIO_EFECTO_MS`: el conteo cuenta todos
   los clics, el efecto no. Con movimiento reducido, index.css apaga partículas y latido. */

const UMBRAL_COMPACTO = 1_000_000_000
const ESPACIO_EFECTO_MS = 80

const FORMATO = new Intl.NumberFormat('es-MX')
const FORMATO_COMPACTO = new Intl.NumberFormat('es-MX', { notation: 'compact', maximumFractionDigits: 1 })

function numeroVisible(n: number): string {
  return n >= UMBRAL_COMPACTO ? FORMATO_COMPACTO.format(n) : FORMATO.format(n)
}

/* El alfa de las franjas del hover del campeón (`ALFA_FRANJAS_ACENTO` de Campeon.tsx): el
   acento se hace legible contra el mismo fondo velado, el peor caso de la tarjeta. */
const ALFA_VELO = 0.1

/* Recorridos fijos: hacia dónde sube cada partícula (x, y) y cuánto gira. Abanico hacia
   arriba, alternando lados, para que una ráfaga no salga siempre por el mismo hueco. */
const PARTICULAS: { forma: 'rombo' | 'estrella' | 'destello'; x: number; y: number; giro: number }[] = [
  { forma: 'rombo', x: -22, y: -56, giro: 135 },
  { forma: 'estrella', x: 16, y: -52, giro: 90 },
  { forma: 'destello', x: -4, y: -60, giro: 45 },
  { forma: 'rombo', x: 26, y: -38, giro: 225 },
  { forma: 'estrella', x: -28, y: -34, giro: -90 },
  { forma: 'destello', x: 8, y: -44, giro: -45 },
  { forma: 'rombo', x: -10, y: -56, giro: 315 },
  { forma: 'estrella', x: 22, y: -58, giro: 180 }
]

/* Alterna entre dos clases: la que no tiene pasa a tener, la que tenía se va. */
function reiniciar(el: HTMLElement | null, a: string, b: string) {
  if (!el) return
  if (el.classList.contains(a)) el.classList.replace(a, b)
  else if (el.classList.contains(b)) el.classList.replace(b, a)
  else el.classList.add(a)
}

function BotonFelicitar({ equipo, acento }: { equipo: string; acento: string }) {
  const { estado, aplaudir } = useAplausos(CLAVE_APLAUSOS)
  const particulas = useRef<(HTMLSpanElement | null)[]>([])
  const numero = useRef<HTMLSpanElement | null>(null)
  const siguiente = useRef(0)
  const ultimoEfecto = useRef(-Infinity)

  const acentoTexto = acentoLegible(acento, fondoConVelo(acento, ALFA_VELO))

  const efecto = () => {
    const ahora = performance.now()
    if (ahora - ultimoEfecto.current < ESPACIO_EFECTO_MS) return
    ultimoEfecto.current = ahora
    const i = siguiente.current
    siguiente.current = (i + 1) % PARTICULAS.length
    reiniciar(particulas.current[i], 'aplauso-a', 'aplauso-b')
    reiniciar(numero.current, 'aplauso-pulso-a', 'aplauso-pulso-b')
  }

  const contar = () => {
    if (aplaudir()) efecto()
  }

  const alTeclear = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.repeat && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault()
      contar()
    }
  }

  const global = estado.modo === 'global'
  const sinDato = estado.modo === 'cargando' && estado.propios === 0
  const n = global ? estado.total : estado.propios
  const leyenda = global || sinDato ? (n === 1 ? 'felicitación' : 'felicitaciones') : 'tus felicitaciones'
  const nombreTotal = sinDato ? '' : global ? `, ${FORMATO.format(n)} ${leyenda}` : `, tus felicitaciones: ${FORMATO.format(n)}`

  return (
    <button
      type="button"
      onClick={contar}
      onKeyDown={alTeclear}
      onContextMenu={(e) => e.preventDefault()}
      className="boton-aplausos boton-hud hud-chaflan hud-chaflan-medio relative flex min-h-12 w-full items-center gap-3 sm:gap-4 rounded-none border-0 bg-transparent bg-none text-left font-sans font-normal tracking-normal text-white shadow-none outline-hidden [-webkit-tap-highlight-color:transparent] focus-visible:ring-2 focus-visible:ring-lqc-accent focus-visible:ring-offset-2 focus-visible:ring-offset-black sm:w-80"
      style={{ padding: '0.75rem 1rem', '--aplauso-acento': acentoTexto } as CSSProperties}
    >
      <span
        className="hud-chaflan-borde"
        style={{ backgroundImage: `linear-gradient(135deg, ${acentoTexto}, ${acentoTexto}55)` }}
        aria-hidden="true"
      >
        <span className="hud-chaflan-luz" style={{ backgroundColor: acentoTexto }} />
      </span>
      <span
        className="hud-chaflan-relleno bg-black/60"
        style={{ backgroundImage: `linear-gradient(115deg, ${acento}1f, transparent 65%)` }}
        aria-hidden="true"
      />

      {/* Hexágono del icono, como el de BotonTwitch.tsx, en el acento. Las partículas salen
          de su centro. */}
      <span className="relative h-11 w-11 shrink-0" aria-hidden="true">
        <span className="absolute inset-0 [clip-path:polygon(50%_0,93.3%_25%,93.3%_75%,50%_100%,6.7%_75%,6.7%_25%)]" style={{ backgroundColor: acentoTexto }} />
        <span className="absolute inset-[2px] flex items-center justify-center bg-gradient-to-br from-lqc-800 via-lqc-900 to-black [clip-path:polygon(50%_0,93.3%_25%,93.3%_75%,50%_100%,6.7%_75%,6.7%_25%)]">
          <Sparkles className="h-5 w-5" style={{ color: acentoTexto }} />
        </span>
        <span className="pointer-events-none absolute left-1/2 top-1/2">
          {PARTICULAS.map((p, i) => (
            <span
              key={i}
              ref={(el) => {
                particulas.current[i] = el
              }}
              className={`aplauso-particula aplauso-${p.forma}`}
              style={{ '--aplauso-x': `${p.x}px`, '--aplauso-y': `${p.y}px`, '--aplauso-giro': `${p.giro}deg` } as CSSProperties}
            />
          ))}
        </span>
      </span>

      <span className="relative flex min-w-0 flex-1 flex-col">
        <span className="break-words text-sm font-semibold leading-snug">Felicitar a {equipo}</span>
        <span
          ref={numero}
          className="aplauso-numero mt-1 font-heading text-lg font-black leading-none tabular-nums min-[360px]:text-xl sm:text-2xl"
          style={{ color: acentoTexto }}
          aria-hidden="true"
        >
          {sinDato ? '—' : numeroVisible(n)}
        </span>
        <span className="mt-1 font-mono text-[11px] uppercase tracking-[0.2em] text-gray-400" aria-hidden="true">
          {leyenda}
        </span>
        {nombreTotal && <span className="sr-only">{nombreTotal}</span>}
      </span>
    </button>
  )
}

export default memo(BotonFelicitar)
