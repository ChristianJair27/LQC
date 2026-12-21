import { Link } from 'react-router-dom'
import type { CSSProperties, ReactNode } from 'react'
import { ChevronRight, ChevronsUp, Minus, Trophy } from 'lucide-react'
import type { FilaClasificacion, TorneoAtak } from '../lib/atak'
import type { ClasificadosPlayoffs } from '../lib/bracket'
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

/* ZONAS DE COLOR (2026-12-20; reemplazan al oro de la punta de ese mismo día). El dueño de la liga
   pidió una GAMA por zonas, llamativa pero no intensa: VERDE para lo mejor, ÁMBAR para lo
   intermedio y ROJO para lo peor. Los tonos son tokens de index.css (`--color-zona-*`, con el
   porqué de cada uno) y se aplican SOLO como franja lateral, tinte tenue de la fila y número de
   posición (más el panel de la punta de la portada): nunca a todo el texto.
   QUÉ ES UNA ZONA. La clasificación REAL, que sale del cuadro de playoffs y no del puesto:
   · alta  → pasa directo (BYE) a la segunda ronda del cuadro: «Directo a cuartos».
   · media → clasificó y juega la primera ronda: «Playoffs».
   · baja  → no aparece en el cuadro: «No clasificó».
   Tabla y cuadro no siempre coinciden (al cierre del 2026 juegan octavos Axolotl y CT&S, del
   puesto 13, y no Heralds Of Cthulhu ni The Town Boys, del 11): se pinta lo que dice el cuadro,
   que es quien jugó. Los nombres se comparan con `mismoEquipo`.
   RESPALDO SIN CUADRO (suizo de otro split, bracket caído): tercios de POSICIÓN, y la leyenda lo
   dice («Por posición»). Ver `zonasDeFilas`.
   NO SOLO COLOR: cada zona lleva además una marca propia —chevrones dobles, rombo, guion— en una
   ficha sobre la esquina de la insignia de posición (o del logo, en la portada), y el lector de
   pantalla oye la zona en cada fila. */
type Zona = 'alta' | 'media' | 'baja'
const ORDEN_ZONAS: Zona[] = ['alta', 'media', 'baja']

type Zonas = {
  /* `null`: no se pinta ninguna zona (sin cuadro y con toda la tabla en un mismo tercio). */
  fuente: 'cuadro' | 'posicion' | null
  /* Una por fila de `marcarFilas`, en el mismo orden. */
  porFila: (Zona | null)[]
  etiquetas: Record<Zona, string>
}

/* Clases ENTERAS por zona (Tailwind solo genera las que encuentra escritas). */
const ZONA: Record<
  Zona,
  {
    franja: string
    franjaLista: string
    tinte: string
    tinteLista: string
    insignia: string
    igual: string
    ficha: string
    muestra: string
    texto: string
    fondo: string
    borde: string
    relleno: string
    linea: string
    brillo: string
  }
> = {
  alta: {
    franja: 'shadow-[inset_4px_0_0_0_var(--color-zona-alta)]',
    franjaLista: 'shadow-[inset_3px_0_0_0_var(--color-zona-alta)]',
    tinte: 'bg-gradient-to-r from-zona-alta/[0.09] to-transparent to-70%',
    tinteLista: 'bg-gradient-to-r from-zona-alta/[0.09] to-white/[0.03]',
    insignia: 'border-zona-alta/50 bg-zona-alta/[0.1] text-zona-alta',
    igual: 'border-zona-alta/45 text-zona-alta',
    ficha: 'border-zona-alta/60 text-zona-alta',
    muestra: 'shadow-[inset_3px_0_0_0_var(--color-zona-alta)] border-zona-alta/40 bg-zona-alta/10 text-zona-alta',
    texto: 'text-zona-alta',
    fondo: 'bg-zona-alta',
    borde: 'bg-gradient-to-b from-zona-alta/70 to-zona-alta/15',
    relleno: 'bg-zona-alta/[0.08]',
    linea: 'border-zona-alta/25',
    brillo: '[filter:drop-shadow(0_0_18px_color-mix(in_oklab,var(--color-zona-alta)_35%,transparent))]'
  },
  media: {
    franja: 'shadow-[inset_4px_0_0_0_var(--color-zona-media)]',
    franjaLista: 'shadow-[inset_3px_0_0_0_var(--color-zona-media)]',
    tinte: 'bg-gradient-to-r from-zona-media/[0.08] to-transparent to-70%',
    tinteLista: 'bg-gradient-to-r from-zona-media/[0.08] to-white/[0.03]',
    insignia: 'border-zona-media/50 bg-zona-media/[0.1] text-zona-media',
    igual: 'border-zona-media/45 text-zona-media',
    ficha: 'border-zona-media/60 text-zona-media',
    muestra: 'shadow-[inset_3px_0_0_0_var(--color-zona-media)] border-zona-media/40 bg-zona-media/10 text-zona-media',
    texto: 'text-zona-media',
    fondo: 'bg-zona-media',
    borde: 'bg-gradient-to-b from-zona-media/70 to-zona-media/15',
    relleno: 'bg-zona-media/[0.08]',
    linea: 'border-zona-media/25',
    brillo: '[filter:drop-shadow(0_0_18px_color-mix(in_oklab,var(--color-zona-media)_35%,transparent))]'
  },
  baja: {
    franja: 'shadow-[inset_4px_0_0_0_var(--color-zona-baja)]',
    franjaLista: 'shadow-[inset_3px_0_0_0_var(--color-zona-baja)]',
    tinte: 'bg-gradient-to-r from-zona-baja/[0.08] to-transparent to-70%',
    tinteLista: 'bg-gradient-to-r from-zona-baja/[0.08] to-white/[0.03]',
    insignia: 'border-zona-baja/50 bg-zona-baja/[0.1] text-zona-baja-texto',
    igual: 'border-zona-baja/45 text-zona-baja-texto',
    ficha: 'border-zona-baja/60 text-zona-baja',
    muestra: 'shadow-[inset_3px_0_0_0_var(--color-zona-baja)] border-zona-baja/40 bg-zona-baja/10 text-zona-baja',
    texto: 'text-zona-baja',
    fondo: 'bg-zona-baja',
    borde: 'bg-gradient-to-b from-zona-baja/70 to-zona-baja/15',
    relleno: 'bg-zona-baja/[0.08]',
    linea: 'border-zona-baja/25',
    brillo: '[filter:drop-shadow(0_0_18px_color-mix(in_oklab,var(--color-zona-baja)_35%,transparent))]'
  }
}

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

/* La ronda a la que llegan los del BYE, en corto para la etiqueta: «Directo a cuartos». Con
   otro tamaño de cuadro dice la ronda que corresponda, sin suponer que siempre son cuartos. */
function destinoDeLosDirectos(cuadro: ClasificadosPlayoffs): string {
  /* Por la DISTANCIA a la final, no por el texto de `nombreRondaPlayoffs`: si ese nombre cambia
     de redacción, la etiqueta no cae en silencio en «la ronda N». */
  switch (cuadro.final - cuadro.rondaDirectos) {
    case 0:
      return 'la final'
    case 1:
      return 'semifinales'
    case 2:
      return 'cuartos'
    case 3:
      return 'octavos'
    default:
      return `la ronda ${cuadro.rondaDirectos}`
  }
}

/* La zona de cada fila (ver ZONA, arriba).
   CON CUADRO: lo que dice el cuadro, fila por fila (`mismoEquipo` para comparar nombres).
   SIN CUADRO: tercios de POSICIÓN con `n` equipos: alta hasta el puesto ⌈n/3⌉, media hasta
   ⌈2n/3⌉ y baja el resto —con 18, puestos 1–6, 7–12 y 13–18—. Cuenta el PUESTO DEL GRUPO
   (`puestoGrupo`, el número que lleva el primero de cada grupo con «=»), así que un grupo con «=»
   NUNCA se parte entre dos zonas: cae entero donde cae su primer puesto. Con grupos grandes los
   tercios quedan desparejos, y es a propósito: con los datos del cierre del 2026 el grupo del
   puesto 5 (cuatro equipos 6-5) entra entero en la zona alta, que queda de 8 (puestos 1–8); media
   de 4 (9–12) y baja de 6 (13–18). Partirlo publicaría una diferencia entre equipos que la tabla
   declara iguales. Si todo cae en un mismo tercio (toda la tabla empatada), no se pinta nada: un
   solo color no distingue a nadie. */
function zonasDeFilas(marcadas: FilaMarcada[], cuadro: ClasificadosPlayoffs | null): Zonas {
  if (cuadro !== null) {
    const porCuadro: Zona[] = marcadas.map(({ fila }) =>
      cuadro.directos.some((e) => mismoEquipo(e, fila.team))
        ? 'alta'
        : cuadro.primeraRonda.some((e) => mismoEquipo(e, fila.team))
          ? 'media'
          : 'baja'
    )
    /* Si NINGÚN equipo de la tabla aparece en el cuadro (ATAK renombró equipos, o el cuadro es de
       otro torneo), la tabla entera saldría roja y «No clasificó», que es falso. Ese cuadro no
       sirve para pintar: se ignora y se cae al respaldo por posición de abajo. */
    if (porCuadro.some((z) => z !== 'baja')) {
      return {
        fuente: 'cuadro',
        porFila: porCuadro,
        etiquetas: {
          alta: `Directo a ${destinoDeLosDirectos(cuadro)}`,
          media: 'Playoffs',
          baja: 'No clasificó'
        }
      }
    }
  }

  const n = marcadas.length
  const tope1 = Math.ceil(n / 3)
  const tope2 = Math.ceil((2 * n) / 3)
  const porFila: Zona[] = marcadas.map(({ puestoGrupo }) =>
    puestoGrupo <= tope1 ? 'alta' : puestoGrupo <= tope2 ? 'media' : 'baja'
  )
  const etiquetas = { alta: 'Tercio superior', media: 'Tercio medio', baja: 'Tercio inferior' }
  if (porFila.every((z) => z === porFila[0])) {
    return { fuente: null, porFila: marcadas.map(() => null), etiquetas }
  }
  return { fuente: 'posicion', porFila, etiquetas }
}

/* La marca no cromática de cada zona: chevrones dobles arriba, rombo, guion. Decorativa: el
   lector de pantalla oye la zona en texto. Trazo grueso (3,5 y 4,5 sobre 24) porque en
   deuteranopía el verde y el rojo quedan casi del mismo gris y la marca es lo que los separa. */
function IconoZona({ zona, className = '' }: { zona: Zona; className?: string }) {
  if (zona === 'alta') return <ChevronsUp className={className} strokeWidth={3.5} aria-hidden="true" />
  if (zona === 'baja') return <Minus className={className} strokeWidth={4.5} aria-hidden="true" />
  return (
    <span className={`grid place-items-center ${className}`} aria-hidden="true">
      <span className="block size-[6px] rotate-45 bg-current" />
    </span>
  )
}

/* La ficha redonda con la marca, montada sobre la esquina de arriba a la izquierda de la
   insignia de posición (tabla) o del logo (portada). Va ENCIMA de la esquina, no al lado: a 320
   la columna del puesto mide lo que la insignia y no cabe nada más. En px: la raíz baja a 14 px
   bajo 768. */
function FichaZona({ zona }: { zona: Zona }) {
  return (
    <span
      className={`pointer-events-none absolute -left-[6px] -top-[6px] grid size-[14px] place-items-center rounded-full border bg-[#060a14] ${ZONA[zona].ficha}`}
      aria-hidden="true"
    >
      <IconoZona zona={zona} className="size-[12px]" />
    </span>
  )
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
   del bloque del campeón), no en el color de su zona: son dos lecturas distintas.
   El trofeo siempre; la palabra «Campeón», desde `sm`: a 320 la columna del nombre deja ~60 px y
   la caja con la palabra partía el renglón. El lector oye «2 DOPE (campeón del split)», como el
   «(ganó)» del cuadro (un `sr-only` en minúscula: el texto visible va en caja alta y Chromium
   lo expondría así; entre paréntesis porque el `sr-only` es absoluto y el árbol le antepone un
   espacio: con coma quedaba «2 DOPE , campeón»).
   12 px reales, en px: la raíz baja a 14 px bajo 768. El acento da ≥ 4,5:1 contra el fondo de
   referencia del sitio (lib/equipos.ts); sobre el tinte de las zonas se midió aparte. */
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
/* Desde el 2026-12-20 abre con las ZONAS (ver ZONA): una muestra por zona presente, con su franja,
   su tinte y su marca, y la etiqueta. Sin cuadro, las etiquetas son los tercios y la leyenda
   arranca con «Por posición». Después el trofeo, si el campeón está en la tabla. El texto, a 12 px
   en px (antes `text-xs`, 10,5 px reales en el teléfono, con la raíz de 14 px). */
/* Bajo md (768) se ocultan «#», «V», «D» y «Pts» (`max-md:hidden`): el encabezado de la tabla ya
   muestra esas siglas y el lector oye «Puesto / Victorias / Derrotas / Puntos» por el `sr-only` de
   `Columna`. «#» se sumó a las ocultas con las zonas, para que la leyenda no vuelva a crecer. */
function Leyenda({ zonas, campeon }: { zonas: Zonas; campeon: string | null }) {
  const chip = 'inline-flex items-center gap-2 text-[12px] text-gray-300'
  const simbolo =
    'inline-flex h-6 min-w-6 items-center justify-center rounded-md border px-1 font-mono text-[12px]'
  const presentes = ORDEN_ZONAS.filter((z) => zonas.porFila.includes(z))
  return (
    <div
      className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-white/10 bg-black/30 px-4 py-3"
      aria-hidden="true"
    >
      {zonas.fuente === 'posicion' && (
        <span className="font-mono text-[12px] uppercase tracking-[0.15em] text-gray-300">Por posición</span>
      )}
      {zonas.fuente !== null &&
        presentes.map((z) => (
          <span key={z} className={chip}>
            <span className={`${simbolo} ${ZONA[z].muestra} pl-[5px]`}>
              <IconoZona zona={z} className="size-[12px]" />
            </span>
            {zonas.etiquetas[z]}
          </span>
        ))}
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
      <span className={`${chip} max-md:hidden`}>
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
  campeon,
  cuadro
}: {
  standings: FilaClasificacion[]
  campeon: string | null
  cuadro: ClasificadosPlayoffs | null
}) {
  const marcadas = marcarFilas(standings)
  const zonas = zonasDeFilas(marcadas, cuadro)
  /* Para la barra de puntos de cada fila. Es una proporción contra el puntaje más alto, no
     un dato nuevo: dice de un vistazo quién va arriba y cuánta distancia hay. */
  const maxPuntos = Math.max(1, ...standings.map((f) => f.points))
  /* El trofeo solo si el campeón aparece en la tabla (`mismoEquipo`). */
  const campeonEnTabla =
    campeon !== null ? (standings.find((f) => mismoEquipo(f.team, campeon))?.team ?? null) : null

  return (
    <>
      <Leyenda zonas={zonas} campeon={campeonEnTabla} />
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
            {marcadas.map(({ fila, numero, puestoGrupo, grupoPuntos, abreGrupoPuntos }, i) => {
              /* LA ZONA de la fila (ver ZONA): franja de 4 px a la izquierda, tinte tenue que
                 se apaga hacia la derecha y la insignia del puesto en el color de la zona, con
                 la ficha de su marca en la esquina. El tinte es un degradado (`background-image`)
                 encima del color de fondo, así que la alternancia por grupo de PUNTOS sigue
                 debajo y el hover la cambia igual que antes. El resto de la fila no cambia de
                 color. El lector oye la zona después del puesto: «5 (playoffs)». */
              const zona = zonas.porFila[i]
              const z = zona === null ? null : ZONA[zona]
              return (
                <tr
                  key={clave(fila)}
                  className={[
                    /* El tinte de fondo alterna por grupo de PUNTOS y arranca encendido. */
                    grupoPuntos % 2 === 0
                      ? 'bg-blue-950/25 hover:bg-lqc-800/30'
                      : 'bg-transparent hover:bg-lqc-800/30',
                    z !== null ? `${z.franja} ${z.tinte}` : '',
                    abreGrupoPuntos ? 'border-t border-lqc-accent/20' : '',
                    'transition-colors duration-200'
                  ].join(' ')}
                >
                  <td className={`${CELDA} text-center`}>
                    <span className="relative inline-flex align-middle">
                      {numero !== null ? (
                        <span
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border font-heading text-[12px] font-bold tabular-nums md:h-8 md:w-8 md:text-sm ${
                            z !== null ? z.insignia : 'border-white/10 bg-white/5 text-gray-200'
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
                              z !== null ? z.igual : 'border-white/25 text-gray-300'
                            }`}
                          >
                            =
                          </span>
                        </>
                      )}
                      {zona !== null && <FichaZona zona={zona} />}
                    </span>
                    {zona !== null && (
                      <span className="sr-only">({zonas.etiquetas[zona].toLowerCase()})</span>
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
                        {fila.team === campeonEnTabla && <MarcaCampeon nombre={fila.team} />}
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
                  <td className={`${CELDA} text-center font-heading text-sm font-bold tabular-nums text-white md:text-base`}>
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
/* Desde el 2026-12-20, con `zona` para el rótulo de la punta («Puntaje más alto»: el color de la
   zona de esos equipos, si comparten una), y en 12 px reales (antes `text-[11px]`, que en el
   teléfono queda igual: es px). */
function Rotulo({
  children,
  className = '',
  zona = null
}: {
  children: ReactNode
  className?: string
  zona?: Zona | null
}) {
  return (
    <p
      className={`flex items-center gap-1.5 font-mono text-[12px] uppercase tracking-[0.2em] ${
        zona !== null ? ZONA[zona].texto : 'text-lqc-accent'
      } ${className}`}
    >
      <span
        className={`h-1.5 w-1.5 shrink-0 rotate-45 ${zona !== null ? ZONA[zona].fondo : 'bg-lqc-accent'}`}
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
/* Desde el 2026-12-20 va en el color de la ZONA de la punta (`zona`: la que comparten todos sus
   equipos; ver BloqueCompacto): borde, tinte, tic, rótulo y rombos. «en la punta» pasó de 11 a
   12 px; para que siga en un renglón la caja del teléfono pasó de 10 a 11rem. Sin zona común
   (`null`) va en el cian de antes. */
function CajaPunta({ cantidad, resumir, zona }: { cantidad: number; resumir: boolean; zona: Zona | null }) {
  const z = zona === null ? null : ZONA[zona]
  return (
    <CajaChaflan
      tamano="medio"
      borde={z !== null ? z.borde : 'bg-gradient-to-b from-lqc-accent/70 to-lqc-accent/15'}
      relleno={z !== null ? z.relleno : 'bg-lqc-accent/[0.08]'}
      decorado={<span className={`absolute left-0 top-0 h-0.5 w-12 ${z !== null ? z.fondo : 'bg-lqc-accent'}`} />}
      className="max-w-[11rem] text-left md:mt-3 md:max-w-none"
    >
      <p className="sr-only">
        {cantidad === 1 ? 'Líder' : `${contar(cantidad, 'equipo', 'equipos')} en la punta`}
      </p>
      {cantidad === 1 ? (
        <p
          className="px-3.5 py-2 font-heading text-lg font-black uppercase leading-none tracking-[0.12em] text-white"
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
              className={`font-mono text-[12px] uppercase leading-tight tracking-[0.12em] ${z !== null ? z.texto : 'text-lqc-accent'}`}
            >
              <span className="hidden md:inline">equipos </span>en la punta
            </span>
            {!resumir && (
              <span className="flex flex-wrap gap-1.5">
                {Array.from({ length: cantidad }, (_, i) => (
                  <span key={i} className={`h-1.5 w-1.5 rotate-45 ${z !== null ? z.fondo : 'bg-lqc-accent'}`} />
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
  campeon,
  cuadro
}: {
  standings: FilaClasificacion[]
  campeon: string | null
  cuadro: ClasificadosPlayoffs | null
}) {
  const marcadas = marcarFilas(standings)
  const zonas = zonasDeFilas(marcadas, cuadro)
  /* El grupo puntero es el grupo de PUNTOS 0, no «las primeras cinco filas». Hoy son
     seis equipos con 6 pts —cinco de 2-0 y uno de 2-1— y cortar en cinco partiría un
     empate al medio, publicando un quinto y un sexto puesto que la liga no declaró. */
  const punteros = marcadas
    .map((m, i) => ({ ...m, zona: zonas.porFila[i] }))
    .filter((m) => m.grupoPuntos === 0)
  const puntos = punteros[0]?.fila.points ?? 0
  const resto = standings.length - punteros.length
  const resumir = punteros.length > TOPE_GRUPO_PUNTERO
  /* LA ZONA DE LA PUNTA: el panel de la izquierda (rótulo, cifra y caja) toma el color de la zona
     solo si TODOS los equipos de la punta comparten la misma; si no, queda en cian. Cada equipo de
     la lista lleva SU zona, no la del grupo: el grupo es de puntos y puede mezclar zonas (con el
     cuadro del cierre del 2026 no pasa: los cuatro de 27 pts son los cuatro del BYE). */
  const zonaPunta =
    punteros.length > 0 && punteros.every((m) => m.zona !== null && m.zona === punteros[0].zona)
      ? punteros[0].zona
      : null
  const zp = zonaPunta === null ? null : ZONA[zonaPunta]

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
            Desde el 2026-12-20 el panel va en el color de la ZONA de la punta (`zonaPunta`: el
            rótulo, la cifra con su resplandor y la caja «en la punta») y cada equipo de la lista
            lleva la franja, el tinte y la marca de SU zona. «Le siguen» queda en cian y blanco: la
            jerarquía es punta > le siguen > enlace. Sin zona común, cian como antes. */}
        <div className="flex flex-col justify-center gap-1 border-b border-white/10 bg-black/25 px-6 py-5 text-center md:border-b-0 md:border-r md:px-8 md:py-6 md:text-left">
          <Rotulo zona={zonaPunta} className="justify-center md:justify-start">Puntaje más alto</Rotulo>
          {/* En el teléfono el número y la caja van lado a lado, como un marcador: apilados
              sumaban casi 50 px de alto. Si no entran (un puntaje de tres cifras en una
              pantalla angosta), `flex-wrap` baja la caja: nunca hay scroll horizontal. Desde
              md la columna es angosta y vuelven a apilarse. */}
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 md:block">
            <p
              className={`shrink-0 font-heading font-black leading-none ${
                zp !== null ? `${zp.texto} ${zp.brillo}` : 'text-white [filter:drop-shadow(0_0_18px_rgba(0,212,255,0.45))]'
              }`}
            >
              <span className="text-6xl tabular-nums md:text-7xl">{puntos}</span>
              <span className="ml-2 text-xl text-gray-300">pts</span>
            </p>
            <CajaPunta cantidad={punteros.length} resumir={resumir} zona={zonaPunta} />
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
                  zp !== null ? zp.linea : 'border-lqc-accent/15'
                }`}
                aria-hidden="true"
              >
                <span className="flex items-center gap-2">
                  <span className={`h-1.5 w-1.5 rotate-45 ${zp !== null ? zp.fondo : 'bg-lqc-accent/70'}`} />
                  Equipo
                </span>
                <span>V-D</span>
              </div>
              <ul className="space-y-2">
                {punteros.map(({ fila, zona }) => (
                  <li
                    key={clave(fila)}
                    className={`flex items-center justify-between gap-4 rounded-xl border border-white/10 px-4 py-2.5 ${
                      zona !== null
                        ? `${ZONA[zona].tinteLista} ${ZONA[zona].franjaLista}`
                        : 'bg-white/[0.04] shadow-[inset_3px_0_0_0_#00d4ff]'
                    }`}
                  >
                    {/* `-my-1`: el logo de 28 px no estira la fila, que mide lo que el
                        renglón de texto más su padding (ver la tabla completa). La ficha de la
                        zona va sobre la esquina del logo, como sobre la insignia en la tabla. */}
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="relative -my-1 inline-flex shrink-0">
                        <LogoEquipo nombre={fila.team} size={28} />
                        {zona !== null && <FichaZona zona={zona} />}
                      </span>
                      <span className="min-w-0 break-words font-medium text-gray-100">
                        {fila.team}
                        {zona !== null && (
                          <span className="sr-only">({zonas.etiquetas[zona].toLowerCase()})</span>
                        )}
                        {campeon !== null && mismoEquipo(fila.team, campeon) && <MarcaCampeon nombre={fila.team} />}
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
   del campeón) y acá solo pone el trofeo junto a ese nombre (`MarcaCampeon`).
   `cuadro` y `cargandoCuadro` (2026-12-20): quién clasificó a los playoffs (`clasificadosDePlayoffs`,
   del MISMO bracket que la página ya pide para el campeón) y si ese bracket todavía no respondió
   por primera vez. Mientras no responde se sigue mostrando el esqueleto aunque la tabla ya esté:
   las zonas salen del cuadro, y pintar primero por posición y después por cuadro cambiaría el
   color de filas enteras a la vista. Las dos peticiones salen juntas al montar; si el bracket
   falla, `cargandoCuadro` pasa a false en el primer intento y se pinta por posición. El peor caso
   es el corte de 8 s de lib/atak.ts con el bracket colgado. */
export default function Clasificacion({
  variante,
  torneo,
  cargando,
  campeon = null,
  cuadro = null,
  cargandoCuadro = false
}: {
  variante: 'completa' | 'compacta'
  torneo: TorneoAtak | null
  cargando: boolean
  campeon?: string | null
  cuadro?: ClasificadosPlayoffs | null
  cargandoCuadro?: boolean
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
        {hayDatos && !cargandoCuadro ? (
          completa ? (
            <TablaCompleta standings={torneo.standings} campeon={campeon} cuadro={cuadro} />
          ) : (
            <BloqueCompacto standings={torneo.standings} campeon={campeon} cuadro={cuadro} />
          )
        ) : (
          <EsqueletoTabla filas={completa ? 10 : 6} />
        )}
      </div>
    </section>
  )
}
