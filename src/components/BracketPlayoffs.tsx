import type { PartidaBracket } from '../lib/atak'
import {
  estadoSerie,
  formatoDeSerie,
  nombreRondaPlayoffs,
  rondasDePlayoffs
} from '../lib/bracket'
import TarjetaSerie, { LeyendaAdministrativo } from './TarjetaSerie'

/* El cuadro de playoffs del split, en /torneos. SOLO presentación: las partidas las pide
   la página con `useBracketAtak()` y llegan por props.

   Misma regla de degradación que la clasificación y los emparejamientos: si la API falla,
   o si los datos no forman un cuadro reconocible (`rondasDePlayoffs` vacío), no se pinta
   NADA, ni <section> ni <h2>. Sin esqueleto propio, a propósito: mientras carga no se sabe
   si habrá cuadro, y el esqueleto de esa espera ya lo pone <Emparejamientos>, que la
   página deja montado hasta que se confirman los playoffs.

   Columnas en el ORDEN de las rondas y, dentro de cada una, las series por `matchNumber`.
   Con eso alcanza para que se lea como cuadro sin dibujar conectores: en los datos del
   2026 la serie k de una ronda la alimentan las series 2k-1 y 2k de la anterior (r11m1 =
   ganadores de r10m1 y r10m2), y `justify-around` centra cada tarjeta entre las dos que
   la alimentan. No se dibujan líneas porque ese emparejamiento NO está en la API: es una
   observación, y una línea lo afirmaría. */

/* Clases ENTERAS y no armadas con plantilla: Tailwind solo genera las que encuentra
   escritas en el código. 4 rondas (octavos → final) es el caso real; con 2 o 3 no hace
   falta partir en dos filas. En `md` (768–1023) 4 columnas dejan ~165 px por tarjeta, y
   con nombres de tres palabras eso se rompe en tres renglones: ahí va 2 × 2. */
const COLUMNAS: Record<number, string> = {
  2: 'md:grid-cols-2',
  3: 'md:grid-cols-3',
  4: 'md:grid-cols-2 lg:grid-cols-4',
  5: 'md:grid-cols-3 lg:grid-cols-5'
}

export default function BracketPlayoffs({ partidas }: { partidas: PartidaBracket[] | null }) {
  if (partidas === null) return null
  const rondas = rondasDePlayoffs(partidas)
  if (rondas.length === 0) return null

  const final = rondas[rondas.length - 1]
  const columnas = rondas.map((ronda) => {
    const deLaRonda = partidas
      .filter((p) => p.round === ronda)
      .sort((a, b) => a.matchNumber - b.matchNumber)
    return {
      ronda,
      nombre: nombreRondaPlayoffs(ronda, final),
      formato: formatoDeSerie(deLaRonda),
      partidas: deLaRonda
    }
  })
  const hayAdministrativo = columnas.some((c) =>
    c.partidas.some((p) => estadoSerie(p) === 'administrativo')
  )

  return (
    <section className="pb-20">
      <div className="container mx-auto px-6 max-w-4xl">
        {/* Mismo encabezado que «Emparejamientos», cuyo lugar toma: barra + <h2> liviano
            con el resumen debajo, y `mb-8` por la misma razón que allá. */}
        <div className="flex items-center gap-4 mb-8">
          <div className="w-1.5 h-12 bg-gradient-to-t from-blue-600 to-blue-400 rounded-full" />
          <div>
            <h2 className="text-3xl font-light">Playoffs</h2>
            <p className="mt-1 text-sm text-gray-400">
              Eliminación directa · {columnas.length} rondas
            </p>
          </div>
        </div>

        <div className={`grid grid-cols-1 gap-8 md:gap-4 ${COLUMNAS[columnas.length] ?? 'md:grid-cols-3'}`}>
          {columnas.map((c) => (
            <div key={c.ronda} className="flex flex-col">
              <h3 className="mb-3 font-mono text-[11px] uppercase tracking-wider text-gray-400">
                {c.nombre}
                {c.formato && ` · ${c.formato}`}
              </h3>
              <ul className="flex flex-1 flex-col justify-around gap-3">
                {c.partidas.map((p) => (
                  <TarjetaSerie
                    key={p.id}
                    partida={p}
                    enPlayoffs
                    destacada={c.ronda === final}
                  />
                ))}
              </ul>
            </div>
          ))}
        </div>

        {hayAdministrativo && (
          <div className="mt-6">
            <LeyendaAdministrativo />
          </div>
        )}
      </div>
    </section>
  )
}
