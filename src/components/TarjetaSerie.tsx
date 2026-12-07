import { Check, Info } from 'lucide-react'
import type { PartidaBracket } from '../lib/atak'
import { equipoQueDescansa, estadoSerie, TEXTO_ADMINISTRATIVO } from '../lib/bracket'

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
   va resaltado. */
function FilaEquipo({
  nombre,
  marcador,
  ganador,
  administrativo
}: {
  nombre: string
  marcador: number | null
  ganador: boolean
  administrativo: boolean
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span
        className={`flex min-w-0 items-baseline gap-2 break-words ${ganador ? 'text-white' : 'text-gray-300'}`}
      >
        {nombre}
        {ganador && (
          <>
            <span className="sr-only">(ganó)</span>
            <Check className="h-4 w-4 shrink-0 self-center text-lqc-accent" aria-hidden="true" />
          </>
        )}
      </span>
      {marcador !== null && (
        <span
          className={`flex shrink-0 items-baseline gap-1.5 tabular-nums ${ganador ? 'text-white' : 'text-gray-400'}`}
        >
          {/* El ⓘ va junto al marcador del GANADOR y no en los dos: describe la serie, no
              a cada equipo, y repetido se leería dos veces. */}
          {administrativo && ganador && <IconoAdministrativo />}
          {marcador}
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
  /* La final: borde de acento para que el ojo llegue ahí primero. */
  destacada?: boolean
}) {
  const estado = estadoSerie(partida)
  const hayResultado = estado === 'jugada' || estado === 'administrativo'

  return (
    <li
      className={`rounded-xl border bg-black/30 p-4 text-sm backdrop-blur-sm ${
        destacada ? 'border-lqc-accent/40 shadow-lg shadow-blue-900/30' : 'border-white/5'
      }`}
    >
      {estado === 'descansa' ? (
        <div className="space-y-1">
          <div className="break-words text-gray-100">{equipoQueDescansa(partida)}</div>
          <div className="text-gray-400">
            {enPlayoffs ? 'Pasa directo' : 'Sin rival · cuenta como victoria'}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <FilaEquipo
            nombre={partida.team1}
            marcador={partida.score1}
            ganador={hayResultado && partida.winner === partida.team1}
            administrativo={estado === 'administrativo'}
          />
          <FilaEquipo
            nombre={partida.team2}
            marcador={partida.score2}
            ganador={hayResultado && partida.winner === partida.team2}
            administrativo={estado === 'administrativo'}
          />
          {estado === 'por-jugar' && (
            /* gray-400 y no gray-500: sobre el azul del sitio gray-500 da 3,8:1, debajo de AA
               para texto chico (ver los contrastes del lienzo en AGENTS.md). */
            <div className="text-xs uppercase tracking-wide text-gray-400">Por jugar</div>
          )}
        </div>
      )}
    </li>
  )
}
