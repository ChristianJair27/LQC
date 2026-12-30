import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Check, ChevronsUp, Info, Trophy } from 'lucide-react'
import type { PartidaBracket } from '../lib/atak'
import { equipoQueDescansa, estadoSerie, TEXTO_ADMINISTRATIVO } from '../lib/bracket'
import { datosDeEquipo, mismoEquipo } from '../lib/equipos'
import LogoEquipo from './LogoEquipo'

/* Una serie del bracket, con los CUATRO estados de `estadoSerie` (lib/bracket.ts). La usan
   <BracketPlayoffs> y <HistorialSeries>; es SOLO presentación.

   Sin chip de estado, a diferencia de las tarjetas de Emparejamientos: acá hay hasta 100
   tarjetas en pantalla y el estado ya se lee en el contenido —marcador con palomita,
   marcador con ⓘ, «Por jugar» o la línea del BYE—. Un chip por tarjeta sería ruido. */

/* El ⓘ del resultado administrativo. `role="img"` + `aria-label` para que el lector de
   pantalla lea la frase entera; `title` para el tooltip con mouse. En táctil `title` no
   aparece, y por eso cada sección que pinta alguno lleva además <LeyendaAdministrativo>
   con la misma frase a la vista. */
function IconoAdministrativo() {
  return (
    <span
      role="img"
      aria-label={TEXTO_ADMINISTRATIVO}
      title={TEXTO_ADMINISTRATIVO}
      className="inline-flex shrink-0 self-center text-lqc-200"
    >
      <Info className="h-3.5 w-3.5" aria-hidden="true" />
    </span>
  )
}

/* La frase del ⓘ, visible. Va UNA vez por sección y solo si la sección pinta algún
   resultado administrativo: sin ninguno sería una nota sobre algo que no está. */
export function LeyendaAdministrativo() {
  return (
    <p className="flex items-center gap-2 text-sm text-lqc-200">
      <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
      {TEXTO_ADMINISTRATIVO}.
    </p>
  )
}

/* Fila de equipo. Mismo criterio que la de Emparejamientos: `min-w-0` + `break-words`
   porque los nombres no tienen tope de largo, y el marcador con `!== null` porque un 0 es
   un marcador válido. `ganador` y `perdio` solo se pasan cuando hay resultado: en una
   pendiente nadie va resaltado ni apagado.
   Desde el 2026-12-06 cada equipo es una FRANJA, como en un cuadro de esports. `campeon` es el
   ganador de la FINAL: en lugar de la palomita lleva el trofeo (el lector de pantalla sigue
   oyendo «(ganó)»; la final es la tarjeta destacada y su columna ya dice «Final»).
   GANADOR Y PERDEDOR (2026-12-20, «resaltar los colores de los ganadores»). La diferencia ya no
   depende solo del color, y se lee a 320:
     · ganador: filo de 3 px, fondo encendido, nombre en seminegrita blanca, palomita más gruesa
       y el marcador en una caja LLENA de cian con la cifra en negro (13:1);
     · perdedor: nombre en `lqc-200`, logo al 55 % y el marcador en una
       caja VACÍA, solo el contorno. Lleno contra vacío se distingue sin ver el color.
   El filo es una capa (`serie-filo`) y no un `box-shadow`, para poder encenderlo al entrar la
   tarjeta (ver <BracketPlayoffs>); quieto se ve igual que el de antes.
   EL CAMINO DEL CAMPEÓN (`camino`, solo en el cuadro): en las rondas anteriores a la final, la
   franja del equipo que terminó campeón lleva el filo en el acento de SU equipo y una franja de
   luz de una sola vez (`serie-barrido`), ronda por ronda, hasta la final. Es el mismo equipo en
   cada serie —un dato—, no una línea entre tarjetas: qué serie alimenta a cuál no está en la API.
   `finalista` es el que perdió la final: NO se apaga como un perdedor más. Filo y caja en el
   plateado del subcampeón (`slate-300`, el de `FichaSubcampeon`) y el nombre claro.
   Desde el 2026-12-16 el campeón va además en el color de SU equipo (`acento`, de
   `datosDeEquipo`): el filo y el trofeo, no el texto —el nombre sigue blanco—. Son gráficos,
   y el acento ya da ≥ 4,5:1 contra el fondo de referencia del sitio (`FONDO_ACENTO`, más claro
   que esta franja). El fondo de la franja y la caja del marcador siguen en cian a propósito:
   un velo rosa sobre el azul tira a morado. Y lleva la franja de luz de una sola vez
   (`final-barrido`, index.css), que la enciende <MarcoFinal> al entrar en pantalla, más el
   destello del trofeo (`final-trofeo` + `final-onda`) y, después, las chispas (`final-chispa`):
   el único movimiento perpetuo nuevo, cuatro rombos de 4 px. Por ellas la franja del campeón
   recorta (`overflow-hidden`).
   El logo (`LogoEquipo`, 20 px, decorativo) va antes del nombre, con `-my-0.5`: en una fila
   sin marcador («Por jugar») el alto lo pone el renglón, y en móvil (root de 14 px) el
   renglón mide menos de 20 px. Una fila nunca es del BYE: esa partida se pinta como
   «descansa», abajo, con el logo del equipo que descansa y ninguno para el BYE. */
const PLATA = '#cbd5e1' // slate-300, el plateado de FichaSubcampeon (Campeon.tsx)

/* Las chispas del campeón: hacia dónde se abre cada una (px en x). Cuatro, alternando lados. */
const CHISPAS = ['-9px', '8px', '-4px', '11px']

/* El filo de la franja: la capa que se enciende al entrar la tarjeta. */
function Filo({ color }: { color: string }) {
  return (
    <span
      aria-hidden="true"
      className="serie-filo pointer-events-none absolute inset-y-0 left-0 w-[3px]"
      style={{ backgroundColor: color }}
    />
  )
}

/* La franja de luz del camino del campeón: cruza una vez, cuando la tarjeta ya entró. */
function LuzCamino() {
  return (
    <span
      aria-hidden="true"
      className="serie-barrido pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/[0.13] to-transparent"
    />
  )
}

function FilaEquipo({
  nombre,
  marcador,
  ganador,
  perdio,
  administrativo,
  campeon,
  finalista,
  camino,
  acento,
  placa
}: {
  nombre: string
  marcador: number | null
  ganador: boolean
  /* Hay resultado y este equipo no ganó. */
  perdio: boolean
  administrativo: boolean
  campeon: boolean
  /* Perdió la FINAL: el subcampeón. */
  finalista: boolean
  /* Acento del campeón cuando esta franja es la suya en una ronda anterior a la final. */
  camino?: string
  /* Solo con `campeon`: el acento del equipo campeón. */
  acento?: string
  /* El tono de la placa: en ámbar, el ganador también va en ámbar. */
  placa?: TonoPlaca
}) {
  const ambar = placa === 'ambar'
  const acentoCampeon = campeon ? acento : undefined
  const colorFilo = acentoCampeon ?? camino ?? (finalista ? PLATA : ganador ? (ambar ? '#fcd34d' : '#00d4ff') : undefined)
  const apagado = perdio && !finalista
  return (
    <div
      className={`relative flex items-center justify-between gap-3 px-3.5 py-2.5 ${
        ganador ? (ambar ? 'bg-amber-300/[0.12]' : 'bg-lqc-accent/[0.09]') : finalista ? 'bg-slate-300/[0.05]' : ''
      } ${acentoCampeon ? 'overflow-hidden' : ''}`}
    >
      {colorFilo && <Filo color={colorFilo} />}
      {acentoCampeon && (
        <span
          aria-hidden="true"
          className="final-barrido pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/[0.13] to-transparent"
        />
      )}
      {camino && <LuzCamino />}
      <span
        className={`relative flex min-w-0 items-center gap-2 ${
          ganador
            ? 'font-semibold text-white'
            : finalista
              ? 'font-medium text-gray-100'
              : apagado && !placa
                ? 'text-lqc-200'
                : 'text-lqc-100'
        }`}
      >
        <LogoEquipo nombre={nombre} size={20} className={`-my-0.5 ${apagado ? 'opacity-55' : ''}`} />
        <span className="min-w-0 break-words">{nombre}</span>
        {ganador && (
          <>
            <span className="sr-only">(ganó)</span>
            {acentoCampeon ? (
              <span className="relative inline-flex shrink-0" aria-hidden="true">
                <Trophy className="final-trofeo h-4 w-4" style={{ color: acentoCampeon }} />
                <span
                  className="final-onda pointer-events-none absolute -inset-1 rounded-full border-2"
                  style={{ borderColor: acentoCampeon }}
                />
                {CHISPAS.map((dx, k) => (
                  <span
                    key={k}
                    className="final-chispa pointer-events-none absolute left-1/2 top-1/2 -ml-0.5 -mt-0.5 h-1 w-1"
                    style={
                      {
                        backgroundColor: k % 2 === 0 ? acentoCampeon : '#ffffff',
                        '--k': k,
                        '--dx': dx
                      } as CSSProperties
                    }
                  />
                ))}
              </span>
            ) : campeon ? (
              <Trophy className="h-4 w-4 shrink-0 text-lqc-accent" aria-hidden="true" />
            ) : (
              <Check
                className={`serie-palomita h-4 w-4 shrink-0 ${ambar ? 'text-amber-300' : 'text-lqc-accent'}`}
                strokeWidth={3}
                aria-hidden="true"
              />
            )}
          </>
        )}
      </span>
      {marcador !== null && (
        <span className="relative flex shrink-0 items-center gap-1.5">
          {/* El ⓘ va junto al marcador del GANADOR y no en los dos: describe la serie, no
              a cada equipo, y repetido se leería dos veces. */}
          {administrativo && ganador && <IconoAdministrativo />}
          {/* Inter y no Orbitron: el 0 de Orbitron lleva barra y en chico se lee «Ø», como
              si no hubiera marcador. */}
          <span
            className={`min-w-7 rounded-md px-1.5 py-0.5 text-center font-sans text-sm font-bold tabular-nums ${
              ganador
                ? ambar
                  ? 'bg-amber-300 text-black'
                  : 'bg-lqc-accent text-black'
                : finalista
                  ? 'bg-slate-300/15 text-slate-100'
                  : apagado
                    ? `${placa ? 'text-white' : 'text-lqc-200'} ring-1 ring-inset ring-white/15`
                    : 'bg-white/5 text-lqc-200'
            }`}
          >
            {marcador}
          </span>
        </span>
      )}
    </div>
  )
}

/* EL MARCO DE LA FINAL (2026-12-16): la tarjeta destacada como pieza de HUD, el punto de
   llegada del cuadro. El dueño pidió «algo más padre que solo una luz atrás». Tres cosas:
     · chaflán del sitio (`.hud-chaflan`, index.css «BOTÓN DE TWITCH») en lugar de las esquinas
       redondas de las demás tarjetas: arriba a la izquierda y abajo a la derecha;
     · un borde de energía: el anillo del chaflán en ámbar (desde el 2026-12-30; antes, cian:
       ámbar es «lo que está en juego», tonos.ts, y acá es la gran final) con canto grueso abajo,
       y encima un cometa que lo recorre cada 8 s (`final-giro`: un cónico que gira, recortado
       por el anillo; el patrón de `credito-giro` del pie y del emblema del campeón). Desde el
       2026-12-20 son DOS cometas opuestos en el mismo cónico (cabezas a 180° y 360°): el doble
       de energía con el mismo giro y la misma capa, sin una animación más;
     · dos marcos de esquina de HUD por FUERA, en las dos esquinas sin chaflán (los pinta
       `TarjetaSerie`, al lado del marco: el anillo y la caja de contenido recortan).
   Más la franja de luz de una sola vez sobre el campeón: este componente observa la tarjeta
   SOLO cuando ya hay campeón (`conCampeon`) y, la primera vez que se ve al 60 %, pone
   `data-final-visto` y suelta el observador. Si observara desde la final pendiente, una
   final vista y abandonada (en móvil la sección es muy alta y sigue sin pausa) encendería la
   franja cuando el sondeo trae al ganador, sin nadie mirando. Sin IntersectionObserver no hay
   franja, que es su reposo: nunca queda nada a medias.
   El contenido va en una caja EN FLUJO con `m-px` y el recorte del relleno
   (`.hud-chaflan-recorte`): ocupa lo que ocupaba el borde de 1 px de antes, así que la tarjeta
   mide lo mismo, y recorta el fondo y el filo de la franja del ganador, que si no asomarían
   por las esquinas cortadas. Sin el `backdrop-blur` de las demás tarjetas, por precaución: el
   cometa gira pegado a la caja y no hace falta arriesgar que el desenfoque del fondo se
   recalcule en cada cuadro. Con un relleno del 70 al 100 % de opacidad no se nota la falta.
   Todo lo que no es contenido, `aria-hidden`. */
function MarcoFinal({ children, conCampeon }: { children: ReactNode; conCampeon: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const [vista, setVista] = useState(false)

  useEffect(() => {
    const elemento = ref.current
    if (!conCampeon || vista || !elemento || typeof IntersectionObserver !== 'function') return

    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (entrada?.isIntersecting) {
          setVista(true)
          observador.disconnect()
        }
      },
      { threshold: 0.6 }
    )
    observador.observe(elemento)
    return () => observador.disconnect()
  }, [conCampeon, vista])

  return (
    <div
      ref={ref}
      data-final-visto={vista ? '' : undefined}
      className="hud-chaflan hud-chaflan-medio relative"
    >
      {/* El canto: la misma silueta, 8 px más abajo. Sin `filter`, que con el cometa girando se
          recalcularía en cada cuadro. */}
      <span
        aria-hidden="true"
        className="hud-chaflan-recorte absolute inset-0 translate-y-[8px] bg-gradient-to-b from-amber-500 to-[#5c3a00]"
      />
      <div aria-hidden="true" className="hud-chaflan-borde overflow-hidden bg-amber-300/70">
        <div className="final-giro absolute left-1/2 top-1/2 aspect-square w-[150%] -translate-x-1/2 -translate-y-1/2 bg-[conic-gradient(from_0deg,transparent_0deg,transparent_100deg,rgba(252,211,77,0.6)_140deg,#fcd34d_165deg,#ffffff_178deg,transparent_180deg,transparent_280deg,rgba(252,211,77,0.6)_320deg,#fcd34d_345deg,#ffffff_358deg,transparent_360deg)]" />
      </div>
      <div className="hud-chaflan-recorte relative m-px bg-[linear-gradient(165deg,#5c3d00,#0b1c3a_60%,#03142f)]">
        <div
          className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-200 to-transparent"
          aria-hidden="true"
        />
        {children}
      </div>
    </div>
  )
}

/* Las dos esquinas de HUD de la final, 6 px por fuera de las esquinas SIN chaflán (arriba a la
   derecha y abajo a la izquierda). El hueco que pisan ya existe: el `mb-3` del encabezado de
   la columna arriba y el relleno del panel a los lados; no mueven nada.
   La de abajo, solo desde `md`: en teléfono la final es lo último de la pila y su esquina de
   abajo a la izquierda cae a 4 px de la esquina de HUD del propio panel (DecoradoPoster); las
   dos juntas se leían como una «L» doble. Ahí la del panel hace de pareja de la de arriba. */
const ESQUINA_FINAL = 'pointer-events-none absolute h-3 w-3 border-amber-300'

/* ENTRADA DE LA TARJETA en el cuadro (2026-12-20). <BracketPlayoffs> pasa la posición de la
   tarjeta y el listener de `scroll` de <BracketPlayoffs> le pone `data-visto` al <li> cuando
   asoma: con eso entra
   (`serie-entra`: sube 14 px y aparece), se enciende el filo del ganador y salta la palomita, y
   en el camino del campeón cruza la luz. Los retrasos salen de estas variables (index.css,
   «EL CUADRO DE PLAYOFFS CON VIDA»): `--i`, el orden dentro de la columna, y `--col-md` /
   `--col-lg`, la columna dentro de su FILA visual en cada ancho —en el teléfono las columnas
   se apilan y cada tarjeta entra cuando asoma, sin esperar a las de arriba—.
   Sin `entrada` (el historial de series) no hay nada de esto: la tarjeta está quieta. */
type TonoPlaca = 'cian' | 'ambar' | 'azul' | 'verde'
export type EntradaTarjeta = { i: number; colMd: number; colLg: number }

export default function TarjetaSerie({
  partida,
  enPlayoffs,
  destacada = false,
  campeon,
  entrada,
  placa
}: {
  partida: PartidaBracket
  /* Cambia la lectura del BYE: en el suizo descansar SUMA una victoria y 3 puntos
     (verificado el 2026-09-15 contra la clasificación); en los playoffs es el pase directo
     de los mejores sembrados a la ronda siguiente. */
  enPlayoffs: boolean
  /* La final: el marco de HUD de <MarcoFinal> (chaflán, borde de energía y esquinas), filo
     encendido y el trofeo del ganador en el color de su equipo, para que el ojo llegue ahí
     primero. */
  destacada?: boolean
  /* El campeón del split (`campeonDe`), para pintar su camino en las rondas anteriores. */
  campeon?: string
  entrada?: EntradaTarjeta
  /* La tarjeta como placa con volumen (placa.css) en este tono. */
  placa?: TonoPlaca
}) {
  const estado = estadoSerie(partida)
  const hayResultado = estado === 'jugada' || estado === 'administrativo'
  /* El color del campeón: solo en la destacada y con resultado. Un equipo sin entrada en la
     tabla de equipos devuelve el cian de la casa, y la franja se ve como antes. */
  const acentoCampeon =
    destacada && hayResultado && partida.winner ? datosDeEquipo(partida.winner).acento : undefined
  /* El camino: en una tarjeta que NO es la final, la franja del campeón lleva su acento. */
  const acentoCamino = !destacada && campeon ? datosDeEquipo(campeon).acento : undefined
  const caminoDe = (equipo: string) =>
    acentoCamino !== undefined && campeon !== undefined && mismoEquipo(equipo, campeon)
      ? acentoCamino
      : undefined

  const fila = (equipo: string, marcador: number | null) => {
    const gano = hayResultado && partida.winner === equipo
    return (
      <FilaEquipo
        nombre={equipo}
        marcador={marcador}
        ganador={gano}
        perdio={hayResultado && !gano}
        administrativo={estado === 'administrativo'}
        campeon={destacada && gano}
        finalista={destacada && hayResultado && !gano}
        camino={gano ? caminoDe(equipo) : undefined}
        acento={acentoCampeon}
        placa={placa}
      />
    )
  }

  const descansa = estado === 'descansa' ? equipoQueDescansa(partida) : null
  const contenido =
    descansa !== null ? (
      <div className="relative space-y-1 px-3.5 py-3">
        {caminoDe(descansa) && (
          <>
            <Filo color={caminoDe(descansa) as string} />
            <LuzCamino />
          </>
        )}
        <div className="relative flex items-center gap-2 font-semibold text-white">
          <LogoEquipo nombre={descansa} size={20} className="-my-0.5" />
          <span className="min-w-0 break-words">{descansa}</span>
        </div>
        {/* 12 px en px en los dos. En el suizo del historial el espaciado baja de 0,15 a
            0,1 em: «SIN RIVAL · CUENTA COMO VICTORIA» mide 269 px y entra en un renglón donde
            ya entraba a 11 px (desde ~375); con 0,15 em se partía a 375 y el historial crecía
            ~150 px. De 320 a ~370 ya iba en dos renglones a 11 px y sigue igual (medido el
            2026-12-20). */}
        <div
          className={`relative font-mono text-[12px] uppercase ${enPlayoffs ? 'flex items-center gap-[6px] font-semibold tracking-[0.12em] text-green-300' : 'tracking-[0.1em] text-lqc-200'}`}
        >
          {enPlayoffs && <ChevronsUp className="size-[16px] shrink-0" strokeWidth={3} aria-hidden="true" />}
          {enPlayoffs ? 'Pasa directo' : 'Sin rival · cuenta como victoria'}
        </div>
      </div>
    ) : (
      <div className="divide-y divide-white/5">
        {fila(partida.team1, partida.score1)}
        {fila(partida.team2, partida.score2)}
        {estado === 'por-jugar' && (
          /* `lqc-200`: el azul de marca del texto secundario; nada de grises (AGENTS.md). */
          <div className="px-3.5 py-2 font-mono text-[12px] uppercase tracking-[0.15em] text-lqc-200">
            Por jugar
          </div>
        )}
      </div>
    )

  const propsEntrada =
    entrada === undefined
      ? {}
      : {
          'data-entra': '',
          style: { '--i': entrada.i, '--col-md': entrada.colMd, '--col-lg': entrada.colLg } as CSSProperties
        }

  if (destacada) {
    return (
      <li className={`relative mb-[8px] text-[17px] ${entrada ? 'serie-entra serie-tarjeta' : ''}`} {...propsEntrada}>
        <span aria-hidden="true">
          <span className={`${ESQUINA_FINAL} -right-1.5 -top-1.5 border-r-2 border-t-2`} />
          <span className={`${ESQUINA_FINAL} -bottom-1.5 -left-1.5 hidden border-b-2 border-l-2 md:block`} />
        </span>
        <MarcoFinal conCampeon={acentoCampeon !== undefined}>{contenido}</MarcoFinal>
      </li>
    )
  }

  if (placa && !destacada) {
    /* El recorte repite las esquinas de la placa: sin él asomarían el fondo y el filo del ganador. */
    return (
      <li
        className={`placa placa-chica p-[2px] text-[15px] ${entrada ? 'serie-entra serie-tarjeta md:text-[14px] lg:text-[13px] xl:text-[14px]' : 'md:text-[16px]'}`}
        data-tono={placa}
        {...propsEntrada}
      >
        <div className="[clip-path:polygon(9px_0,100%_0,100%_calc(100%_-_9px),calc(100%_-_9px)_100%,0_100%,0_9px)]">
          {contenido}
        </div>
      </li>
    )
  }

  return (
    <li
      className={`relative overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-lqc-900/50 to-black/60 text-sm backdrop-blur-sm ${
        entrada ? 'serie-entra serie-tarjeta' : ''
      }`}
      {...propsEntrada}
    >
      {contenido}
    </li>
  )
}
