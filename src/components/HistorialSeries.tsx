import { ChevronDown } from 'lucide-react'
import type { PartidaBracket } from '../lib/atak'
import { esBye, estadoSerie, rondasDePlayoffs } from '../lib/bracket'
import TarjetaSerie, { LeyendaAdministrativo } from './TarjetaSerie'

/* Resultados serie por serie, ronda por ronda, en /torneos. SOLO presentación.

   QUÉ RONDAS: las que no están ya en otra sección de la página. Si hay cuadro, se excluyen
   sus rondas (están arriba en <BracketPlayoffs>, 15 tarjetas). Si no hay cuadro (suizo en
   curso), se excluye la ronda MÁS ALTA, que es la que pinta <Emparejamientos>: repetida
   acá saldría dos veces y con lecturas distintas, porque aquel usa tres estados y este
   cuatro (un administrativo sería «Jugada» allá y llevaría ⓘ acá).

   CERRADAS POR DEFECTO, con <details>. Al cierre del split son 9 rondas y 90 series: todas
   abiertas serían un muro de tarjetas entre la clasificación y el archivo. <details> da
   teclado, foco y el estado abierto/cerrado al lector de pantalla sin una línea de JS.
   Más reciente primero, que es lo que alguien viene a buscar.

   DEGRADACIÓN: sin datos, o sin una sola serie con resultado todavía, no se pinta nada —ni
   <section> ni <h2>—. Sin esqueleto: es una sección de archivo, no vale un bloque gris
   parpadeando en cada carga. */
export default function HistorialSeries({ partidas }: { partidas: PartidaBracket[] | null }) {
  if (partidas === null) return null

  const playoffs = new Set(rondasDePlayoffs(partidas))
  const enOtraSeccion =
    playoffs.size > 0
      ? playoffs
      : new Set(partidas.length > 0 ? [Math.max(...partidas.map((p) => p.round))] : [])
  const delHistorial = partidas.filter((p) => !enOtraSeccion.has(p.round))
  if (!delHistorial.some((p) => estadoSerie(p) !== 'por-jugar')) return null

  const rondas = [...new Set(delHistorial.map((p) => p.round))].sort((a, b) => b - a)
  const hayAdministrativo = delHistorial.some((p) => estadoSerie(p) === 'administrativo')

  return (
    <section className="pb-20">
      <div className="container mx-auto px-6 max-w-4xl">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-1.5 h-12 bg-gradient-to-t from-blue-600 to-blue-400 rounded-full" />
          <div>
            <h2 className="text-3xl font-light">Resultados por serie</h2>
            <p className="mt-1 text-sm text-gray-400">
              {playoffs.size > 0
                ? 'Fase suiza, ronda por ronda. Los playoffs están en el cuadro de arriba.'
                : 'Rondas ya jugadas, la más reciente primero. La actual está arriba.'}
            </p>
          </div>
        </div>

        {hayAdministrativo && (
          <div className="mb-4">
            <LeyendaAdministrativo />
          </div>
        )}

        <div className="space-y-3">
          {rondas.map((ronda) => {
            const deLaRonda = delHistorial
              .filter((p) => p.round === ronda)
              .sort((a, b) => a.matchNumber - b.matchNumber)
            /* «series» cuenta las que tienen dos equipos: un BYE no es una serie. */
            const series = deLaRonda.filter((p) => !esBye(p)).length

            return (
              <details
                key={ronda}
                className="group rounded-2xl border border-white/5 bg-black/30 backdrop-blur-sm"
              >
                {/* `list-none` + el pseudo de webkit apagan el triángulo nativo, que no se
                    puede estilizar; lo reemplaza el chevron, que gira al abrir.
                    El anillo de foco va explícito: index.css solo se lo da a <button>. */}
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-4 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-lqc-accent/60 [&::-webkit-details-marker]:hidden">
                  <span className="text-lg font-light">Ronda {ronda}</span>
                  <span className="flex items-center gap-3 text-sm text-gray-400">
                    {series} {series === 1 ? 'serie' : 'series'}
                    <ChevronDown
                      className="h-4 w-4 shrink-0 transition-transform duration-200 group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </span>
                </summary>
                <ul className="grid grid-cols-1 gap-3 border-t border-white/5 p-5 sm:grid-cols-2">
                  {deLaRonda.map((p) => (
                    <TarjetaSerie key={p.id} partida={p} enPlayoffs={false} />
                  ))}
                </ul>
              </details>
            )
          })}
        </div>
      </div>
    </section>
  )
}
