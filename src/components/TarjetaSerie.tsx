import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, Info, Trophy } from 'lucide-react'
import type { PartidaBracket } from '../lib/atak'
import { equipoQueDescansa, estadoSerie, TEXTO_ADMINISTRATIVO } from '../lib/bracket'
import { datosDeEquipo } from '../lib/equipos'
import LogoEquipo from './LogoEquipo'

/* Una serie del bracket, con los CUATRO estados de `estadoSerie` (lib/bracket.ts). La usan
   <BracketPlayoffs> y <HistorialSeries>; es SOLO presentación.

   Sin chip de estado, a diferencia de las tarjetas de Emparejamientos: acá hay hasta 100
   tarjetas en pantalla y el estado ya se lee en el contenido —marcador con palomita,
   marcador con ⓘ, «Por jugar» o la línea del BYE—. Un chip por tarjeta sería ruido. */

/* El ⓘ del resultado administrativo. `role="img"` + `aria-label` para que el lector de
   pantalla lea la frase entera; `title` para el tooltip con mouse. En táctil `title` no
   aparece, y por eso cada sección que pinta alguno lleva además <LeyendaAdministrativo>
   con la misma frase a la vista. */
function IconoAdministrativo() {
  return (
    <span
      role="img"
      aria-label={TEXTO_ADMINISTRATIVO}
      title={TEXTO_ADMINISTRATIVO}
      className="inline-flex shrink-0 self-center text-gray-400"
    >
      <Info className="h-3.5 w-3.5" aria-hidden="true" />
    </span>
  )
}

/* La frase del ⓘ, visible. Va UNA vez por sección y solo si la sección pinta algún
   resultado administrativo: sin ninguno sería una nota sobre algo que no está. */
export function LeyendaAdministrativo() {
  return (
    <p className="flex items-center gap-2 text-sm text-gray-400">
      <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
      {TEXTO_ADMINISTRATIVO}.
    </p>
  )
}

/* Fila de equipo. Mismo criterio que la de Emparejamientos: `min-w-0` + `break-words`
   porque los nombres no tienen tope de largo, y el marcador con `!== null` porque un 0 es
   un marcador válido. `ganador` solo se pasa cuando hay resultado: en una pendiente nadie
   va resaltado.
   Desde el 2026-12-06 cada equipo es una FRANJA, como en un cuadro de esports: la del
   ganador lleva filo cian a la izquierda y fondo apenas encendido, y el marcador va en una
   caja (en Inter: ver abajo). `campeon` es el ganador de la FINAL: en lugar de la palomita lleva el
   trofeo (el lector de pantalla sigue oyendo «(ganó)»; la final es la tarjeta destacada y su
   columna ya dice «Final»).
   Desde el 2026-12-16 el campeón va además en el color de SU equipo (`acento`, de
   `datosDeEquipo`): el filo y el trofeo, no el texto —el nombre sigue blanco—. Son gráficos,
   y el acento ya da ≥ 4,5:1 contra el fondo de referencia del sitio (`FONDO_ACENTO`, más claro
   que esta franja). El fondo de la franja y la caja del marcador siguen en cian a propósito:
   un velo rosa sobre el azul tira a morado. Y lleva la franja de luz de una sola vez
   (`final-barrido`, index.css), que la enciende <MarcoFinal> al entrar en pantalla; por ella la
   franja del campeón recorta (`overflow-hidden`).
   El logo (`LogoEquipo`, 20 px, decorativo) va antes del nombre, con `-my-0.5`: en una fila
   sin marcador («Por jugar») el alto lo pone el renglón, y en móvil (root de 14 px) el
   renglón mide menos de 20 px. Una fila nunca es del BYE: esa partida se pinta como
   «descansa», abajo, con el logo del equipo que descansa y ninguno para el BYE. */
function FilaEquipo({
  nombre,
  marcador,
  ganador,
  administrativo,
  campeon,
  acento
}: {
  nombre: string
  marcador: number | null
  ganador: boolean
  administrativo: boolean
  campeon: boolean
  /* Solo con `campeon`: el acento del equipo campeón. */
  acento?: string
}) {
  const acentoCampeon = campeon ? acento : undefined
  return (
    <div
      className={`flex items-center justify-between gap-3 px-3.5 py-2.5 ${
        ganador
          ? acentoCampeon
            ? 'relative overflow-hidden bg-lqc-accent/[0.07]'
            : 'bg-lqc-accent/[0.07] shadow-[inset_3px_0_0_0_#00d4ff]'
          : ''
      }`}
      style={acentoCampeon ? { boxShadow: `inset 3px 0 0 0 ${acentoCampeon}` } : undefined}
    >
      {acentoCampeon && (
        <span
          aria-hidden="true"
          className="final-barrido pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/[0.13] to-transparent"
        />
      )}
      <span
        className={`flex min-w-0 items-center gap-2 ${
          ganador ? 'font-medium text-white' : 'text-gray-300'
        }`}
      >
        <LogoEquipo nombre={nombre} size={20} className="-my-0.5" />
        <span className="min-w-0 break-words">{nombre}</span>
        {ganador && (
          <>
            <span className="sr-only">(ganó)</span>
            {campeon ? (
              <Trophy
                className="h-4 w-4 shrink-0 text-lqc-accent"
                style={acentoCampeon ? { color: acentoCampeon } : undefined}
                aria-hidden="true"
              />
            ) : (
              <Check className="h-4 w-4 shrink-0 text-lqc-accent" aria-hidden="true" />
            )}
          </>
        )}
      </span>
      {marcador !== null && (
        <span className="flex shrink-0 items-center gap-1.5">
          {/* El ⓘ va junto al marcador del GANADOR y no en los dos: describe la serie, no
              a cada equipo, y repetido se leería dos veces. */}
          {administrativo && ganador && <IconoAdministrativo />}
          {/* Inter y no Orbitron: el 0 de Orbitron lleva barra y en chico se lee «Ø», como
              si no hubiera marcador. */}
          <span
            className={`min-w-7 rounded-md px-1.5 py-0.5 text-center font-sans text-sm font-bold tabular-nums ${
              ganador ? 'bg-lqc-accent/15 text-white' : 'bg-white/5 text-gray-400'
            }`}
          >
            {marcador}
          </span>
        </span>
      )}
    </div>
  )
}

/* EL MARCO DE LA FINAL (2026-12-16): la tarjeta destacada como pieza de HUD, el punto de
   llegada del cuadro. El dueño pidió «algo más padre que solo una luz atrás». Tres cosas:
     · chaflán del sitio (`.hud-chaflan`, index.css «BOTÓN DE TWITCH») en lugar de las esquinas
       redondas de las demás tarjetas: arriba a la izquierda y abajo a la derecha;
     · un borde de energía: el anillo del chaflán en cian a media luz (35 %; el borde de antes
       iba al 60 %),
       y encima un cometa que lo recorre cada 8 s (`final-giro`: un cónico que gira, recortado
       por el anillo; el patrón de `credito-giro` del pie y del emblema del campeón);
     · dos marcos de esquina de HUD por FUERA, en las dos esquinas sin chaflán (los pinta
       `TarjetaSerie`, al lado del marco: el anillo y la caja de contenido recortan).
   Más la franja de luz de una sola vez sobre el campeón: este componente observa la tarjeta
   SOLO cuando ya hay campeón (`conCampeon`) y, la primera vez que se ve al 60 %, pone
   `data-final-visto` y suelta el observador. Si observara desde la final pendiente, una
   final vista y abandonada (en móvil la sección es muy alta y sigue sin pausa) encendería la
   franja cuando el sondeo trae al ganador, sin nadie mirando. Sin IntersectionObserver no hay
   franja, que es su reposo: nunca queda nada a medias.
   El contenido va en una caja EN FLUJO con `m-px` y el recorte del relleno
   (`.hud-chaflan-recorte`): ocupa lo que ocupaba el borde de 1 px de antes, así que la tarjeta
   mide lo mismo, y recorta el fondo y el filo de la franja del ganador, que si no asomarían
   por las esquinas cortadas. Sin el `backdrop-blur` de las demás tarjetas, por precaución: el
   cometa gira pegado a la caja y no hace falta arriesgar que el desenfoque del fondo se
   recalcule en cada cuadro. Con un relleno del 70 al 100 % de opacidad no se nota la falta.
   Todo lo que no es contenido, `aria-hidden`. */
function MarcoFinal({ children, conCampeon }: { children: ReactNode; conCampeon: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const [vista, setVista] = useState(false)

  useEffect(() => {
    const elemento = ref.current
    if (!conCampeon || vista || !elemento || typeof IntersectionObserver !== 'function') return

    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (entrada?.isIntersecting) {
          setVista(true)
          observador.disconnect()
        }
      },
      { threshold: 0.6 }
    )
    observador.observe(elemento)
    return () => observador.disconnect()
  }, [conCampeon, vista])

  return (
    <div
      ref={ref}
      data-final-visto={vista ? '' : undefined}
      className="hud-chaflan hud-chaflan-medio relative shadow-lqc-lg"
    >
      <div aria-hidden="true" className="hud-chaflan-borde overflow-hidden bg-lqc-accent/35">
        <div className="final-giro absolute left-1/2 top-1/2 aspect-square w-[150%] -translate-x-1/2 -translate-y-1/2 bg-[conic-gradient(from_0deg,transparent_0deg,transparent_190deg,rgba(0,212,255,0.6)_270deg,#00d4ff_320deg,#ffffff_352deg,transparent_360deg)]" />
      </div>
      <div className="hud-chaflan-recorte relative m-px bg-gradient-to-br from-lqc-800/70 via-lqc-900/80 to-black">
        <div
          className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-lqc-accent to-transparent"
          aria-hidden="true"
        />
        {children}
      </div>
    </div>
  )
}

/* Las dos esquinas de HUD de la final, 6 px por fuera de las esquinas SIN chaflán (arriba a la
   derecha y abajo a la izquierda). El hueco que pisan ya existe: el `mb-3` del encabezado de
   la columna arriba y el relleno del panel a los lados; no mueven nada.
   La de abajo, solo desde `md`: en teléfono la final es lo último de la pila y su esquina de
   abajo a la izquierda cae a 4 px de la esquina de HUD del propio panel (DecoradoPoster); las
   dos juntas se leían como una «L» doble. Ahí la del panel hace de pareja de la de arriba. */
const ESQUINA_FINAL = 'pointer-events-none absolute h-3 w-3 border-lqc-accent/80'

export default function TarjetaSerie({
  partida,
  enPlayoffs,
  destacada = false
}: {
  partida: PartidaBracket
  /* Cambia la lectura del BYE: en el suizo descansar SUMA una victoria y 3 puntos
     (verificado el 2026-09-15 contra la clasificación); en los playoffs es el pase directo
     de los mejores sembrados a la ronda siguiente. */
  enPlayoffs: boolean
  /* La final: el marco de HUD de <MarcoFinal> (chaflán, borde de energía y esquinas), filo
     encendido y el trofeo del ganador en el color de su equipo, para que el ojo llegue ahí
     primero. */
  destacada?: boolean
}) {
  const estado = estadoSerie(partida)
  const hayResultado = estado === 'jugada' || estado === 'administrativo'
  /* El color del campeón: solo en la destacada y con resultado. Un equipo sin entrada en la
     tabla de equipos devuelve el cian de la casa, y la franja se ve como antes. */
  const acentoCampeon =
    destacada && hayResultado && partida.winner ? datosDeEquipo(partida.winner).acento : undefined

  const contenido =
    estado === 'descansa' ? (
      <div className="space-y-1 px-3.5 py-3">
        <div className="flex items-center gap-2 text-gray-100">
          <LogoEquipo nombre={equipoQueDescansa(partida)} size={20} className="-my-0.5" />
          <span className="min-w-0 break-words">{equipoQueDescansa(partida)}</span>
        </div>
        <div className="font-mono text-[11px] uppercase tracking-[0.15em] text-gray-400">
          {enPlayoffs ? 'Pasa directo' : 'Sin rival · cuenta como victoria'}
        </div>
      </div>
    ) : (
      <div className="divide-y divide-white/5">
        <FilaEquipo
          nombre={partida.team1}
          marcador={partida.score1}
          ganador={hayResultado && partida.winner === partida.team1}
          administrativo={estado === 'administrativo'}
          campeon={destacada && hayResultado && partida.winner === partida.team1}
          acento={acentoCampeon}
        />
        <FilaEquipo
          nombre={partida.team2}
          marcador={partida.score2}
          ganador={hayResultado && partida.winner === partida.team2}
          administrativo={estado === 'administrativo'}
          campeon={destacada && hayResultado && partida.winner === partida.team2}
          acento={acentoCampeon}
        />
        {estado === 'por-jugar' && (
          /* gray-400 y no gray-500: sobre el azul del sitio gray-500 da 3,8:1, debajo de AA
             para texto chico (ver los contrastes del lienzo en AGENTS.md). */
          <div className="px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.15em] text-gray-400">
            Por jugar
          </div>
        )}
      </div>
    )

  if (destacada) {
    return (
      <li className="relative text-sm">
        <span aria-hidden="true">
          <span className={`${ESQUINA_FINAL} -right-1.5 -top-1.5 border-r-2 border-t-2`} />
          <span className={`${ESQUINA_FINAL} -bottom-1.5 -left-1.5 hidden border-b-2 border-l-2 md:block`} />
        </span>
        <MarcoFinal conCampeon={acentoCampeon !== undefined}>{contenido}</MarcoFinal>
      </li>
    )
  }

  return (
    <li className="relative overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-lqc-900/50 to-black/60 text-sm backdrop-blur-sm">
      {contenido}
    </li>
  )
}
