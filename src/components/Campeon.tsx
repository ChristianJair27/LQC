import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Trophy } from 'lucide-react'
import type { Campeonato } from '../lib/bracket'
import { marcadorDelCampeon } from '../lib/bracket'
import { acentoLegible, datosDeEquipo, esAcentoPorDefecto, fondoConVelo, iniciales } from '../lib/equipos'
import BotonFelicitar from './BotonFelicitar'
import DecoradoPoster from './DecoradoPoster'

/* El campeón del split, en dos formas. SOLO presentación: el campeonato lo deriva la
   página con `campeonDe(partidas)` (lib/bracket.ts) a partir de la FINAL del bracket, no
   de la clasificación — que al cierre del split mezcla suizo y playoffs y deja al
   campeón 4.º.

   El nombre del split («Split Otoño 2026») va escrito, igual que el <h2> de la tarjeta de
   /torneos y el pie de Clasificacion.tsx: la API lo trae en `name`, pero el tipo
   `TorneoAtak` no lo recoge y esto se alimenta del bracket, no del torneo. Al cambiar
   `SLUG_TORNEO` hay que cambiarlo acá también. */

/* El hex de seis dígitos con un alfa (0–1) como dos dígitos más: `#4be38a` + 0.25 → `#4be38a40`. */
function conAlfa(hex: string, alfa: number): string {
  return hex + Math.round(alfa * 255).toString(16).padStart(2, '0')
}

/* Frase de la final contada desde el campeón. Sin marcador (algún score en null) no se
   inventa uno: queda «Ganó la final a …». */
function fraseFinal(c: Campeonato): string {
  const marcador = marcadorDelCampeon(c)
  return marcador ? `Ganó la final ${marcador} a ${c.subcampeon}` : `Ganó la final a ${c.subcampeon}`
}

/* Silueta hexagonal del emblema. Va en una constante porque la llevan DOS capas: el marco y
   el relleno de adentro, y si se desincronizaran el borde quedaría disparejo. */
const HEXAGONO = '[clip-path:polygon(50%_0,93.3%_25%,93.3%_75%,50%_100%,6.7%_75%,6.7%_25%)]'

/* EMBLEMA DEL EQUIPO: hexágono con borde de energía que gira, y adentro el LOGO si llega una
   URL o el MONOGRAMA si no. El logo lo pasa quien lo usa, con `logoUrl` y `fondoOpaco` de
   `datosDeEquipo` (lib/equipos.ts): el campeón (`BloqueCampeon`, `LineaCampeon`) sí; Acerca y
   el archivo de /torneos no, y ahí sigue el monograma. Los dos tipos de logo van al 60 % del
   hexágono, que es más o menos el cuadrado más grande que entra en él. Uno con FONDO PROPIO
   (cuadro blanco, negro, ilustración) va como placa de esquinas redondeadas con un anillo
   fino, la misma de `LogoEquipo`. NO va a sangre: el hexágono le recortaba las esquinas y los
   costados, y ahí suelen estar las letras del nombre (probado con Tlacuaches y Mythical).
   Si la imagen falla se vuelve al monograma. El fallo se recuerda POR URL (`urlRota`), no con
   un booleano: si después llega otra URL se vuelve a intentar sin un efecto que resetee nada,
   y no hay bucle posible porque el monograma no es una imagen que pueda volver a fallar.
   Todo `aria-hidden`: el nombre del equipo ya está en texto justo al lado, y el emblema es
   la misma información en forma de dibujo.
   El giro (`emblema-giro`, index.css) es un ciclo cerrado de 0 a 360°: bajo
   `prefers-reduced-motion` la manta lo corta en el último fotograma, que es idéntico al
   primero, así que el borde queda quieto en su pose de reposo. */
/* Medidas por tamaño, en clases ENTERAS: Tailwind solo genera las que encuentra escritas.
   «grande» es el del bloque de la portada; «chico», el del podio y el historial de
   temporadas de /torneos (y Acerca); «medio», el campeón de la tarjeta del split de /torneos
   (`LineaCampeon`), y «mini», su subcampeón. */
/* El halo va partido en caja y desenfoque porque el halo de ACENTO del hover
   (`EmblemaConHover`) usa la misma caja y el mismo desenfoque, pero repartidos en dos
   elementos: la caja en la capa que funde y el desenfoque en la que late. */
const TAMANOS_EMBLEMA = {
  grande: {
    caja: 'h-36 w-36 md:h-44 md:w-44',
    cajaHalo: 'inset-2',
    blurHalo: 'blur-2xl',
    marco: 'inset-[5px]',
    monograma: 'text-5xl md:text-6xl',
    trofeoSolo: 'h-14 w-14',
    medalla: '-bottom-2 h-10 w-10',
    trofeoMedalla: 'h-5 w-5'
  },
  chico: {
    caja: 'h-20 w-20',
    cajaHalo: 'inset-1',
    blurHalo: 'blur-xl',
    marco: 'inset-[3px]',
    monograma: 'text-2xl',
    trofeoSolo: 'h-8 w-8',
    medalla: '-bottom-1.5 h-7 w-7',
    trofeoMedalla: 'h-3.5 w-3.5'
  },
  /* «medio» (2026-12-20): el campeón de la tarjeta del split de /torneos, 1,5 veces el «chico»
     que llevaba (70 px en el teléfono, donde la raíz es de 14 px, y 80 después). En PX y no en
     rem, para que el escalón no dependa de la raíz. */
  medio: {
    caja: 'size-[105px] md:size-[120px]',
    cajaHalo: 'inset-1.5',
    blurHalo: 'blur-xl',
    marco: 'inset-[4px]',
    monograma: 'text-[36px] md:text-[42px]',
    trofeoSolo: 'size-[44px]',
    medalla: '-bottom-2 size-[32px]',
    trofeoMedalla: 'size-[16px]'
  },
  /* «mini» (2026-12-20): el subcampeón de esa misma tarjeta, en su ficha. SIN halo (`hidden`):
     va dentro del panel del campeón, y el hover de ese panel apaga el halo azul de todo
     `.emblema-halo` que tenga adentro (index.css, `.campeon-con-acento .emblema-halo`); a este
     tamaño el halo tampoco se notaba. Lo usa siempre sin medalla y quieto. */
  mini: {
    caja: 'size-[46px]',
    cajaHalo: 'hidden',
    blurHalo: '',
    marco: 'inset-[2px]',
    monograma: 'text-[16px]',
    trofeoSolo: 'size-[20px]',
    medalla: '',
    trofeoMedalla: ''
  }
} as const

type TamanoEmblema = keyof typeof TAMANOS_EMBLEMA

export function EmblemaEquipo({
  nombre,
  logoUrl,
  fondoOpaco = false,
  tamano = 'grande',
  conTrofeo = true,
  quieto = false
}: {
  nombre: string
  logoUrl?: string
  /* El logo trae fondo propio: va como placa redondeada, no suelto sobre el hexágono. */
  fondoOpaco?: boolean
  tamano?: TamanoEmblema
  /* La medalla del trofeo. Solo para un CAMPEÓN: un subcampeón lleva el emblema sin ella. */
  conTrofeo?: boolean
  /* Sin el giro del borde. Para cuando hay varios emblemas en la misma pantalla (el
     historial de temporadas): uno girando es un acento, cinco son un tablero de casino. */
  quieto?: boolean
}) {
  const [urlRota, setUrlRota] = useState<string | null>(null)
  const mostrarLogo = logoUrl !== undefined && logoUrl !== '' && urlRota !== logoUrl
  const monograma = iniciales(nombre)
  const t = TAMANOS_EMBLEMA[tamano]

  return (
    <div className={`relative mx-auto shrink-0 ${t.caja}`} aria-hidden="true">
      {/* Halo detrás del hexágono: lo despega del fondo de la tarjeta.
          `emblema-halo` y `emblema-medalla` (más abajo) son solo GANCHOS: no tienen estilo
          propio. Los usa el hover del campeón (index.css, «HOVER DEL CAMPEÓN»: `BloqueCampeon`
          y `LineaCampeon`) y nada más; fuera de `.campeon-tarjeta` (el podio y el historial de
          /torneos, /acerca) el emblema se ve igual que antes. */}
      <div className={`emblema-halo absolute rounded-full bg-lqc-500/30 ${t.cajaHalo} ${t.blurHalo}`} />
      <div className={`relative h-full w-full overflow-hidden ${HEXAGONO}`}>
        {/* El borde: un cuadrado con un degradado cónico, más grande que el hexágono para que
            al girar nunca se le vean las esquinas, recortado por el `clip-path` del padre. */}
        <div
          className={`${quieto ? '' : 'emblema-giro '}absolute -inset-1/4 bg-[conic-gradient(from_0deg,#00d4ff,#0066ff_22%,#001433_45%,#003d99_70%,#00d4ff)]`}
        />
        <div
          className={`absolute ${t.marco} flex items-center justify-center bg-gradient-to-br from-lqc-700 via-lqc-900 to-black ${HEXAGONO}`}
        >
          {/* Franjas diagonales, el mismo recurso del bloque «Fuera de línea». */}
          <div className="absolute inset-0 bg-[repeating-linear-gradient(115deg,transparent_0px,transparent_10px,rgba(0,212,255,0.07)_10px,rgba(0,212,255,0.07)_12px)]" />
          {mostrarLogo ? (
            <img
              src={logoUrl}
              alt=""
              decoding="async"
              className={`relative h-3/5 w-3/5 ${
                fondoOpaco ? 'rounded-[18%] object-cover ring-1 ring-lqc-200/25' : 'object-contain'
              }`}
              onError={() => setUrlRota(logoUrl)}
            />
          ) : monograma ? (
            <span
              className={`relative font-heading font-black tracking-tight text-white [filter:drop-shadow(0_0_14px_rgba(0,212,255,0.55))] ${t.monograma}`}
            >
              {monograma}
            </span>
          ) : (
            <Trophy className={`relative text-lqc-accent ${t.trofeoSolo}`} />
          )}
        </div>
      </div>
      {/* Medalla del trofeo, montada sobre el vértice de abajo. Acá SÍ va un trofeo: es un
          campeón. En la tabla de posiciones, no (ver Clasificacion.tsx). */}
      {conTrofeo && (
        <div
          className={`emblema-medalla absolute left-1/2 flex -translate-x-1/2 items-center justify-center rounded-full border border-lqc-accent/50 bg-black shadow-lqc ${t.medalla}`}
        >
          <Trophy className={`text-lqc-accent ${t.trofeoMedalla}`} />
        </div>
      )}
    </div>
  )
}

/* Clase del enlace al cuadro: secundario, no CTA. Desde el 2026-12-17 es un botón HUD
   secundario (`boton-hud` + `hud-chaflan`, index.css; las capas van en el JSX), el mismo de
   «Ver clasificación completa» (Clasificacion.tsx), a lo ancho de la zona de acciones y debajo
   del botón de felicitar. Su chaflán es el mediano (10 px) y el del botón de felicitar, el
   normal (14 px): cada uno a la escala de su alto (44 y ~114 px); apilados se leen como la
   misma familia. Es un <a>, así que lleva
   `text-gray-100` para pisar el `a { color: #66a3ff }` de la base, `after:hidden` para la barra
   de `a::after` y el anillo de foco, que la base solo da a <button>. `min-h-[44px]` en px: con
   la raíz de 14 px del teléfono, `min-h-11` daría 38,5. */
const CLASE_ENLACE_CUADRO =
  'boton-hud hud-chaflan hud-chaflan-medio relative flex min-h-[44px] w-full items-center justify-center gap-2 ' +
  'px-5 py-2.5 text-sm font-medium text-gray-100 [-webkit-tap-highlight-color:transparent] after:hidden ' +
  'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-lqc-accent/60 ' +
  'focus-visible:ring-offset-2 focus-visible:ring-offset-black'

/* ── El hover del campeón (2026-12-16). Mecánica y capas en index.css, «HOVER DEL CAMPEÓN». ── */


/* La onda por letra: hasta 18 caracteres. Con más, la cola pasa del medio segundo y deja de
   leerse como un gesto; el nombre cambia de color igual, sin onda. Cada letra arranca 25 ms
   después de la anterior y su salto dura 500 ms: la onda entera dura
   `(letras − 1) × 25 + 500` ms, que es lo que dura también el cambio de capa (ver abajo). Los
   dos números de duración están TAMBIÉN en index.css (`.campeon-letra`): si se cambian acá,
   allá también, o la capa vuelve antes de que la última letra aterrice. */
const MAX_CARACTERES_ONDA = 18
/* Opacidad de las franjas del acento en hover. Constante porque la leen DOS lugares: la capa
   de franjas y el fondo de referencia del contraste del nombre (`fondoConVelo`). */
const ALFA_FRANJAS_ACENTO = 0.1
const RETRASO_LETRA_MS = 25
const DURACION_LETRA_MS = 500

/* LO QUE EL HOVER NECESITA EN EL ENVOLTORIO `.campeon-tarjeta`, igual para la portada
   (`BloqueCampeon`) y /torneos (`LineaCampeon`): las dos clases de variante y las dos
   variables que leen las capas. Se calcula en cada render sobre el acento que llegó, así que
   si el campeón cambia de equipo el color lo sigue.
   · Con el cian de respaldo (`esAcentoPorDefecto`, lib/equipos.ts; también el curado de los
     equipos «en cian») NO se montan las capas de acento —ningún color cambia—, aunque el resto
     de los efectos sigue.
   · `--campeon-acento-texto`: el acento hecho legible como texto grande, el del nombre en
     hover y el de los rombos (ver `acentoLegible`). El fondo de referencia es el de la tarjeta
     de la portada CON las franjas del acento encima (`fondoConVelo`): en hover pasan por
     detrás del nombre y lo aclaran. Con `FONDO_ACENTO` a secas, el acento crudo de 2 DOPE
     medía 4,31:1 contra el píxel real bajo el nombre a 375 px (contra #01416c da 4,51). El
     panel de /torneos es más oscuro que esa tarjeta (medido, ver `LineaCampeon`), así que la
     misma referencia le deja más margen.
   · `--campeon-onda-total`: lo que dura la onda entera, 0 sin onda. */
function hoverDelCampeon(nombre: string, acento: string) {
  const conAcento = !esAcentoPorDefecto(acento)
  const acentoTexto = acentoLegible(acento, fondoConVelo(acento, ALFA_FRANJAS_ACENTO))
  const letras = Array.from(nombre).filter((c) => /\S/.test(c)).length
  const conOnda = letras > 0 && Array.from(nombre).length <= MAX_CARACTERES_ONDA
  const duracionOnda = conOnda ? (letras - 1) * RETRASO_LETRA_MS + DURACION_LETRA_MS : 0
  return {
    conAcento,
    conOnda,
    clase: `campeon-tarjeta relative${conAcento ? ' campeon-con-acento' : ''}${conOnda ? ' campeon-con-onda' : ''}`,
    estilo: {
      '--campeon-acento-texto': acentoTexto,
      '--campeon-onda-total': `${duracionOnda}ms`
    } as CSSProperties
  }
}

/* Una capa de acento del hover: el padre FUNDE (`campeon-capa-acento`, 0 → 1) y el hijo
   LATE (`campeon-vaiven`). Van en dos elementos por la trampa que explica index.css («POR QUÉ
   EN OTRO ELEMENTO Y PAUSADO»). `clase` es la caja del padre; `claseVaiven` y `estiloVaiven`,
   lo que se ve. */
function CapaAcento({
  clase,
  claseVaiven,
  estiloVaiven
}: {
  clase: string
  claseVaiven: string
  estiloVaiven: CSSProperties
}) {
  return (
    <div aria-hidden="true" className={`campeon-capa-acento ${clase}`}>
      <div className={`campeon-vaiven ${claseVaiven}`} style={estiloVaiven} />
    </div>
  )
}

/* Las franjas diagonales del fondo de una tarjeta, en el acento: 115°, una raya de 2 px
   después de `hueco` px, a `ALFA_FRANJAS_ACENTO` (el alfa que toma en cuenta el contraste del
   nombre). `hueco` es el de las franjas azules de esa tarjeta: 28 en la portada
   (`DecoradoPoster`), 22 en el panel de /torneos. */
function franjasAcento(acento: string, hueco: number): CSSProperties {
  const c = conAlfa(acento, ALFA_FRANJAS_ACENTO)
  return {
    backgroundImage: `repeating-linear-gradient(115deg, transparent 0px, transparent ${hueco}px, ${c} ${hueco}px, ${c} ${hueco + 2}px)`
  }
}

/* El emblema con su parte del hover: `campeon-emblema` lo escala, y adentro, debajo del
   emblema, va el halo de acento que REEMPLAZA al halo azul propio del emblema (`emblema-halo`,
   que se apaga): misma caja y mismo desenfoque que el del tamaño (`TAMANOS_EMBLEMA`).
   Reemplaza y no se suma: un acento cálido (el rosa de 2 DOPE, un rojo) mezclado con ese azul
   tira a morado. `clase` es la ubicación del envoltorio en quien lo usa. */
function EmblemaConHover({
  clase,
  conAcento,
  acento,
  nombre,
  logoUrl,
  fondoOpaco,
  tamano
}: {
  clase: string
  conAcento: boolean
  acento: string
  nombre: string
  logoUrl?: string
  fondoOpaco?: boolean
  tamano: TamanoEmblema
}) {
  const t = TAMANOS_EMBLEMA[tamano]
  return (
    <div className={`campeon-emblema relative ${clase}`}>
      {conAcento && (
        <CapaAcento
          clase={`absolute ${t.cajaHalo}`}
          claseVaiven={`h-full w-full rounded-full ${t.blurHalo}`}
          estiloVaiven={{ backgroundColor: conAlfa(acento, 0.3) }}
        />
      )}
      <EmblemaEquipo nombre={nombre} logoUrl={logoUrl} fondoOpaco={fondoOpaco} tamano={tamano} />
    </div>
  )
}

/* Un rombo, el motivo de la marca: dónde nace (en % del ancho del nombre) y cuándo. Retardos
   desparejos a propósito, para que no suban en fila. */
const ROMBOS = [
  { izquierda: '6%', retraso: '0s' },
  { izquierda: '24%', retraso: '0.45s' },
  { izquierda: '41%', retraso: '0.2s' },
  { izquierda: '58%', retraso: '0.7s' },
  { izquierda: '75%', retraso: '0.1s' },
  { izquierda: '92%', retraso: '0.55s' }
] as const

type Trozo = { espacio: string } | { letras: { c: string; i: number }[] }

/* El nombre partido en palabras y letras, con el espacio entre palabras tal cual. `i` es el
   número de letra en todo el nombre (sin contar espacios), que es el retraso de su onda.
   `Array.from`: por punto de código, como `iniciales`. */
function partirNombre(nombre: string): Trozo[] {
  let i = 0
  return nombre
    .split(/(\s+)/)
    .filter((t) => t !== '')
    .map((t) => (/^\s+$/.test(t) ? { espacio: t } : { letras: Array.from(t).map((c) => ({ c, i: i++ })) }))
}

/* KERNING. Orbitron trae pares de kerning («AV», «TO», «WA»…) y una letra en su propio
   `inline-block` los pierde: medido en Chrome a 60 px, «AVATAR WAY TO LT» se corre hasta 5 px
   y «THE TOWN BOYS» 2,2 px respecto del texto corrido («2 DOPE», 0,06). Como la capa de la onda
   reemplaza al texto corrido durante la onda, ese corrimiento se vería como un salto al
   empezar y al terminar. Esto lo mide UNA vez —con las fuentes cargadas— y devuelve, por
   letra, cuánto margen le falta para caer donde cae en el texto corrido. En `em`, así vale
   para los tres tamaños del nombre sin volver a medir. Los pares que no están en el mismo
   renglón en las dos capas no se tocan, y un ajuste de más de 0,25 em se descarta: eso ya no
   es kerning, es otra cosa que no se corrige con un margen.
   Se mide UNA vez por nombre, no al cambiar el ancho: si al girar el teléfono cambia el corte
   de renglones, los pares que antes estaban partidos quedan sin ajuste (a lo sumo el salto
   de unos px que esto corrige, al empezar y al terminar la onda). Se aceptó así para no
   sumar un observador de tamaño. */
function medirKerning(base: HTMLElement, onda: HTMLElement, nombre: string): number[] | null {
  const texto = base.firstChild
  if (!(texto instanceof Text)) return null
  const tamano = parseFloat(getComputedStyle(base).fontSize)
  const letras = Array.from(onda.querySelectorAll<HTMLElement>('.campeon-letra'))
  if (!tamano) return null

  /* Desplazamiento UTF-16 de cada letra en el nodo de texto, y si viene pegada a otra. */
  const posiciones: { desde: number; hasta: number; pegada: boolean }[] = []
  let desde = 0
  let anteriorEsLetra = false
  for (const c of Array.from(nombre)) {
    const esEspacio = /\s/.test(c)
    if (!esEspacio) posiciones.push({ desde, hasta: desde + c.length, pegada: anteriorEsLetra })
    anteriorEsLetra = !esEspacio
    desde += c.length
  }
  if (posiciones.length !== letras.length) return null

  const rango = document.createRange()
  const ajustes: number[] = []
  let previaPlano: DOMRect | null = null
  let previaOnda: DOMRect | null = null
  posiciones.forEach((p, j) => {
    rango.setStart(texto, p.desde)
    rango.setEnd(texto, p.hasta)
    const plano = rango.getBoundingClientRect()
    const enOnda = letras[j].getBoundingClientRect()
    let ajuste = 0
    if (
      p.pegada &&
      previaPlano !== null &&
      previaOnda !== null &&
      Math.abs(plano.top - previaPlano.top) < 1 &&
      Math.abs(enOnda.top - previaOnda.top) < 1
    ) {
      ajuste = (plano.left - previaPlano.left - (enOnda.left - previaOnda.left)) / tamano
      /* Menos de 0,002 em (0,1 px a 60 px) es ruido de redondeo, no kerning. */
      if (Math.abs(ajuste) > 0.25 || Math.abs(ajuste) < 0.002) ajuste = 0
    }
    ajustes.push(Math.round(ajuste * 10000) / 10000)
    previaPlano = plano
    previaOnda = enOnda
  })
  return ajustes
}

/* EL NOMBRE DEL CAMPEÓN, en capas apiladas sobre el mismo renglón:
   · `campeon-plano`: el texto corrido de siempre (`texto-barrido`, glow del equipo) y, encima,
     su copia en blanco → acento (`campeon-capa-acento`). El texto corrido es el ÚNICO con texto
     accesible: todo lo demás es `aria-hidden`.
   · `campeon-onda`: el nombre partido en letras para la onda. Invisible salvo MIENTRAS dura la
     onda, cuando reemplaza a `campeon-plano`.
   · `campeon-destello` y los rombos.
   POR QUÉ LA ONDA VA EN UNA CAPA APARTE. El nombre es texto recortado a un degradado
   (`background-clip: text`), y una letra con `transform` dentro de ese recorte NO se pinta:
   probado en Chrome, las letras con transform desaparecen enteras. Así que cada letra de la
   onda lleva SU PROPIO relleno —blanco, y encima el blanco → acento en un <span> en línea— y
   la capa entera cambia lugar con el texto corrido solo durante la onda. El degradado va en un
   <span> EN LÍNEA tanto en la letra como en la copia corrida (con `box-decoration-break:
   clone`, uno por renglón): los dos miden el degradado sobre la misma caja de contenido de la
   línea, así que el color coincide al cambiar de capa.
   TAMAÑO: «grande» es el póster de la portada; «medio», el panel de /torneos («chico» quedó
   sin uso en el repo desde el 2026-12-20, pero se deja: es la escala de las demás piezas
   «chico»). Lo único que cambia es la tipografía del <p> (todo lo de las capas va en `em` o en `inset-0`), y el
   `glow`, que lo pasa quien lo usa: el de la portada es el del equipo y el de /torneos sigue
   siendo el cian de siempre. */
const TAMANOS_NOMBRE = {
  grande: 'mt-3 text-4xl leading-[0.95] sm:text-5xl md:text-6xl',
  chico: 'mt-1 text-2xl leading-tight md:text-3xl',
  /* «medio» (2026-12-20): /torneos desde el rediseño de la tarjeta del split. El TOPE es 1,5
     veces el «chico» que llevaba: 21 → 32 px en el teléfono, 26,25 → 40 a 768 (la raíz sigue en
     14 px y `md:` ya aplica) y 30 → 46 desde 769. En PX: con la raíz de 14 px un `text-*` en
     rem no daría la proporción. El escalón de 769 va en rem (48,0625) y no en px: con `min-[769px]`
     Tailwind lo ordenaba ANTES de `md:` (48 rem) y ganaba el de 40 px. El tamaño REAL lo pone `estiloNombreMedio`: el tope o menos,
     para que la palabra más ancha del nombre entre entera en su columna. */
  medio: 'mt-1 leading-[1.05] [--nombre-tope:32px] md:[--nombre-tope:40px] min-[48.0625rem]:[--nombre-tope:46px]'
} as const

/* Ancho de una palabra en `em` de Orbitron 900 con el `tracking` de 0,04 em del nombre, un poco
   POR ARRIBA de lo medido en Chrome con `measureText` (2026-12-20): casi todas las mayúsculas y
   cifras miden 0,72–0,88 em, «V» 1,00, «M» 0,93, «&» 0,94, «Q» 0,88, «W» 1,18, y las angostas
   («I», «1», punto, apóstrofo) 0,21–0,39. Palabras de la liga: BREAKERSSTORM 11,16 em,
   TLACUACHES 8,53, FORJADORES 8,47 (esto da 11,70, 9,00 y 9,00). */
function anchoPalabraEm(palabra: string): number {
  let em = 0
  for (const c of palabra.toLocaleUpperCase('es-MX')) em += /[IÍ1.'’,]/.test(c) ? 0.3 : c === 'W' ? 1.25 : /[MV&]/.test(c) ? 1.02 : 0.9
  return em
}

/* NINGUNA PALABRA SE CORTA A LA MITAD (2026-12-20). A 46 px, en la columna de ~276 px que le
   queda al nombre desde 1024 (con el botón a la derecha), «TLACUACHES» o «BREAKERSSTORM» no
   entraban y `break-words` las partía letra a letra. El tamaño es el MENOR entre el tope de
   la escala (`--nombre-tope`) y lo que hace entrar a la palabra más ancha en la columna:
   `100cqi ÷ ancho en em`. La columna es contenedor (`@container`, en `LineaCampeon`). Sin
   JavaScript que mida ni cambio de tamaño al cargar la fuente: sale del texto. «2 DOPE» se
   queda en el tope; una palabra de 13 letras baja lo que haga falta. `break-words` sigue
   de red por si un nombre trae algo que esta cuenta no prevé. */
function estiloNombreMedio(nombre: string): CSSProperties {
  const em = Math.max(1, ...nombre.split(/\s+/).filter((p) => p !== '').map(anchoPalabraEm))
  /* Piso de 12 px (la regla de texto mínimo): solo lo toca un nombre absurdo (24 «M» seguidas);
     ahí `break-words` vuelve a hacer de red. */
  return { fontSize: `clamp(12px, ${Math.floor((100 / em) * 100) / 100}cqi, var(--nombre-tope))` }
}

function NombreCampeon({
  nombre,
  conAcento,
  conOnda,
  glow,
  tamano
}: {
  nombre: string
  conAcento: boolean
  conOnda: boolean
  glow: string
  tamano: keyof typeof TAMANOS_NOMBRE
}) {
  const refBase = useRef<HTMLSpanElement>(null)
  const refOnda = useRef<HTMLSpanElement>(null)
  const [kerning, setKerning] = useState<{ nombre: string; em: number[] } | null>(null)

  useEffect(() => {
    const base = refBase.current
    const onda = refOnda.current
    if (!conOnda || !base || !onda || !document.fonts) return
    let vigente = true
    document.fonts.ready.then(() => {
      if (!vigente) return
      const em = medirKerning(base, onda, nombre)
      if (em !== null && em.some((v) => v !== 0)) setKerning({ nombre, em })
    })
    return () => {
      vigente = false
    }
  }, [nombre, conOnda])

  /* Medido para OTRO nombre no vale: hasta que se vuelva a medir, sin ajustes. */
  const ajustes = kerning !== null && kerning.nombre === nombre ? kerning.em : null

  return (
    <p
      className={`relative break-words font-heading font-black uppercase tracking-[0.04em] ${TAMANOS_NOMBRE[tamano]}`}
      style={tamano === 'medio' ? estiloNombreMedio(nombre) : undefined}
    >
      <span className="campeon-plano block">
        <span ref={refBase} className="texto-barrido block" style={{ filter: glow }}>
          {nombre}
        </span>
        {conAcento && (
          <span aria-hidden="true" className="campeon-capa-acento pointer-events-none absolute inset-0 select-none">
            <span className="campeon-vaiven block">
              <span className="campeon-texto-acento">{nombre}</span>
            </span>
          </span>
        )}
      </span>

      {conOnda && (
        <span
          ref={refOnda}
          aria-hidden="true"
          className="campeon-onda pointer-events-none absolute inset-0 select-none text-white"
          style={{ filter: glow }}
        >
          {partirNombre(nombre).map((trozo, k) =>
            'espacio' in trozo ? (
              trozo.espacio
            ) : (
              <span key={k} className="campeon-palabra">
                {trozo.letras.map(({ c, i }) => (
                  <span
                    key={i}
                    className="campeon-letra"
                    style={
                      {
                        '--i': i,
                        marginLeft: ajustes !== null && ajustes[i] ? `${ajustes[i]}em` : undefined
                      } as CSSProperties
                    }
                  >
                    {c}
                    {conAcento && (
                      <span className="campeon-capa-acento absolute inset-0">
                        <span className="campeon-vaiven block">
                          <span className="campeon-texto-acento">{c}</span>
                        </span>
                      </span>
                    )}
                  </span>
                ))}
              </span>
            )
          )}
        </span>
      )}

      <span aria-hidden="true" className="campeon-destello pointer-events-none absolute inset-0 select-none">
        {nombre}
      </span>

      {/* Los rombos cuelgan de un <span> EN LÍNEA con el nombre en transparente: su caja es la
          del texto y no la del renglón entero, así que nacen sobre el nombre también en
          escritorio, donde el renglón es mucho más ancho que «2 DOPE». */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 select-none text-transparent">
        <span className="relative">
          {nombre}
          {ROMBOS.map((r) => (
            <span
              key={r.izquierda}
              className="campeon-rombo absolute top-1/2"
              style={{ left: r.izquierda, '--retraso': r.retraso } as CSSProperties}
            />
          ))}
        </span>
      </span>
    </p>
  )
}

/* ESQUELETOS DEL CAMPEÓN (2026-12-22). Guardan el lugar mientras llega el bracket, con el
   alto medido del contenido real (`.reserva-campeon` y `.reserva-linea`, index.css, «ALTOS
   RESERVADOS»), para que al llegar no baje la clasificación. Solo se pintan si la página
   espera campeón (`SE_ESPERA_CUADRO`, lib/atak.ts): en un split sin cerrar no hay nada que
   reservar. Molde de `EsqueletoTabla` (Clasificacion.tsx): `role="status"`, el texto en
   `sr-only` y la caja con `aria-hidden`. Los monta <Reserva>. */
export function EsqueletoCampeon() {
  return (
    <section className="py-20">
      <div className="container mx-auto px-6 max-w-6xl">
        <h2 className="titulo-seccion mb-8">Campeón del Split Otoño 2026</h2>
        <div role="status">
          <span className="sr-only">Cargando al campeón del split…</span>
          <div
            aria-hidden="true"
            className="reserva-campeon animate-pulse rounded-3xl border border-white/10 bg-white/[0.03]"
          />
        </div>
      </div>
    </section>
  )
}

/* El de la tarjeta del split de /torneos: solo la caja del panel, con el mismo margen. */
export function EsqueletoLineaCampeon() {
  return (
    <div role="status" className="mt-5 md:mt-8">
      <span className="sr-only">Cargando al campeón del split…</span>
      <div
        aria-hidden="true"
        className="reserva-linea animate-pulse rounded-2xl border border-white/10 bg-white/[0.03]"
      />
    </div>
  )
}

/* PORTADA. Sección completa, con su <section> y su <h2> ADENTRO por la regla de siempre:
   sin campeón no queda un encabezado colgado. Hasta el 2026-12-22 no tenía esqueleto («el
   99 % del año no hay campeón»); desde entonces la página reserva su lugar con
   `EsqueletoCampeon` solo cuando lo espera (`SE_ESPERA_CUADRO`), ver <Reserva>.
   Desde el 2026-12-06 es una tarjeta de póster: emblema a la izquierda, nombre gigante con
   un barrido de luz (`texto-barrido`, index.css) y el marcador de la final como tablero.
   El logo del emblema y el acento salen de `datosDeEquipo` (lib/equipos.ts).
   Desde el 2026-12-16 la tarjeta tiene HOVER (y lo mismo con el foco adentro): la
   paleta pasa del cian del sitio al acento del equipo, el nombre hace una onda, el emblema
   crece y suben rombos. Todo en CSS, sin un solo listener: el estado lo da `:hover` /
   `:focus-within` sobre `.campeon-tarjeta` (index.css, «HOVER DEL CAMPEÓN»). En REPOSO la
   tarjeta es la misma de antes, píxel a píxel: cada capa del hover arranca en opacidad 0 o en
   su posición de siempre. */
export function BloqueCampeon({ campeonato }: { campeonato: Campeonato | null }) {
  if (campeonato === null) return null

  const marcador = marcadorDelCampeon(campeonato)
  /* El tablero toma los puntos de la final directo, sin partir `marcador`: así no depende
     del formato de la frase de `marcadorDelCampeon`. */
  const { final } = campeonato
  const campeonEsTeam1 = campeonato.campeon === final.team1
  const puntosCampeon = campeonEsTeam1 ? final.score1 : final.score2
  const puntosRival = campeonEsTeam1 ? final.score2 : final.score1
  /* El acento del equipo (ver `datosDeEquipo`, lib/equipos.ts). En REPOSO es un acento de la
     tarjeta, no su paleta: tiñe el borde, el filo de la izquierda, el halo detrás del emblema,
     el monograma de fondo, el glow del nombre, la barra bajo el nombre y el kicker; el
     decorado de póster, el emblema, el tablero y el enlace van en los azules del sitio. En
     HOVER (desde el 2026-12-16) la paleta entera pasa al acento: franjas, halo del emblema,
     borde y degradado del nombre. Con el cian de respaldo no cambia ningún color. */
  const { acento, logo, fondoOpaco } = datosDeEquipo(campeonato.campeon)
  /* Clases, variables y variantes del hover: ver `hoverDelCampeon`. */
  const hover = hoverDelCampeon(campeonato.campeon, acento)
  const { conAcento, conOnda } = hover
  const monograma = iniciales(campeonato.campeon)
  const glow = `drop-shadow(0 0 22px ${conAlfa(acento, 0.45)})`

  return (
    <section className="py-20">
      {/* `max-w-6xl`, el borde de Transmisión, Carta y Patrocinadores: con el 5xl de antes
          el título quedaba corrido respecto del de Transmisión, justo arriba. */}
      <div className="container mx-auto px-6 max-w-6xl">
        <h2 className="titulo-seccion mb-8">Campeón del Split Otoño 2026</h2>

        {/* `campeon-tarjeta` es el que recibe el hover y el foco. Envuelve a la tarjeta para
            que el borde de acento del hover pueda ir ENCIMA del borde real: dentro de la
            tarjeta, el `overflow-hidden` lo recortaría (recorta por dentro del borde). */}
        <div className={hover.clase} style={hover.estilo}>
          <div
            className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-lqc-800/50 via-lqc-900/70 to-black/80 shadow-lqc-xl backdrop-blur-md"
            style={{ borderColor: conAlfa(acento, 0.25) }}
          >
            {/* Decorado de póster compartido (franjas, halo, filo superior y esquinas de HUD). */}
            <DecoradoPoster halo="izquierda" />
            {/* HOVER: las franjas del decorado en el acento. Misma geometría que las de
                `DecoradoPoster` (115°, una raya de 2 px cada 30), encima de ellas: el componente
                compartido no se toca. */}
            {conAcento && (
              <CapaAcento clase="absolute inset-0" claseVaiven="absolute inset-0" estiloVaiven={franjasAcento(acento, 28)} />
            )}
            {/* Filo del equipo: una franja vertical en su color, del lado del emblema, que se
                apaga hacia las puntas. */}
            <div
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-1"
              style={{ backgroundImage: `linear-gradient(to bottom, transparent, ${acento}, transparent)` }}
            />
            {/* El monograma gigante va en CONTORNO al 12 %: textura, no texto. Del lado derecho y
                cortado por el borde, como las letras de fondo del sitio. Es propio del campeón,
                no del decorado compartido.
                En HOVER se desliza 12 px y el contorno sube a ~25 %. El color del contorno no se
                anima: encima va una copia con contorno al 15 % que aparece por opacidad
                (12 % + 15 % de lo que queda ≈ 25 %). El envoltorio es el que se mueve, así las
                dos copias van juntas. */}
            <span
              aria-hidden="true"
              className="campeon-monograma absolute -bottom-10 -right-4 select-none font-heading text-[11rem] font-black leading-none text-transparent [-webkit-text-stroke-width:2px] md:text-[16rem]"
            >
              <span style={{ WebkitTextStrokeColor: conAlfa(acento, 0.12) }}>{monograma}</span>
              <span className="campeon-monograma-fuerte absolute inset-0" style={{ WebkitTextStrokeColor: conAlfa(acento, 0.15) }}>
                {monograma}
              </span>
            </span>

            {/* TRES ZONAS (2026-12-17): emblema | nombre y marcador | acciones. Hasta ese día
                eran dos columnas y todo el texto, con el botón y el enlace, iba en la segunda:
                a 1440 la mitad derecha de la tarjeta quedaba vacía. Se probó con capturas
                (a) el botón ancho con el enlace al lado en una fila, (b) un panel vertical de
                felicitaciones a la derecha y (c) esto. (a) seguía cargada a la izquierda y el
                enlace, estirado al alto del botón, parecía una caja vacía; (b) llenaba el lado
                pero el panel era el bloque de color más grande de la portada, por encima del
                botón de Twitch, y apretaba el marcador a 1024. (c) reparte el ancho y deja al
                botón del tamaño del de Twitch.
                Con la grilla, sin duplicar nodos: en `md` el emblema ocupa dos filas y las
                acciones bajan a la segunda fila de la columna del texto; desde `lg` suben a una
                tercera columna de ancho fijo. En el teléfono, una columna centrada. */}
            <div className="relative grid items-center gap-8 p-8 text-center md:grid-cols-[auto_minmax(0,1fr)] md:gap-x-12 md:gap-y-8 md:p-12 md:text-left lg:grid-cols-[auto_minmax(0,1fr)_17.5rem] lg:gap-x-10">
              {/* Halo del equipo detrás del emblema. El emblema no se toca: el color va en un
                  envoltorio, como luz que le llega de atrás. */}
              <div className="relative md:row-span-2 lg:row-span-1">
                <div
                  aria-hidden="true"
                  className="absolute left-1/2 top-1/2 aspect-square h-[130%] -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl"
                  style={{ backgroundImage: `radial-gradient(circle, ${conAlfa(acento, 0.5)}, transparent 65%)` }}
                />
                {/* El emblema escala en hover y su halo pasa al acento: ver `EmblemaConHover`. */}
                <EmblemaConHover
                  clase="mx-auto w-fit"
                  conAcento={conAcento}
                  acento={acento}
                  nombre={campeonato.campeon}
                  logoUrl={logo}
                  fondoOpaco={fondoOpaco}
                  tamano="grande"
                />
              </div>

              <div className="min-w-0">
                <p className="font-mono text-xs uppercase tracking-[0.3em]" style={{ color: acento }}>
                  Campeón del split
                </p>
                {/* `break-words`: el nombre viene de una API ajena y no tiene tope de largo. */}
                <NombreCampeon nombre={campeonato.campeon} conAcento={conAcento} conOnda={conOnda} glow={glow} tamano="grande" />
                {/* La barra del equipo bajo el nombre: el acento en su forma más directa. */}
                <div
                  aria-hidden="true"
                  className="mx-auto mt-4 h-1 w-20 rounded-full md:mx-0"
                  style={{ backgroundColor: acento, boxShadow: `0 0 14px ${conAlfa(acento, 0.6)}` }}
                />

                {/* El marcador como tablero. La frase completa va en `sr-only`: el tablero son
                    tres cajas sueltas que leídas en voz alta no dicen quién ganó a quién.
                    Sin marcador (algún score en null) no hay tablero: queda la frase visible. */}
                <p className="sr-only">{fraseFinal(campeonato)}</p>
                {marcador ? (
                  <div
                    className="mt-6 inline-flex max-w-full items-stretch overflow-hidden rounded-xl border border-white/10 bg-black/50"
                    aria-hidden="true"
                  >
                    <span className="flex items-center bg-lqc-accent/10 px-3 font-mono text-[11px] uppercase tracking-[0.2em] text-lqc-accent">
                      Final
                    </span>
                    <span className="flex items-center gap-2 px-4 py-2 font-heading text-2xl font-black tabular-nums text-white">
                      {puntosCampeon}
                      <span className="text-base text-gray-400">–</span>
                      <span className="text-gray-300">{puntosRival}</span>
                    </span>
                    <span className="flex min-w-0 items-center border-l border-white/10 px-4 text-left text-sm text-gray-300">
                      <span className="min-w-0 break-words">
                        vs <span className="font-medium text-white">{campeonato.subcampeon}</span>
                      </span>
                    </span>
                  </div>
                ) : (
                  <p className="mt-4 text-gray-300" aria-hidden="true">
                    {fraseFinal(campeonato)}
                  </p>
                )}
              </div>

              {/* LAS ACCIONES, en su zona: el botón de felicitaciones (BotonFelicitar.tsx) es la
                  acción de la tarjeta y va arriba; el enlace al cuadro es la salida y va abajo,
                  como botón HUD SECUNDARIO del mismo ancho (relleno oscuro y solo el borde en
                  color, el de «Ver clasificación completa» de Clasificacion.tsx). */}
              <div className="flex min-w-0 flex-col gap-3 md:col-start-2 lg:col-start-3 lg:row-start-1">
                <BotonFelicitar equipo={campeonato.campeon} acento={acento} />
                <Link to="/torneos" className={CLASE_ENLACE_CUADRO}>
                  <span className="hud-chaflan-borde bg-gradient-to-br from-lqc-accent/60 to-lqc-500/50" aria-hidden="true">
                    <span className="hud-chaflan-luz bg-lqc-accent" />
                  </span>
                  <span
                    className="hud-chaflan-relleno bg-gradient-to-r from-lqc-800/60 via-lqc-900/60 to-black/40"
                    aria-hidden="true"
                  />
                  <span className="relative">Ver el cuadro de playoffs</span>
                  <ChevronRight className="boton-hud-flecha relative h-4 w-4 shrink-0 text-lqc-accent" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
          {/* HOVER: el borde en el acento al 60 %, ENCIMA del borde real (25 %). Misma caja y
              mismo radio que la tarjeta; fuera de ella para que su `overflow-hidden` no lo
              recorte. */}
          {conAcento && (
            <CapaAcento
              clase="pointer-events-none absolute inset-0"
              claseVaiven="h-full w-full rounded-3xl border"
              estiloVaiven={{ borderColor: conAlfa(acento, 0.6) }}
            />
          )}
        </div>
      </div>
    </section>
  )
}

/* FICHA DEL SUBCAMPEÓN (2026-12-20). Antes era un renglón de 12–14 px debajo del nombre del
   campeón («Subcampeón: … · Final …»); ahora es una pieza HUD propia dentro del mismo panel:
   la caja `.hud-chaflan-medio` (index.css) con el emblema «mini» del equipo, el rótulo, el nombre
   y la final. JERARQUÍA campeón > subcampeón > datos: el emblema mide 46 px contra 105–120 del
   campeón, el nombre va en Inter bold 17–18 px (el campeón, en Orbitron de hasta 32–46) y sin barrido, y
   el tono es PLATEADO (el del segundo puesto), no el acento del equipo ni dorado: la ficha no le
   pelea el color al campeón ni a su botón. Más que las fichas de dato de abajo, que no llevan
   emblema. El logo SOLO si `datosDeEquipo` lo trae (lib/equipos.ts; la API de ATAK no trae
   logos); si no, el mismo monograma de respaldo de `EmblemaEquipo`. Sin giro (`quieto`): un
   solo emblema girando por tarjeta.
   ACCESIBLE: lo visible va `aria-hidden` y el lector recibe en un `sr-only` la MISMA frase del
   renglón de antes, en un <p> como antes: el árbol solo cambia de lugar ese párrafo (ahora va
   después del botón de felicitar, ver `filas`). «Final 3-1» es el marcador contado desde el
   campeón, como en ese renglón (`marcadorDelCampeon`); sin marcador, no hay renglón de final.
   Tamaños en PX: la raíz baja a 14 px bajo 768. */
function FichaSubcampeon({ nombre, marcador, clase }: { nombre: string; marcador: string | null; clase: string }) {
  const { logo, fondoOpaco } = datosDeEquipo(nombre)
  return (
    <div className={`hud-chaflan hud-chaflan-medio relative flex w-full min-w-0 items-center gap-3 py-[8px] pl-[10px] pr-[14px] text-left ${clase}`}>
      <span
        className="hud-chaflan-borde bg-gradient-to-br from-slate-200/55 via-slate-300/20 to-lqc-500/45"
        aria-hidden="true"
      />
      <span
        className="hud-chaflan-relleno bg-gradient-to-r from-slate-300/[0.10] via-lqc-900/40 to-black/50"
        aria-hidden="true"
      />
      <p className="sr-only">
        Subcampeón: {nombre}
        {marcador && ` · Final ${marcador}`}
      </p>
      <span className="relative shrink-0" aria-hidden="true">
        <EmblemaEquipo nombre={nombre} logoUrl={logo} fondoOpaco={fondoOpaco} tamano="mini" conTrofeo={false} quieto />
      </span>
      <span className="relative min-w-0 flex-1" aria-hidden="true">
        <span className="block font-mono text-[12px] font-semibold uppercase leading-none tracking-[0.2em] text-slate-300">
          Subcampeón
        </span>
        <span className="mt-[5px] block break-words text-[17px] font-bold leading-tight text-white md:text-[18px]">
          {nombre}
        </span>
        {marcador && (
          <span className="mt-[3px] flex items-baseline gap-2 leading-none">
            <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.2em] text-slate-300">Final</span>
            <span className="font-heading text-[14px] font-black tabular-nums tracking-[0.06em] text-white">{marcador}</span>
          </span>
        )}
      </span>
    </div>
  )
}

/* /TORNEOS. El campeón dentro de la tarjeta del split, debajo del <h2>. Recibe el
   campeonato ya confirmado: la condición la pone la página, igual que la del badge de
   inscripciones de esa misma tarjeta.
   Desde el 2026-12-06 es un panel con el emblema en chico y el nombre con el mismo barrido
   de luz que el bloque de la portada, para que las dos pantallas se lean como el mismo
   campeón. El rótulo «Campeón» y el nombre siguen; la frase «Subcampeón: … · Final …» hoy es
   solo el texto accesible de `FichaSubcampeon`.
   REDISEÑO del 2026-12-20 (pedido del dueño: el campeón se veía chico en escritorio, con un
   hueco a la derecha, y el subcampeón era un renglón sin peso): emblema y nombre en «medio»
   (el emblema, 1,5 veces el «chico»; el nombre, hasta 1,5 veces, menos si su palabra más ancha
   no entra: ver `estiloNombreMedio`), rótulo de 13–14 px, el botón de felicitar a la DERECHA
   desde 1024 y el subcampeón en su ficha (`FichaSubcampeon`, arriba). La grilla, abajo, en
   `filas`.
   Desde el 2026-12-16 lleva el MISMO hover que la portada, con las mismas piezas
   (`hoverDelCampeon`, `CapaAcento`, `franjasAcento`, `EmblemaConHover`, `NombreCampeon`; hoy
   en «medio») y el mismo CSS: franjas, borde y nombre pasan al acento con vaivén, el nombre hace
   la onda y destella, el emblema crece, la medalla rebota y suben rombos. No hay monograma de
   fondo ni barra bajo el nombre: el panel nunca los tuvo, y el hover no agrega piezas que el
   reposo no tenga. (Cuando se sumó, el reposo quedó igual que antes, medido: diferencia ≤ 2
   por canal; el rediseño del 2026-12-20 cambió el reposo a propósito.)
   FOCO: hasta el 2026-12-17 el panel no tenía nada enfocable y el estado llegaba solo por
   `:hover` (con mouse); en táctil, el toque hace latir el emblema (`:active`, index.css). Desde
   ese día lleva el botón de felicitaciones (BotonFelicitar.tsx), y con él `:focus-within`: con
   Tab el panel se enciende como la tarjeta de la portada. Un clic o un toque en el botón NO lo
   encienden ni hacen latir el emblema (index.css, «EL BOTÓN DE FELICITAR NO ENCIENDE LA
   TARJETA»). Al panel no se le agrega `tabindex`: es decorado, y el lector ya tiene el texto.
   CONTRASTE: medido en Chrome el 2026-12-16 a 320, 375, 768 y 1440 px, en hover con el vaivén
   en su pico y los halos del lienzo al máximo, el píxel más claro junto a las letras (glow cian
   incluido) fue más oscuro que el fondo de referencia de la portada: con 2 DOPE, (25,52,84)
   contra (26,71,118), y la punta de acento (#ff8dd3) da 6,0:1 en el peor ancho. Simulando
   otros campeones (Nephyx, Hive, Requiem, The Town Boys) el peor fue 5,8:1. Así que el
   `--campeon-acento-texto` de `hoverDelCampeon`, calculado contra el fondo de la portada, pasa
   también acá. Si cambia el fondo de este panel, se vuelve a medir. */
export function LineaCampeon({ campeonato }: { campeonato: Campeonato }) {
  const marcador = marcadorDelCampeon(campeonato)
  /* El mismo acento que la portada: en reposo, solo en el borde y el kicker —dos colores,
     cero cambios de layout—. Y el mismo logo en el emblema. */
  const { acento, logo, fondoOpaco } = datosDeEquipo(campeonato.campeon)
  const hover = hoverDelCampeon(campeonato.campeon, acento)
  const { conAcento, conOnda } = hover
  /* `campeonDe` solo devuelve campeón si la final tiene a los dos equipos, así que con datos
     reales siempre hay subcampeón. Si llegara vacío, la ficha no se pinta y las filas de la
     grilla se recuentan (ver `filas`): sin hueco. */
  const conSubcampeon = campeonato.subcampeon.trim() !== ''

  /* LA GRILLA, mobile first y SIN duplicar nodos. El DOM va en orden de lectura: emblema →
     rótulo y nombre → felicitar → subcampeón, que es exactamente el orden del teléfono.
     · < 640: una columna centrada; felicitar y la ficha, a todo el ancho.
     · 640–1023: emblema a la izquierda ocupando todas las filas; al lado, nombre, felicitar
       (con el tope de 20 rem que tenía) y la ficha, con el mismo tope para que no quede más ancha.
     · ≥ 1024: tres columnas. Emblema | nombre ARRIBA y ficha ABAJO | felicitar a la DERECHA,
       los dos de las puntas centrados en vertical. Así se llena el lado derecho que quedaba
       vacío y el panel baja de alto. El orden de lectura sigue siendo nombre → felicitar →
       subcampeón: el botón es la acción sobre el campeón, y la fila de arriba (emblema,
       nombre, botón) se lee antes que la de abajo. Lo único enfocable es el botón.
     La columna del botón mide 16 rem (256 px) y los huecos, 24 px: al nombre le quedan ~276 px
     medidos desde 1024 (con una columna de 17,5 rem y huecos de 32 px quedaban ~240). La columna del nombre
     es contenedor (`@container`) para que el nombre se achique si su palabra más ancha no
     entra: ver `estiloNombreMedio`. */
  const filas = conSubcampeon ? { emblema: 'sm:row-span-3 lg:row-span-2', boton: 'lg:row-span-2' } : { emblema: 'sm:row-span-2 lg:row-span-1', boton: '' }

  return (
    /* El margen va en el envoltorio `.campeon-tarjeta`, que recibe el hover; el borde de
       acento va ENCIMA del borde real, fuera del `overflow-hidden` (como en la portada). */
    <div className={`${hover.clase} mt-5 md:mt-8`} style={hover.estilo}>
      <div
        className="relative overflow-hidden rounded-2xl border bg-black/40 p-3 sm:p-5 md:p-6"
        style={{ borderColor: conAlfa(acento, 0.3) }}
      >
        <div
          className="absolute inset-0 bg-[repeating-linear-gradient(115deg,transparent_0px,transparent_22px,rgba(0,212,255,0.05)_22px,rgba(0,212,255,0.05)_24px)]"
          aria-hidden="true"
        />
        {conAcento && (
          <CapaAcento clase="absolute inset-0" claseVaiven="absolute inset-0" estiloVaiven={franjasAcento(acento, 22)} />
        )}
        <div className="relative grid items-center justify-items-center gap-3 text-center sm:grid-cols-[auto_minmax(0,1fr)] sm:justify-items-stretch sm:gap-x-7 sm:text-left lg:grid-cols-[auto_minmax(0,1fr)_16rem] lg:gap-x-6">
          <EmblemaConHover
            clase={`mb-[3px] shrink-0 sm:mb-0 sm:self-center ${filas.emblema}`}
            conAcento={conAcento}
            acento={acento}
            nombre={campeonato.campeon}
            logoUrl={logo}
            fondoOpaco={fondoOpaco}
            tamano="medio"
          />
          {/* `w-full`: con `justify-items-center` en el teléfono, sin ancho propio esta caja
              tomaría el ancho de su texto. `@container`: el nombre se mide contra ella. */}
          <div className={`@container w-full min-w-0 ${conSubcampeon ? 'lg:self-end' : ''}`}>
            <p className="font-mono text-[13px] font-semibold uppercase leading-none tracking-[0.3em] md:text-[14px]" style={{ color: acento }}>
              Campeón
            </p>
            <NombreCampeon
              nombre={campeonato.campeon}
              conAcento={conAcento}
              conOnda={conOnda}
              glow="drop-shadow(0 0 16px rgba(0,212,255,0.4))"
              tamano="medio"
            />
          </div>
          {/* El mismo botón de la portada, con el mismo contador (`CLAVE_APLAUSOS`): una
              felicitación cuenta igual desde las dos pantallas. Llena el ancho que le dan (es
              contenedor de su cifra): todo el ancho en el teléfono, 20 rem como tope entre 640 y
              1023, y la columna de 16 rem a la derecha desde 1024. El botón no se toca. */}
          <div className={`w-full sm:max-w-80 lg:col-start-3 lg:row-start-1 lg:max-w-none lg:self-center ${filas.boton}`}>
            <BotonFelicitar equipo={campeonato.campeon} acento={acento} />
          </div>
          {conSubcampeon && (
            <FichaSubcampeon nombre={campeonato.subcampeon} marcador={marcador} clase="sm:max-w-80 lg:col-start-2 lg:row-start-2 lg:max-w-none lg:self-start" />
          )}
        </div>
      </div>
      {conAcento && (
        <CapaAcento
          clase="pointer-events-none absolute inset-0"
          claseVaiven="h-full w-full rounded-2xl border"
          estiloVaiven={{ borderColor: conAlfa(acento, 0.6) }}
        />
      )}
    </div>
  )
}
