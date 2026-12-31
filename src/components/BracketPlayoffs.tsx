import { useLayoutEffect, useRef } from 'react'
import type { PartidaBracket } from '../lib/atak'
import {
  alLimite,
  campeonDe,
  esBye,
  estadoSerie,
  formatoDeSerie,
  marcadorDe,
  nombreRondaPlayoffs,
  rondasDePlayoffs
} from '../lib/bracket'
import { ChevronRight, Swords, Trophy } from 'lucide-react'
import TarjetaSerie, { LeyendaAdministrativo } from './TarjetaSerie'
import DecoradoPoster from './DecoradoPoster'
import { Letrero } from './Marcador'
import SeccionConPausa from './transmision/SeccionConPausa'

/* El cuadro de playoffs del split, en /torneos. SOLO presentación: las partidas las pide
   la página con `useBracketAtak()` y llegan por props.

   Misma regla de degradación que la clasificación y los emparejamientos: si la API falla,
   o si los datos no forman un cuadro reconocible (`rondasDePlayoffs` vacío), no se pinta
   NADA, ni <section> ni <h2>. Mientras carga, el esqueleto de la espera depende de lo que la
   página espera: con el split cerrado (`SE_ESPERA_CUADRO`, lib/atak.ts) es `EsqueletoPlayoffs`,
   de abajo, con el alto del cuadro real (desde el 2026-12-22, ver <Reserva>); si no, el de
   <Emparejamientos>, que la página deja montado hasta que se confirman los playoffs.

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
   de pantalla quedan en pausa.
   Desde el 2026-12-20 el cuadro entero tiene vida («casi animado totalmente», pidió el dueño):
   cada tarjeta entra al asomar, ronda por ronda en lg; el filo del ganador se enciende y salta
   la palomita; una luz recorre la franja del campeón ronda por ronda hasta la final, donde su
   trofeo da un salto y quedan chispas. Ver el efecto de abajo, `EntradaTarjeta` en
   TarjetaSerie.tsx y «EL CUADRO DE PLAYOFFS CON VIDA» en index.css. */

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

/* Cuántas columnas hay por FILA visual en md y en lg, según las clases de arriba (la misma
   tabla, en números): con eso cada tarjeta sabe en qué columna de su fila cae, que es lo que
   escalona su entrada (ver `EntradaTarjeta` en TarjetaSerie.tsx). */
const POR_FILA: Record<number, { md: number; lg: number }> = {
  2: { md: 2, lg: 2 },
  3: { md: 3, lg: 3 },
  4: { md: 2, lg: 4 },
  5: { md: 3, lg: 5 }
}

/* Lo único del código de color que no se explica solo (el verde ya dice «Pasa directo»). En el
   esqueleto va invisible, para guardar su lugar. */
function NotaAmbar({ reserva = false }: { reserva?: boolean }) {
  return (
    <p
      data-tono="ambar"
      className={`placa placa-chica mt-[16px] flex items-center gap-[14px] px-[14px] py-[12px] text-[15px] font-semibold leading-[1.4] text-white md:w-fit md:pr-[24px] md:text-[17px] ${reserva ? 'invisible' : ''}`}
    >
      <span
        className="grid size-[42px] shrink-0 place-items-center rounded-[10px] bg-gradient-to-b from-amber-300 to-amber-500 text-[#1a1000] shadow-[0_4px_0_#6b4200]"
        aria-hidden="true"
      >
        <Trophy className="size-[23px]" strokeWidth={2.5} />
      </span>
      <span>
        <strong className="font-extrabold text-amber-300">En ámbar</strong>, la final y las series que se decidieron en la{' '}
        <strong className="font-extrabold text-amber-300">última partida</strong>.
      </span>
    </p>
  )
}

/* El lugar del cuadro mientras llega el bracket (2026-12-22). El encabezado es el real —el <h2>
   escala con el ancho (`.titulo-seccion`) y así el esqueleto escala igual— con una barra en el
   lugar del resumen; el panel, una caja del alto medido del cuadro (`.reserva-playoffs`,
   index.css, «ALTOS RESERVADOS»), con los mismos márgenes negativos desde `lg`. */
export function EsqueletoPlayoffs() {
  return (
    <section className="pb-20">
      <div className="container mx-auto px-6 max-w-4xl">
        <div className="mb-8">
          <h2 className="titulo-seccion">Playoffs</h2>
          <div className="mt-[14px] h-[34px] w-[240px] animate-pulse rounded bg-white/[0.06] md:h-[38px]" aria-hidden="true" />
          <NotaAmbar reserva />
        </div>
        <div role="status">
          <span className="sr-only">Cargando el cuadro de playoffs…</span>
          <div
            aria-hidden="true"
            className="reserva-playoffs animate-pulse rounded-3xl border border-white/10 bg-white/[0.03] lg:-mx-16 xl:-mx-24"
          />
        </div>
      </div>
    </section>
  )
}

/* El color de cada serie, el mismo de «Resultados por serie» (HistorialSeries.tsx): verde, pasa
   directo; ámbar, se decidió en la última partida; cian, ganó con ventaja; azul, sin jugar o sin
   partidas registradas. La final va siempre en ámbar. */
function tonoDe(p: PartidaBracket, esFinal: boolean) {
  if (esFinal) return 'ambar'
  if (esBye(p)) return 'verde'
  const m = marcadorDe(p)
  return m === null ? 'azul' : alLimite(m) ? 'ambar' : 'cian'
}

export default function BracketPlayoffs({ partidas }: { partidas: PartidaBracket[] | null }) {
  const panel = useRef<HTMLDivElement>(null)

  /* EL CUADRO CON VIDA (2026-12-20): cada tarjeta entra cuando asoma. Se marca el <li> con
     `data-visto` directo en el DOM, sin estado de React (no re-renderiza 15 tarjetas por una
     marca); React no toca ese atributo porque no es suyo, así que sobrevive al sondeo de 30 s, y
     las tarjetas que traiga un sondeo nuevo se revisan en la pasada siguiente del efecto (depende
     de `partidas`). El estado oculto vive en los fotogramas (index.css), nunca en una clase de
     base: una tarjeta sin marcar está quieta y ENTERA.
     POR QUÉ UN `scroll` Y NO UN IntersectionObserver. Con el observador las tarjetas
     PARPADEABAN: el observador avisa después de pintar, así que una tarjeta ya pintada entera
     desaparecía para volver a entrar. Medido con un rAF que vigila la opacidad de cada tarjeta
     mientras se baja: con un salto de scroll parpadeaban casi todas, a todos los anchos. El
     evento `scroll` se despacha ANTES de pintar el cuadro siguiente, así que la marca llega a
     tiempo y el primer cuadro visible ya es el `from` del fotograma. Medido igual: cero
     parpadeos bajando lento, rápido, a saltos y con el cuadro llegando tarde por fetch.
     · Revisa SOLO las pendientes (como mucho 15 rectángulos por evento) y se desengancha cuando
       no queda ninguna.
     · Marca la tarjeta cuando su borde de arriba entra en la ventana más un 8 % por debajo: al
       bajar despacio arranca justo antes de asomar. Las que ya quedaron ARRIBA (el cuadro llegó
       con la página más abajo) también se marcan: animan fuera de la vista y al subir ya están.
     · La primera revisión va en un efecto de LAYOUT, antes de pintar: si el cuadro aparece ya en
       pantalla, su primer cuadro es el `from`. */
  useLayoutEffect(() => {
    const raiz = panel.current
    if (!raiz) return
    const pendientes = new Set(raiz.querySelectorAll('[data-entra]:not([data-visto])'))
    const revisar = () => {
      const limite = window.innerHeight * 1.08
      /* Dos pasadas: primero se leen TODOS los rectángulos y después se marca. Leer y marcar
         intercalados forzaría un recálculo de estilos por tarjeta (cada marca invalida el
         estilo y la lectura siguiente lo exige al día). */
      const asoman = [...pendientes].filter((el) => el.getBoundingClientRect().top < limite)
      for (const el of asoman) {
        el.setAttribute('data-visto', '')
        pendientes.delete(el)
      }
      if (pendientes.size === 0) soltar()
    }
    const soltar = () => {
      window.removeEventListener('scroll', revisar)
      window.removeEventListener('resize', revisar)
    }
    window.addEventListener('scroll', revisar, { passive: true })
    window.addEventListener('resize', revisar)
    revisar()
    return soltar
  }, [partidas])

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
  /* El campeón del split, para pintar su camino ronda por ronda (`campeon` de TarjetaSerie). */
  const campeon = campeonDe(partidas)?.campeon
  const porFila = POR_FILA[columnas.length] ?? { md: 3, lg: 3 }
  const hayAlLimite = partidas.some((p) => {
    const m = p.round >= rondas[0] && p.round < final ? marcadorDe(p) : null
    return m !== null && alLimite(m)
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
          <p className="ml-[4px] mt-[14px] flex">
            <Letrero
              piezas={[
                { icono: Swords, colorIcono: 'text-lqc-accent', color: 'bg-lqc-600', texto: 'Eliminación directa' },
                { color: 'bg-lqc-accent text-[#001433]', texto: `${columnas.length} rondas` }
              ]}
            />
          </p>
          {hayAlLimite && <NotaAmbar />}
        </div>

        {/* El cuadro va sobre un panel de póster (2026-12-06): el mismo decorado de las
            tarjetas grandes del sitio, con las esquinas de HUD.
            En `lg` el panel SE SALE de la columna de 4xl (`-mx-16`, `-mx-24` en xl) y el
            título no: cuatro rondas en 4xl dejaban las tarjetas en ~180 px y partían
            «False Promise Gaming» en tres renglones. A 1024 sigue entrando con aire. */}
        <div
          ref={panel}
          data-tono="azul"
          className="placa px-[14px] py-[16px] [filter:none]! md:p-6 lg:-mx-16 lg:px-[14px] xl:px-6 xl:-mx-24"
        >
          {/* Sin la sombra de la placa (`filter`): adentro hay animaciones infinitas y la
              recalcularían entera en cada cuadro. */}
          <div className="placa-recorte" aria-hidden="true">
            <DecoradoPoster halo="derecha" esquinas={false} />
          </div>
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
                    data-tono={esFinal ? 'ambar' : undefined}
                    className={`placa placa-solida mb-[17px]! flex min-h-[44px] items-center lg:min-h-[52px] xl:min-h-[44px] justify-between gap-2 px-[14px] py-[8px] ${
                      esFinal ? 'text-black' : 'text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2 font-heading text-[15px] font-extrabold uppercase leading-[1.15] tracking-[0.03em] lg:text-[14px]">
                      {esFinal && (
                        <Trophy className="size-[18px] shrink-0" aria-hidden="true" />
                      )}
                      {c.nombre}
                    </span>
                    {c.formato && (
                      <>
                        <span className="sr-only"> · </span>
                        <span className="shrink-0 font-sans text-[14px] font-extrabold leading-none">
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
                      className="final-latido pointer-events-none absolute inset-x-0 top-1/2 h-48 -translate-y-1/2 bg-[radial-gradient(ellipse_at_center,rgba(252,211,77,0.22),transparent_65%)]"
                      aria-hidden="true"
                    />
                  )}
                  <ul className="relative flex flex-1 flex-col justify-around gap-3">
                    {c.partidas.map((p, j) => (
                      <TarjetaSerie
                        key={p.id}
                        partida={p}
                        enPlayoffs
                        destacada={esFinal}
                        campeon={campeon}
                        placa={tonoDe(p, esFinal)}
                        entrada={{ i: j, colMd: i % porFila.md, colLg: i % porFila.lg }}
                      />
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
                      <div className="absolute -right-3 bottom-2 top-14 w-px translate-x-1/2 bg-gradient-to-b from-transparent via-lqc-accent/60 to-transparent" />
                      <div className="absolute -right-3 top-1/2 flex size-[24px] -translate-y-1/2 translate-x-1/2 items-center justify-center rounded-full bg-lqc-500 text-white shadow-[0_3px_0_#00215c]">
                        <ChevronRight className="size-[16px]" strokeWidth={3} />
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
