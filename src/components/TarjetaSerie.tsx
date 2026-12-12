import { Check, Info, Trophy } from 'lucide-react'
import type { PartidaBracket } from '../lib/atak'
import { equipoQueDescansa, estadoSerie, TEXTO_ADMINISTRATIVO } from '../lib/bracket'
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
   El logo (`LogoEquipo`, 20 px, decorativo) va antes del nombre, con `-my-0.5`: en una fila
   sin marcador («Por jugar») el alto lo pone el renglón, y en móvil (root de 14 px) el
   renglón mide menos de 20 px. Una fila nunca es del BYE: esa partida se pinta como
   «descansa», abajo, con el logo del equipo que descansa y ninguno para el BYE. */
function FilaEquipo({
  nombre,
  marcador,
  ganador,
  administrativo,
  campeon
}: {
  nombre: string
  marcador: number | null
  ganador: boolean
  administrativo: boolean
  campeon: boolean
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 px-3.5 py-2.5 ${
        ganador ? 'bg-lqc-accent/[0.07] shadow-[inset_3px_0_0_0_#00d4ff]' : ''
      }`}
    >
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
              <Trophy className="h-4 w-4 shrink-0 text-lqc-accent" aria-hidden="true" />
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
  /* La final: borde y sombra de acento, filo encendido y el trofeo del ganador, para que el
     ojo llegue ahí primero. */
  destacada?: boolean
}) {
  const estado = estadoSerie(partida)
  const hayResultado = estado === 'jugada' || estado === 'administrativo'

  return (
    <li
      className={`relative overflow-hidden rounded-xl border text-sm backdrop-blur-sm ${
        destacada
          ? 'border-lqc-accent/60 bg-gradient-to-br from-lqc-800/70 via-lqc-900/80 to-black shadow-lqc-lg'
          : 'border-white/10 bg-gradient-to-br from-lqc-900/50 to-black/60'
      }`}
    >
      {destacada && (
        <div
          className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-lqc-accent to-transparent"
          aria-hidden="true"
        />
      )}
      {estado === 'descansa' ? (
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
          />
          <FilaEquipo
            nombre={partida.team2}
            marcador={partida.score2}
            ganador={hayResultado && partida.winner === partida.team2}
            administrativo={estado === 'administrativo'}
            campeon={destacada && hayResultado && partida.winner === partida.team2}
          />
          {estado === 'por-jugar' && (
            /* gray-400 y no gray-500: sobre el azul del sitio gray-500 da 3,8:1, debajo de AA
               para texto chico (ver los contrastes del lienzo en AGENTS.md). */
            <div className="px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.15em] text-gray-400">
              Por jugar
            </div>
          )}
        </div>
      )}
    </li>
  )
}
