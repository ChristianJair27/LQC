import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Trophy } from 'lucide-react'
import type { Campeonato } from '../lib/bracket'
import { marcadorDelCampeon } from '../lib/bracket'
import DecoradoPoster from './DecoradoPoster'

/* El campeón del split, en dos formas. SOLO presentación: el campeonato lo deriva la
   página con `campeonDe(partidas)` (lib/bracket.ts) a partir de la FINAL del bracket, no
   de la clasificación — que al cierre del split mezcla suizo y playoffs y deja al
   campeón 4.º.

   El nombre del split («Split Otoño 2026») va escrito, igual que el <h2> de la tarjeta de
   /torneos y el pie de Clasificacion.tsx: la API lo trae en `name`, pero el tipo
   `TorneoAtak` no lo recoge y esto se alimenta del bracket, no del torneo. Al cambiar
   `SLUG_TORNEO` hay que cambiarlo acá también. */

/* manual hasta que ATAK exponga esto, ver nota a Kister.
   COLOR DE ACENTO POR EQUIPO. La API de ATAK no trae colores (ni logos) de los equipos y no hay
   colores oficiales de ninguno en ninguna fuente, así que ESTOS NO SON UN DATO: son criterio
   de diseño, elegidos el 2026-12-07 para convivir con la paleta azul/negro del sitio. Los
   equipos son los 19 reales del Split Otoño 2026 (los 18 de `/standings` más Game Over Qro,
   baja voluntaria, que solo aparece en `/bracket`).
   Reglas de la tabla, para el que la toque:
     · la CLAVE es el nombre pasado por `normalizarEquipo` (minúsculas, sin acentos, espacios
       colapsados); el nombre como lo escribe ATAK va en el comentario de al lado;
     · el VALOR es un hex de seis dígitos (`conAlfa` le pega el alfa al final). Nada de clases
       de Tailwind: el color va por estilo en línea;
     · todos dan más de 4,5:1 sobre #0a0a0f y sobre el fondo de la tarjeta detrás del kicker
       (#02325d, el percentil 95 medido en captura; el peor es Mythical Dragons, 4,64:1): el
       kicker lo usa como color de texto chico. Un color nuevo se mide igual antes de entrar;
     · nada de morados: es la regla de color del sitio aunque acá vaya en hex.
   Un equipo que no esté en la tabla —el split siguiente, un nombre que ATAK escriba distinto—
   cae en el cian de la casa y se ve exactamente como antes de que existiera la tabla. */
const ACENTO_POR_DEFECTO = '#00d4ff'

const ACENTOS_EQUIPO: Record<string, string> = {
  '2 dope': '#4be38a', //               2 DOPE — verde neón; lejos del cian, para que el campeón se distinga
  'nephyx esports': '#7ab8ff', //       Nephyx Esports — azul nocturno («Nyx»)
  'mythical dragons': '#ff6b5c', //     Mythical Dragons — fuego de dragón
  hive: '#ffb627', //                   Hive — miel de colmena
  'galaxy gaming': '#9db4ff', //        Galaxy Gaming — luz de estrella, azul pálido
  breakersstorm: '#5fd0ff', //          BreakersStorm — relámpago
  'false promise gaming': '#e0d35a', // False Promise Gaming — pirita, «el oro falso»
  raku: '#e0a27c', //                   RAKU — barro cocido de la cerámica raku
  'los rokosos': '#cdb594', //          Los Rokosos — piedra arenisca
  rev505: '#1ee8d0', //                 REV505 — turquesa del logo de Revolution505 (Header.tsx: hue 173–180°)
  axolotl: '#ff9cc2', //                Axolotl — rosa de ajolote
  'ct&s': '#a7c0d8', //                 CT&S — acero frío; sin asociación en el nombre
  'heralds of cthulhu': '#3fd4a8', //   Heralds Of Cthulhu — verde abisal
  'the town boys': '#ff8d7a', //        The Town Boys — ladrillo de barrio
  requiem: '#d6e4ff', //                Requiem — blanco hielo, solemne
  dinoratas: '#a5e34a', //              DinoRatas — verde dinosaurio
  tlacuaches: '#c8ccd6', //             Tlacuaches — gris plata del pelaje
  'los forjadores': '#ffa53d', //       Los Forjadores — brasa de fragua
  'game over qro': '#ff7a3d' //         Game Over Qro — naranja de pantalla de «game over»
}

/* Minúsculas, sin acentos (NFD y fuera las marcas combinantes) y espacios colapsados: así
   «Nephyx  Esports» o «NEPHYX ESPORTS» encuentran la misma clave. */
function normalizarEquipo(nombre: string): string {
  return nombre.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim()
}

function acentoDeEquipo(nombre: string): string {
  return ACENTOS_EQUIPO[normalizarEquipo(nombre)] ?? ACENTO_POR_DEFECTO
}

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

/* Monograma del equipo: lo que se ve en lugar del logo mientras no haya logos — o sea hoy,
   siempre: la API de ATAK no los trae (`teams` es `name` + `checkedIn`) y no hay ninguno en
   el repo. Dos caracteres, letras o dígitos, nada más:
     · dos palabras o más → la inicial de las dos primeras: «2 DOPE» → «2D», «Nephyx
       Esports» → «NE»;
     · una sola palabra → sus dos primeros caracteres: «RAKU» → «RA», «CT&S» → «CT».
   `Array.from` y no `charAt`/`slice` sobre el string: cuenta por punto de código, así una
   letra fuera del plano básico no se parte en dos mitades ilegibles. Vacío si el nombre no
   trae ni una letra ni un dígito; el emblema pinta entonces un trofeo. */
function iniciales(nombre: string): string {
  const palabras = nombre
    .split(/[\s._·-]+/)
    .map((p) => Array.from(p).filter((c) => /[\p{L}\p{N}]/u.test(c)))
    .filter((p) => p.length > 0)
  const [primera, segunda] = palabras
  if (primera === undefined) return ''
  const letras = segunda === undefined ? primera.slice(0, 2) : [primera[0], segunda[0]]
  return letras.join('').toLocaleUpperCase('es-MX')
}

/* Silueta hexagonal del emblema. Va en una constante porque la llevan DOS capas: el marco y
   el relleno de adentro, y si se desincronizaran el borde quedaría disparejo. */
const HEXAGONO = '[clip-path:polygon(50%_0,93.3%_25%,93.3%_75%,50%_100%,6.7%_75%,6.7%_25%)]'

/* EMBLEMA DEL EQUIPO: hexágono con borde de energía que gira, y adentro el LOGO si llega una
   URL o el MONOGRAMA si no. Preparado para logos que todavía no existen: el día que haya una
   fuente se le pasa `logoUrl` y nada más cambia. No se inventan ni se descargan.
   Si la imagen falla se vuelve al monograma. El fallo se recuerda POR URL (`urlRota`), no con
   un booleano: si después llega otra URL se vuelve a intentar sin un efecto que resetee nada,
   y no hay bucle posible porque el monograma no es una imagen que pueda volver a fallar.
   Todo `aria-hidden`: el nombre del equipo ya está en texto justo al lado, y el emblema es
   la misma información en forma de dibujo.
   El giro (`emblema-giro`, index.css) es un ciclo cerrado de 0 a 360°: bajo
   `prefers-reduced-motion` la manta lo corta en el último fotograma, que es idéntico al
   primero, así que el borde queda quieto en su pose de reposo. */
/* Medidas por tamaño, en clases ENTERAS: Tailwind solo genera las que encuentra escritas.
   «grande» es el del bloque de la portada; «chico», el de /torneos (línea del campeón,
   podio e historial de temporadas). */
const TAMANOS_EMBLEMA = {
  grande: {
    caja: 'h-36 w-36 md:h-44 md:w-44',
    halo: 'inset-2 blur-2xl',
    marco: 'inset-[5px]',
    monograma: 'text-5xl md:text-6xl',
    trofeoSolo: 'h-14 w-14',
    medalla: '-bottom-2 h-10 w-10',
    trofeoMedalla: 'h-5 w-5'
  },
  chico: {
    caja: 'h-20 w-20',
    halo: 'inset-1 blur-xl',
    marco: 'inset-[3px]',
    monograma: 'text-2xl',
    trofeoSolo: 'h-8 w-8',
    medalla: '-bottom-1.5 h-7 w-7',
    trofeoMedalla: 'h-3.5 w-3.5'
  }
} as const

export function EmblemaEquipo({
  nombre,
  logoUrl,
  tamano = 'grande',
  conTrofeo = true,
  quieto = false
}: {
  nombre: string
  logoUrl?: string
  tamano?: 'grande' | 'chico'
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
      {/* Halo detrás del hexágono: lo despega del fondo de la tarjeta. */}
      <div className={`absolute rounded-full bg-lqc-500/30 ${t.halo}`} />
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
              className="relative h-3/5 w-3/5 object-contain"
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
          className={`absolute left-1/2 flex -translate-x-1/2 items-center justify-center rounded-full border border-lqc-accent/50 bg-black shadow-lqc ${t.medalla}`}
        >
          <Trophy className={`text-lqc-accent ${t.trofeoMedalla}`} />
        </div>
      )}
    </div>
  )
}

/* Clase del enlace al cuadro: secundario, no CTA. Es un <a>, así que lleva `text-gray-200`
   para pisar el `a { color: #66a3ff }` de la base, `after:hidden` para la barra de `a::after`
   (en una pastilla queda colgando) y el anillo de foco, que la base solo da a <button>. */
const CLASE_ENLACE_CUADRO =
  'after:hidden group/enlace inline-flex items-center gap-2 rounded-xl border border-lqc-accent/30 ' +
  'bg-black/40 px-5 py-2.5 text-sm font-medium text-gray-200 transition-colors duration-300 ' +
  'hover:border-lqc-accent/60 hover:bg-lqc-900/60 hover:text-white ' +
  'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-lqc-accent/60 ' +
  'focus-visible:ring-offset-2 focus-visible:ring-offset-black'

/* PORTADA. Sección completa, con su <section> y su <h2> ADENTRO por la regla de siempre:
   sin campeón no queda un encabezado colgado. Sin esqueleto, a propósito: mientras carga
   no se sabe si hay campeón —el 99 % del año no lo hay— y un bloque gris en cada visita
   anunciaría algo que casi nunca llega.
   Desde el 2026-12-06 es una tarjeta de póster: emblema a la izquierda, nombre gigante con
   un barrido de luz (`texto-barrido`, index.css) y el marcador de la final como tablero.
   `logoUrl` es opcional y hoy nadie lo pasa: ver `EmblemaEquipo`. */
export function BloqueCampeon({
  campeonato,
  logoUrl
}: {
  campeonato: Campeonato | null
  logoUrl?: string
}) {
  if (campeonato === null) return null

  const marcador = marcadorDelCampeon(campeonato)
  /* El tablero toma los puntos de la final directo, sin partir `marcador`: así no depende
     del formato de la frase de `marcadorDelCampeon`. */
  const { final } = campeonato
  const campeonEsTeam1 = campeonato.campeon === final.team1
  const puntosCampeon = campeonEsTeam1 ? final.score1 : final.score2
  const puntosRival = campeonEsTeam1 ? final.score2 : final.score1
  /* El acento del equipo (ver ACENTOS_EQUIPO). Es un ACENTO de la tarjeta, no su paleta: tiñe
     el borde, el filo de la izquierda, el halo detrás del emblema, el monograma de fondo, el
     glow del nombre, la barra bajo el nombre y el kicker. El decorado de póster, el emblema, el tablero y el enlace
     siguen en los azules del sitio. Con el cian de respaldo todo queda como antes. */
  const acento = acentoDeEquipo(campeonato.campeon)

  return (
    <section className="py-20">
      {/* `max-w-6xl`, el borde de Transmisión, Carta y Patrocinadores: con el 5xl de antes
          el título quedaba corrido respecto del de Transmisión, justo arriba. */}
      <div className="container mx-auto px-6 max-w-6xl">
        <h2 className="titulo-seccion mb-8">Campeón del Split Otoño 2026</h2>

        <div
          className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-lqc-800/50 via-lqc-900/70 to-black/80 shadow-lqc-xl backdrop-blur-md"
          style={{ borderColor: conAlfa(acento, 0.25) }}
        >
          {/* Decorado de póster compartido (franjas, halo, filo superior y esquinas de HUD). */}
          <DecoradoPoster halo="izquierda" />
          {/* Filo del equipo: una franja vertical en su color, del lado del emblema, que se
              apaga hacia las puntas. */}
          <div
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-1"
            style={{ backgroundImage: `linear-gradient(to bottom, transparent, ${acento}, transparent)` }}
          />
          {/* El monograma gigante va en CONTORNO al 10 %: textura, no texto. Del lado derecho y
              cortado por el borde, como las letras de fondo del sitio. Es propio del campeón,
              no del decorado compartido. */}
          <span
            aria-hidden="true"
            className="absolute -bottom-10 -right-4 select-none font-heading text-[11rem] font-black leading-none text-transparent [-webkit-text-stroke-width:2px] md:text-[16rem]"
            style={{ WebkitTextStrokeColor: conAlfa(acento, 0.12) }}
          >
            {iniciales(campeonato.campeon)}
          </span>

          <div className="relative grid items-center gap-8 p-8 text-center md:grid-cols-[auto_1fr] md:gap-12 md:p-12 md:text-left">
            {/* Halo del equipo detrás del emblema. El emblema no se toca: el color va en un
                envoltorio, como luz que le llega de atrás. */}
            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute left-1/2 top-1/2 aspect-square h-[130%] -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl"
                style={{ backgroundImage: `radial-gradient(circle, ${conAlfa(acento, 0.5)}, transparent 65%)` }}
              />
              <EmblemaEquipo nombre={campeonato.campeon} logoUrl={logoUrl} />
            </div>

            <div className="min-w-0">
              <p className="font-mono text-xs uppercase tracking-[0.3em]" style={{ color: acento }}>
                Campeón del split
              </p>
              {/* `break-words`: el nombre viene de una API ajena y no tiene tope de largo. */}
              <p
                className="texto-barrido mt-3 break-words font-heading text-4xl font-black uppercase leading-[0.95] tracking-[0.04em] sm:text-5xl md:text-6xl"
                style={{ filter: `drop-shadow(0 0 22px ${conAlfa(acento, 0.45)})` }}
              >
                {campeonato.campeon}
              </p>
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

              <div className="mt-8">
                <Link to="/torneos" className={CLASE_ENLACE_CUADRO}>
                  Ver el cuadro de playoffs
                  <span
                    aria-hidden="true"
                    className="transition-transform duration-300 group-hover/enlace:translate-x-1"
                  >
                    →
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* /TORNEOS. El campeón dentro de la tarjeta del split, debajo del <h2>. Recibe el
   campeonato ya confirmado: la condición la pone la página, igual que la del badge de
   inscripciones de esa misma tarjeta.
   Desde el 2026-12-06 es un panel con el emblema en chico y el nombre con el mismo barrido
   de luz que el bloque de la portada, para que las dos pantallas se lean como el mismo
   campeón. Los textos son los de antes: «Campeón», el nombre, y «Subcampeón: … · Final …». */
export function LineaCampeon({ campeonato }: { campeonato: Campeonato }) {
  const marcador = marcadorDelCampeon(campeonato)
  /* El mismo acento que la portada, solo en el borde y el kicker: dos colores, cero cambios
     de layout. */
  const acento = acentoDeEquipo(campeonato.campeon)

  return (
    <div
      className="relative mt-8 overflow-hidden rounded-2xl border bg-black/40 p-5 md:p-6"
      style={{ borderColor: conAlfa(acento, 0.3) }}
    >
      <div
        className="absolute inset-0 bg-[repeating-linear-gradient(115deg,transparent_0px,transparent_22px,rgba(0,212,255,0.05)_22px,rgba(0,212,255,0.05)_24px)]"
        aria-hidden="true"
      />
      <div className="relative flex flex-col items-center gap-5 sm:flex-row sm:text-left">
        <EmblemaEquipo nombre={campeonato.campeon} tamano="chico" />
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[11px] uppercase tracking-[0.3em]" style={{ color: acento }}>
            Campeón
          </p>
          <p className="texto-barrido mt-1 break-words font-heading text-2xl font-black uppercase leading-tight tracking-[0.04em] [filter:drop-shadow(0_0_16px_rgba(0,212,255,0.4))] md:text-3xl">
            {campeonato.campeon}
          </p>
          <p className="mt-2 text-sm text-gray-300">
            Subcampeón: {campeonato.subcampeon}
            {marcador && ` · Final ${marcador}`}
          </p>
        </div>
      </div>
    </div>
  )
}
