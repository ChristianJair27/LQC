import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { ChevronRight, ChevronsUp, Info, Minus, Trophy } from 'lucide-react'
import type { FilaClasificacion, TorneoAtak } from '../lib/atak'
import type { ClasificadosPlayoffs } from '../lib/bracket'
import { datosDeEquipo, mismoEquipo } from '../lib/equipos'
import LogoEquipo from './LogoEquipo'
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
   ficha: en la tabla, sobre la esquina de la insignia de posición (`FichaZona`); en la portada,
   `MarcaZona`, sobre la barra de color bajo cada logo de «Le siguen» o sobre la franja lateral de
   las filas de la punta, nunca encima de un logo. El lector de pantalla oye la zona en cada fila. */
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

/* EL CUADRO QUE LLEGA TARDE (2026-12-21, tanda N2). La tabla espera al cuadro como mucho
   `ESPERA_CUADRO_MS` (ver `Clasificacion`, abajo); si no llegó, se pinta con el respaldo por
   posición y, cuando llega, las zonas reales entran FUNDIDAS sobre la misma geometría:
   · los colores de zona (franja, tinte, insignia, barra, rótulos) pasan de un tono al otro con
     `transition` de color —el tinte es un degradado, y lo que transiciona son sus variables
     `--tw-gradient-from/to`, que Tailwind registra como `<color>`—, así que nunca hay un
     fotograma «sin color»: el verde va al ámbar directamente;
   · las marcas (chevrones, rombo, guion) no se pueden interpolar: van las TRES apiladas en la
     misma celda y solo cambia la opacidad (`FichaZona`, `MarcaZona`);
   · las leyendas cambian de TEXTO, así que se cruzan dos capas en la misma caja (ver `Leyenda`
     y `CapasLeyendaZonas`), que mide lo que la más alta: no salta nada de lugar;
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
   insignia de posición. SOLO la tabla de /torneos (la portada usa `MarcaZona`, debajo del logo o
   sobre la franja). Va ENCIMA de la esquina, no al lado: a 320 la columna del puesto mide lo que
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
          className={`col-start-1 row-start-1 grid place-items-center rounded-full border ${ZONA[z].ficha} ${FUNDIDO_OPACIDAD} ${
            z === zona ? '' : 'opacity-0'
          }`}
        >
          <IconoZona zona={z} className="size-[12px]" />
        </span>
      ))}
    </span>
  )
}

/* LA MARCA DE ZONA DE LA PORTADA (2026-12-21, tanda N1). La misma ficha redonda con el ícono que
   `FichaZona`, pero más grande y SIN posición propia: la ubica quien la usa. Oscar la veía
   diminuta y montada sobre la esquina del logo, así que en la portada ya no va encima de ningún
   logo: en «Le siguen», centrada sobre la barra de color de debajo de cada logo (`BarraZona`,
   ver `LogoEscalon`); en la lista de la punta, sobre la franja lateral de la fila, a la izquierda
   del logo. 16 px con ícono de 12 (18 y 13 desde lg), contra los 14 y 12 de la tabla, y con el
   aro en el color PLENO de la zona (`border-current`), no al 60 % como en la tabla: medido, el aro
   al 60 % daba 2,5:1 contra el fondo oscuro, y pleno pasa de 3:1 contra el fondo y contra la placa.
   `FichaZona` no cambia: es la de la tabla de /torneos. En px: la raíz baja a 14 px bajo 768.
   Desde la tanda N2, como `FichaZona`: las tres marcas apiladas y solo se ve la de `zona`. */
function MarcaZona({ zona, className = '' }: { zona: Zona | null; className?: string }) {
  return (
    <span
      className={`pointer-events-none grid size-[16px] shrink-0 rounded-full bg-[#060a14] lg:size-[18px] ${FUNDIDO_OPACIDAD} ${
        zona === null ? 'opacity-0' : ''
      } ${className}`}
      aria-hidden="true"
    >
      {ORDEN_ZONAS.map((z) => (
        <span
          key={z}
          className={`col-start-1 row-start-1 grid place-items-center rounded-full border border-current ${ZONA[z].texto} ${FUNDIDO_OPACIDAD} ${
            z === zona ? '' : 'opacity-0'
          }`}
        >
          <IconoZona zona={z} className="size-[12px] lg:size-[13px]" rombo="size-[6px] lg:size-[7px]" />
        </span>
      ))}
    </span>
  )
}

/* La seña de zona de «Le siguen» y de la leyenda del pie: una BARRA de 4 px en el color de la zona
   con `MarcaZona` centrada encima (la ficha sobresale 6 px arriba y abajo de la barra: la centra
   `items-center` aunque no quepa). El ancho lo pone quien la usa. `extra`: otra ficha al lado (el
   trofeo del campeón). Sin zona, solo `extra`. */
/* `vacia` (tanda N2): con el respaldo a la vista, la barra y la ficha van aunque no haya zona,
   transparentes, para que el cuadro que llega las encienda con fundido y no de golpe. */
function BarraZona({
  zona,
  extra,
  vacia = false,
  className = ''
}: {
  zona: Zona | null
  extra?: ReactNode
  vacia?: boolean
  className?: string
}) {
  const conBarra = zona !== null || vacia
  return (
    <span className={`relative flex h-[4px] items-center justify-center gap-[2px] ${className}`} aria-hidden="true">
      {conBarra && (
        <span
          className={`absolute inset-0 rounded-full transition-[background-color,opacity] ${FUNDIDO} ${
            zona !== null ? ZONA[zona].fondo : 'opacity-0'
          }`}
        />
      )}
      {conBarra && <MarcaZona zona={zona} className="relative" />}
      {extra}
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
/* `aparecer` (tanda N2): llegó con el cuadro DESPUÉS del respaldo; entra con un fundido. */
function MarcaCampeon({ nombre, aparecer = false }: { nombre: string; aparecer?: boolean }) {
  const { acento } = datosDeEquipo(nombre)
  return (
    <>
      <span className="sr-only">(campeón del split)</span>
      <span
        aria-hidden="true"
        className={`-my-px ml-2 inline-flex shrink-0 items-center gap-1 rounded-sm border px-1 py-0 align-middle font-mono text-[12px] font-semibold uppercase leading-none tracking-[0.12em] ${
          aparecer ? APARECER : ''
        }`}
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
    <div className="mb-4 grid rounded-2xl border border-white/10 bg-black/30 px-4 py-3" aria-hidden="true">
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
  const chip = 'inline-flex items-center gap-2 text-[12px] text-gray-300'
  const simbolo =
    'inline-flex h-6 min-w-6 items-center justify-center rounded-md border px-1 font-mono text-[12px]'
  const presentes = ORDEN_ZONAS.filter((z) => zonas.porFila.includes(z))
  return (
    <div className={`${CELDA_CAPA} flex flex-wrap items-center gap-x-5 gap-y-2 ${CAPA[capa]}`}>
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
      <div className="overflow-hidden rounded-3xl border border-lqc-accent/20 bg-black/40 shadow-lqc-lg backdrop-blur-md">
        <table className="w-full border-collapse text-left">
          {/* Solo el nombre (2026-12-21): los empates ya los explica la nota de abajo, que el
              lector lee tal cual, y cada fila con «=» dice «Empatado en el puesto N». Con la
              explicación también acá se oía dos veces. El nombre del split va escrito: no hay
              constante para él (está igual en Torneos.tsx y Campeon.tsx). */}
          <caption className="sr-only">Clasificación del Split Otoño 2026.</caption>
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
                    /* El hover (fondo) a 200 ms, como siempre; la zona (franja = sombra, tinte =
                       variables del degradado) al ritmo del fundido de la tanda N2. */
                    'transition-[background-color,box-shadow,--tw-gradient-from,--tw-gradient-to] duration-[200ms,500ms,500ms,500ms] ease-in-out motion-reduce:transition-none'
                  ].join(' ')}
                >
                  <td className={`${CELDA} text-center`}>
                    <span className="relative inline-flex align-middle">
                      {numero !== null ? (
                        <span
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border font-heading text-[12px] font-bold tabular-nums md:h-8 md:w-8 md:text-sm ${FUNDIDO_COLOR} ${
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
                            className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border border-dashed font-mono text-sm md:h-8 md:w-8 ${FUNDIDO_COLOR} ${
                              z !== null ? z.igual : 'border-white/25 text-gray-300'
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
                        {fila.team === campeonEnTabla && <MarcaCampeon nombre={fila.team} aparecer={llegoTarde} />}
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
          tabla volvería a leerse como un ranking de 1 a 19.
          NOTA HUD (2026-12-21; texto de `contenido`): la misma caja en chaflán de las fichas del
          sitio (`CajaChaflan`, abajo), anillo cian tenue y relleno casi opaco, así el contraste
          no depende de los halos del lienzo. Va al ancho de la tabla (es un bloque, como ella).
          14 px en px (antes `text-sm`, 12,25 px reales en el teléfono) y gris 200 (antes gris
          400, que daba 5,4:1). El ícono va EN LÍNEA con el texto y no en una columna propia, que le quitaría
          al renglón el ancho del ícono más su hueco (~30 px; por cuenta, no medido): en línea, la
          nota mide 3 renglones a 375 y 4 a 320, medido. `aria-hidden`:
          el lector lee el párrafo tal cual. `text-pretty`: sin él, a 1024–1440 «suizo.» quedaba
          solo en el segundo renglón. */}
      <CajaChaflan tamano="medio" borde="bg-lqc-accent/30" relleno="bg-[#060a14]/95" className="mt-4">
        <p className="px-[14px] py-[10px] text-[14px]/[21px] text-pretty text-gray-200">
          <Info
            className="mr-[7px] inline-block size-[16px] align-[-3px] text-lqc-accent"
            strokeWidth={2.25}
            aria-hidden="true"
          />
          Mismo récord, mismo puesto: se marca con «=». El orden dentro del grupo no es una
          posición: desempata el pareo suizo.
        </p>
      </CajaChaflan>
    </>
  )
}

/* ------------------------------------------------------------------ */
/*  Variante compacta (Home)                                           */
/* ------------------------------------------------------------------ */

/* PIEZAS HUD DEL BLOQUE COMPACTO (2026-12-16). Hasta esa fecha el bloque decía varias cosas a
   texto suelto —«4 equipos en la punta», los «18 pts · 4 equipos», la leyenda del pie— y su
   enlace era una pastilla genérica. (Desde el 2026-12-21 esos escalones ya no son cifras sino
   los LOGOS de cada puntaje, y el pie es la leyenda de zonas: ver `LeSiguen` y `LeyendaZonas`.) Ahora habla el idioma de «Transmisión en Vivo» y de la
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
      className={`flex items-center gap-1.5 font-mono text-[12px] uppercase tracking-[0.2em] ${FUNDIDO_COLOR} ${
        zona !== null ? ZONA[zona].texto : 'text-lqc-accent'
      } ${className}`}
    >
      <span
        className={`h-1.5 w-1.5 shrink-0 rotate-45 ${FUNDIDO_COLOR} ${zona !== null ? ZONA[zona].fondo : 'bg-lqc-accent'}`}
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
   · 2 o más: el número grande y «EN LA PUNTA», en todos los anchos (desde el 2026-12-21, tanda
     N1: hasta entonces desde md decía «EQUIPOS EN LA PUNTA», que en la columna de 15rem se
     partía en dos renglones a 1024–1440; el «equipos» lo dice el número). Con 8 o menos, un
     rombo por equipo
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
      borde={`${FUNDIDO_COLOR} ${z !== null ? z.borde : 'bg-gradient-to-b from-lqc-accent/70 to-lqc-accent/15'}`}
      relleno={`${FUNDIDO_COLOR} ${z !== null ? z.relleno : 'bg-lqc-accent/[0.08]'}`}
      decorado={
        <span className={`absolute left-0 top-0 h-0.5 w-12 ${FUNDIDO_COLOR} ${z !== null ? z.fondo : 'bg-lqc-accent'}`} />
      }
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
            {/* «EN LA PUNTA» y nada más, en UN renglón (`whitespace-nowrap`): el «equipos» lo
                dice el número grande. Es solo lo visual: la lectura es el `sr-only` de arriba. */}
            <span
              className={`whitespace-nowrap font-mono text-[12px] uppercase leading-tight tracking-[0.12em] ${FUNDIDO_COLOR} ${z !== null ? z.texto : 'text-lqc-accent'}`}
            >
              en la punta
            </span>
            {!resumir && (
              <span className="flex flex-wrap gap-1.5">
                {Array.from({ length: cantidad }, (_, i) => (
                  <span key={i} className={`h-1.5 w-1.5 rotate-45 ${FUNDIDO_COLOR} ${z !== null ? z.fondo : 'bg-lqc-accent'}`} />
                ))}
              </span>
            )}
          </span>
        </p>
      )}
    </CajaChaflan>
  )
}

/* LA LEYENDA DE ZONAS DEL PIE (2026-12-21; reemplaza a las etiquetas «V-D victorias y derrotas»
   y «PTS puntos»). La portada pintaba las zonas sin explicarlas. Muestra SOLO las zonas que se
   ven en el bloque (`presentes`: las de la punta, si se nombra, y las de «Le siguen»), con la
   MISMA marca que llevan los logos —desde la tanda N1 (2026-12-21), la barra de color con la
   ficha encima (`BarraZona`), no la muestra con franja de la tabla— y la misma etiqueta que la
   tabla. Sin cuadro arranca
   con «Por posición», como la tabla. Las siglas salieron porque ya no hacen falta: la cabecera
   de la punta dice «Victorias–derrotas» con todas las letras y «pts» va junto a cada cifra.
   `campeon`: SOLO si el campeón cae en «Le siguen», donde su marca es un trofeo sin palabra; en
   la lista de la punta la marca dice «Campeón» desde sm y no hace falta explicarla.
   `aria-hidden` entera, como la de la tabla: el lector oye la zona junto a cada equipo.
   12 px en px (la raíz baja a 14 px bajo 768) con interlineado fijo de 16: un `text-[12px]`
   suelto hereda 1,5 y cada renglón crece 2 px. `min-w-0`: cuando no cabe junto al botón, es la
   leyenda la que baja de renglón (entrada por entrada, cada una `whitespace-nowrap`), no el botón
   el que se parte. */
/* Desde la tanda N2 (2026-12-21) es UNA CAPA de `CapasLeyendaZonas`, que las apila: el
   `aria-hidden` y el `min-w-0` pasaron a esa caja. */
type LeyendaDeZonas = { zonas: Zonas; presentes: Zona[]; campeon: string | null }

function LeyendaZonas({ zonas, presentes, campeon, capa }: LeyendaDeZonas & { capa: Capa }) {
  const acentoCampeon = campeon === null ? null : datosDeEquipo(campeon).acento
  return (
    <p className={`${CELDA_CAPA} flex flex-wrap items-center gap-x-4 gap-y-1.5 ${CAPA[capa]}`}>
      {zonas.fuente === 'posicion' && (
        <span className="font-mono text-[12px]/[16px] uppercase tracking-[0.15em] text-gray-300">Por posición</span>
      )}
      {presentes.map((z) => (
        <span key={z} className="inline-flex items-center gap-1.5 whitespace-nowrap text-[12px]/[16px] text-gray-300">
          <BarraZona zona={z} className="w-[24px] shrink-0" />
          {zonas.etiquetas[z]}
        </span>
      ))}
      {campeon !== null && acentoCampeon !== null && (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[12px]/[16px] text-gray-300">
          {/* `-my-px` SOLO en la capa de reserva (tanda N2): la reserva lleva siempre el trofeo, y
              su ficha de 18 px estiraba el renglón a 18 y dejaba la caja 2 px más alta a 320–375
              cuando la leyenda real no lo trae. Las capas reales quedan como en N1. */}
          <span
            className={`grid size-[18px] shrink-0 place-items-center rounded-full border bg-[#060a14] ${
              capa === 'reserva' ? '-my-px' : ''
            }`}
            style={{ color: acentoCampeon, borderColor: acentoCampeon }}
          >
            <Trophy className="size-[11px]" />
          </span>
          Campeón del split
        </span>
      )}
    </p>
  )
}

/* La caja de la leyenda del pie con sus capas apiladas (ver `Leyenda` de la tabla: es el mismo
   cruce). `actual` es la que se ve; `respaldo`, la del respaldo que se vio antes, si `actual` ya
   es del cuadro; `reservar`, la más ancha posible mientras se espera el cuadro. Una grilla de una
   celda de `minmax(0,1fr)`: mide lo que la capa más alta, y como ítem del pie se encoge
   (`min-w-0`) igual que lo hacía la leyenda sola. Sin ninguna capa con contenido no se pinta. */
function CapasLeyendaZonas({
  actual,
  respaldo,
  reservar
}: {
  actual: LeyendaDeZonas
  respaldo: LeyendaDeZonas | null
  reservar: boolean
}) {
  const tiene = (l: LeyendaDeZonas) => l.presentes.length > 0 || l.campeon !== null
  if (!tiene(actual) && (respaldo === null || !tiene(respaldo)) && !reservar) return null
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)]" aria-hidden="true">
      {respaldo !== null && <LeyendaZonas key="respaldo" {...respaldo} campeon={null} capa="sale" />}
      <LeyendaZonas
        key={actual.zonas.fuente === 'cuadro' ? 'real' : 'respaldo'}
        {...actual}
        capa={respaldo !== null ? 'entra' : 'fija'}
      />
      {reservar && (
        <LeyendaZonas key="reserva" zonas={ZONAS_RESERVA} presentes={ORDEN_ZONAS} campeon="" capa="reserva" />
      )}
    </div>
  )
}

/* UN LOGO DE «LE SIGUEN» (2026-12-21; tamaño, placa y marca de zona de la tanda N1, el mismo
   día: Oscar no distinguía los logos de 36 y 40 px, algunos se perdían en la placa oscura y la
   ficha de zona le tapaba la esquina).
   TAMAÑO: 44 px en el teléfono y 56 desde md. `LogoEquipo` fija lado, relleno y radio EN LÍNEA
   según `size`: se le pasa 56 y el teléfono lo pisa con `!` (una clase con !important le gana al
   estilo en línea). El relleno de 44 (4 px) solo se pisa en los transparentes: los de fondo opaco
   van a sangre, sin relleno. Se probó 64 desde lg: con un solo líder (seis escalones) «Le siguen»
   pasaba de dos a tres renglones a 1024–1440 y el bloque crecía +36 %; con 56 entran en dos.
   PLACA CLARA, IGUAL PARA TODOS (`PLACA_ESCALON`). Sobre el azul casi negro de `LogoEquipo`,
   Heralds Of Cthulhu (morado oscuro), Requiem y REV505 (rojos oscuros) se perdían. Acá la placa es
   un pizarra azulado de luminosidad media, más claro arriba al centro, con un borde fino claro
   encima (≥ 3:1 contra el fondo del bloque). Ver el porqué de los tonos en `PLACA_ESCALON`. Va en
   `LogoEscalon` y NO en `LogoEquipo`: esa placa la comparten la tabla, el cuadro y las series.
   LA ZONA VA DEBAJO, NO ENCIMA: una BARRA de 4 px del color de la zona bajo el logo, de su mismo
   ancho, con la ficha del ícono (16 px; 18 desde lg) centrada encima (`BarraZona`). La barra lleva
   el color, mucho más visible que el aro de 14 px de antes; el ícono es la marca no cromática.
   La ficha se monta 3–4 px sobre el borde de abajo de la placa, que es su relleno (4 px a 44, 6 a
   56): no tapa dibujo de ningún logo transparente; a los tres a sangre les cubre un gajo al
   centro del borde de abajo. Por debajo cae 6–7 px bajo la barra, dentro del hueco entre
   renglones (8, 10 y 12 px). Ni barra ni ficha salen del ancho del logo: no invaden al vecino.
   Barra + ficha y no una ficha al costado: al costado cada logo pedía ~20 px más de ancho, y a
   375 los escalones de dos equipos dejaban de compartir renglón (un renglón más rompía el tope
   de alto del bloque).
   CÓMO SE CONOCE EL NOMBRE. Con mouse, el `title` (el tooltip del navegador). En táctil no hay
   hover: el logo es un ENLACE a la clasificación completa, donde el mismo logo va con su nombre
   escrito. Se eligió esto y no nombres cortos debajo porque los nombres de ATAK no tienen
   versión corta («Heralds Of Cthulhu», «False Promise Gaming»: inventarla es inventar datos) y
   un renglón de 12 px bajo cada fila de logos sumaba ~16 px por escalón, cuando el bloque no
   puede crecer más del ~10 % a 375.
   ES UN ENLACE REDUNDANTE: va al mismo destino que el botón «Ver clasificación completa». Por
   eso `tabIndex={-1}` y el grupo entero `aria-hidden` (lo pone quien lo usa): con teclado no
   suma catorce paradas de Tab antes del botón, y el lector de pantalla no oye catorce enlaces
   que dicen lo mismo, sino UNA frase por escalón con los nombres y sus zonas (`sr-only`, en el
   <li>). El `alt` lleva el nombre igual (`soloLogo`), por si la imagen se lee fuera del árbol.
   Es un <a>: `after:hidden` apaga la barra de `a::after`. El hover, solo con mouse.
   EL CAMPEÓN, si cae acá (la punta es por puntos y el campeón sale del cuadro), lleva su trofeo
   en su acento, como `MarcaCampeon` en la lista de arriba: una ficha más sobre la barra, al lado
   de la de su zona (16 + 2 + 16 px entran en los 44 del logo), con el aro pleno como `MarcaZona`
   (también en la leyenda). La frase del lector y el `title`
   dicen «(campeón del split)», y la leyenda suma la entrada. */
/* La placa clara de «Le siguen». Base radial #50617b → #2a3548 (matiz ~215°, el azul de la casa
   apagado) MÁS la luz central que `LogoEquipo` ya pone encima a los transparentes, que la aclara
   ~16 % al centro. Se midió (OKLab, píxel por píxel, las 13 imágenes transparentes a 56 px) contra
   cuatro candidatas: una placa más clara separaba un poco más a Heralds y Requiem, pero bajaba el
   blanco del monograma (BR, CT, LF) por debajo de 4,5:1 y empastaba al azul de Hive. Hex literal
   y no token: es un tono propio de esta placa, no de la paleta. */
/* `aSangre` repite el criterio de `LogoEquipo` salvo una cosa: no sabe si la imagen FALLÓ (eso es
   estado interno de `LogoEquipo`). Si un logo a sangre no carga, se ve el monograma con el relleno
   de 6 px de la talla 56 también en el teléfono, en vez de 4: el monograma va centrado y no cambia
   nada visible, así que no vale la pena subir ese estado. */
const PLACA_ESCALON = 'bg-[radial-gradient(circle_at_50%_40%,#50617b,#2a3548)]!'

function LogoEscalon({
  nombre,
  zona,
  esCampeon,
  aparecer,
  respaldoVisto
}: {
  nombre: string
  zona: Zona | null
  esCampeon: boolean
  aparecer: boolean
  respaldoVisto: boolean
}) {
  const { acento, logo, fondoOpaco = false } = datosDeEquipo(nombre)
  const aSangre = logo !== undefined && fondoOpaco
  return (
    <Link
      to="/torneos"
      tabIndex={-1}
      title={esCampeon ? `${nombre} (campeón del split)` : nombre}
      className="flex shrink-0 flex-col gap-[2px] [-webkit-tap-highlight-color:transparent] after:hidden transition-[filter] duration-200 pointer-fine:hover:brightness-125 md:gap-[3px]"
    >
      <span className="relative flex rounded-[9px] md:rounded-[11px]">
        <LogoEquipo
          nombre={nombre}
          size={56}
          soloLogo
          className={`${PLACA_ESCALON} max-md:size-[44px]! max-md:rounded-[9px]! ${
            aSangre ? '' : 'max-md:p-[4px]!'
          }`}
        />
        <span
          className="pointer-events-none absolute inset-0 rounded-[inherit] border border-lqc-100/50"
          aria-hidden="true"
        />
      </span>
      {(zona !== null || esCampeon || respaldoVisto) && (
        <BarraZona
          zona={zona}
          vacia={respaldoVisto}
          extra={
            esCampeon ? (
              <span
                className={`pointer-events-none relative grid size-[16px] place-items-center rounded-full border bg-[#060a14] lg:size-[18px] ${
                  aparecer ? APARECER : ''
                }`}
                style={{ color: acento, borderColor: acento }}
              >
                <Trophy className="size-[10px] lg:size-[11px]" />
              </span>
            ) : undefined
          }
        />
      )}
    </Link>
  )
}

const listaEs = new Intl.ListFormat('es', { type: 'conjunction' })

type Escalon = { puntos: number; equipos: { fila: FilaClasificacion; zona: Zona | null }[] }

/* «LE SIGUEN» (2026-12-21): el resto de la tabla, UN ESCALÓN POR PUNTAJE, con los LOGOS de sus
   equipos como protagonistas. Pedido del dueño: las cajas «18 pts / 4 equipos» no se entendían.
   · LA CIFRA es una ficha chica en chaflán al lado de los logos, del mismo alto que la placa de
     un logo (44 y 56 px; la barra de zona queda debajo, fuera de ese alto): el número a 16 px
     (18 desde md, 20 desde lg) y «pts» a 12 debajo, en Inter y no en Orbitron (el 0 de Orbitron
     lleva barra y a este tamaño se lee «Ø»; hay escalones de 0 pts). Apilado y no «18 pts» en
     un renglón porque así mide 40 px de ancho y no ~56. Las cuentas de ancho (tanda N1, con el
     relleno del bloque a 16 px bajo md): a 375 dos escalones de dos equipos comparten renglón
     (140 + 14 + 140 = 294 ≤ 299 px de contenido) y a 320 uno de cuatro entra en un renglón
     (240 ≤ 244); a 768, el de cuatro y dos de dos (644 ≤ 654), y desde lg, con un solo líder,
     los de 3, 4 y 2 equipos (768 ≤ 782). La barra de abajo es la de
     antes: la proporción contra el puntaje más alto, decorativa, acotada a [0, 1] y sin dividir
     por cero.
   · «N equipos» se fue: lo dicen los logos.
   · EL ORDEN de izquierda a derecha es el de `marcarFilas`, el mismo de /torneos. Entre récords
     idénticos es el desempate de ATAK, que no conocemos: NO es un puesto, y no lleva número. Se
     conserva igual que en la tabla para que las dos pantallas no difieran.
   · FLUYEN EN ORDEN, un escalón detrás de otro, y `flex-wrap` baja al renglón siguiente el que
     no entra; dentro de un escalón los logos también se envuelven (uno de diez equipos ocupa
     varios renglones), así que nunca hay scroll horizontal. Un escalón no se parte entre dos
     renglones salvo que no entre solo en uno. El hueco entre escalones (14 px; 24 desde lg) es
     más del doble del de entre logos (6; 8 desde lg), y la ficha de la cifra abre cada uno: se
     lee dónde empieza. El hueco entre renglones (8, 10 y 12 px) deja 2–5 px entre la ficha de
     zona, que cuelga bajo la barra, y la placa del renglón de abajo.
   · LECTOR DE PANTALLA: una frase por escalón, «18 puntos: Axolotl (playoffs), CT&S (playoffs)
     y…», y lo visual `aria-hidden` (ver `LogoEscalon`, por qué los logos no se anuncian). */
function LeSiguen({
  escalones,
  puntos,
  zonas,
  campeon,
  aparecer,
  respaldoVisto
}: {
  escalones: Escalon[]
  puntos: number
  zonas: Zonas
  campeon: string | null
  /* Tanda N2: el cuadro llegó después del respaldo; el trofeo del campeón entra con fundido. */
  aparecer: boolean
  respaldoVisto: boolean
}) {
  return (
    <>
      <Rotulo>Le siguen</Rotulo>
      <ul className="mt-2.5 flex flex-wrap gap-x-[14px] gap-y-[8px] md:gap-y-[10px] lg:gap-x-[24px] lg:gap-y-[12px]">
        {escalones.map((e) => {
          const fraccion =
            puntos > 0 && Number.isFinite(e.puntos / puntos) ? Math.min(1, Math.max(0, e.puntos / puntos)) : 0
          /* Zona y campeón en UN paréntesis: «2 DOPE (directo a cuartos, campeón del split)». */
          const nombres = e.equipos.map(({ fila, zona }) => {
            const extras = [
              ...(zona === null ? [] : [zonas.etiquetas[zona].toLowerCase()]),
              ...(campeon !== null && mismoEquipo(fila.team, campeon) ? ['campeón del split'] : [])
            ]
            return extras.length > 0 ? `${fila.team} (${extras.join(', ')})` : fila.team
          })
          return (
            <li key={e.puntos} className="flex min-w-0 items-start gap-[6px] lg:gap-[8px]">
              <span className="sr-only">
                {contar(e.puntos, 'punto', 'puntos')}: {listaEs.format(nombres)}
              </span>
              <CajaChaflan
                tamano="chico"
                borde="bg-white/15"
                relleno="bg-black/35"
                decorado={
                  <span className="absolute inset-x-0 bottom-0 h-0.5 bg-white/10">
                    <span
                      className="block h-full bg-gradient-to-r from-lqc-500 to-lqc-accent"
                      style={{ width: `${fraccion * 100}%` }}
                    />
                  </span>
                }
                className="shrink-0"
              >
                <span
                  className="flex h-[44px] min-w-[40px] flex-col items-center justify-center px-1 pb-0.5 leading-none md:h-[56px] md:gap-[2px] lg:min-w-[48px]"
                  aria-hidden="true"
                >
                  <span className="text-[16px]/[16px] font-bold tabular-nums text-white md:text-[18px]/[18px] lg:text-[20px]/[20px]">
                    {e.puntos}
                  </span>
                  <span className="text-[12px]/[13px] text-gray-300">pts</span>
                </span>
              </CajaChaflan>
              <span
                className="flex min-w-0 flex-wrap gap-x-[6px] gap-y-[8px] md:gap-y-[10px] lg:gap-x-[8px] lg:gap-y-[12px]"
                aria-hidden="true"
              >
                {e.equipos.map(({ fila, zona }) => (
                  <LogoEscalon
                    key={clave(fila)}
                    nombre={fila.team}
                    zona={zona}
                    esCampeon={campeon !== null && mismoEquipo(fila.team, campeon)}
                    aparecer={aparecer}
                    respaldoVisto={respaldoVisto}
                  />
                ))}
              </span>
            </li>
          )
        })}
      </ul>
    </>
  )
}

/* `respaldoVisto` y `reservar` (tanda N2): ver `Clasificacion` y `TablaCompleta`. */
function BloqueCompacto({
  standings,
  marcadas,
  zonas,
  campeon,
  respaldoVisto,
  reservar
}: {
  standings: FilaClasificacion[]
  marcadas: FilaMarcada[]
  zonas: Zonas
  campeon: string | null
  respaldoVisto: boolean
  reservar: boolean
}) {
  const llegoTarde = respaldoVisto && zonas.fuente === 'cuadro'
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

  /* «Le siguen»: el resto de la tabla por ESCALONES DE PUNTOS, la misma lectura gruesa con la
     que alterna el tinte de la tabla completa. Hasta el 2026-12-21 cada escalón era una caja
     «18 pts · 4 equipos» que el dueño no entendía; ahora son los LOGOS de los equipos de ese
     puntaje (ver la lista, más abajo). Dentro de un escalón van en el orden de `marcarFilas`, el
     mismo de la tabla de /torneos, y sin número: no publican ningún puesto. */
  const escalones: Escalon[] = []
  marcadas.forEach((m, i) => {
    if (m.grupoPuntos === 0) return
    const equipo = { fila: m.fila, zona: zonas.porFila[i] }
    const ultimo = escalones[escalones.length - 1]
    if (ultimo !== undefined && ultimo.puntos === m.fila.points) ultimo.equipos.push(equipo)
    else escalones.push({ puntos: m.fila.points, equipos: [equipo] })
  })
  /* Las zonas que se VEN en el bloque, para la leyenda del pie: las de la punta solo si se
     nombra (con `resumir` no se ve ningún equipo de la punta) y las de todos los escalones (todas
     las filas que no son de la punta). Por ÍNDICE de fila y no por zona, para poder sacarlas
     también de las zonas del respaldo cuando el cuadro llega tarde (tanda N2). */
  const filasVisibles = marcadas.flatMap((m, i) => (resumir && m.grupoPuntos === 0 ? [] : [i]))
  const presentesDe = (z: Zonas) =>
    z.fuente === null ? [] : ORDEN_ZONAS.filter((zona) => filasVisibles.some((i) => z.porFila[i] === zona))
  const campeonAbajo =
    campeon === null
      ? null
      : (escalones.flatMap((e) => e.equipos).find((q) => mismoEquipo(q.fila.team, campeon))?.fila.team ?? null)
  const zonasRespaldo = llegoTarde ? zonasDeFilas(marcadas, null) : null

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
        <div className="flex flex-col justify-center gap-1 border-b border-white/10 bg-black/25 px-[16px] py-5 text-center md:border-b-0 md:border-r md:px-8 md:py-6 md:text-left">
          <Rotulo zona={zonaPunta} className="justify-center md:justify-start">Puntaje más alto</Rotulo>
          {/* En el teléfono el número y la caja van lado a lado, como un marcador: apilados
              sumaban casi 50 px de alto. Si no entran (un puntaje de tres cifras en una
              pantalla angosta), `flex-wrap` baja la caja: nunca hay scroll horizontal. Desde
              md la columna es angosta y vuelven a apilarse. */}
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 md:block">
            <p
              className={`shrink-0 font-heading font-black leading-none transition-[color,filter] ${FUNDIDO} ${
                zp !== null ? `${zp.texto} ${zp.brillo}` : 'text-white [filter:drop-shadow(0_0_18px_rgba(0,212,255,0.45))]'
              }`}
            >
              <span className="text-6xl tabular-nums md:text-7xl">{puntos}</span>
              <span className="ml-2 text-xl text-gray-300">pts</span>
            </p>
            <CajaPunta cantidad={punteros.length} resumir={resumir} zona={zonaPunta} />
          </div>
        </div>

        <div className="px-[16px] py-5 md:px-8 md:py-6">
          {/* Pasado el tope NO se nombra a nadie: cualquier subconjunto sería un recorte
              arbitrario dentro del empate, que es justo lo que este bloque existe para no
              hacer. Queda el marcador de la izquierda —que ya dice cuántos son y con
              cuántos puntos— y el enlace a la tabla completa. «Le siguen» sube a esta columna. */}
          {resumir ? (
            resto > 0 && (
              <LeSiguen escalones={escalones} puntos={puntos} zonas={zonas} campeon={campeon} aparecer={llegoTarde} respaldoVisto={respaldoVisto} />
            )
          ) : (
            <>
              {/* Rótulos de columna: sin ellos «9-2» es un número suelto. `aria-hidden`
                  porque cada récord ya trae su lectura larga en `sr-only`. Desde el
                  2026-12-21 en Inter de 13 px, gris claro y con las palabras enteras: en mono
                  de 12, caja alta y gris medio el dueño los leía diminutos, y «V-D» había que
                  adivinarlo. En mono caja alta «VICTORIAS–DERROTAS» no entra a 320 junto a
                  «EQUIPO»; en Inter sobra lugar. */}
              <div
                className={`mb-2 flex items-center justify-between gap-3 border-b pb-1.5 text-[13px]/[18px] font-medium text-gray-200 ${FUNDIDO_COLOR} ${
                  zp !== null ? zp.linea : 'border-lqc-accent/15'
                }`}
                aria-hidden="true"
              >
                <span className="flex items-center gap-2">
                  <span
                    className={`h-1.5 w-1.5 rotate-45 ${FUNDIDO_COLOR} ${zp !== null ? zp.fondo : 'bg-lqc-accent/70'}`}
                  />
                  Equipo
                </span>
                <span>Victorias–derrotas</span>
              </div>
              <ul className="space-y-1.5 md:space-y-2">
                {punteros.map(({ fila, zona }) => (
                  <li
                    key={clave(fila)}
                    className={`relative flex items-center justify-between gap-4 rounded-xl border border-white/10 px-4 py-1.5 md:py-2.5 transition-[background-color,box-shadow,--tw-gradient-from,--tw-gradient-to] ${FUNDIDO} ${
                      zona !== null
                        ? `${ZONA[zona].tinteLista} ${ZONA[zona].franjaLista}`
                        : 'bg-white/[0.04] shadow-[inset_3px_0_0_0_#00d4ff]'
                    }`}
                  >
                    {/* `-my-1`: el logo de 28 px no estira la fila, que mide lo que el
                        renglón de texto más su padding (ver la tabla completa). LA MARCA DE LA
                        ZONA (desde la tanda N1, 2026-12-21) va centrada sobre la franja lateral de
                        la fila, a la izquierda del logo y sin tocarlo (≥ 4,5 px), y no sobre su
                        esquina: es la misma lectura que la barra con ficha de «Le siguen». */}
                    {(zona !== null || respaldoVisto) && (
                      <MarcaZona
                        zona={zona}
                        className="absolute left-[1.5px] top-1/2 -translate-x-1/2 -translate-y-1/2"
                      />
                    )}
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="-my-1 inline-flex shrink-0">
                        <LogoEquipo nombre={fila.team} size={28} />
                      </span>
                      <span className="min-w-0 break-words font-medium text-gray-100">
                        {fila.team}
                        {zona !== null && (
                          <span className="sr-only">({zonas.etiquetas[zona].toLowerCase()})</span>
                        )}
                        {campeon !== null && mismoEquipo(fila.team, campeon) && (
                          <MarcaCampeon nombre={fila.team} aparecer={llegoTarde} />
                        )}
                      </span>
                    </span>
                    {/* El récord a 14 px en px (antes `text-sm`: 12,25 px reales en el teléfono). */}
                    <span className="shrink-0 rounded-md border border-white/10 bg-black/40 px-2 py-0.5 font-mono text-[14px]/[20px] tabular-nums text-gray-100">
                      <Marcador fila={fila} />
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        {/* «LE SIGUEN» con la punta nombrada. En el teléfono sigue debajo de la lista, sin borde:
            el `pb-5` de la columna de arriba es el aire que antes daba su `mt-5`. Desde md es una
            BANDA a todo el ancho, debajo de las dos columnas: en la columna derecha entrarían
            uno o dos escalones por renglón (por cuenta de anchos, no medido) y el bloque sería más
            alto; a lo ancho entran tres con los datos del cierre del 2026. */}
        {!resumir && resto > 0 && (
          <div className="px-[16px] pb-5 md:col-span-2 md:border-t md:border-white/10 md:px-8 md:py-5">
            <LeSiguen escalones={escalones} puntos={puntos} zonas={zonas} campeon={campeon} aparecer={llegoTarde} respaldoVisto={respaldoVisto} />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2.5 border-t border-white/10 bg-black/30 px-[16px] py-3 sm:flex-row sm:items-center sm:justify-between md:px-8">
        <CapasLeyendaZonas
          actual={{ zonas, presentes: presentesDe(zonas), campeon: campeonAbajo }}
          respaldo={
            zonasRespaldo === null ? null : { zonas: zonasRespaldo, presentes: presentesDe(zonasRespaldo), campeon: null }
          }
          reservar={reservar}
        />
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
            recorta: el `clip-path` está en las capas, no en el <a>). `sm:ml-auto`: sin leyenda (sin
            zonas, o con la punta resumida y nadie debajo) queda solo y se va igual a la derecha.
            `shrink-0 whitespace-nowrap` (tanda N1): con la leyenda larga —un solo líder y el
            campeón en «Le siguen»— a 640–768 el botón se encogía y partía su texto en dos
            renglones; ahora nunca se parte y es la leyenda la que se envuelve. */}
        <Link
          to="/torneos"
          className="boton-hud hud-chaflan hud-chaflan-medio relative inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 self-start whitespace-nowrap px-5 py-2.5 text-sm font-medium text-gray-100 [-webkit-tap-highlight-color:transparent] after:hidden focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-lqc-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-black sm:ml-auto sm:self-auto"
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
              <BloqueCompacto
                standings={torneo.standings}
                marcadas={marcadas}
                zonas={zonas}
                campeon={campeon}
                respaldoVisto={respaldoVisto}
                reservar={reservar}
              />
            )}
          </div>
        </section>
      )}
    </Reserva>
  )
}
