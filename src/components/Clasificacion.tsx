import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { ChevronRight, ChevronsUp, Info, Minus, Trophy } from 'lucide-react'
import type { FilaClasificacion, TorneoAtak } from '../lib/atak'
import type { ClasificadosPlayoffs } from '../lib/bracket'
import { datosDeEquipo, mismoEquipo } from '../lib/equipos'
import LogoEquipo from './LogoEquipo'
import { MARCADOR_ENLACE_PLACA, MARCADOR_LEVANTA, MARCADOR_SUBTITULO } from './clasesMarcador'
import { IconoFondo } from './Marcador'
import './placa.css'
import Reserva from './Reserva'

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
   porqué de cada uno) y se aplican SOLO como franja lateral, color de la fila y bloque del
   puesto (más el panel de la punta de la portada): nunca a todo el texto.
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
   ficha: en la tabla, sobre la esquina de la insignia de posición (`FichaZona`); en la portada,
   junto a la palabra de la zona (`EtiquetaZona`). El lector de pantalla oye la zona en cada fila. */
type Zona = 'alta' | 'media' | 'baja'
const ORDEN_ZONAS: Zona[] = ['alta', 'media', 'baja']

type Zonas = {
  /* `null`: no se pinta ninguna zona (sin cuadro y con toda la tabla en un mismo tercio). */
  fuente: 'cuadro' | 'posicion' | null
  /* Una por fila de `marcarFilas`, en el mismo orden. */
  porFila: (Zona | null)[]
  etiquetas: Record<Zona, string>
}

/* El aro y el ícono de la ficha de zona. Clases ENTERAS: Tailwind solo genera las que encuentra
   escritas. */
const FICHA_ZONA: Record<Zona, string> = {
  alta: 'border-zona-alta/60 text-zona-alta',
  media: 'border-zona-media/60 text-zona-media',
  baja: 'border-zona-baja/60 text-zona-baja'
}

/* EL CUADRO QUE LLEGA TARDE (2026-12-21, tanda N2). La tabla espera al cuadro como mucho
   `ESPERA_CUADRO_MS` (ver `Clasificacion`, abajo); si no llegó, se pinta con el respaldo por
   posición y, cuando llega, las zonas reales entran FUNDIDAS sobre la misma geometría:
   · los colores de zona (franja, tinte, insignia, barra, rótulos) pasan de un tono al otro con
     `transition` de color —el tinte es un degradado, y lo que transiciona son sus variables
     `--tw-gradient-from/to`, que Tailwind registra como `<color>`—, así que nunca hay un
     fotograma «sin color»: el verde va al ámbar directamente;
   · las marcas (chevrones, rombo, guion) no se pueden interpolar: van las TRES apiladas en la
     misma celda y solo cambia la opacidad (`FichaZona`);
   · las leyendas cambian de TEXTO, así que se cruzan dos capas en la misma caja (ver `Leyenda`),
     que mide lo que la más alta: no salta nada de lugar;
   · lo que aparece con el cuadro (el trofeo del campeón) entra con `@starting-style`.
   Nada de esto cambia la geometría: son colores y opacidades. Con `prefers-reduced-motion` el
   cambio es instantáneo (`motion-reduce:transition-none`, además de la manta de index.css,
   que no anula los `delay` y por eso no alcanza sola). Un sondeo posterior que cambie zonas
   usa las mismas transiciones. */
const ESPERA_CUADRO_MS = 2000
const FUNDIDO = 'duration-500 ease-in-out motion-reduce:transition-none'
const FUNDIDO_COLOR = `transition-colors ${FUNDIDO}`
const FUNDIDO_OPACIDAD = `transition-opacity ${FUNDIDO}`
/* Lo que APARECE con el cuadro (el trofeo del campeón), solo si antes se vio el respaldo:
   arranca transparente (`@starting-style`) y se enciende. Con el cuadro a tiempo no se usa: la
   tabla entra entera, de una. */
const APARECER = `transition-opacity starting:opacity-0 ${FUNDIDO}`

/* La leyenda MÁS ANCHA que puede dejar un cuadro: las tres zonas, la etiqueta más larga del
   verde y el trofeo. Mientras la tabla está en respaldo esperando al cuadro, va invisible en la
   caja de la leyenda (ver `Leyenda`) para reservarle el alto: si al llegar el cuadro su leyenda
   tuviera un renglón más que la del respaldo, empujaría a toda la tabla. */
const ZONAS_RESERVA: Zonas = {
  fuente: 'cuadro',
  porFila: ['alta', 'media', 'baja'],
  etiquetas: { alta: 'Directo a semifinales', media: 'Playoffs', baja: 'No clasificó' }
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
  /* Índice del grupo de PUNTOS —no de récord—: el bloque de la portada agrupa con él. */
  grupoPuntos: number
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
      llevan «=». La portada agrupa por PUNTOS, que es la lectura gruesa.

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

    if (!mismoRecord) puestoGrupo = i + 1
    if (previa !== undefined && previa.points !== fila.points) grupoPuntos++

    return {
      fila,
      numero: mismoRecord ? null : i + 1,
      puestoGrupo,
      grupoPuntos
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
  /* «Parte alta / media / baja» y no «Tercio …» (2026-12-21, texto de `contenido`): un grupo con
     «=» no se parte, así que los bloques no salen en tercios (con los datos del cierre, 8, 4 y 6
     equipos) y llamarlos tercios afirmaba un reparto que no es. El cálculo sí parte de tercios. */
  const etiquetas = { alta: 'Parte alta', media: 'Parte media', baja: 'Parte baja' }
  if (porFila.every((z) => z === porFila[0])) {
    return { fuente: null, porFila: marcadas.map(() => null), etiquetas }
  }
  return { fuente: 'posicion', porFila, etiquetas }
}

/* La marca no cromática de cada zona: chevrones dobles arriba, rombo, guion. Decorativa: el
   lector de pantalla oye la zona en texto. Trazo grueso (3,5 y 4,5 sobre 24) porque en
   deuteranopía el verde y el rojo quedan casi del mismo gris y la marca es lo que los separa.
   `rombo`: el lado del rombo (los íconos de lucide escalan con `className`; el rombo, no). */
function IconoZona({
  zona,
  className = '',
  rombo = 'size-[6px]'
}: {
  zona: Zona
  className?: string
  rombo?: string
}) {
  if (zona === 'alta') return <ChevronsUp className={className} strokeWidth={3.5} aria-hidden="true" />
  if (zona === 'baja') return <Minus className={className} strokeWidth={4.5} aria-hidden="true" />
  return (
    <span className={`grid place-items-center ${className}`} aria-hidden="true">
      <span className={`block rotate-45 bg-current ${rombo}`} />
    </span>
  )
}

/* La ficha redonda con la marca, montada sobre la esquina de arriba a la izquierda de la
   insignia de posición. SOLO la tabla de /torneos. Va ENCIMA de la esquina, no al lado: a 320 la columna del puesto mide lo que
   la insignia y no cabe nada más. En px: la raíz baja a 14 px bajo 768.
   Desde la tanda N2 (2026-12-21) las tres marcas van APILADAS en la misma celda de la grilla, cada
   una con su aro, y solo se ve la de `zona`: así el cambio de zona —el cuadro que llega tarde, o
   un sondeo— es un fundido de opacidad y no un salto de dibujo. Sin zona (`null`), la ficha
   entera queda transparente, lista para encenderse. Misma geometría que la ficha única de antes:
   14 px con aro de 1 e ícono de 12. */
function FichaZona({ zona }: { zona: Zona | null }) {
  return (
    <span
      className={`pointer-events-none absolute -left-[6px] -top-[6px] grid size-[14px] rounded-full bg-[#060a14] ${FUNDIDO_OPACIDAD} ${
        zona === null ? 'opacity-0' : ''
      }`}
      aria-hidden="true"
    >
      {ORDEN_ZONAS.map((z) => (
        <span
          key={z}
          className={`col-start-1 row-start-1 grid place-items-center rounded-full border ${FICHA_ZONA[z]} ${FUNDIDO_OPACIDAD} ${
            z === zona ? '' : 'opacity-0'
          }`}
        >
          <IconoZona zona={z} className="size-[12px]" />
        </span>
      ))}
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
/* `aparecer` (tanda N2): llegó con el cuadro DESPUÉS del respaldo; entra con un fundido. */
/* `solida`: sobre las filas de color de la tabla, con fondo oscuro para que el acento contraste. */
function MarcaCampeon({
  nombre,
  aparecer = false,
  solida = false
}: {
  nombre: string
  aparecer?: boolean
  solida?: boolean
}) {
  const { acento } = datosDeEquipo(nombre)
  return (
    <>
      <span className="sr-only">(campeón del split)</span>
      <span
        aria-hidden="true"
        className={`-my-px ml-2 inline-flex shrink-0 items-center gap-1 rounded-sm border px-1 py-0 align-middle font-mono text-[12px] font-semibold uppercase leading-none tracking-[0.12em] ${
          aparecer ? APARECER : ''
        }`}
        style={{ color: acento, borderColor: `${acento}66`, backgroundColor: solida ? '#010d22' : `${acento}14` }}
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
   Desde el 2026-12-22 el ALTO es el medido de la tabla y del bloque reales, ancho por ancho
   (`.reserva-clasif-completa` / `-compacta`, index.css, «ALTOS RESERVADOS»): antes eran 10 y 6
   filas fijas, cientos de px más bajas, y al llegar los datos empujaban todo lo de abajo. Las
   filas de adentro son el dibujo: 28 y 19 alcanzan a llenar la reserva también en el teléfono
   (filas de 38,5 px con la raíz de 14 px), y las que no entran se recortan. */
function EsqueletoTabla({ completa }: { completa: boolean }) {
  return (
    <div role="status">
      <span className="sr-only">Cargando la clasificación…</span>
      <div
        className={`space-y-2 overflow-hidden ${completa ? 'reserva-clasif-completa' : 'reserva-clasif-compacta'}`}
        aria-hidden="true"
      >
        {Array.from({ length: completa ? 28 : 19 }, (_, i) => (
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

const CELDA = 'px-[4px] py-[12px] min-[375px]:px-[6px] sm:px-3 md:px-4'

/* Color del bloque del puesto: lleno con el número, hueco con el «=» (2026-12-30). Los colores del
   sitio (tonos.ts): verde pasa directo, ámbar lo que está en juego, rojo quedó fuera. */
const SOLIDO: Record<Zona, string> = {
  alta: 'border-green-400 bg-green-400 text-black',
  media: 'border-amber-300 bg-amber-300 text-black',
  baja: 'border-red-600 bg-red-600 text-white'
}
const HUECO: Record<Zona, string> = {
  alta: 'border-green-400 text-green-300',
  media: 'border-amber-300 text-amber-200',
  baja: 'border-red-400 text-red-300'
}

/* Encabezado de columna: la abreviatura a la vista, la palabra entera para el lector
   de pantalla. Un «V» suelto no se entiende leído en voz alta. */
function Columna({ corto, largo, clase = '' }: { corto: string; largo?: string; clase?: string }) {
  return (
    <th
      scope="col"
      className={`${CELDA} ${clase} font-heading text-[13px] font-extrabold uppercase tracking-[0.06em] text-white md:text-[15px]`}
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
   su tinte y su marca, y la etiqueta. Sin cuadro, las etiquetas son las partes por posición
   («Parte alta / media / baja», ver `zonasDeFilas`) y la leyenda arranca con «Por posición».
   Después el trofeo, si el campeón está en la tabla. El texto, a 12 px en px (antes
   `text-xs`, 10,5 px reales en el teléfono, con la raíz de 14 px). */
/* Bajo md (768) se ocultan «#», «V», «D» y «Pts» (`max-md:hidden`): el encabezado de la tabla ya
   muestra esas siglas y el lector oye «Puesto / Victorias / Derrotas / Puntos» por el `sr-only` de
   `Columna`. «#» se sumó a las ocultas con las zonas, para que la leyenda no vuelva a crecer. */
/* LAS CAPAS DE UNA LEYENDA QUE CAMBIA (tanda N2, 2026-12-21). Cuando el cuadro llega después del
   respaldo, la leyenda cambia de TEXTO («Parte alta» → «Directo a cuartos») y el ancho de cada
   entrada cambia con él: podría envolver en otro número de renglones y mover la tabla entera. Por
   eso la caja es una grilla de UNA celda y las versiones van apiladas en ella; la caja mide lo
   que la más alta, y cambiar de una a otra es un cruce de opacidad que no mueve nada:
   · `fija`: la única capa cuando el cuadro llegó a tiempo (o nunca hubo respaldo que cambiar);
   · `sale`: la del respaldo, que se queda (invisible) para que la caja no encoja;
   · `entra`: la real, que se enciende un poco después de que la otra empieza a apagarse;
   · `reserva`: `ZONAS_RESERVA`, invisible, mientras se espera el cuadro (ver `Clasificacion`).
   `content-center`: si la caja quedó más alta que la capa visible, el sobrante se reparte arriba
   y abajo. Las invisibles llevan `invisible` además de opacidad 0: ni se seleccionan ni las
   encuentra el buscador del navegador. */
type Capa = 'fija' | 'sale' | 'entra' | 'reserva'
const CAPA: Record<Capa, string> = {
  fija: '',
  sale: `invisible opacity-0 transition-[opacity,visibility] duration-200 ease-in motion-reduce:transition-none`,
  entra: `transition-opacity duration-300 delay-150 ease-out starting:opacity-0 motion-reduce:transition-none`,
  reserva: 'invisible'
}
const CELDA_CAPA = 'col-start-1 row-start-1 min-w-0 content-center'

function Leyenda({
  zonas,
  campeon,
  respaldo = null,
  reservar = false
}: {
  zonas: Zonas
  campeon: string | null
  /* Las zonas del respaldo que se vio antes, si las de ahora ya son del cuadro. */
  respaldo?: Zonas | null
  reservar?: boolean
}) {
  return (
    <div className="placa placa-chica mb-[18px]! grid px-[16px] py-[14px]" data-tono="azul" aria-hidden="true">
      {respaldo !== null && <ChipsLeyenda key="respaldo" zonas={respaldo} campeon={null} capa="sale" />}
      <ChipsLeyenda
        key={zonas.fuente === 'cuadro' ? 'real' : 'respaldo'}
        zonas={zonas}
        campeon={campeon}
        capa={respaldo !== null ? 'entra' : 'fija'}
      />
      {reservar && <ChipsLeyenda key="reserva" zonas={ZONAS_RESERVA} campeon="" capa="reserva" />}
    </div>
  )
}

function ChipsLeyenda({ zonas, campeon, capa }: { zonas: Zonas; campeon: string | null; capa: Capa }) {
  const chip = 'inline-flex items-center gap-[8px] text-[14px] font-medium leading-[1.25] text-white'
  const simbolo =
    'inline-flex h-[24px] min-w-[24px] shrink-0 items-center justify-center rounded-[6px] border-2 px-[4px] font-sans text-[13px] font-extrabold'
  const presentes = ORDEN_ZONAS.filter((z) => zonas.porFila.includes(z))
  return (
    <div className={`${CELDA_CAPA} flex flex-wrap items-center gap-x-5 gap-y-2 ${CAPA[capa]}`}>
      {zonas.fuente === 'posicion' && (
        <span className="font-mono text-[12px] uppercase tracking-[0.15em] text-lqc-100">Por posición</span>
      )}
      {zonas.fuente !== null &&
        presentes.map((z) => (
          <span key={z} className={chip}>
            <span className={`${simbolo} ${SOLIDO[z]}`}>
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
        <span className={`${simbolo} border-lqc-300 text-white`}>#</span>
        Puesto
      </span>
      <span className={chip}>
        <span className={`${simbolo} border-lqc-300 bg-[#010d22] text-white`}>=</span>
        Mismo récord: comparten puesto
      </span>
      <span className={`${chip} max-md:hidden`}>
        <span className={`${simbolo} border-green-400 bg-[#010d22] text-green-300`}>V</span>
        Victorias
      </span>
      <span className={`${chip} max-md:hidden`}>
        <span className={`${simbolo} border-red-400 bg-[#010d22] text-red-300`}>D</span>
        Derrotas
      </span>
      <span className={`${chip} max-md:hidden`}>
        <span className={`${simbolo} border-lqc-accent bg-[#010d22] text-lqc-accent`}>Pts</span>
        Puntos
      </span>
    </div>
  )
}

/* `respaldoVisto` y `reservar` (tanda N2): ver `Clasificacion`. Con `respaldoVisto` y las zonas ya
   del cuadro, la leyenda cruza la del respaldo con la real y el trofeo entra con fundido. */
function TablaCompleta({
  standings,
  marcadas,
  zonas,
  campeon,
  respaldoVisto,
  reservar
}: {
  standings: FilaClasificacion[]
  /* `marcarFilas` y `zonasDeFilas` los calcula `Clasificacion` (necesita la fuente efectiva). */
  marcadas: FilaMarcada[]
  zonas: Zonas
  campeon: string | null
  respaldoVisto: boolean
  reservar: boolean
}) {
  const llegoTarde = respaldoVisto && zonas.fuente === 'cuadro'
  /* Para la barra de puntos de cada fila. Es una proporción contra el puntaje más alto, no
     un dato nuevo: dice de un vistazo quién va arriba y cuánta distancia hay. */
  const maxPuntos = Math.max(1, ...standings.map((f) => f.points))
  /* El trofeo solo si el campeón aparece en la tabla (`mismoEquipo`). */
  const campeonEnTabla =
    campeon !== null ? (standings.find((f) => mismoEquipo(f.team, campeon))?.team ?? null) : null

  return (
    <>
      <Leyenda
        zonas={zonas}
        campeon={campeonEnTabla}
        respaldo={llegoTarde ? zonasDeFilas(marcadas, null) : null}
        reservar={reservar}
      />
      {/* Un <table> de verdad y no una grilla de <div>: es dato tabular, y es lo que
          deja que un lector de pantalla anuncie «Equipo, Mythical Dragons. Victorias,
          2» en vez de leer cinco números sueltos. Es la primera tabla del sitio.
          El borde redondeado vive en el contenedor con `overflow-hidden`: aplicárselo
          a la <table> deja las esquinas de las celdas asomando. Ese `overflow-hidden`
          RECORTA en vez de scrollear, así que el nombre del equipo lleva `break-words`:
          los nombres vienen de una API ajena y no tienen tope de largo, y uno de una
          sola palabra muy larga empujaría el ancho mínimo de la tabla hasta cortar la
          columna «Pts», que quedaría inalcanzable. */}
      <div className="overflow-hidden">
        <table className="tabla-placas w-full text-left">
          {/* Solo el nombre (2026-12-21): los empates ya los explica la nota de abajo, que el
              lector lee tal cual, y cada fila con «=» dice «Empatado en el puesto N». Con la
              explicación también acá se oía dos veces. El nombre del split va escrito: no hay
              constante para él (está igual en Torneos.tsx y Campeon.tsx). */}
          <caption className="sr-only">Clasificación del Split Otoño 2026.</caption>
          <thead>
            <tr>
              <Columna corto="#" largo="Puesto" clase="w-[42px] pl-[10px]! text-center sm:w-14" />
              <Columna corto="Equipo" />
              <Columna corto="V" largo="Victorias" clase="w-[24px] text-center text-green-300! min-[375px]:w-[32px] sm:w-14" />
              <Columna corto="D" largo="Derrotas" clase="w-[24px] text-center text-red-200! min-[375px]:w-[32px] sm:w-14" />
              <Columna corto="Pts" largo="Puntos" clase="w-[38px] text-center min-[375px]:w-[48px] sm:w-16" />
            </tr>
          </thead>
          <tbody>
            {marcadas.map(({ fila, numero, puestoGrupo }, i) => {
              /* LA ZONA de la fila (ver ZONA): cada fila es una barra con volumen (`.tabla-placas`,
                 placa.css) y `data-zona` le da el color; el puesto va en un bloque lleno de ese
                 color y el «=», en uno hueco, con la ficha de su marca en la esquina. El lector
                 oye la zona después del puesto: «5 (playoffs)». */
              const zona = zonas.porFila[i]
              return (
                <tr
                  key={clave(fila)}
                  data-zona={zona ?? undefined}
                >
                  <td className={`${CELDA} pl-[10px]! text-center`}>
                    <span className="relative inline-flex align-middle">
                      {numero !== null ? (
                        <span
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-[8px] font-heading text-[14px] font-black tabular-nums inset-shadow-[0_-3px_0_rgba(0,0,0,0.35)] md:h-[38px] md:w-[38px] md:text-[18px] ${FUNDIDO_COLOR} ${
                            zona !== null ? SOLIDO[zona] : 'bg-lqc-600 text-white'
                          }`}
                        >
                          {numero}
                        </span>
                      ) : (
                        <>
                          <span className="sr-only">Empatado en el puesto {puestoGrupo}</span>
                          <span
                            aria-hidden="true"
                            className={`inline-flex h-7 w-7 items-center justify-center rounded-[8px] border-2 bg-[#010d22] font-sans text-[16px] font-extrabold md:h-[38px] md:w-[38px] md:text-[20px] ${FUNDIDO_COLOR} ${
                              zona !== null ? HUECO[zona] : 'border-lqc-300 text-white'
                            }`}
                          >
                            =
                          </span>
                        </>
                      )}
                      {/* Con el respaldo a la vista va aunque no haya zona (toda la tabla
                          empatada): así el cuadro que llega la enciende con fundido. */}
                      {(zonas.fuente !== null || respaldoVisto) && <FichaZona zona={zona} />}
                    </span>
                    {zona !== null && (
                      <span className="sr-only">({zonas.etiquetas[zona].toLowerCase()})</span>
                    )}
                  </td>
                  <th
                    scope="row"
                    className={`${CELDA} font-sans text-[14px] font-bold leading-[1.25] text-white min-[375px]:text-[15px] md:text-[18px]`}
                  >
                    {/* El logo va al lado del BLOQUE nombre + barra, no del renglón del
                        nombre: así sus 28 px caben en el alto que ya tenía la celda. El
                        `-my-1` es el margen que falta en móvil, donde el renglón es más bajo
                        (root de 14 px): sin él la fila crecía ~2 px. Decorativo: el nombre
                        está escrito al lado. */}
                    <div className="flex items-center gap-[8px] md:gap-[10px]">
                      <LogoEquipo nombre={fila.team} size={34} className="-my-1 size-[24px]! min-[375px]:size-[28px]! md:size-[34px]!" />
                      <div className="min-w-0 flex-1 break-words">
                        {fila.team}
                        {fila.team === campeonEnTabla && <MarcaCampeon nombre={fila.team} aparecer={llegoTarde} solida />}
                        {/* Barra de puntos contra el puntaje más alto. Decorado: el número
                            exacto está en la columna Pts. */}
                        <span
                          className="mt-[7px] block h-[6px] overflow-hidden rounded-full bg-[#010d22] inset-shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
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
                  <td className={`${CELDA} text-center text-[15px] font-bold tabular-nums text-green-300 md:text-[18px]`}>
                    {fila.wins}
                  </td>
                  <td className={`${CELDA} text-center text-[15px] font-bold tabular-nums text-red-300 md:text-[18px]`}>
                    {fila.losses}
                  </td>
                  <td className={`${CELDA} text-center font-heading text-[17px] font-black tabular-nums text-white md:text-[24px]`}>
                    {fila.points}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* La nota NO es decorativa: sin ella el «=» es un símbolo sin significado, y la
          tabla volvería a leerse como un ranking de 1 a 19.
          En una placa chica (placa.css) desde el 2026-12-30. Va al ancho de la tabla (es un bloque, como ella).
          15 px en px. El ícono va EN LÍNEA con el texto y no en una columna propia, que le quitaría
          al renglón el ancho del ícono más su hueco (~30 px; por cuenta, no medido): en línea, la
          nota mide 3 renglones a 375 y 4 a 320, medido. `aria-hidden`:
          el lector lee el párrafo tal cual. `text-pretty`: sin él, a 1024–1440 «suizo.» quedaba
          solo en el segundo renglón. */}
      <div className="placa placa-chica mt-4" data-tono="azul">
        <p className="px-[16px] py-[12px] text-[15px]/[22px] font-medium text-pretty text-white">
          <Info
            className="mr-[7px] inline-block size-[16px] align-[-3px] text-lqc-accent"
            strokeWidth={2.25}
            aria-hidden="true"
          />
          Mismo récord, mismo puesto: se marca con «=». El orden dentro del grupo no es una
          posición: desempata el pareo suizo.
        </p>
      </div>
    </>
  )
}

/* ------------------------------------------------------------------ */
/*  Variante compacta (Home)                                           */
/* ------------------------------------------------------------------ */

/* EL BLOQUE DE LA PORTADA EN PLACAS (2026-12-30, pedido del dueño). Dos partes: LA PUNTA, una placa
   en el color de su zona con el puntaje enorme y una barra por equipo, y «LE SIGUEN», un renglón
   por puntaje. El color dice lo mismo que en la tabla de /torneos (tonos.ts): verde pasa directo,
   ámbar jugó los playoffs, rojo quedó fuera; siempre con su palabra al lado, así que el bloque ya
   no lleva leyenda. Sin números de puesto: pondrían un «1» junto a otro equipo justo debajo del
   bloque del campeón. */
const TONO_ZONA: Record<Zona, 'verde' | 'ambar' | 'rojo'> = { alta: 'verde', media: 'ambar', baja: 'rojo' }
const TEXTO_ZONA: Record<Zona, string> = { alta: 'text-green-300', media: 'text-amber-200', baja: 'text-red-200' }

/* La zona con su palabra y su marca. */
function EtiquetaZona({ zona, texto }: { zona: Zona; texto: string }) {
  return (
    <span
      className={`flex items-center gap-[5px] text-[13px]/[16px] font-bold md:text-[14px]/[18px] ${TEXTO_ZONA[zona]}`}
    >
      <IconoZona zona={zona} className="size-[14px] shrink-0" rombo="size-[8px]" />
      {texto}
    </span>
  )
}

/* La placa clara de los logos de «Le siguen»: sobre el azul casi negro de `LogoEquipo` se perdían
   Heralds Of Cthulhu, Requiem y REV505, y una más clara apaga a los logos blancos y al monograma
   (medido el 2026-12-21). */
const PLACA_ESCALON = 'bg-[radial-gradient(circle_at_50%_40%,#50617b,#2a3548)]!'

/* Un equipo de «Le siguen»: el logo (36 px bajo 360, 44 en el teléfono, 48 desde md) y, desde md,
   su nombre al lado; en el teléfono los nombres van juntos, en un texto aparte (ver `LeSiguen`).
   Es un enlace REDUNDANTE con el botón del pie: `tabIndex={-1}` y `aria-hidden` en el grupo; el
   lector oye una frase por escalón. */
function EquipoEscalon({ nombre, esCampeon }: { nombre: string; esCampeon: boolean }) {
  return (
    <Link
      to="/torneos"
      tabIndex={-1}
      title={esCampeon ? `${nombre} (campeón del split)` : nombre}
      className="flex min-w-0 items-center gap-[10px] text-white [-webkit-tap-highlight-color:transparent] after:hidden transition-[filter] duration-200 hover:text-white pointer-fine:hover:brightness-125"
    >
      <LogoEquipo
        nombre={nombre}
        size={48}
        soloLogo
        className={`${PLACA_ESCALON} shadow-[0_3px_0_#010d22] max-md:size-[44px]! max-[359px]:size-[36px]!`}
      />
      <span className="hidden min-w-0 break-words text-[15px]/[19px] font-bold md:block">{nombre}</span>
      {esCampeon && <Trophy className="size-[18px] shrink-0 text-amber-300" />}
    </Link>
  )
}

const listaEs = new Intl.ListFormat('es', { type: 'conjunction' })

type EquipoDeEscalon = { fila: FilaClasificacion; zona: Zona | null }
type Escalon = { puntos: number; equipos: EquipoDeEscalon[] }

/* Los equipos de un escalón partidos en TRAMOS seguidos de la misma zona, SIN reordenar: con el
   mismo puntaje puede haber equipos dentro y fuera de los playoffs (al cierre del 2026, los de 12
   pts), y así cada tramo lleva su placa y su palabra. El orden es el de `marcarFilas`, el de la
   tabla: entre récords idénticos es el desempate de ATAK, que no conocemos. */
function tramosDeZona(equipos: EquipoDeEscalon[]): { zona: Zona | null; equipos: EquipoDeEscalon[] }[] {
  const tramos: { zona: Zona | null; equipos: EquipoDeEscalon[] }[] = []
  for (const e of equipos) {
    const ultimo = tramos[tramos.length - 1]
    if (ultimo !== undefined && ultimo.zona === e.zona) ultimo.equipos.push(e)
    else tramos.push({ zona: e.zona, equipos: [e] })
  }
  return tramos
}

/* «LE SIGUEN»: un renglón por puntaje, con la cifra en un bloque azul y sus tramos al lado. Desde lg
   dos escalones de uno o dos equipos comparten renglón. Todo hace `flex-wrap`: nunca hay scroll
   horizontal. */
function LeSiguen({ escalones, zonas, campeon }: { escalones: Escalon[]; zonas: Zonas; campeon: string | null }) {
  const esCampeon = (nombre: string) => campeon !== null && mismoEquipo(nombre, campeon)
  return (
    <div>
      <h3 className={MARCADOR_SUBTITULO}>Le siguen</h3>
      <ul className="mt-[14px] flex flex-wrap gap-x-[16px] gap-y-[12px]">
        {escalones.map((e) => {
          /* Zona y campeón en UN paréntesis: «2 DOPE (directo a cuartos, campeón del split)». */
          const nombres = e.equipos.map(({ fila, zona }) => {
            const extras = [
              ...(zona === null ? [] : [zonas.etiquetas[zona].toLowerCase()]),
              ...(esCampeon(fila.team) ? ['campeón del split'] : [])
            ]
            return extras.length > 0 ? `${fila.team} (${extras.join(', ')})` : fila.team
          })
          return (
            <li
              key={e.puntos}
              className={`flex min-w-0 grow basis-full gap-[8px] md:gap-[12px] ${e.equipos.length <= 2 ? 'lg:basis-[40%]' : ''}`}
            >
              <span className="sr-only">
                {contar(e.puntos, 'punto', 'puntos')}: {listaEs.format(nombres)}
              </span>
              <span
                data-tono="azul"
                className="placa placa-solida flex w-[50px] shrink-0 flex-col items-center justify-center text-white md:w-[76px]"
                aria-hidden="true"
              >
                <span className="text-[24px]/[26px] font-black tabular-nums md:text-[34px]/[36px]">{e.puntos}</span>
                <span className="text-[13px]/[15px] font-bold md:text-[14px]/[16px]">pts</span>
              </span>
              <span className="flex min-w-0 flex-1 flex-wrap gap-[8px] md:gap-[12px]" aria-hidden="true">
                {tramosDeZona(e.equipos).map((t, _, tramos) => (
                  <span
                    key={clave(t.equipos[0].fila)}
                    data-tono={t.zona === null ? 'azul' : TONO_ZONA[t.zona]}
                    style={{ flexGrow: t.equipos.length }}
                    className="placa placa-chica flex min-w-[100px] basis-0 flex-col gap-[8px] px-[8px] py-[9px] max-[359px]:basis-full md:px-[14px] md:py-[12px]"
                  >
                    {t.zona !== null && <EtiquetaZona zona={t.zona} texto={zonas.etiquetas[t.zona]} />}
                    <span className="flex flex-wrap gap-[6px] md:grid md:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(136px,1fr))] md:gap-x-[12px] md:gap-y-[10px]">
                      {t.equipos.map(({ fila }) => (
                        <EquipoEscalon key={clave(fila)} nombre={fila.team} esCampeon={esCampeon(fila.team)} />
                      ))}
                      {/* Los nombres en el teléfono: al lado de los logos, uno por renglón, si son uno
                          o dos y tienen el ancho entero; si no, debajo y seguidos. */}
                      <span
                        className={`min-w-0 text-[13px]/[17px] font-semibold text-white md:hidden ${
                          tramos.length === 1 && t.equipos.length <= 2 ? 'flex-1 self-center whitespace-pre-line pl-[6px]' : 'basis-full'
                        }`}
                      >
                        {t.equipos
                          .map(({ fila }) => fila.team)
                          .join(tramos.length === 1 && t.equipos.length <= 2 ? '\n' : ', ')}
                      </span>
                    </span>
                  </span>
                ))}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/* `respaldoVisto` (tanda N2): ver `Clasificacion`. */
function BloqueCompacto({
  marcadas,
  zonas,
  campeon,
  respaldoVisto
}: {
  marcadas: FilaMarcada[]
  zonas: Zonas
  campeon: string | null
  respaldoVisto: boolean
}) {
  const llegoTarde = respaldoVisto && zonas.fuente === 'cuadro'
  /* El grupo puntero es el grupo de PUNTOS 0, no «las primeras cinco filas»: cortar en cinco
     partiría un empate al medio, publicando puestos que la liga no declaró. */
  const punteros = marcadas
    .map((m, i) => ({ ...m, zona: zonas.porFila[i] }))
    .filter((m) => m.grupoPuntos === 0)
  const puntos = punteros[0]?.fila.points ?? 0
  const resumir = punteros.length > TOPE_GRUPO_PUNTERO
  /* La placa toma el color de la zona solo si TODOS los de la punta la comparten; si no, va en azul
     y cada equipo lleva la palabra de la suya. */
  const zonaPunta =
    punteros.length > 0 && punteros.every((m) => m.zona !== null && m.zona === punteros[0].zona)
      ? punteros[0].zona
      : null

  /* El resto de la tabla por escalones de puntos. */
  const escalones: Escalon[] = []
  marcadas.forEach((m, i) => {
    if (m.grupoPuntos === 0) return
    const equipo = { fila: m.fila, zona: zonas.porFila[i] }
    const ultimo = escalones[escalones.length - 1]
    if (ultimo !== undefined && ultimo.puntos === m.fila.points) ultimo.equipos.push(equipo)
    else escalones.push({ puntos: m.fila.points, equipos: [equipo] })
  })

  return (
    <div className="flex flex-col gap-[26px] md:gap-[34px]">
      {/* LA PUNTA. «N equipos en la punta», NO «empatados»: el grupo es de PUNTOS y puede traer
          récords distintos, que la tabla de /torneos numera por separado. Ni corona ni «1.º»: el
          campeón puede no estar acá; si está, lleva su trofeo. */}
      <div
        data-tono={zonaPunta === null ? 'azul' : TONO_ZONA[zonaPunta]}
        className={`placa grid items-center gap-[18px] px-[14px] py-[20px] md:gap-[28px] md:p-[28px] ${
          resumir ? '' : 'md:grid-cols-[228px_minmax(0,1fr)]'
        }`}
      >
        <IconoFondo icono={ChevronsUp} tono={zonaPunta === null ? 'azul' : TONO_ZONA[zonaPunta]} />
        <div className="flex items-center justify-center gap-[16px] max-[359px]:flex-col max-[359px]:gap-[10px] max-[359px]:text-center md:flex-col md:items-start md:gap-[12px]">
          <p className="shrink-0 font-heading font-black leading-none">
            <span className="sr-only">Puntaje más alto: </span>
            <span
              className={`text-[76px] tabular-nums leading-[0.85] [filter:drop-shadow(0_5px_0_rgb(0_0_0/0.45))] max-[359px]:text-[60px] md:text-[104px] ${
                zonaPunta === null ? 'text-white' : TEXTO_ZONA[zonaPunta]
              }`}
            >
              {puntos}
            </span>{' '}
            <span className="text-[20px] text-white md:text-[26px]">pts</span>
          </p>
          <div className="min-w-0">
            <p className="text-balance font-heading text-[16px]/[1.25] font-extrabold text-white md:text-[20px]/[1.25]">
              {punteros.length === 1 ? 'Líder' : `${punteros.length} equipos en la punta`}
            </p>
            {zonaPunta !== null && (
              <p className="mt-[6px] max-[359px]:flex max-[359px]:justify-center">
                <EtiquetaZona zona={zonaPunta} texto={zonas.etiquetas[zonaPunta]} />
              </p>
            )}
          </div>
        </div>

        {/* Pasado el tope NO se nombra a nadie: cualquier subconjunto sería un recorte dentro del
            empate. Queda el marcador y el enlace a la tabla completa. */}
        {!resumir && (
          <div>
            {/* `aria-hidden`: cada récord ya trae su lectura larga. */}
            <p className="mb-[8px] flex justify-between gap-3 text-[14px]/[18px] font-bold text-white" aria-hidden="true">
              <span>Equipo</span>
              <span>
                <span className="text-green-300">Victorias</span>–<span className="text-red-300">derrotas</span>
              </span>
            </p>
            <ul className="space-y-[8px]">
              {punteros.map(({ fila, zona }) => (
                <li
                  key={clave(fila)}
                  data-zona={zona ?? undefined}
                  className="barra-zona flex items-center justify-between gap-[10px] pb-[12px] pl-[15px] pr-[9px] pt-[8px] md:pl-[18px] md:pr-[12px]"
                >
                  <span className="flex min-w-0 items-center gap-[10px] md:gap-[14px]">
                    <LogoEquipo nombre={fila.team} size={44} className="max-md:size-[38px]!" />
                    <span className="min-w-0 break-words text-[16px]/[20px] font-bold text-white md:text-[19px]/[23px]">
                      {fila.team}
                      {zona !== null && <span className="sr-only">({zonas.etiquetas[zona].toLowerCase()})</span>}
                      {campeon !== null && mismoEquipo(fila.team, campeon) && (
                        <MarcaCampeon nombre={fila.team} aparecer={llegoTarde} solida />
                      )}
                      {zona !== null && zonaPunta === null && (
                        <span className="mt-[2px] block" aria-hidden="true">
                          <EtiquetaZona zona={zona} texto={zonas.etiquetas[zona]} />
                        </span>
                      )}
                    </span>
                  </span>
                  <span className="hueco shrink-0 px-[10px] py-[5px] text-[21px]/[26px] font-black tabular-nums md:px-[14px] md:text-[26px]/[30px]">
                    <span className="sr-only">
                      {contar(fila.wins, 'victoria', 'victorias')}, {contar(fila.losses, 'derrota', 'derrotas')}
                    </span>
                    <span className="flex items-center gap-[6px]" aria-hidden="true">
                      <span className="text-green-300">{fila.wins}</span>
                      <span className="text-[0.7em] text-lqc-100">–</span>
                      <span className="text-red-300">{fila.losses}</span>
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {escalones.length > 0 && <LeSiguen escalones={escalones} zonas={zonas} campeon={campeon} />}

      <div className="flex flex-col items-center gap-[14px]">
        {/* Sin cuadro, las zonas salen de la posición y no de quién clasificó: hay que decirlo. */}
        {zonas.fuente === 'posicion' && (
          <p className="text-center text-[14px]/[20px] font-medium text-lqc-50">Los colores van por posición en la tabla.</p>
        )}
        <span data-tono="azul" className={`placa placa-solida w-full sm:w-auto ${MARCADOR_LEVANTA}`}>
          <Link to="/torneos" className={`${MARCADOR_ENLACE_PLACA} max-[359px]:px-[8px] max-[359px]:text-[14px] sm:px-[34px]`}>
            Ver clasificación completa
            <ChevronRight className="size-[20px] shrink-0" strokeWidth={3} aria-hidden="true" />
          </Link>
        </span>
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
   por primera vez. Si falla, `cargandoCuadro` pasa a false en el primer intento y se pinta por
   posición.
   EL PLAZO DEL CUADRO (2026-12-21, tanda N2). Hasta esa tanda la tabla esperaba al cuadro sin
   tope —con el bracket colgado, los 8 s del corte de `pedirJson` (lib/atak.ts)— para no cambiar
   de color a la vista. Ahora lo espera como mucho `ESPERA_CUADRO_MS` (2 s) CONTADOS DESDE EL
   MONTAJE, y no desde que llegó la tabla: el montaje es el mismo commit en que la página dispara
   las dos peticiones (los hooks viven en la página y <Reveal> monta a sus hijos de una), así que
   el reloj mide lo que lleva esperando el bracket, y el esqueleto no dura más de
   máx(tabla, 2 s). Contado desde la tabla, una tabla de 1,9 s más un cuadro colgado darían 3,9 s
   de esqueleto: los dos retrasos sumados. Si a los 2 s el cuadro no llegó, la tabla se pinta con
   el respaldo por posición y, cuando llega, las zonas reales entran fundidas (ver «EL CUADRO QUE
   LLEGA TARDE», arriba). Sin peticiones nuevas y sin tocar el hook.
   · `respaldoVisto`: la tabla se pintó alguna vez sin zonas del cuadro (sin cuadro, o con uno que
     `zonasDeFilas` descartó). Habilita el cruce de leyendas y el
     fundido del trofeo si el cuadro llega después (por el plazo, o por un sondeo de 30 s que lo
     trae por primera vez tras un fallo).
   · `reservar`: la tabla se pintó MIENTRAS el cuadro seguía en camino. Suma la leyenda de reserva
     (`ZONAS_RESERVA`) para que la que traiga el cuadro no pueda ser más alta. Con un fallo rápido
     (antes de 2 s) no se reserva: ahí la tabla sin cuadro es lo esperable (suizo, otro split) y
     reservar agrandaría su leyenda para siempre por un cuadro que casi nunca llega después.
   Los dos son «pegajosos» (una vez en true, no vuelven): quitar la reserva achicaría la caja.
   Se guardan con el patrón de estado derivado durante el render (setState condicional, que React
   resuelve antes de pintar), y no en un efecto: con un efecto se pintaría un fotograma sin las
   capas y otro con ellas.
   SIN `aria-live` para el cambio: la zona es un dato de apoyo de cada fila, y anunciar «cambiaron
   las zonas» en mitad de otra lectura sería ruido. El `sr-only` de cada fila y la leyenda salen
   del MISMO objeto `zonas` en el mismo render: quien recorra la tabla oye siempre la versión
   vigente, sin mezcla de «parte alta» y «directo a cuartos». */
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

  const [plazoVencido, setPlazoVencido] = useState(false)
  /* Sin reloj si el cuadro ya respondió (o nunca hubo que esperarlo). Depende de `cargandoCuadro`
     solo para cortarlo cuando responde: pasa de true a false una única vez, así que el reloj
     arranca en el montaje y no se rearma. */
  useEffect(() => {
    if (!cargandoCuadro) return
    const reloj = setTimeout(() => setPlazoVencido(true), ESPERA_CUADRO_MS)
    return () => clearTimeout(reloj)
  }, [cargandoCuadro])
  const pintaTabla = hayDatos && (!cargandoCuadro || plazoVencido)
  /* Las zonas se calculan ACÁ, una vez por render, y bajan a las variantes: `respaldoVisto` mira
     la fuente EFECTIVA, no si hay cuadro. Un cuadro que `zonasDeFilas` descarta (ningún nombre
     coincide) pinta el respaldo igual que no tener cuadro, y si un sondeo trae después uno válido
     tiene que fundirse como cualquier otro. */
  const marcadas = pintaTabla ? marcarFilas(torneo.standings) : []
  const zonas = zonasDeFilas(marcadas, pintaTabla ? cuadro : null)
  const [respaldoVisto, setRespaldoVisto] = useState(false)
  if (pintaTabla && zonas.fuente !== 'cuadro' && !respaldoVisto) setRespaldoVisto(true)
  const [reservar, setReservar] = useState(false)
  if (pintaTabla && cargandoCuadro && !reservar) setReservar(true)

  /* Sin datos y sin carga en curso, no se pinta NADA: ni <section>, ni encabezado, ni
     aviso. La página queda como si esta sección no existiera. Cubre los tres casos: la
     API falló, `standings` vino vacío, o el torneo no jugó todavía ninguna jornada.
     Un <h2> sobre un contenedor vacío es peor que no tener la sección.
     Desde el 2026-12-22 eso lo resuelve <Reserva>: mientras `esperando`, el esqueleto (del alto
     de la tabla real); con datos, la tabla en la MISMA <section> (React la conserva, y con ella
     el <h2>); sin datos, la reserva se suelta sin mover lo que se está leyendo (ver Reserva.tsx). */
  const esperando = hayDatos ? !pintaTabla : cargando
  const clase = completa ? 'pb-20' : 'py-20 bg-black/20'

  return (
    <Reserva
      cargando={esperando}
      llego={hayDatos}
      esqueleto={
        <section className={clase}>
          <div className="container mx-auto px-6 max-w-4xl">
            <Encabezado />
            <EsqueletoTabla completa={completa} />
          </div>
        </section>
      }
    >
      {pintaTabla && (
        <section className={clase}>
          <div className="container mx-auto px-6 max-w-4xl">
            <Encabezado />
            {completa ? (
              <TablaCompleta
                standings={torneo.standings}
                marcadas={marcadas}
                zonas={zonas}
                campeon={campeon}
                respaldoVisto={respaldoVisto}
                reservar={reservar}
              />
            ) : (
              <BloqueCompacto marcadas={marcadas} zonas={zonas} campeon={campeon} respaldoVisto={respaldoVisto} />
            )}
          </div>
        </section>
      )}
    </Reserva>
  )
}
