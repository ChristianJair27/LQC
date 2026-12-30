import { ChevronDown, Info } from 'lucide-react'
import type { PartidaBracket } from '../lib/atak'
import { esBye, estadoSerie, rondasDePlayoffs, TEXTO_ADMINISTRATIVO } from '../lib/bracket'
import { MARCADOR_ROTULO, MARCADOR_TEXTO } from './clasesMarcador'
import LogoEquipo from './LogoEquipo'
import TarjetaSerie from './TarjetaSerie'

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

   CADA RONDA EN UNA PLACA (2026-12-29, placa.css) que cerrada ya dice quién ganó y cómo: los
   logos de los ganadores y cuántas series quedaron 2-0, cuántas 2-1 y cuántas no tienen
   partidas registradas. Todo sale de `winner` y de los marcadores que ya trae el bracket. La
   placa va en un <div> y no en el <details>: sus ::before y ::after no son parejos entre
   navegadores en un <details> cerrado.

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
  const marcadores = [...new Set(delHistorial.map(marcadorDe))].filter((m) => m !== null).sort()
  const hayAdministrativo = delHistorial.some((p) => estadoSerie(p) === 'administrativo')

  return (
    <section className="pb-20">
      <div className="container mx-auto px-6 max-w-4xl">
        <div className="mb-6">
          <h2 className="titulo-seccion">Resultados por serie</h2>
          <p className={`mt-3 ${MARCADOR_TEXTO}`}>
            {playoffs.size > 0
              ? 'Fase suiza, ronda por ronda. Los playoffs están en el cuadro de arriba.'
              : 'Rondas ya jugadas, la más reciente primero. La actual está arriba.'}
          </p>
        </div>

        {/* CÓMO LEERLO: qué dice el color de cada ganador. Solo lo que aparece en los datos. */}
        <div className="placa placa-chica mb-7! px-[16px] py-[14px] md:px-[22px]" data-tono="azul">
          <p className="mb-[12px] text-[16px] font-bold leading-[1.35] text-white">
            Los logos de cada ronda son los equipos que ganaron su serie.
          </p>
          <ul className="flex flex-col gap-x-[28px] gap-y-[10px] text-[15px] leading-[1.35] text-white md:flex-row md:flex-wrap md:items-center">
            {marcadores.map((m) => (
              <li key={m} className="flex items-center gap-[10px]">
                <Marcador valor={m} />
                {alLimite(m) ? 'Se decidió en la última partida' : m.endsWith('-0') ? 'Ganó sin perder una partida' : 'Ganó con ventaja'}
              </li>
            ))}
            {hayAdministrativo && (
              <li className="flex items-start gap-[10px] md:items-center">
                <Marcador valor={null} />
                <span className="min-w-0">{TEXTO_ADMINISTRATIVO}</span>
              </li>
            )}
          </ul>
        </div>

        <div className="grid gap-[10px] md:gap-[14px]">
          {rondas.map((ronda) => {
            const deLaRonda = delHistorial
              .filter((p) => p.round === ronda)
              .sort((a, b) => a.matchNumber - b.matchNumber)
            /* «series» cuenta las que tienen dos equipos: un BYE no es una serie. */
            const series = deLaRonda.filter((p) => !esBye(p))
            const administrativas = series.filter((p) => estadoSerie(p) === 'administrativo')
            const porJugar = series.filter((p) => estadoSerie(p) === 'por-jugar').length
            /* Los ganadores, juntos según cómo ganaron. */
            const grupos = marcadores
              .map((m) => ({ m, de: series.filter((p) => marcadorDe(p) === m) }))
              .filter((g) => g.de.length > 0)
            const ganadores = [...grupos.flatMap((g) => g.de), ...administrativas]

            return (
              <div
                key={ronda}
                data-tono="azul"
                className="placa transition-transform duration-200 pointer-fine:not-has-[details[open]]:hover:-translate-y-[3px]"
              >
                <details className="group">
                  {/* `list-none` + el pseudo de webkit apagan el triángulo nativo. El anillo de
                      foco va explícito: index.css solo se lo da a <button>. */}
                  <summary className="grid cursor-pointer list-none grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-[10px] gap-y-[12px] p-[12px] focus-visible:outline-hidden focus-visible:inset-ring-2 focus-visible:inset-ring-white lg:grid-cols-[auto_minmax(0,1fr)_auto_auto] md:gap-x-[18px] md:px-[20px] md:py-[16px] [&::-webkit-details-marker]:hidden">
                    {/* Decorado: el texto de al lado ya dice «Ronda N». */}
                    <span aria-hidden="true" className="placa placa-solida grid size-[46px] place-items-center min-[360px]:size-[52px] md:size-[62px]">
                      <span className="font-heading text-[26px] font-black leading-none text-white [text-shadow:0_3px_0_#00215c] md:text-[32px]">
                        {ronda}
                      </span>
                    </span>
                    <span className="min-w-0">
                      <span className="block font-heading text-[19px] font-extrabold uppercase leading-[1.15] tracking-[0.04em] text-white md:text-[23px]">
                        Ronda {ronda}
                      </span>
                      <span className="sr-only">
                        {`: ${series.length} ${series.length === 1 ? 'serie' : 'series'}. `}
                        {grupos.map((g) => `${g.de.length} con marcador ${g.m}. `)}
                        {administrativas.length > 0 && `${administrativas.length} sin partidas jugadas registradas. `}
                        {porJugar > 0 && `${porJugar} por jugar.`}
                      </span>
                      <span aria-hidden="true" className="mt-[7px] flex flex-wrap items-center gap-x-[3px] gap-y-[6px] text-[13px] font-bold leading-none text-white min-[360px]:gap-x-[9px] md:gap-x-[12px] md:text-[15px]">
                        {grupos.map((g) => (
                          <span key={g.m} className="flex items-center gap-[3px] md:gap-[5px]">
                            <Marcador valor={g.m} />×{g.de.length}
                          </span>
                        ))}
                        {administrativas.length > 0 && (
                          <span className="flex items-center gap-[3px] md:gap-[5px]">
                            <Marcador valor={null} />×{administrativas.length}
                          </span>
                        )}
                        {porJugar > 0 && <span className="text-[#8be9ff]">{porJugar} por jugar</span>}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="placa placa-chica grid size-[36px] place-items-center text-white min-[360px]:size-[40px] lg:order-last md:size-[44px]"
                    >
                      <ChevronDown className="size-[22px] transition-transform duration-200 group-open:rotate-180" />
                    </span>
                    {/* QUIÉN GANÓ, sin abrir la ronda. Los nombres completos están adentro. */}
                    {ganadores.length > 0 && (
                      <span aria-hidden="true" className="col-span-3 lg:col-span-1">
                        <span className={`mb-[7px] hidden lg:block ${MARCADOR_ROTULO}`}>Ganaron</span>
                        <span className="flex flex-wrap gap-[2px] min-[360px]:gap-[3px] md:gap-[5px]">
                          {ganadores.map((p) =>
                            p.winner === null ? null : (
                              <span key={p.id} title={p.winner} className={`flex rounded-[8px] p-[2px] pb-[5px] ${FICHA[tonoDe(p)]}`}>
                                <LogoEquipo
                                  nombre={p.winner}
                                  size={30}
                                  className="size-[22px]! min-[360px]:size-[26px]! md:size-[30px]!"
                                />
                              </span>
                            )
                          )}
                        </span>
                      </span>
                    )}
                  </summary>
                  <ul className="ronda-abierta grid grid-cols-1 gap-x-[16px] gap-y-[10px] border-t-2 border-lqc-accent/40 p-[14px] sm:grid-cols-2 md:px-[20px] md:py-[20px]">
                    {deLaRonda.map((p) => (
                      <TarjetaSerie
                        key={p.id}
                        partida={p}
                        enPlayoffs={false}
                        placa={tonoDe(p) === 'ambar' ? 'ambar' : tonoDe(p) === 'cian' ? 'cian' : 'azul'}
                      />
                    ))}
                  </ul>
                </details>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/* «2-0», del ganador al perdedor. `null` si no se jugó o si falta un marcador. */
function marcadorDe(p: PartidaBracket): string | null {
  if (estadoSerie(p) !== 'jugada' || p.score1 === null || p.score2 === null) return null
  return `${Math.max(p.score1, p.score2)}-${Math.min(p.score1, p.score2)}`
}

/* Se fue hasta la última partida posible: 2-1 en un Bo3, 3-2 en un Bo5. */
function alLimite(marcador: string): boolean {
  const [gana, pierde] = marcador.split('-').map(Number)
  return pierde > 0 && gana - pierde === 1
}

/* EL COLOR (tonos.ts): cian, ganó con ventaja; ámbar, serie al límite; hueco, resultado sin
   partidas registradas. Nunca va solo: al lado va el marcador escrito. */
type TonoSerie = 'cian' | 'ambar' | 'hueco'
const FICHA: Record<TonoSerie, string> = {
  cian: 'bg-lqc-accent',
  ambar: 'bg-amber-300',
  hueco: 'bg-[#010d22] inset-ring-2 inset-ring-lqc-200'
}
function tonoDe(p: PartidaBracket): TonoSerie {
  const m = marcadorDe(p)
  if (m === null) return 'hueco'
  return alLimite(m) ? 'ambar' : 'cian'
}

function Marcador({ valor }: { valor: string | null }) {
  const tono = valor === null ? 'hueco' : alLimite(valor) ? 'ambar' : 'cian'
  return (
    <span
      className={`inline-grid h-[22px] shrink-0 place-items-center rounded-[6px] px-[3px] font-sans text-[13px] font-extrabold leading-none tabular-nums min-[360px]:px-[5px] md:h-[24px] md:px-[7px] md:text-[14px] ${FICHA[tono]} ${tono === 'hueco' ? 'text-lqc-100' : 'text-black'}`}
    >
      {valor ?? <Info className="size-[15px]" aria-hidden="true" />}
    </span>
  )
}
