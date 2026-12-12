import { Link } from 'react-router-dom'
import type { FilaClasificacion, TorneoAtak } from '../lib/atak'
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
      className={`${CELDA} ${clase} font-mono text-[11px] font-medium uppercase tracking-[0.15em] text-gray-300`}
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
function Leyenda() {
  const chip = 'inline-flex items-center gap-2 text-xs text-gray-300'
  const simbolo =
    'inline-flex h-6 min-w-6 items-center justify-center rounded-md border px-1 font-mono text-[11px]'
  return (
    <div
      className="mb-4 flex flex-wrap gap-x-5 gap-y-2 rounded-2xl border border-white/10 bg-black/30 px-4 py-3"
      aria-hidden="true"
    >
      <span className={chip}>
        <span className={`${simbolo} border-white/15 bg-white/5 text-white`}>#</span>
        Puesto
      </span>
      <span className={chip}>
        <span className={`${simbolo} border-dashed border-white/25 text-gray-300`}>=</span>
        Mismo récord que el de arriba: comparten puesto
      </span>
      <span className={chip}>
        <span className={`${simbolo} border-white/15 text-gray-200`}>V</span>
        Victorias
      </span>
      <span className={chip}>
        <span className={`${simbolo} border-white/15 text-gray-200`}>D</span>
        Derrotas
      </span>
      <span className={chip}>
        <span className={`${simbolo} border-lqc-accent/40 text-lqc-accent`}>Pts</span>
        Puntos
      </span>
    </div>
  )
}

function TablaCompleta({ standings }: { standings: FilaClasificacion[] }) {
  const marcadas = marcarFilas(standings)
  /* Para la barra de puntos de cada fila. Es una proporción contra el puntaje más alto, no
     un dato nuevo: dice de un vistazo quién va arriba y cuánta distancia hay. */
  const maxPuntos = Math.max(1, ...standings.map((f) => f.points))

  return (
    <>
      <Leyenda />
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
              /* El grupo de puntos más alto lleva un filo cian a la izquierda: «estos van
                 arriba». NI corona, NI trofeo, NI «líder»: al cierre del split esta tabla
                 mezcla suizo y playoffs y el campeón sale 4.º; un adorno de primer puesto
                 contradiría al bloque del campeón. */
              const punteros = grupoPuntos === 0
              return (
                <tr
                  key={clave(fila)}
                  className={[
                    /* El tinte alterna por grupo de PUNTOS y arranca encendido, así el
                       grupo puntero queda destacado sin necesidad de un caso especial
                       que diga «el primero va distinto». */
                    grupoPuntos % 2 === 0 ? 'bg-blue-950/25' : 'bg-transparent',
                    abreGrupoPuntos ? 'border-t border-lqc-accent/20' : '',
                    punteros ? 'shadow-[inset_3px_0_0_0_#00d4ff]' : '',
                    'transition-colors duration-200 hover:bg-lqc-800/30'
                  ].join(' ')}
                >
                  <td className={`${CELDA} text-center`}>
                    {numero !== null ? (
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border font-heading text-xs font-bold tabular-nums md:h-8 md:w-8 md:text-sm ${
                          punteros
                            ? 'border-lqc-accent/50 bg-lqc-accent/10 text-white'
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
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-dashed border-white/25 font-mono text-sm text-gray-300 md:h-8 md:w-8"
                        >
                          =
                        </span>
                      </>
                    )}
                  </td>
                  <th
                    scope="row"
                    className={`${CELDA} font-sans text-sm font-medium text-gray-100 md:text-base`}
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
                        {/* Barra de puntos contra el puntaje más alto. Decorado: el número
                            exacto está en la columna Pts. */}
                        <span
                          className="mt-1.5 block h-1 overflow-hidden rounded-full bg-white/5"
                          aria-hidden="true"
                        >
                          <span
                            className="block h-full rounded-full bg-gradient-to-r from-lqc-500 to-lqc-accent"
                            style={{ width: `${(fila.points / maxPuntos) * 100}%` }}
                          />
                        </span>
                      </div>
                    </div>
                  </th>
                  <td className={`${CELDA} text-center text-sm tabular-nums text-gray-300`}>
                    {fila.wins}
                  </td>
                  <td className={`${CELDA} text-center text-sm tabular-nums text-gray-300`}>
                    {fila.losses}
                  </td>
                  <td
                    className={`${CELDA} text-center font-heading text-sm font-bold tabular-nums md:text-base ${
                      punteros ? 'text-lqc-accent' : 'text-white'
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

function BloqueCompacto({ standings }: { standings: FilaClasificacion[] }) {
  const marcadas = marcarFilas(standings)
  /* El grupo puntero es el grupo de PUNTOS 0, no «las primeras cinco filas». Hoy son
     seis equipos con 6 pts —cinco de 2-0 y uno de 2-1— y cortar en cinco partiría un
     empate al medio, publicando un quinto y un sexto puesto que la liga no declaró. */
  const punteros = marcadas.filter((m) => m.grupoPuntos === 0)
  const puntos = punteros[0]?.fila.points ?? 0
  const resto = standings.length - punteros.length
  const resumir = punteros.length > TOPE_GRUPO_PUNTERO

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
            Ni corona ni trofeo: al cierre del split el campeón puede no estar en este grupo,
            y el bloque del campeón está justo arriba. */}
        <div className="flex flex-col justify-center gap-1 border-b border-white/10 bg-black/25 p-6 text-center md:border-b-0 md:border-r md:p-8 md:text-left">
          <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-lqc-accent">
            Puntaje más alto
          </p>
          <p className="font-heading font-black leading-none text-white [filter:drop-shadow(0_0_18px_rgba(0,212,255,0.45))]">
            <span className="text-6xl tabular-nums md:text-7xl">{puntos}</span>
            <span className="ml-2 text-xl text-gray-300">pts</span>
          </p>
          <p className="mt-1 text-sm text-gray-200">
            {punteros.length === 1
              ? 'Líder'
              : `${contar(punteros.length, 'equipo', 'equipos')} en la punta`}
          </p>
        </div>

        <div className="p-6 md:p-8">
          {/* Pasado el tope NO se nombra a nadie: cualquier subconjunto sería un recorte
              arbitrario dentro del empate, que es justo lo que este bloque existe para no
              hacer. Queda el marcador de la izquierda —que ya dice cuántos son y con
              cuántos puntos— y el enlace a la tabla completa. */}
          {resumir ? null : (
            <>
              {/* Rótulos de columna: sin ellos «9-2» es un número suelto. `aria-hidden`
                  porque cada récord ya trae su lectura larga en `sr-only`. */}
              <div
                className="mb-2 flex justify-between font-mono text-[11px] uppercase tracking-[0.15em] text-gray-300"
                aria-hidden="true"
              >
                <span>Equipo</span>
                <span>V-D</span>
              </div>
              <ul className="space-y-2">
                {punteros.map(({ fila }) => (
                  <li
                    key={clave(fila)}
                    className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 shadow-[inset_3px_0_0_0_#00d4ff]"
                  >
                    {/* `-my-1`: el logo de 28 px no estira la fila, que mide lo que el
                        renglón de texto más su padding (ver la tabla completa). */}
                    <span className="flex min-w-0 items-center gap-2.5">
                      <LogoEquipo nombre={fila.team} size={28} className="-my-1" />
                      <span className="min-w-0 break-words font-medium text-gray-100">
                        {fila.team}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-md border border-white/10 bg-black/40 px-2 py-0.5 font-mono text-sm tabular-nums text-gray-200">
                      <Marcador fila={fila} />
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}

          {resto > 0 && (
            <div className={resumir ? '' : 'mt-6'}>
              <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-gray-300">
                Le siguen
              </p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {escalones.map((e) => (
                  <li
                    key={e.puntos}
                    className="rounded-lg border border-white/10 bg-black/30 px-2.5 py-1 text-xs text-gray-300"
                  >
                    <span className="font-heading font-bold text-white">{e.puntos}</span> pts ·{' '}
                    {contar(e.equipos, 'equipo', 'equipos')}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-white/10 bg-black/30 px-6 py-4 sm:flex-row sm:items-center sm:justify-between md:px-8">
        {/* Qué mide cada cosa, dicho con palabras. `aria-hidden` porque los récords ya se
            leen completos («9 victorias, 2 derrotas»). */}
        <p className="text-xs text-gray-300" aria-hidden="true">
          V-D: victorias y derrotas · pts: puntos
        </p>
        {/* Secundario, no CTA: la acción primaria de la portada no es esta. Es un <a>:
            `text-gray-200` pisa el color base de los enlaces, `after:hidden` la barra de
            `a::after`, y el anillo de foco va explícito. */}
        <Link
          to="/torneos"
          className="after:hidden group/tabla inline-flex items-center justify-center gap-2 self-start rounded-xl border border-lqc-accent/30 bg-black/40 px-4 py-2 text-sm font-medium text-gray-200 transition-colors duration-300 hover:border-lqc-accent/60 hover:bg-lqc-900/60 hover:text-white focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-lqc-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-black sm:self-auto"
        >
          Ver clasificación completa
          <span
            aria-hidden="true"
            className="transition-transform duration-300 group-hover/tabla:translate-x-1"
          >
            →
          </span>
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
   del split. Este componente es solo presentación. */
export default function Clasificacion({
  variante,
  torneo,
  cargando
}: {
  variante: 'completa' | 'compacta'
  torneo: TorneoAtak | null
  cargando: boolean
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
            <TablaCompleta standings={torneo.standings} />
          ) : (
            <BloqueCompacto standings={torneo.standings} />
          )
        ) : (
          <EsqueletoTabla filas={completa ? 10 : 6} />
        )}
      </div>
    </section>
  )
}
