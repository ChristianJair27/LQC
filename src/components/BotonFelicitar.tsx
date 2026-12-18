import { memo, useCallback, useMemo, useRef } from 'react'
import type { CSSProperties, KeyboardEvent } from 'react'
import { Sparkles } from 'lucide-react'
import { useAplausos } from '../hooks/useAplausos'
import { CLAVE_APLAUSOS } from '../lib/atak'
import { INSCRIPCIONES_ABIERTAS } from '../lib/inscripciones'
import { acentoLegible, fondoConVelo, rellenoDeAcento } from '../lib/equipos'

/* BOTÓN DE FELICITACIONES AL CAMPEÓN (2026-12-17). Uno solo para la portada (`BloqueCampeon`)
   y /torneos (`LineaCampeon`), los dos en Campeon.tsx; aparece con la misma condición que
   ellos, o sea solo con campeón confirmado. El motor (lotes, reintentos, tope por segundo,
   que el número nunca baje) es `useAplausos`; esto es la cara.

   AISLADO: es un `memo` con su propio estado, y los clics no tocan el de quien lo usa. Las
   props (`equipo`, `acento`) cambian solo si cambia el campeón.

   PRIMARIO, CON EL COLOR DEL CAMPEÓN (rediseño del mismo día, a pedido del dueño: «que el
   botón de felicitaciones quede muy padre»). La misma pieza HUD que el botón de Twitch
   (BotonTwitch.tsx): caja de esquinas achaflanadas (`.hud-chaflan` + `.boton-hud`, index.css),
   RELLENO OPACO en degradado, hexágono del icono y barrido de luz en hover. El relleno sale
   del acento del equipo con `rellenoDeAcento` (lib/equipos.ts): el mismo matiz, oscurecido
   hasta que el texto BLANCO dé `CONTRASTE_RELLENO_CLARO` en la punta clara del degradado y
   `CONTRASTE_RELLENO_OSCURO` en la oscura. Nada fijo a un equipo: con 2 DOPE sale magenta,
   con un acento cian sale petróleo y con los azules curados, el azul de Twitch. Los acentos
   de la tabla son todos claros (están hechos para leerse SOBRE la tarjeta oscura), y sobre
   ellos el blanco no pasaba de 2,4:1: por eso se oscurecen y el texto es blanco, para TODOS.
   Las franjas del relleno van en negro: oscurecen, así que no le restan contraste al texto.
   El borde y las partículas, en el acento hecho legible (`acentoLegible`, como el hover del
   campeón): sobre la tarjeta oscura se leen.

   JERARQUÍA: es la acción de su tarjeta, no la de la portada. Mide como el botón de Twitch
   (en la portada va en una zona de 17,5 rem), no lleva sombra de marca ni halo, y nada se
   anima solo: el CTA principal del sitio sigue siendo el de Twitch o el de registro (ver
   BotonTwitch.tsx, «JERARQUÍA»). Por eso lee la MISMA bandera que el botón de Twitch
   (`INSCRIPCIONES_ABIERTAS`, lib/inscripciones.ts):
   · CERRADA (hoy): PRIMARIO, el relleno opaco del equipo. Twitch también es primario.
   · ABIERTA: SECUNDARIO, como Twitch en ese estado: relleno oscuro translúcido con un velo
     del color del equipo, y el color solo en el borde, el hexágono, el icono y la cifra (en
     el acento legible, que pasa 4,5:1 sobre la tarjeta). Con «Registrarme» como acción
     principal, el relleno del equipo quedaba más llamativo que el propio botón de Twitch.

   EL `<button>` CONTRA LA BASE DE index.css, que a todo botón le da degradado azul, radio,
   borde, `letter-spacing`, un salto de 2 px con sombra en hover y un `outline` en foco:
   `bg-none`, `rounded-none`, `border-0`, `tracking-normal`, `outline-hidden`, `shadow-none` y
   `.boton-aplausos:hover` (index.css) lo desarman. El PADDING va en `style`: hasta 768 px
   index.css lo pisa con una regla fuera de toda capa, que gana a cualquier utilidad. Los
   tamaños de texto, en `rem` dentro de spans (el `font-size: 0.9em` de esa regla no los toca).

   LA CIFRA, grande y SIN mover el layout (0 CLS). Va sola en su renglón, en una caja de alto
   fijo (`aplauso-cifra`, `h-[1em]` de su tamaño tope) y con el botón de ancho fijo. Para que
   el número de hoy se vea grande y «999,999,999» igual entre a 320 px, el tamaño se ajusta al
   ANCHO: el botón es contenedor (`@container`) y index.css da a `.aplauso-numero` el menor
   entre el tope y «ancho libre ÷ ancho del texto en em» (`--cifra-em`, que calcula
   `anchoEnEm` con anchos medidos de Orbitron 900, un poco por arriba). `--cifra-resta` es lo
   que ocupan el hexágono y el hueco. Solo achica cuando el número ya no entra al tope (hoy,
   desde el millón en un teléfono), y lo hace contra la esquina de arriba a la izquierda
   (`vertical-align: top`): el número no cambia de lugar. Desde `UMBRAL_COMPACTO`, notación
   compacta («1234.6 M»); el nombre accesible lleva el número completo. Formato `es-MX`.
   Orbitron NO tiene cifras tabulares: el ancho cambia con las cifras, pero el número va solo
   y alineado a la izquierda, así que no empuja nada.

   LOS ESTADOS DE LA CIFRA, todos en la misma caja (el alto no cambia entre ellos, medido):
   · total global en 0 → «Sé el primero» / «en felicitarlos»: una invitación, no un «0»
     (que además en Orbitron parecía «Ø»). Solo cuando el servidor DIJO 0.
   · cargando sin clics, o contador local sin clics → «—»: no hay número que mostrar, y en
     local no se sabe si alguien más felicitó, así que no se invita a ser el primero.
   · local con clics → el número y «tus felicitaciones».

   ACCESIBILIDAD: el nombre accesible EMPIEZA por el texto visible («Felicitar a …», WCAG
   2.5.3) y sigue con el total («Felicitar a 2 DOPE, 12,345 felicitaciones»; en 0, «…, sé el
   primero en felicitarlos»). Va en `aria-label`, armado con el MISMO texto del título: con
   el total en un `sr-only`, Chrome metía un espacio antes de la coma («2 DOPE , 12,345»),
   aunque el `sr-only` fuera dentro del span del título (es `position: absolute`, y el
   nombre calculado separa las cajas de bloque). La cifra y su leyenda van además
   `aria-hidden`. El contador NO es región viva: un anuncio por clic sería ruido. Partículas,
   `aria-hidden`.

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
   los clics, el efecto no. En hover (solo mouse) el borde se enciende en blanco, pasa el
   barrido de luz y el destello del icono gira y crece; al apretar, el botón se achica. Con
   movimiento reducido, index.css apaga partículas, latido, giro y achique. */

const UMBRAL_COMPACTO = 1_000_000_000
const ESPACIO_EFECTO_MS = 80

const FORMATO = new Intl.NumberFormat('es-MX')
const FORMATO_COMPACTO = new Intl.NumberFormat('es-MX', { notation: 'compact', maximumFractionDigits: 1 })

function numeroVisible(n: number): string {
  return n >= UMBRAL_COMPACTO ? FORMATO_COMPACTO.format(n) : FORMATO.format(n)
}

/* Ancho del texto de la cifra en `em` de Orbitron 900, un poco por arriba de lo medido en
   Chrome: cada dígito 0,83 («1», 0,39), coma y punto 0,25, espacio 0,28; letras y la raya,
   menos de 0,95. «999,999,999» mide 7,94 em y esto da 8,1. */
function anchoEnEm(texto: string): number {
  let em = 0
  for (const c of texto) em += /\d/.test(c) ? 0.84 : c === ',' || c === '.' ? 0.27 : c === ' ' ? 0.3 : 0.95
  return Math.max(em, 1)
}

/* La invitación del cero: «SÉ EL PRIMERO» en Orbitron 900 mide 8,96 em, más el `tracking`
   de 0,03 em por letra. Va al 62 % del tope de la cifra: es un titular, no un número. */
const INVITACION = 'Sé el primero'
const INVITACION_EM = 9.4
const INVITACION_TOPE = 0.62

/* El alfa de las franjas del hover del campeón (`ALFA_FRANJAS_ACENTO` de Campeon.tsx): el
   acento del borde y las partículas se hace legible contra el mismo fondo velado. */
const ALFA_VELO = 0.1
/* Contraste del texto BLANCO contra las dos puntas del relleno. La clara deja margen sobre
   4,5:1 para el antialias y las franjas; medido en píxeles, ver AGENTS.md. */
const CONTRASTE_RELLENO_CLARO = 5.5
const CONTRASTE_RELLENO_OSCURO = 9

/* La silueta del hexágono, la de `HEXAGONO` de Campeon.tsx y BotonTwitch.tsx. */
const HEXAGONO = '[clip-path:polygon(50%_0,93.3%_25%,93.3%_75%,50%_100%,6.7%_75%,6.7%_25%)]'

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

/* Las dos jerarquías (ver «JERARQUÍA» arriba). Clases ENTERAS: Tailwind solo genera las que
   encuentra escritas. Los colores que dependen del equipo van en `style`, más abajo. */
const PRIMARIO = !INSCRIPCIONES_ABIERTAS
const VARIANTE = PRIMARIO
  ? { anillo: 'bg-white', interior: '', leyenda: '' }
  : { anillo: '', interior: 'bg-gradient-to-br from-lqc-800 via-lqc-900 to-black', leyenda: 'text-gray-300' }

function BotonFelicitar({ equipo, acento }: { equipo: string; acento: string }) {
  const { estado, aplaudir } = useAplausos(CLAVE_APLAUSOS)
  const particulas = useRef<(HTMLSpanElement | null)[]>([])
  const numero = useRef<HTMLSpanElement | null>(null)
  /* El clic que saca del cero: el número todavía no existe (se ve la invitación), así que su
     latido queda pendiente y lo da el número al montarse (`refNumero`). */
  const latidoPendiente = useRef(false)
  const refNumero = useCallback((el: HTMLSpanElement | null) => {
    numero.current = el
    if (el && latidoPendiente.current) {
      latidoPendiente.current = false
      reiniciar(el, 'aplauso-pulso-a', 'aplauso-pulso-b')
    }
  }, [])
  const siguiente = useRef(0)
  const ultimoEfecto = useRef(-Infinity)

  /* Los colores dependen solo del acento: no se recalculan en cada clic. */
  const colores = useMemo(
    () => ({
      linea: acentoLegible(acento, fondoConVelo(acento, ALFA_VELO)),
      claro: rellenoDeAcento(acento, CONTRASTE_RELLENO_CLARO),
      oscuro: rellenoDeAcento(acento, CONTRASTE_RELLENO_OSCURO)
    }),
    [acento]
  )

  const efecto = () => {
    const ahora = performance.now()
    if (ahora - ultimoEfecto.current < ESPACIO_EFECTO_MS) return
    ultimoEfecto.current = ahora
    const i = siguiente.current
    siguiente.current = (i + 1) % PARTICULAS.length
    reiniciar(particulas.current[i], 'aplauso-a', 'aplauso-b')
    if (numero.current) reiniciar(numero.current, 'aplauso-pulso-a', 'aplauso-pulso-b')
    else latidoPendiente.current = true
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
  const local = estado.modo === 'local'
  const n = global ? estado.total : estado.propios
  /* Sin número que mostrar: cargando o en local, y sin clics propios todavía. */
  const sinDato = !global && n === 0
  const primero = global && n === 0
  /* Fuera del modo global, el número son los clics PROPIOS (también mientras carga): se dice
     «tus felicitaciones», como antes del rediseño. Cargando y sin clics, «felicitaciones». */
  const deTi = !global && (local || n > 0)
  const leyenda = primero ? 'en felicitarlos' : deTi ? 'tus felicitaciones' : n === 1 ? 'felicitación' : 'felicitaciones'
  const nombreTotal = primero
    ? ', sé el primero en felicitarlos'
    : deTi
      ? `, tus felicitaciones: ${FORMATO.format(n)}`
      : global
        ? `, ${FORMATO.format(n)} ${leyenda}`
        : ''
  const cifra = sinDato ? '—' : primero ? INVITACION : numeroVisible(n)
  const estiloCifra = {
    '--cifra-em': primero ? INVITACION_EM : anchoEnEm(cifra),
    '--cifra-tope': primero ? INVITACION_TOPE : 1
  } as CSSProperties

  return (
    <button
      type="button"
      onClick={contar}
      onKeyDown={alTeclear}
      onContextMenu={(e) => e.preventDefault()}
      aria-label={`Felicitar a ${equipo}${nombreTotal}`}
      className="boton-aplausos boton-hud boton-barrido hud-chaflan @container relative flex min-h-12 w-full items-center gap-3 rounded-none border-0 bg-transparent bg-none text-left font-sans font-normal tracking-normal text-white shadow-none outline-hidden [--cifra-resta:3.75rem] [-webkit-tap-highlight-color:transparent] focus-visible:ring-2 focus-visible:ring-lqc-accent focus-visible:ring-offset-2 focus-visible:ring-offset-black sm:gap-4 sm:[--cifra-resta:4.5rem]"
      style={{ padding: '0.875rem 1.25rem 0.875rem 1rem', '--aplauso-acento': colores.linea } as CSSProperties}
    >
      {/* Borde de 1 px en el acento legible, más tenue en el medio; en hover y foco de teclado
          se enciende en blanco (`hud-chaflan-luz`). */}
      <span
        className="hud-chaflan-borde"
        style={{ backgroundImage: `linear-gradient(135deg, ${colores.linea}, ${colores.linea}66 60%, ${colores.linea})` }}
        aria-hidden="true"
      >
        <span className="hud-chaflan-luz bg-white" />
      </span>
      {/* Relleno: franjas negras (las del decorado de póster, a 115°) sobre el degradado del
          equipo, de la punta oscura a la clara (primario, opaco), o sobre un velo de la punta
          oscura que se funde a negro (secundario, translúcido). Adentro, la franja del barrido. */}
      <span
        className="hud-chaflan-relleno"
        style={{
          backgroundImage: `repeating-linear-gradient(115deg, transparent 0px, transparent 12px, rgba(0, 0, 0, 0.16) 12px, rgba(0, 0, 0, 0.16) 14px), ${
            PRIMARIO
              ? `linear-gradient(120deg, ${colores.oscuro}, ${colores.claro})`
              : `linear-gradient(120deg, ${colores.oscuro}59, rgba(0, 0, 0, 0.5))`
          }`
        }}
        aria-hidden="true"
      >
        <span className="boton-barrido-luz" />
      </span>

      {/* Hexágono del icono, como el de BotonTwitch.tsx: anillo blanco y adentro la punta
          oscura del relleno (primario), o anillo e icono en el acento sobre el azul oscuro del
          emblema (secundario). Las partículas salen de su centro. */}
      <span className="relative h-12 w-12 shrink-0 sm:h-14 sm:w-14" aria-hidden="true">
        <span
          className={`absolute inset-0 ${VARIANTE.anillo} ${HEXAGONO}`}
          style={PRIMARIO ? undefined : { backgroundColor: colores.linea }}
        />
        <span
          className={`absolute inset-[2px] flex items-center justify-center ${VARIANTE.interior} ${HEXAGONO}`}
          style={PRIMARIO ? { backgroundColor: colores.oscuro } : undefined}
        >
          <Sparkles className="aplauso-icono h-6 w-6 sm:h-7 sm:w-7" style={{ color: PRIMARIO ? '#ffffff' : colores.linea }} />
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
        <span className="break-words text-base font-semibold leading-snug">Felicitar a {equipo}</span>
        <span
          style={PRIMARIO ? undefined : { color: colores.linea }}
          className="aplauso-cifra mt-1.5 block h-[1em] whitespace-nowrap font-heading text-[2rem] font-black leading-none [text-shadow:0_2px_0_rgba(0,0,0,0.25)] sm:text-[2.25rem]"
          aria-hidden="true"
        >
          {/* La invitación es OTRO elemento (otra `key`), centrado en la caja; el número, arriba.
              Si fueran el mismo, al pasar de 0 a 1 su caja se correría unos px: un salto de
              layout aunque el alto no cambie. Uno que aparece y otro que se va no lo es. */}
          {primero ? (
            <span key="invitacion" className="aplauso-numero aplauso-invitacion uppercase tracking-[0.03em]" style={estiloCifra}>
              {cifra}
            </span>
          ) : (
            <span key="numero" ref={refNumero} className="aplauso-numero" style={estiloCifra}>
              {cifra}
            </span>
          )}
        </span>
        <span
          className={`aplauso-leyenda mt-1.5 font-mono font-medium uppercase ${VARIANTE.leyenda}`}
          style={{ '--leyenda-car': leyenda.length } as CSSProperties}
          aria-hidden="true"
        >
          {leyenda}
        </span>
      </span>
    </button>
  )
}

export default memo(BotonFelicitar)
