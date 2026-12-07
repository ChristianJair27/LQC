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
        <div className="mb-8">
          <h2 className="titulo-seccion">Resultados por serie</h2>
          <p className="mt-3 text-sm text-gray-400">
            {playoffs.size > 0
              ? 'Fase suiza, ronda por ronda. Los playoffs están en el cuadro de arriba.'
              : 'Rondas ya jugadas, la más reciente primero. La actual está arriba.'}
          </p>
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
                className="group relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-lqc-900/40 to-black/50 backdrop-blur-sm transition-colors duration-200 hover:border-lqc-accent/30 open:border-lqc-accent/40 open:shadow-lqc"
              >
                {/* Filo cian a la izquierda mientras la ronda está abierta: dice cuál es
                    sin tener que buscar el chevron. Decorado. */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-[3px] bg-gradient-to-b from-lqc-accent via-lqc-accent/60 to-transparent opacity-0 transition-opacity duration-200 group-open:opacity-100"
                />
                {/* `list-none` + el pseudo de webkit apagan el triángulo nativo, que no se
                    puede estilizar; lo reemplaza el chevron, que gira al abrir.
                    El anillo de foco va explícito: index.css solo se lo da a <button>. Y va
                    `ring-inset`: el <details> lleva `overflow-hidden` y recortaría un anillo
                    hacia afuera, que es lo que pasaba. */}
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-4 py-3.5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-lqc-accent/60 sm:px-5 [&::-webkit-details-marker]:hidden">
                  <span className="flex min-w-0 items-center gap-3 sm:gap-4">
                    {/* El número en ficha, como el marcador de una tarjeta. Decorado: el
                        texto de al lado ya dice «Ronda N». */}
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-lqc-accent/30 bg-lqc-accent/10 font-heading text-base font-black text-white transition-colors duration-200 group-open:border-lqc-accent/70 group-open:bg-lqc-accent/20"
                    >
                      {ronda}
                    </span>
                    <span className="font-heading text-sm font-bold uppercase tracking-[0.12em] text-white sm:text-base">
                      Ronda {ronda}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-3">
                    <span className="rounded-md border border-white/10 bg-black/40 px-2 py-1 font-mono text-[11px] uppercase tracking-[0.15em] text-gray-300">
                      {series} {series === 1 ? 'serie' : 'series'}
                    </span>
                    <span
                      aria-hidden="true"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-gray-300 transition-colors duration-200 group-hover:border-lqc-accent/40 group-hover:text-white group-open:border-lqc-accent/60 group-open:text-lqc-accent"
                    >
                      <ChevronDown className="h-4 w-4 transition-transform duration-200 group-open:rotate-180" />
                    </span>
                  </span>
                </summary>
                <ul className="grid grid-cols-1 gap-3 border-t border-lqc-accent/15 bg-[repeating-linear-gradient(115deg,transparent_0px,transparent_28px,rgba(0,102,255,0.05)_28px,rgba(0,102,255,0.05)_30px)] p-4 sm:grid-cols-2 sm:p-5">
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
