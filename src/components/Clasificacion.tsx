import { Link } from 'react-router-dom'
import type { CSSProperties, ReactNode } from 'react'
import { ChevronRight, Trophy } from 'lucide-react'
import type { FilaClasificacion, TorneoAtak } from '../lib/atak'
import { datosDeEquipo, mismoEquipo } from '../lib/equipos'
import LogoEquipo from './LogoEquipo'

/* Clasificación en vivo del split, leída de la API pública de ATAK.GG.

   Vive como componente compartido y no dentro de una página porque la pintan DOS
   —Torneos (tabla completa) y Home (bloque compacto)— con el mismo agrupado de empates
   y la misma degradación. Copiarlo en las dos es el defecto que el repo arrastró con
   CLASE_CTA_PRIMARIO, duplicada en Home.tsx y Torneos.tsx hasta el 2026-12-10, cuando pasó
   a components/clasesCta.ts.

   Es SOLO PRESENTACIÓN: no pide nada. El fetch y el sondeo de 30 s viven en
   `src/hooks/useTorneoAtak.ts` y los llama la página, que le pasa el resultado por
   props. Está separado así porque en Torneos el mismo dato lo comparten la tabla y el
   conteo de equipos del bloque destacado, y porque eslint prohíbe exportar un hook
   desde un archivo que también exporta un componente (rompe Fast Refresh).

   REGLA DE DEGRADACIÓN, que es lo que manda acá: si la API falla, la sección
   DESAPARECE EN SILENCIO. Nada de tarjeta roja tipo `ErrorGaleria`, nada de «no se
   pudieron cargar los datos». Es un sitio público en día de partida y un cartel de
   error sobre la clasificación es peor que no tener la sección. Por eso el <section>
   y el <h2> viven ACÁ adentro y no en las páginas: si vivieran allá quedaría un
   encabezado colgado sobre un hueco, que es justo lo que el comentario de Home.tsx
   marca como peor opción.

   Lo ÚNICO que se ve mientras no hay datos es el esqueleto de la primera carga. */

/* Tope del bloque compacto de la portada. Pasado ese número, el grupo puntero se
   RESUME en una frase en vez de nombrar equipos: una lista de doce nombres deja de
   ser un resumen, y recortarla a los primeros publicaría un corte dentro de un
   empate, que es exactamente lo que esta pantalla evita. */
const TOPE_GRUPO_PUNTERO = 8

/* EXCEPCIÓN DE PALETA: EL ORO DE LA PUNTA (2026-12-20). El dueño pidió que «el primero» se
   distinguiera con un color «que identifique como que es el superior» (sugirió verde o
   amarillo). Va ORO —`amber-300` de Tailwind, con `amber-200`/`amber-100` para el texto y
   `amber-500` en el arranque de las barras— y SOLO en el grupo de la punta: el grupo de PUNTOS
   más alto (`grupoPuntos === 0`), nunca una fila suelta. Con cuatro equipos a 27 pts los cuatro
   van de oro; con un líder solo, va solo él. Es la regla de empates de `marcarFilas` llevada al
   color: pintar de oro solo la primera fila publicaría un primer lugar que la liga no declaró.
   POR QUÉ ORO Y NO VERDE: el oro es la convención del primer puesto en cualquier tabla
   deportiva y se lee sin leyenda. El verde ya significa «estado OK» en el sitio —la insignia
   «Inscripciones abiertas» de /torneos y los pasos de /registro, en `emerald-300`/`green-400`—
   y en una tabla se leería como «clasificado» o «disponible», que no es lo que dice.
   NO SE CRUZA CON LOS ROJOS: el oro vive en 85–92° de matiz; el rojo de estado (`red-400`), el
   carmesí de ATAK (`#e8323c`) y el rosa de errores (`rose-*`) viven en 346–360°. Tampoco es el
   ámbar del paso «Pago» de /registro (otra página y otra excepción; no se mezclan).
   Acotada a la clasificación (las dos variantes): no la copies a otra parte. El campeón del split
   NO va de oro: lleva el trofeo en el acento de SU equipo (`MarcaCampeon`), el mismo del bloque
   del campeón, porque «puntaje más alto» y «campeón» son cosas distintas —al cierre del split el
   campeón sale 4.º, empatado en la punta—.
   La sombra de la franja usa `var(--color-amber-300)`: Tailwind 4 emite la variable porque la
   encuentra escrita en las clases. Contraste medido en píxeles (ver AGENTS.md). */
const ORO_FRANJA_TABLA = 'shadow-[inset_4px_0_0_0_var(--color-amber-300)]'
const ORO_FRANJA_LISTA = 'shadow-[inset_3px_0_0_0_var(--color-amber-300)]'

/* ------------------------------------------------------------------ */
/*  Empates                                                            */
/* ------------------------------------------------------------------ */

type FilaMarcada = {
  fila: FilaClasificacion
  /* El número a imprimir, o `null` si esta fila empata con la de arriba y lleva «=». */
  numero: number | null
  /* El puesto del grupo al que pertenece; es lo que lee un lector de pantalla en las
     filas que muestran «=», para que el empate se oiga y no solo se vea. */
  puestoGrupo: number
  /* Índice del grupo de PUNTOS —no de récord—, que es lo que alterna el tinte. */
  grupoPuntos: number
  /* Primera fila de su grupo de puntos: lleva la línea divisoria de arriba. */
  abreGrupoPuntos: boolean
}

/* Ordena y marca los empates. Son las dos decisiones que evitan publicar un ranking
   que no existe, así que van juntas y explicadas:

   1. SE REORDENA, a propósito. ATAK numera las filas 1…19 de corrido y dentro de un
      mismo puntaje NO agrupa por récord: al 2026-09-15, RAKU (1-2) le queda en medio
      a ocho equipos de 1-1. Respetando ese orden, dos equipos con el MISMO récord
      terminarían con números distintos —uno 7º y el otro 13º—, que es exactamente el
      ranking inventado que esta pantalla existe para no publicar. Se ordena por
      puntos descendente y, a igual puntaje, por derrotas ascendente: menos derrotas
      con los mismos puntos es menos partidos jugados, o sea mejor. `sort` es estable
      desde ES2019, así que dentro de un mismo récord se conserva el orden de ATAK,
      que es su desempate y no lo conocemos.

   2. EL NÚMERO SE SUPRIME EN EL EMPATE, y dos filas empatan cuando su renglón entero
      es idéntico: mismos PUNTOS y mismo RÉCORD V-D. Agrupar solo por puntos metería a
      un 2-1 en el mismo cajón que los 2-0 —en suizo a 3 puntos por victoria `points`
      es 3 × `wins` y no sabe nada de las derrotas—, y agrupar solo por récord dejaría
      empatadas a dos filas con puntajes distintos el día que los puntos dejen de salir
      de las victorias. Solo la primera fila de cada grupo lleva número; las demás
      llevan «=». El tinte de fondo sí alterna por PUNTOS, que es la lectura gruesa.

      La tercera clave del sort (`b.wins - a.wins`) no cambia NADA con los datos de hoy
      —verificado: salida idéntica con y sin ella— y está por lo mismo que la condición
      de `points`: sin ella, `(puntos, derrotas)` no es una clave total, y filas con la
      misma terna pueden quedar SEPARADAS por otra que se cuela en el medio. Con
      `[A 1-1 6pts, M 2-1 6pts, B 1-1 6pts]`, A y B —idénticas— salían 1º y 3º. Es el
      ranking inventado que esta función existe para no publicar, y aparecería sin
      romper el build el día que un bye, un walkover o una sanción desacoplen los
      puntos de las victorias. Con 19 equipos hay bye en cada ronda.

   No muta el arreglo que recibe: `filas` viene del estado de React. */
function marcarFilas(filas: FilaClasificacion[]): FilaMarcada[] {
  const ordenadas = [...filas].sort(
    (a, b) => b.points - a.points || a.losses - b.losses || b.wins - a.wins
  )

  let puestoGrupo = 1
  let grupoPuntos = 0

  return ordenadas.map((fila, i) => {
    const previa = ordenadas[i - 1]
    const mismoRecord =
      previa !== undefined &&
      previa.points === fila.points &&
      previa.wins === fila.wins &&
      previa.losses === fila.losses
    const abreGrupoPuntos = previa !== undefined && previa.points !== fila.points

    if (!mismoRecord) puestoGrupo = i + 1
    if (abreGrupoPuntos) grupoPuntos++

    return {
      fila,
      numero: mismoRecord ? null : i + 1,
      puestoGrupo,
      grupoPuntos,
      abreGrupoPuntos
    }
  })
}

/* `key` estable y única: el nombre del equipo alcanzaría hoy, pero nada garantiza que
   ATAK no repita uno, y una `key` duplicada hace que React reutilice la fila
   equivocada al reordenar. */
function clave(fila: FilaClasificacion): string {
  return `${fila.position}-${fila.team}`
}

function contar(n: number, singular: string, plural: string): string {
  return `${n} ${n === 1 ? singular : plural}`
}

/* ------------------------------------------------------------------ */
/*  Piezas compartidas                                                 */
/* ------------------------------------------------------------------ */

/* El título de sección canónico (`.titulo-seccion`, index.css). Lo comparten las dos
   variantes, así que también cambia en /torneos. */
function Encabezado() {
  return <h2 className="titulo-seccion mb-12">Clasificación</h2>
}

/* El marcador V-D, con la lectura larga para quien no ve la abreviatura. */
function Marcador({ fila }: { fila: FilaClasificacion }) {
  return (
    <>
      <span className="sr-only">
        {contar(fila.wins, 'victoria', 'victorias')},{' '}
        {contar(fila.losses, 'derrota', 'derrotas')}
      </span>
      <span aria-hidden="true">
        {fila.wins}-{fila.losses}
      </span>
    </>
  )
}

/* LA MARCA DEL CAMPEÓN DEL SPLIT (2026-12-20): el trofeo al lado del nombre del equipo que ganó
   la final, en las dos variantes. Sale del bracket (`campeonDe`, lo calcula la página), no de la
   tabla: marca a un EQUIPO, no un puesto, y por eso no contradice al bloque del campeón —que es
   lo que impedía poner trofeos acá antes—. En el acento del equipo (`datosDeEquipo`, el mismo
   del bloque del campeón), no en el oro de la punta: son dos lecturas distintas.
   El trofeo siempre; la palabra «Campeón», desde `sm`: a 320 la columna del nombre deja ~60 px y
   la caja con la palabra partía el renglón. El lector oye «2 DOPE (campeón del split)», como el
   «(ganó)» del cuadro (un `sr-only` en minúscula: el texto visible va en caja alta y Chromium
   lo expondría así; entre paréntesis porque el `sr-only` es absoluto y el árbol le antepone un
   espacio: con coma quedaba «2 DOPE , campeón»).
   12 px reales, en px: la raíz baja a 14 px bajo 768. El acento da ≥ 4,5:1 contra el fondo de
   referencia del sitio (lib/equipos.ts); sobre el oro de la tabla se midió aparte. */
function MarcaCampeon({ nombre }: { nombre: string }) {
  const { acento } = datosDeEquipo(nombre)
  return (
    <>
      <span className="sr-only">(campeón del split)</span>
      <span
        aria-hidden="true"
        className="-my-px ml-2 inline-flex shrink-0 items-center gap-1 rounded-sm border px-1 py-0 align-middle font-mono text-[12px] font-semibold uppercase leading-none tracking-[0.12em]"
        style={{ color: acento, borderColor: `${acento}66`, backgroundColor: `${acento}14` }}
      >
        <Trophy className="h-[13px] w-[13px] shrink-0" />
        <span className="hidden sm:inline">Campeón</span>
      </span>
    </>
  )
}

/* Esqueletos: misma geometría que el contenido real para que al llegar los datos no
   salte el layout. Molde de `EsqueletoGaleria`: `role="status"`, el texto en
   `sr-only` y las cajas con `aria-hidden` porque no significan nada.
   El número de filas es fijo porque antes de la respuesta no se sabe cuántos equipos
   hay — igual que la galería, que dibuja 8 huecos siempre. */
function EsqueletoTabla({ filas }: { filas: number }) {
  return (
    <div role="status">
      <span className="sr-only">Cargando la clasificación…</span>
      <div className="space-y-2" aria-hidden="true">
        {Array.from({ length: filas }, (_, i) => (
          <div
            key={i}
            className="h-11 animate-pulse rounded-lg border border-white/5 bg-white/[0.03]"
          />
        ))}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Variante completa (Torneos)                                        */
/* ------------------------------------------------------------------ */

const CELDA = 'px-2 py-3 sm:px-3 md:px-4'

/* Encabezado de columna: la abreviatura a la vista, la palabra entera para el lector
   de pantalla. Un «V» suelto no se entiende leído en voz alta. */
function Columna({ corto, largo, clase = '' }: { corto: string; largo?: string; clase?: string }) {
  return (
    <th
      scope="col"
      className={`${CELDA} ${clase} font-mono text-[12px] font-medium uppercase tracking-[0.15em] text-gray-300`}
    >
      {largo === undefined ? (
        corto
      ) : (
        <>
          <span className="sr-only">{largo}</span>
          <span aria-hidden="true">{corto}</span>
        </>
      )}
    </th>
  )
}

/* LEYENDA DE LA TABLA (desde el 2026-12-06). El dueño de la liga miró la tabla y no la
   entendió: «#», «=», «V», «D» y «Pts» eran cinco símbolos sin explicar, y el único texto
   que decía qué es el «=» estaba DEBAJO de 18 filas. La leyenda va ARRIBA y con el mismo
   dibujo que tiene cada símbolo en la tabla, así se aprende antes de leer.
   `aria-hidden` entera: para el lector de pantalla los encabezados ya dicen la palabra
   completa y cada «=» anuncia «Empatado en el puesto N»; repetirlo sería ruido. */
/* Desde el 2026-12-20 abre con la franja de ORO («puntaje más alto») y, si el campeón está en la
   tabla, con el trofeo; las dos van primero porque son lo primero que el ojo ve en la tabla. El
   texto de la leyenda pasó de `text-xs` (10,5 px reales en el teléfono, con la raíz de 14 px) a
   12 px en px. */
/* Bajo md (768) se ocultan «V», «D» y «Pts» (`max-md:hidden`): el encabezado de la tabla ya
   muestra esas siglas y el lector oye «Victorias / Derrotas / Puntos» por el `sr-only` de
   `Columna`. Sin ellas la leyenda baja de 173 a 100 px a 320 y de 145 a 72 a 375. */
function Leyenda({ conPunta, campeon }: { conPunta: boolean; campeon: string | null }) {
  const chip = 'inline-flex items-center gap-2 text-[12px] text-gray-300'
  const simbolo =
    'inline-flex h-6 min-w-6 items-center justify-center rounded-md border px-1 font-mono text-[12px]'
  return (
    <div
      className="mb-4 flex flex-wrap gap-x-5 gap-y-2 rounded-2xl border border-white/10 bg-black/30 px-4 py-3"
      aria-hidden="true"
    >
      {conPunta && (
        <span className={chip}>
          {/* Muestra de la fila: la franja de 4 px y el tinte, con el rombo de la marca en oro.
              Sin cifra adentro: un «1» se leería como puesto y un «Pts» repetiría la columna. */}
          <span className={`${simbolo} ${ORO_FRANJA_TABLA} border-amber-300/40 bg-amber-300/10 pl-[6px]`}>
            <span className="h-1.5 w-1.5 rotate-45 bg-amber-300" />
          </span>
          Puntaje más alto
        </span>
      )}
      {campeon !== null && (
        <span className={chip}>
          <span
            className={`${simbolo} border-current`}
            style={{ color: datosDeEquipo(campeon).acento }}
          >
            <Trophy className="h-[13px] w-[13px]" />
          </span>
          Campeón del split
        </span>
      )}
      <span className={chip}>
        <span className={`${simbolo} border-white/15 bg-white/5 text-white`}>#</span>
        Puesto
      </span>
      <span className={chip}>
        <span className={`${simbolo} border-dashed border-white/25 text-gray-300`}>=</span>
        Mismo récord: comparten puesto
      </span>
      <span className={`${chip} max-md:hidden`}>
        <span className={`${simbolo} border-white/15 text-gray-200`}>V</span>
        Victorias
      </span>
      <span className={`${chip} max-md:hidden`}>
        <span className={`${simbolo} border-white/15 text-gray-200`}>D</span>
        Derrotas
      </span>
      <span className={`${chip} max-md:hidden`}>
        <span className={`${simbolo} border-lqc-accent/40 text-lqc-accent`}>Pts</span>
        Puntos
      </span>
    </div>
  )
}

function TablaCompleta({
  standings,
  campeon
}: {
  standings: FilaClasificacion[]
  campeon: string | null
}) {
  const marcadas = marcarFilas(standings)
  /* Para la barra de puntos de cada fila. Es una proporción contra el puntaje más alto, no
     un dato nuevo: dice de un vistazo quién va arriba y cuánta distancia hay. */
  const maxPuntos = Math.max(1, ...standings.map((f) => f.points))
  /* LA PUNTA, en oro (ver ORO_FRANJA_TABLA). Si TODA la tabla comparte el puntaje más alto no
     hay punta —nadie va arriba de nadie— y no se pinta: un oro de punta a punta no distingue
     nada. El trofeo solo si el campeón aparece en la tabla con ese nombre exacto. */
  const hayPunta = marcadas.some((m) => m.grupoPuntos > 0)
  const campeonEnTabla =
    campeon !== null ? (standings.find((f) => mismoEquipo(f.team, campeon))?.team ?? null) : null

  return (
    <>
      <Leyenda conPunta={hayPunta} campeon={campeonEnTabla} />
      {/* Un <table> de verdad y no una grilla de <div>: es dato tabular, y es lo que
          deja que un lector de pantalla anuncie «Equipo, Mythical Dragons. Victorias,
          2» en vez de leer cinco números sueltos. Es la primera tabla del sitio.
          El borde redondeado vive en el contenedor con `overflow-hidden`: aplicárselo
          a la <table> deja las esquinas de las celdas asomando. Ese `overflow-hidden`
          RECORTA en vez de scrollear, así que el nombre del equipo lleva `break-words`:
          los nombres vienen de una API ajena y no tienen tope de largo, y uno de una
          sola palabra muy larga empujaría el ancho mínimo de la tabla hasta cortar la
          columna «Pts», que quedaría inalcanzable. */}
      <div className="overflow-hidden rounded-3xl border border-lqc-accent/20 bg-black/40 shadow-lqc-lg backdrop-blur-md">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">
            Clasificación del Split Otoño 2026. Los equipos con el mismo récord comparten
            puesto: solo el primero de cada grupo lleva número.
          </caption>
          <thead>
            <tr className="border-b border-lqc-accent/25 bg-lqc-900/60">
              <Columna corto="#" largo="Puesto" clase="w-12 text-center sm:w-14" />
              <Columna corto="Equipo" />
              <Columna corto="V" largo="Victorias" clase="w-10 text-center sm:w-12" />
              <Columna corto="D" largo="Derrotas" clase="w-10 text-center sm:w-12" />
              <Columna corto="Pts" largo="Puntos" clase="w-14 text-center sm:w-16" />
            </tr>
          </thead>
          <tbody>
            {marcadas.map(({ fila, numero, puestoGrupo, grupoPuntos, abreGrupoPuntos }) => {
              /* LA PUNTA —el grupo de puntos más alto, entero— va de ORO (ver
                 ORO_FRANJA_TABLA): franja de 4 px, tinte dorado, número y puntos en oro, barra
                 dorada y el nombre en blanco seminegrita. NUNCA una fila sola: con cuatro a 27
                 pts van los cuatro, cada uno con el número o el «=» que ya le da `marcarFilas`.
                 Ni corona ni «1.º»: al cierre del split esta tabla mezcla suizo y playoffs y el
                 campeón sale 4.º; un adorno de primer puesto contradiría al bloque del campeón.
                 El campeón lleva su propia marca (`MarcaCampeon`), esté donde esté. */
              const punta = hayPunta && grupoPuntos === 0
              return (
                <tr
                  key={clave(fila)}
                  className={[
                    /* El tinte alterna por grupo de PUNTOS y arranca encendido; la punta
                       cambia el azul por el oro, sin romper la alternancia de abajo. */
                    punta
                      ? `bg-amber-300/[0.07] ${ORO_FRANJA_TABLA} hover:bg-amber-300/[0.11]`
                      : grupoPuntos % 2 === 0
                        ? 'bg-blue-950/25 hover:bg-lqc-800/30'
                        : 'bg-transparent hover:bg-lqc-800/30',
                    /* La línea que cierra la punta, en oro: separa «la punta» de «le siguen». */
                    abreGrupoPuntos
                      ? grupoPuntos === 1 && hayPunta
                        ? 'border-t border-amber-300/30'
                        : 'border-t border-lqc-accent/20'
                      : '',
                    'transition-colors duration-200'
                  ].join(' ')}
                >
                  <td className={`${CELDA} text-center`}>
                    {numero !== null ? (
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border font-heading text-[12px] font-bold tabular-nums md:h-8 md:w-8 md:text-sm ${
                          punta
                            ? 'border-amber-300/60 bg-amber-300/15 text-amber-100'
                            : 'border-white/10 bg-white/5 text-gray-200'
                        }`}
                      >
                        {numero}
                      </span>
                    ) : (
                      <>
                        <span className="sr-only">Empatado en el puesto {puestoGrupo}</span>
                        <span
                          aria-hidden="true"
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border border-dashed font-mono text-sm md:h-8 md:w-8 ${
                            punta ? 'border-amber-300/45 text-amber-200' : 'border-white/25 text-gray-300'
                          }`}
                        >
                          =
                        </span>
                      </>
                    )}
                  </td>
                  <th
                    scope="row"
                    className={`${CELDA} font-sans text-sm md:text-base ${
                      punta ? 'font-semibold text-white' : 'font-medium text-gray-100'
                    }`}
                  >
                    {/* El logo va al lado del BLOQUE nombre + barra, no del renglón del
                        nombre: así sus 28 px caben en el alto que ya tenía la celda. El
                        `-my-1` es el margen que falta en móvil, donde el renglón es más bajo
                        (root de 14 px): sin él la fila crecía ~2 px. Decorativo: el nombre
                        está escrito al lado. */}
                    <div className="flex items-center gap-2.5">
                      <LogoEquipo nombre={fila.team} size={28} className="-my-1" />
                      <div className="min-w-0 flex-1 break-words">
                        {fila.team}
                        {fila.team === campeonEnTabla && <MarcaCampeon nombre={fila.team} />}
                        {/* Barra de puntos contra el puntaje más alto. Decorado: el número
                            exacto está en la columna Pts. */}
                        <span
                          className="mt-1.5 block h-1 overflow-hidden rounded-full bg-white/5"
                          aria-hidden="true"
                        >
                          <span
                            className={`block h-full rounded-full bg-gradient-to-r ${
                              punta ? 'from-amber-500 to-amber-200' : 'from-lqc-500 to-lqc-accent'
                            }`}
                            style={{ width: `${(fila.points / maxPuntos) * 100}%` }}
                          />
                        </span>
                      </div>
                    </div>
                  </th>
                  <td className={`${CELDA} text-center text-sm tabular-nums ${punta ? 'text-gray-100' : 'text-gray-300'}`}>
                    {fila.wins}
                  </td>
                  <td className={`${CELDA} text-center text-sm tabular-nums ${punta ? 'text-gray-100' : 'text-gray-300'}`}>
                    {fila.losses}
                  </td>
                  <td
                    className={`${CELDA} text-center font-heading font-bold tabular-nums ${
                      punta ? 'text-base text-amber-300 md:text-lg' : 'text-sm text-white md:text-base'
                    }`}
                  >
                    {fila.points}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* La nota NO es decorativa: sin ella el «=» es un símbolo sin significado, y la
          tabla volvería a leerse como un ranking de 1 a 19. */}
      <p className="mt-4 text-sm leading-relaxed text-gray-400">
        Los equipos con el mismo récord comparten puesto y se marcan con «=». El orden
        dentro de un grupo no es una posición: el desempate lo resuelve el pareo suizo.
      </p>
    </>
  )
}

/* ------------------------------------------------------------------ */
/*  Variante compacta (Home)                                           */
/* ------------------------------------------------------------------ */

/* PIEZAS HUD DEL BLOQUE COMPACTO (2026-12-16). Hasta esa fecha el bloque decía varias cosas a
   texto suelto —«4 equipos en la punta», los «18 pts · 4 equipos», la leyenda del pie— y su
   enlace era una pastilla genérica. Ahora habla el idioma de «Transmisión en Vivo» y de la
   tira de datos: rótulos en mono con el rombo de la marca, cajas con dos esquinas en chaflán
   (la MISMA pieza que el botón de Twitch: `.hud-chaflan*` en index.css, bloque «BOTÓN DE
   TWITCH») y un botón HUD. Solo presentación: los datos y su orden salen de la lógica de
   arriba, intacta. Sin animaciones continuas: lo único que se mueve es el botón, al pasar el
   mouse, con el foco o al apretarlo. */

/* Rótulo de sección dentro del bloque: el rombo de la marca y el texto en mono, caja alta.
   El rombo va `aria-hidden`; el texto se lee como antes. */
/* Desde el 2026-12-20, con `oro` para el rótulo de la punta («Puntaje más alto»), y en 12 px
   reales (antes `text-[11px]`, que en el teléfono queda igual: es px). */
function Rotulo({
  children,
  className = '',
  oro = false
}: {
  children: ReactNode
  className?: string
  oro?: boolean
}) {
  return (
    <p
      className={`flex items-center gap-1.5 font-mono text-[12px] uppercase tracking-[0.2em] ${
        oro ? 'text-amber-300' : 'text-lqc-accent'
      } ${className}`}
    >
      <span
        className={`h-1.5 w-1.5 shrink-0 rotate-45 ${oro ? 'bg-amber-300' : 'bg-lqc-accent'}`}
        aria-hidden="true"
      />
      {children}
    </p>
  )
}

/* Caja con dos esquinas en chaflán: el anillo del borde, el relleno —con lo decorativo que
   vaya recortado por el mismo chaflán— y el contenido encima. Los fondos van en clases
   ENTERAS que pasa quien la usa (Tailwind solo genera las que encuentra escritas). */
function CajaChaflan({
  tamano,
  borde,
  relleno,
  decorado,
  className = '',
  children
}: {
  tamano: 'chico' | 'medio'
  borde: string
  relleno: string
  decorado?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`hud-chaflan ${tamano === 'chico' ? 'hud-chaflan-chico' : 'hud-chaflan-medio'} relative ${className}`}>
      <span className={`hud-chaflan-borde ${borde}`} aria-hidden="true" />
      <span className={`hud-chaflan-relleno ${relleno}`} aria-hidden="true">
        {decorado}
      </span>
      <div className="relative">{children}</div>
    </div>
  )
}

/* LA CAJA «EN LA PUNTA», junto al marcador grande y dentro de su mismo panel —al lado en el
   teléfono, debajo desde md—: es la segunda mitad de ese dato (cuántos tienen ese puntaje),
   así que comparte panel y cian, y no flota aparte. Baja a propósito (2026-12-16): el bloque
   no debe crecer más del 15 % contra el de texto suelto. Fondo tintado de cian, borde que se
   apaga hacia abajo y un tic de acento arriba a la izquierda, pegado al chaflán.
   · 2 o más: el número grande y «EN LA PUNTA» en el teléfono o «EQUIPOS EN LA PUNTA» desde
     md. Con 8 o menos, un rombo por equipo
     (`aria-hidden`: el número ya lo dice). Con más de 8 —el modo `resumir`— sin rombos: doce
     rombos serían otra vez la lista que ese modo existe para no mostrar.
   · 1: «LÍDER» solo, SIN el «1». El número no suma nada que la palabra no diga —un líder es
     uno—, y un «1» suelto debajo de «27 pts» se lee como un puesto («1.º») o como otro
     puntaje. La palabra va en la tipografía del número para que la caja pese lo mismo.
   La lectura es LITERALMENTE la de antes —«4 equipos en la punta» o «Líder»— porque va en
   un `sr-only` aparte y lo visual es `aria-hidden`: Chromium expone el texto con su
   `text-transform`, y sin esto el lector recibía «EQUIPOS EN LA PUNTA» partido del «4». */
/* Desde el 2026-12-20 va de ORO, como todo lo de la punta (ver ORO_FRANJA_TABLA): borde, tinte,
   tic, rótulo y rombos. «en la punta» pasó de 11 a 12 px; para que siga en un renglón la caja
   del teléfono pasó de 10 a 11rem. Sin punta (`oro` en false: toda la tabla con el mismo
   puntaje) vuelve al cian de antes. */
function CajaPunta({ cantidad, resumir, oro }: { cantidad: number; resumir: boolean; oro: boolean }) {
  return (
    <CajaChaflan
      tamano="medio"
      borde={
        oro
          ? 'bg-gradient-to-b from-amber-300/70 to-amber-300/15'
          : 'bg-gradient-to-b from-lqc-accent/70 to-lqc-accent/15'
      }
      relleno={oro ? 'bg-amber-300/[0.08]' : 'bg-lqc-accent/[0.08]'}
      decorado={<span className={`absolute left-0 top-0 h-0.5 w-12 ${oro ? 'bg-amber-300' : 'bg-lqc-accent'}`} />}
      className="max-w-[11rem] text-left md:mt-3 md:max-w-none"
    >
      <p className="sr-only">
        {cantidad === 1 ? 'Líder' : `${contar(cantidad, 'equipo', 'equipos')} en la punta`}
      </p>
      {cantidad === 1 ? (
        <p
          className={`px-3.5 py-2 font-heading text-lg font-black uppercase leading-none tracking-[0.12em] ${oro ? 'text-amber-100' : 'text-white'}`}
          aria-hidden="true"
        >
          Líder
        </p>
      ) : (
        <p className="flex items-center gap-2.5 px-3 py-1.5" aria-hidden="true">
          <span className="font-heading text-2xl font-black leading-none tabular-nums text-white">
            {cantidad}
          </span>{' '}
          <span className="flex min-w-0 flex-col gap-1">
            {/* Hasta md la caja va al lado del número: «equipos en la punta» se partía en dos
                renglones. Ahí basta «en la punta» —el «equipos» lo dice el
                número grande—; desde md, columna propia, va la frase entera. Es solo lo
                visual: la lectura es el `sr-only` de arriba. */}
            <span
              className={`font-mono text-[12px] uppercase leading-tight tracking-[0.12em] ${oro ? 'text-amber-200' : 'text-lqc-accent'}`}
            >
              <span className="hidden md:inline">equipos </span>en la punta
            </span>
            {!resumir && (
              <span className="flex flex-wrap gap-1.5">
                {Array.from({ length: cantidad }, (_, i) => (
                  <span key={i} className={`h-1.5 w-1.5 rotate-45 ${oro ? 'bg-amber-300' : 'bg-lqc-accent'}`} />
                ))}
              </span>
            )}
          </span>
        </p>
      )}
    </CajaChaflan>
  )
}

/* Una etiqueta de la leyenda del pie: la abreviatura en su cajita de cian y lo que significa
   al lado. Va dentro de un contenedor `aria-hidden`, como la leyenda de antes.
   Sigla y texto a 12 px en px (antes 11 y `text-xs`, que con la raíz de 14 del teléfono daba
   10,5). A 12 las dos etiquetas suman 255 px: caben en un renglón desde ~340 px de ancho; de
   320 a ~339 la segunda baja a un renglón propio (+29 px de alto del pie, medido el
   2026-12-20: 27 por el renglón nuevo y 2 por el interlineado de 16). Se aceptó ese costo antes que recortar texto o apretar los rellenos. El
   interlineado va fijo en 16 px, el que daba `text-xs` en escritorio: sin él heredaría 1,5. */
function Etiqueta({ sigla, children }: { sigla: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-stretch overflow-hidden rounded-sm border border-white/10 bg-black/40 text-[12px]/[16px]">
      <span className="flex items-center bg-lqc-accent/15 px-1.5 font-mono text-[12px] font-medium tracking-wider text-lqc-accent">
        {sigla}
      </span>
      <span className="px-2 py-0.5 text-gray-300">{children}</span>
    </span>
  )
}

const ESCALONES_POR_FILA_TEL = 3
const ESCALONES_POR_FILA_SM = 5

/* Reparte `n` cajas en filas de a lo sumo `max`, lo más parejo posible y con las filas más
   llenas primero: 5 en 3 → filas de 3 + 2; 7 → 3 + 2 + 2; 8 → 3 + 3 + 2; 4 → 2 + 2. Con
   `max` ≥ 3 nunca deja una fila de una sola caja, salvo que `n` sea 1 (con `max` 2 y `n`
   impar sería inevitable). Devuelve un valor POR CAJA: cuántas comparten su fila (5 en 3 →
   [3, 3, 3, 2, 2]). Si todo entra en una fila devuelve `max` para todas, así una fila única
   conserva el ancho de columna en vez de estirar dos cajas a media pantalla. */
function cajasPorFila(n: number, max: number): number[] {
  const filas = Math.ceil(n / max)
  if (filas <= 1) return Array.from({ length: n }, () => max)
  const base = Math.floor(n / filas)
  const conUnaMas = n % filas
  const porCaja: number[] = []
  for (let f = 0; f < filas; f++) {
    const k = f < conUnaMas ? base + 1 : base
    for (let i = 0; i < k; i++) porCaja.push(k)
  }
  return porCaja
}

function BloqueCompacto({
  standings,
  campeon
}: {
  standings: FilaClasificacion[]
  campeon: string | null
}) {
  const marcadas = marcarFilas(standings)
  /* El grupo puntero es el grupo de PUNTOS 0, no «las primeras cinco filas». Hoy son
     seis equipos con 6 pts —cinco de 2-0 y uno de 2-1— y cortar en cinco partiría un
     empate al medio, publicando un quinto y un sexto puesto que la liga no declaró. */
  const punteros = marcadas.filter((m) => m.grupoPuntos === 0)
  const puntos = punteros[0]?.fila.points ?? 0
  const resto = standings.length - punteros.length
  const resumir = punteros.length > TOPE_GRUPO_PUNTERO
  /* LA PUNTA, igual que en la tabla completa (`hayPunta` de TablaCompleta): si TODA la tabla
     comparte el puntaje más alto no hay punta y el bloque se ve como antes, en cian. Sin esto la
     portada pintaba de oro «19 en la punta» mientras /torneos no pintaba nada. */
  const hayPunta = marcadas.some((m) => m.grupoPuntos > 0)

  /* «Le siguen»: el resto de la tabla resumido por ESCALONES DE PUNTOS —«18 pts · 4
     equipos»—, sin nombrar a nadie. Es la misma lectura gruesa por puntos con la que
     alterna el tinte de la tabla completa, así que no inventa ningún orden: dice cuántos
     equipos hay en cada puntaje. Reemplaza al «+ 14 equipos» suelto, que no decía nada de
     la forma de la tabla. */
  const escalones: { puntos: number; equipos: number }[] = []
  for (const m of marcadas) {
    if (m.grupoPuntos === 0) continue
    const ultimo = escalones[escalones.length - 1]
    if (ultimo !== undefined && ultimo.puntos === m.fila.points) ultimo.equipos++
    else escalones.push({ puntos: m.fila.points, equipos: 1 })
  }
  /* Cuántas cajas comparte la fila de cada escalón: tres por fila como máximo en el
     teléfono, cinco desde sm (ver la lista, más abajo). */
  const porFilaTel = cajasPorFila(escalones.length, ESCALONES_POR_FILA_TEL)
  const porFilaSm = cajasPorFila(escalones.length, ESCALONES_POR_FILA_SM)
  const variasFilasTel = escalones.length > ESCALONES_POR_FILA_TEL
  const variasFilasSm = escalones.length > ESCALONES_POR_FILA_SM

  return (
    <div className="relative overflow-hidden rounded-3xl border border-lqc-accent/20 bg-gradient-to-br from-lqc-800/40 via-lqc-900/60 to-black/70 shadow-lqc-lg backdrop-blur-md">
      <div
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-lqc-accent/60 to-transparent"
        aria-hidden="true"
      />

      <div className="grid md:grid-cols-[15rem_1fr]">
        {/* EL MARCADOR GRANDE: el puntaje de arriba y cuántos lo tienen. Es lo primero que
            se lee y responde «quién va arriba» sin una sola fila.
            «N equipos en la punta», NO «N equipos empatados». El grupo puntero se arma por
            PUNTOS, y por puntos pueden entrar récords distintos: llamarlos empatados diría
            justo lo contrario de lo que la tabla de /torneos declara a dos clics —allá un
            récord distinto lleva su propio número—. Las dos pantallas se contradecirían, y
            la que más se ve es esta. El récord de cada uno está a la derecha de su nombre.
            Ni corona ni «1.º»: al cierre del split el campeón puede no estar en este grupo,
            y el bloque del campeón está justo arriba. El campeón, si está en la lista, lleva
            su trofeo (`MarcaCampeon`) junto al nombre.
            Desde el 2026-12-20 la punta entera va de ORO (ver ORO_FRANJA_TABLA): el rótulo, la
            cifra con su resplandor, la caja «en la punta» y la franja de cada equipo. «Le
            siguen» queda en cian y blanco: la jerarquía es punta > le siguen > enlace. Todo ese
            oro depende de `hayPunta`: sin punta, cian como antes. */}
        <div className="flex flex-col justify-center gap-1 border-b border-white/10 bg-black/25 px-6 py-5 text-center md:border-b-0 md:border-r md:px-8 md:py-6 md:text-left">
          <Rotulo oro={hayPunta} className="justify-center md:justify-start">Puntaje más alto</Rotulo>
          {/* En el teléfono el número y la caja van lado a lado, como un marcador: apilados
              sumaban casi 50 px de alto. Si no entran (un puntaje de tres cifras en una
              pantalla angosta), `flex-wrap` baja la caja: nunca hay scroll horizontal. Desde
              md la columna es angosta y vuelven a apilarse. */}
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 md:block">
            <p
              className={`shrink-0 font-heading font-black leading-none ${
                hayPunta
                  ? 'text-amber-200 [filter:drop-shadow(0_0_18px_rgba(255,210,48,0.35))]'
                  : 'text-white [filter:drop-shadow(0_0_18px_rgba(0,212,255,0.45))]'
              }`}
            >
              <span className="text-6xl tabular-nums md:text-7xl">{puntos}</span>
              <span className="ml-2 text-xl text-gray-300">pts</span>
            </p>
            <CajaPunta cantidad={punteros.length} resumir={resumir} oro={hayPunta} />
          </div>
        </div>

        <div className="px-6 py-5 md:px-8 md:py-6">
          {/* Pasado el tope NO se nombra a nadie: cualquier subconjunto sería un recorte
              arbitrario dentro del empate, que es justo lo que este bloque existe para no
              hacer. Queda el marcador de la izquierda —que ya dice cuántos son y con
              cuántos puntos— y el enlace a la tabla completa. */}
          {resumir ? null : (
            <>
              {/* Rótulos de columna: sin ellos «9-2» es un número suelto. `aria-hidden`
                  porque cada récord ya trae su lectura larga en `sr-only`. Desde el
                  2026-12-16 son una cabecera de tabla HUD: el rombo de la marca y una línea de
                  base, en vez de dos palabras sueltas. A 12 px reales desde el 2026-12-20. */}
              <div
                className={`mb-2 flex items-center justify-between border-b pb-1.5 font-mono text-[12px] uppercase tracking-[0.15em] text-gray-300 ${
                  hayPunta ? 'border-amber-300/20' : 'border-lqc-accent/15'
                }`}
                aria-hidden="true"
              >
                <span className="flex items-center gap-2">
                  <span className={`h-1.5 w-1.5 rotate-45 ${hayPunta ? 'bg-amber-300/80' : 'bg-lqc-accent/70'}`} />
                  Equipo
                </span>
                <span>V-D</span>
              </div>
              <ul className="space-y-2">
                {punteros.map(({ fila }) => (
                  <li
                    key={clave(fila)}
                    className={`flex items-center justify-between gap-4 rounded-xl border px-4 py-2.5 ${
                      hayPunta
                        ? `border-amber-300/20 bg-gradient-to-r from-amber-300/[0.09] to-white/[0.03] ${ORO_FRANJA_LISTA}`
                        : 'border-white/10 bg-white/[0.04] shadow-[inset_3px_0_0_0_#00d4ff]'
                    }`}
                  >
                    {/* `-my-1`: el logo de 28 px no estira la fila, que mide lo que el
                        renglón de texto más su padding (ver la tabla completa). */}
                    <span className="flex min-w-0 items-center gap-2.5">
                      <LogoEquipo nombre={fila.team} size={28} className="-my-1" />
                      <span
                        className={`min-w-0 break-words ${hayPunta ? 'font-semibold text-white' : 'font-medium text-gray-100'}`}
                      >
                        {fila.team}
                        {campeon !== null && mismoEquipo(fila.team, campeon) && <MarcaCampeon nombre={fila.team} />}
                      </span>
                    </span>
                    <span
                      className={`shrink-0 rounded-md border bg-black/40 px-2 py-0.5 font-mono text-sm tabular-nums ${
                        hayPunta ? 'border-amber-300/25 text-amber-100' : 'border-white/10 text-gray-200'
                      }`}
                    >
                      <Marcador fila={fila} />
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}

          {resto > 0 && (
            <div className={resumir ? '' : 'mt-5'}>
              <Rotulo>Le siguen</Rotulo>
              {/* Cada escalón es una caja: los puntos grandes, cuántos equipos debajo y una
                  barra fina con su proporción contra el puntaje más alto (decorativa). La
                  caja se lee con la MISMA frase de antes, «18 pts · 4 equipos», en `sr-only`;
                  lo visual va `aria-hidden` para que no se lea dos veces ni partido.
                  La barra no divide por cero: con el puntaje más alto en 0 —todos en 0-1, que
                  puede pasar— mide 0, igual que un escalón de 0 pts; y se acota a [0, 1] por
                  si algún día llegan puntos negativos (una sanción).
                  FILAS PAREJAS, nunca una caja huérfana (2026-12-16): a lo sumo TRES por fila
                  en el teléfono y CINCO desde sm, y `cajasPorFila` reparte las cajas en filas
                  lo más parejas posible, las más llenas primero (5 → 3 + 2, 7 → 3 + 2 + 2;
                  desde sm 6 → 3 + 3, 8 → 4 + 4). Con la grilla de antes —cuatro por fila en el
                  teléfono, columnas automáticas desde sm— cinco escalones dejaban el último
                  solo en una segunda fila, y a 360 px las cajas de a cuatro dejaban «12
                  equipos» a 6 px del borde. Ni `auto-fit` ni `flex-grow` solos lo evitan
                  (4 en tres columnas sigue dando 3 + 1), por eso el reparto se calcula acá.
                  Cada <li> recibe por variable cuántas cajas comparten su fila (`--k-tel`,
                  `--k-sm`) y toma de base esa fracción del ancho menos los huecos; medio píxel
                  de margen para que el redondeo no la empuje a la fila siguiente, que `grow`
                  devuelve. Si todo entra en una fila, cada caja mide una columna (1/3 o 1/5)
                  y no se estira: un escalón solo no ocupa media pantalla.
                  La BARRA no se mide contra su caja sino contra el ancho de UNA columna:
                  `--max` (las mismas constantes del reparto) y el ancho de la lista en `cqw`,
                  por eso la lista es `@container`. Las cajas de una fila corta crecen, y una
                  barra al 55 % de una caja ancha medía más píxeles que una al 66 % de una
                  angosta: un escalón más bajo dibujaba la barra más larga. Así todas usan la
                  misma escala, y en una caja estirada el riel no llega al borde derecho. El
                  riel resta 2 px porque arranca dentro del relleno (`inset: 1px`), que mide
                  la columna menos 2: así una caja de una columna lo muestra entero.
                  «N equipos» va en Inter minúscula y sin cortar: en JetBrains Mono caja alta
                  «10 EQUIPOS» mide 70 px y no entraba en las cajas angostas.
                  Los puntos van en Inter y no en Orbitron: el 0 de Orbitron lleva barra y a este
                  tamaño se lee «Ø» (un escalón de 0 pts existe). Orbitron queda para las cifras
                  grandes del marcador. */}
              <ul
                className="@container mt-2 flex flex-wrap gap-(--hueco) [--hueco:calc(var(--spacing)*1.5)] [--max:var(--max-tel)] sm:[--hueco:calc(var(--spacing)*2)] sm:[--max:var(--max-sm)]"
                style={{ '--max-tel': ESCALONES_POR_FILA_TEL, '--max-sm': ESCALONES_POR_FILA_SM } as CSSProperties}
              >
                {escalones.map((e, i) => {
                  const fraccion =
                    puntos > 0 && Number.isFinite(e.puntos / puntos)
                      ? Math.min(1, Math.max(0, e.puntos / puntos))
                      : 0
                  return (
                    <li
                      key={e.puntos}
                      className={`basis-[calc((100%_-_(var(--k)_-_1)_*_var(--hueco))_/_var(--k)_-_0.5px)] [--k:var(--k-tel)] sm:[--k:var(--k-sm)] ${variasFilasTel ? 'grow' : 'grow-0'} ${variasFilasSm ? 'sm:grow' : 'sm:grow-0'}`}
                      style={{ '--k-tel': porFilaTel[i], '--k-sm': porFilaSm[i] } as CSSProperties}
                    >
                      <CajaChaflan
                        tamano="chico"
                        borde="bg-white/15"
                        relleno="bg-black/35"
                        decorado={
                          <span className="absolute bottom-0 left-0 h-0.5 w-[calc((100cqw_-_(var(--max)_-_1)_*_var(--hueco))_/_var(--max)_-_2px)] bg-white/10">
                            <span
                              className="block h-full bg-gradient-to-r from-lqc-500 to-lqc-accent"
                              style={{ width: `${fraccion * 100}%` }}
                            />
                          </span>
                        }
                      >
                        <span className="sr-only">
                          {e.puntos} pts · {contar(e.equipos, 'equipo', 'equipos')}
                        </span>
                        <span className="block px-1.5 pb-1.5 pt-1 sm:px-2" aria-hidden="true">
                          <span className="block leading-none">
                            <span className="text-lg font-bold tabular-nums text-white">
                              {e.puntos}
                            </span>
                            <span className="ml-1 text-xs text-gray-300">pts</span>
                          </span>
                          <span className="mt-0.5 block whitespace-nowrap text-xs leading-tight text-gray-300">
                            {contar(e.equipos, 'equipo', 'equipos')}
                          </span>
                        </span>
                      </CajaChaflan>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2.5 border-t border-white/10 bg-black/30 px-6 py-3 sm:flex-row sm:items-center sm:justify-between md:px-8">
        {/* Qué mide cada cosa, en dos etiquetas: la abreviatura y su significado. `aria-hidden`
            porque los récords ya se leen completos («9 victorias, 2 derrotas»). */}
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1.5" aria-hidden="true">
          <Etiqueta sigla="V-D">victorias y derrotas</Etiqueta>
          <Etiqueta sigla="PTS">puntos</Etiqueta>
        </p>
        {/* BOTÓN HUD, secundario: la acción primaria de la portada no es esta, así que va con
            relleno oscuro translúcido y solo el borde en color, como el de Twitch en su
            variante secundaria (mismas capas: anillo, relleno y contenido; ver BotonTwitch.tsx).
            En hover con mouse y en foco de teclado el borde se enciende en cian y el chevron se
            corre 4 px; al apretar, `scale(0.98)`. Todo eso vive en index.css (`.boton-hud`),
            con el hover dentro de `(hover: hover) and (pointer: fine)`.
            `min-h-[44px]` en px y no `min-h-11`: con la raíz de 14 px del teléfono, 2,75 rem
            dan 38,5 px, debajo del objetivo táctil de 44. Sin `aria-label`: el nombre es el
            texto visible. Es un <a>: `text-gray-100` pisa el color base de los enlaces,
            `after:hidden` la barra de `a::after`, y el anillo de foco va explícito (no se
            recorta: el `clip-path` está en las capas, no en el <a>). */}
        <Link
          to="/torneos"
          className="boton-hud hud-chaflan hud-chaflan-medio relative inline-flex min-h-[44px] items-center justify-center gap-2 self-start px-5 py-2.5 text-sm font-medium text-gray-100 [-webkit-tap-highlight-color:transparent] after:hidden focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-lqc-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-black sm:self-auto"
        >
          <span className="hud-chaflan-borde bg-gradient-to-br from-lqc-accent/60 to-lqc-500/50" aria-hidden="true">
            <span className="hud-chaflan-luz bg-lqc-accent" />
          </span>
          <span
            className="hud-chaflan-relleno bg-gradient-to-r from-lqc-800/60 via-lqc-900/60 to-black/40"
            aria-hidden="true"
          />
          <span className="relative">Ver clasificación completa</span>
          <ChevronRight className="boton-hud-flecha relative h-4 w-4 shrink-0 text-lqc-accent" aria-hidden="true" />
        </Link>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Componente                                                         */
/* ------------------------------------------------------------------ */

/* `torneo` y `cargando` llegan por props y NO se piden acá: los pide la página con
   `useTorneoAtak()`, porque en Torneos el mismo dato lo comparte la fila de metadatos
   del split. Este componente es solo presentación.
   `campeon` (2026-12-20): el nombre del ganador de la final, tal como lo escribe ATAK, o `null`
   sin cuadro o sin final jugada. Lo calcula la página con `campeonDe` (ya lo tenía para el bloque
   del campeón) y acá solo pone el trofeo junto a ese nombre (`MarcaCampeon`). */
export default function Clasificacion({
  variante,
  torneo,
  cargando,
  campeon = null
}: {
  variante: 'completa' | 'compacta'
  torneo: TorneoAtak | null
  cargando: boolean
  campeon?: string | null
}) {
  const completa = variante === 'completa'
  /* `some(...)` y no `length > 0`: un split recién sembrado puede devolver las 19 filas
     en 0-0 y 0 pts. Eso no es una clasificación, es la lista de inscritos con ceros — y
     pintada dejaría a los 19 equipos compartiendo el 1º puesto y a la portada diciendo
     «19 equipos en la punta — 0 pts». Alcanza con que UNO haya jugado. */
  const hayDatos =
    torneo !== null && torneo.standings.some((f) => f.wins + f.losses > 0)

  /* Sin datos y sin carga en curso, no se pinta NADA: ni <section>, ni encabezado, ni
     aviso. La página queda como si esta sección no existiera. Cubre los tres casos: la
     API falló, `standings` vino vacío, o el torneo no jugó todavía ninguna jornada.
     Un <h2> sobre un contenedor vacío es peor que no tener la sección. */
  if (!hayDatos && !cargando) return null

  return (
    <section className={completa ? 'pb-20' : 'py-20 bg-black/20'}>
      <div className="container mx-auto px-6 max-w-4xl">
        <Encabezado />
        {hayDatos ? (
          completa ? (
            <TablaCompleta standings={torneo.standings} campeon={campeon} />
          ) : (
            <BloqueCompacto standings={torneo.standings} campeon={campeon} />
          )
        ) : (
          <EsqueletoTabla filas={completa ? 10 : 6} />
        )}
      </div>
    </section>
  )
}
