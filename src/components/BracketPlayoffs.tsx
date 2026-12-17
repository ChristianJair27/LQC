import type { PartidaBracket } from '../lib/atak'
import {
  estadoSerie,
  formatoDeSerie,
  nombreRondaPlayoffs,
  rondasDePlayoffs
} from '../lib/bracket'
import { ChevronRight, Trophy } from 'lucide-react'
import TarjetaSerie, { LeyendaAdministrativo } from './TarjetaSerie'
import DecoradoPoster from './DecoradoPoster'
import SeccionConPausa from './transmision/SeccionConPausa'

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
   observación, y una línea lo afirmaría.
   Lo que SÍ hay desde el 2026-12-06 es un conector por COLUMNA (una línea vertical en el
   hueco con un chevron): decorado que dice «la ronda siguiente está a la derecha», sin unir
   dos tarjetas concretas. Si alguien lo convierte en flechas tarjeta a tarjeta, vuelve a
   afirmar lo que la API no dice.
   Desde el 2026-12-16 la final se siente como el punto de llegada: el halo de atrás respira
   (`final-latido`) y la tarjeta es una pieza de HUD con borde de energía (<MarcoFinal>, en
   TarjetaSerie.tsx). Son animaciones infinitas, así que la sección es <SeccionConPausa>: fuera
   de pantalla quedan en pausa. */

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
    <SeccionConPausa className="pb-20">
      <div className="container mx-auto px-6 max-w-4xl">
        {/* Mismo encabezado que «Emparejamientos», cuyo lugar toma: el título de sección
            canónico (`.titulo-seccion`) con el resumen debajo, y `mb-8` por la misma razón
            que allá. */}
        <div className="mb-8">
          <h2 className="titulo-seccion">Playoffs</h2>
          <p className="mt-3 text-sm text-gray-400">
            Eliminación directa · {columnas.length} rondas
          </p>
        </div>

        {/* El cuadro va sobre un panel de póster (2026-12-06): el mismo decorado de las
            tarjetas grandes del sitio, con las esquinas de HUD.
            En `lg` el panel SE SALE de la columna de 4xl (`-mx-16`, `-mx-24` en xl) y el
            título no: cuatro rondas en 4xl dejaban las tarjetas en ~180 px y partían
            «False Promise Gaming» en tres renglones. A 1024 sigue entrando con aire. */}
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-black/30 p-6 shadow-lqc-lg backdrop-blur-md lg:-mx-16 xl:-mx-24">
          <DecoradoPoster halo="derecha" />
          <div
            className={`relative grid grid-cols-1 gap-8 md:gap-4 lg:gap-6 ${COLUMNAS[columnas.length] ?? 'md:grid-cols-3'}`}
          >
            {columnas.map((c, i) => {
              const esFinal = c.ronda === final
              const esUltima = i === columnas.length - 1
              return (
                <div key={c.ronda} className="relative flex flex-col">
                  {/* Encabezado de columna como ficha de HUD; la final, encendida y con
                      trofeo. El «·» entre nombre y formato solo existe para el lector de
                      pantalla: a la vista los separa la ficha. */}
                  <h3
                    className={`mb-3 flex items-center justify-between gap-2 rounded-lg border px-3 py-2 ${
                      esFinal
                        ? 'border-lqc-accent/50 bg-lqc-accent/10'
                        : 'border-white/10 bg-black/40'
                    }`}
                  >
                    <span className="flex items-center gap-2 font-heading text-xs font-bold uppercase tracking-[0.12em] text-white">
                      {esFinal && (
                        <Trophy className="h-3.5 w-3.5 shrink-0 text-lqc-accent" aria-hidden="true" />
                      )}
                      {c.nombre}
                    </span>
                    {c.formato && (
                      <>
                        <span className="sr-only"> · </span>
                        <span className="font-mono text-[11px] uppercase tracking-wider text-lqc-accent">
                          {c.formato}
                        </span>
                      </>
                    )}
                  </h3>
                  {/* Halo detrás de la final: el punto de llegada del cuadro. Respira despacio
                      (`final-latido`, index.css: solo la opacidad de esta capa, de 1 a 0,3);
                      con movimiento reducido queda fijo en 1. El pico (0,22) es algo más fuerte
                      que el fijo de antes (0,18); el promedio del ciclo queda más tenue. */}
                  {esFinal && (
                    <div
                      className="final-latido pointer-events-none absolute inset-x-0 top-1/2 h-48 -translate-y-1/2 bg-[radial-gradient(ellipse_at_center,rgba(0,212,255,0.22),transparent_65%)]"
                      aria-hidden="true"
                    />
                  )}
                  <ul className="relative flex flex-1 flex-col justify-around gap-3">
                    {c.partidas.map((p) => (
                      <TarjetaSerie key={p.id} partida={p} enPlayoffs destacada={esFinal} />
                    ))}
                  </ul>
                  {/* CONECTOR DE COLUMNA, decorado y nada más: una línea vertical en el hueco
                      entre esta ronda y la siguiente, con un chevron al medio. NO une dos
                      tarjetas concretas —qué serie alimenta a cuál no está en la API (ver el
                      comentario del archivo)—: dice «de acá se pasa a la ronda de la derecha»,
                      que sí es cierto. Solo desde `lg`, donde las columnas están lado a lado;
                      en 2 × 2 y en teléfono se apilan y no tiene a dónde apuntar. */}
                  {!esUltima && (
                    <div aria-hidden="true" className="pointer-events-none hidden lg:block">
                      <div className="absolute -right-3 bottom-2 top-14 w-px translate-x-1/2 bg-gradient-to-b from-transparent via-lqc-accent/35 to-transparent" />
                      <div className="absolute -right-3 top-1/2 flex h-5 w-5 -translate-y-1/2 translate-x-1/2 items-center justify-center rounded-full border border-lqc-accent/40 bg-lqc-900 text-lqc-accent">
                        <ChevronRight className="h-3 w-3" />
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {hayAdministrativo && (
          <div className="mt-6">
            <LeyendaAdministrativo />
          </div>
        )}
      </div>
    </SeccionConPausa>
  )
}
