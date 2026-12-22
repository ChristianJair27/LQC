import { Link } from 'react-router-dom'
import { Trophy, Calendar, Users, UserPlus, ChevronRight, Award, Lock, ArrowRight, ExternalLink } from 'lucide-react'
import { useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import { INSCRIPCIONES_ABIERTAS } from '../lib/inscripciones'
import { SE_ESPERA_CUADRO, URL_TORNEO_ATAK } from '../lib/atak'
import Clasificacion from '../components/Clasificacion'
import Emparejamientos from '../components/Emparejamientos'
import BracketPlayoffs, { EsqueletoPlayoffs } from '../components/BracketPlayoffs'
import HistorialSeries from '../components/HistorialSeries'
import { EmblemaEquipo, EsqueletoLineaCampeon, LineaCampeon } from '../components/Campeon'
import Reserva from '../components/Reserva'
import DecoradoPoster from '../components/DecoradoPoster'
import HeroPagina, { Resalte } from '../components/HeroPagina'
import { useTorneoAtak } from '../hooks/useTorneoAtak'
import { useBracketAtak } from '../hooks/useBracketAtak'
import { campeonDe, clasificadosDePlayoffs, rondasDePlayoffs } from '../lib/bracket'
import { CLASE_CTA_PRIMARIO } from '../components/clasesCta'
import { temporadasVerificadas } from '../lib/temporadas'
import type { Temporada } from '../lib/temporadas'

/* Botones del selector de temporada. Antes se veían satinados por una razón que no estaba en
   sus clases: `index.css:152` le pone a TODO <button> `background: var(--gradient-primary)`
   —el azul eléctrico a cian— y `background` es la abreviada, o sea que setea
   `background-image`. Las utilidades de color con opacidad de Tailwind solo setean
   `background-color`, así que el `bg-blue-900/30` del activo y el `bg-black/30` de los
   inactivos quedaban DETRÁS de un gradiente opaco y no se veían nunca. Efecto secundario: el
   estado activo era prácticamente invisible, porque los tres botones se pintaban igual.
   `bg-none` (background-image: none) es lo que lo apaga. Y con él van las otras tres
   herencias de esa misma regla base, con la receta de BTN_BASE en ListaInscripciones.tsx:
   `font-sans` mata el Orbitron, `tracking-normal` el letter-spacing de 0.5px, y
   `hover:[transform:none]` + `hover:shadow-none` matan el salto de -2px y el halo azul que
   `button:hover` (index.css:166) dispara — que era la otra mitad del aspecto "plástico".

   Por qué BASE no lleva ningún color y las dos variantes se escriben COMPLETAS: apilar
   `border-blue-500/70` encima de una base con `border-blue-800/40` NO funciona. Dos
   utilidades del mismo grupo se resuelven por su orden en el CSS generado, no por el orden en
   el atributo class, y ahí el borde apagado le gana al activo. Es la trampa que documenta el
   comentario de BTN_PANEL_BASE en ListaInscripciones.tsx; acá se evita igual.

   El activo se distingue en TRES ejes a la vez —fondo, borde y texto— y el hover del inactivo
   se queda deliberadamente por debajo del activo en los tres, para que pasar el mouse nunca
   haga que un botón se confunda con el seleccionado. Nada de glow: el peso lo da el contraste,
   no el brillo.
   El anillo de foco cian de la capa base se conserva: estos botones no llevan
   `focus:outline-none`, así que `button:focus-visible` (index.css:171) sigue aplicando. */
const BTN_TEMPORADA_BASE =
  'inline-flex items-center justify-center rounded-full px-6 py-3 ' +
  'text-sm font-sans font-medium tracking-normal backdrop-blur-sm bg-none ' +
  'transition-colors duration-300 hover:[transform:none] hover:shadow-none'

const BTN_TEMPORADA =
  `${BTN_TEMPORADA_BASE} bg-black/40 border border-blue-800/40 text-gray-400 ` +
  'hover:bg-blue-950/30 hover:border-blue-700/60 hover:text-gray-200'

/* Desde el 2026-12-07 el activo va en el acento cian (antes azul de marca): sigue arriba del
   hover del inactivo en fondo, borde y texto, y sin glow. */
const BTN_TEMPORADA_ACTIVA =
  `${BTN_TEMPORADA_BASE} bg-lqc-accent/15 border border-lqc-accent/70 text-white`

/* Chip de dato (fecha, equipos, premio) del archivo de temporadas. La tarjeta del split ya no lo
   usa: desde el 2026-12-18 lleva <FichaDato>. */
const CHIP_DATO =
  'inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-black/40 px-4 py-2 text-sm text-gray-300'

/* Tarjeta de cifra del archivo: póster en chico, con el filo cian arriba. */
const TARJETA_CIFRA =
  'relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-lqc-900/50 to-black/60 p-5 text-center backdrop-blur-sm md:p-6'

/* La silueta del hexágono, la de `HEXAGONO` de Campeon.tsx (emblema), BotonTwitch.tsx,
   BotonFelicitar.tsx y los pasos de la carta en Home.tsx. */
const HEXAGONO = '[clip-path:polygon(50%_0,93.3%_25%,93.3%_75%,50%_100%,6.7%_75%,6.7%_25%)]'

/* Fechas del split, UNA sola fuente para las dos formas: la larga es el nombre accesible de la
   ficha («25 de agosto — 28 de noviembre 2026») y la corta lo que se ve («25 ago — 28 nov 2026»,
   abreviatura de tres letras sin punto, en mayúsculas por CSS). Es un dato del reglamento y NO de
   la API: ver el comentario de las fichas, más abajo. */
const FECHAS_SPLIT = {
  inicio: { dia: 25, mes: 'agosto' },
  fin: { dia: 28, mes: 'noviembre' },
  anio: 2026
}
const { inicio: INICIO, fin: FIN, anio: ANIO } = FECHAS_SPLIT
const FECHAS_LARGA = `${INICIO.dia} de ${INICIO.mes} — ${FIN.dia} de ${FIN.mes} ${ANIO}`
const FECHAS_CORTA = `${INICIO.dia} ${INICIO.mes.slice(0, 3)} — ${FIN.dia} ${FIN.mes.slice(0, 3)} ${ANIO}`

/* BOTÓN DE ATAK.GG (2026-12-19). Lleva a la página del torneo en ATAK.GG y se viste con LA
   IDENTIDAD DE ATAK, no con la de LQC: carmesí y granate con filo plateado (el de la daga), su
   fondo casi negro y la daga de su logo. Es la única excepción de paleta de esta página y vive
   SOLO acá (ver AGENTS.md, «Sistema de diseño»): el rojo es marca de un tercero.
   PALETA, medida del sitio real (atakgg.revolution505.com; capturas locales, fuera del repo): rojo
   `--td-red` #e8323c, granate `--td-red-deep` #8d1a22, tarjeta #121216, fondo #0a0a0c / #0e0e11,
   texto #f5f5f6, secundario y plateado #b6b6c0 (y #e2e2e8 para el brillo del filo).
   ⚠ El rojo puro NO va de fondo bajo texto: el blanco sobre #e8323c da 4,24:1 (el propio ATAK no
   llega a 4,5). El relleno va de #8d1a22 a #a51f28 (blanco 9,1 → 7,4:1) y #e8323c queda para el
   filo de abajo, el borde y la flecha. El hover NO aclara el relleno: enciende el borde, cruza el
   barrido y corre la flecha, como el resto de los `.boton-hud`. El tope del relleno está en
   #a51f28 y no más claro POR EL BARRIDO: la franja blanca al 22 % aclara el fondo al pasar, y con
   el relleno hasta #b8232d el dominio caía a 4,48:1 en el pico. Medido en píxeles, en el pico de
   la franja: título 4,98:1 y dominio (blanco) 4,89:1; en reposo, 7,7 y 7,5:1.
   NO ES EL ROJO DE ERROR: el tono es vecino (356° contra 346° de `rose-500` y 352° de
   `rose-300`), pero los errores de /registro son `rose-*` CLARO y ROSADO (luminosidad HSL 0,56 y
   0,82 contra 0,33–0,38 de este relleno), en texto (`rose-300`) y bordes
   finos (`rose-500/50`) sobre negro, y viven solo en esa página. Esto es un relleno grande y
   OSCURO, con filo plateado y la daga al lado: se lee como la marca de un botón, no como un aviso.
   CAJA: la pieza `.hud-chaflan` (index.css) del botón de Twitch, en la variante
   `.hud-chaflan-medio` (cateto de 10 px en vez de 14), y la placa de la
   daga con el corte de los botones de ATAK (abajo a la derecha). Las fuentes de ATAK (Barlow)
   NO se cargan: Inter bold en mayúsculas con tracking hace de su botón, y mono el dominio.
   JERARQUÍA, con la misma bandera que los otros CTA:
   · ABIERTAS: «Registrarme» es el primario; este va en la variante secundaria de ATAK (su
     tarjeta #121216, filo plateado → carmesí, textos claros) para no competirle.
   · CERRADAS: es la única acción de la tarjeta y va con el relleno carmesí.
   TAMAÑO: a 320 el botón mide 241 px y el dominio en mono de 12 px, 174; la flecha aparece
   desde 360 (antes no entra junto al dominio, y en un teléfono no hay hover que la mueva).
   Cerradas, desde `sm` tiene un ancho mínimo de 300 px: es el protagonista de la tarjeta.
   `text-white` / colores explícitos en cada texto: la base `a { color }` de index.css los
   pisaría. */
const ATAK = INSCRIPCIONES_ABIERTAS
  ? {
      enlace: 'text-[#f5f5f6]',
      borde: 'bg-gradient-to-br from-[#b6b6c0]/70 via-[#b6b6c0]/25 to-[#e8323c]/80',
      luz: 'bg-[#e8323c]',
      relleno: 'bg-gradient-to-r from-[#121216]/95 to-[#0e0e11]/95',
      filo: 'from-[#e8323c]/0 via-[#e8323c]/60 to-[#e8323c]/0',
      titulo: 'text-[#f5f5f6]',
      dominio: 'text-[#b6b6c0]',
      flecha: 'text-[#e8323c]'
    }
  : {
      enlace: 'text-white sm:min-w-[300px]',
      borde: 'bg-gradient-to-br from-[#e2e2e8] via-[#b6b6c0]/60 to-[#e8323c]',
      luz: 'bg-[#f5f5f6]',
      relleno: 'bg-gradient-to-r from-[#8d1a22] via-[#9a1c25] to-[#a51f28]',
      filo: 'from-[#e8323c]/0 via-[#e8323c] to-[#ff4b57]',
      titulo: 'text-white',
      dominio: 'text-white',
      flecha: 'text-white'
    }

/* El corte de los botones de ATAK: solo la esquina de abajo a la derecha. */
const CORTE_ATAK = '[clip-path:polygon(0_0,100%_0,100%_calc(100%-6px),calc(100%-6px)_100%,0_100%)]'

/* «ATAK.GG» DE LA DESCRIPCIÓN DEL HERO (2026-12-19): enlace externo a la página del torneo, con
   el MISMO href que el botón de la tarjeta (`URL_TORNEO_ATAK`, una sola constante en lib/atak.ts).
   COLOR: el rojo de ATAK, pero en su tono de hover #ff4b57 y no en #e8323c, porque el texto va
   sobre la ficha de la descripción (relleno azul tintado sobre el fondo de la página) y ahí,
   medido en píxeles (el píxel de fondo más claro bajo las letras, de 320 a 1440), #e8323c da
   3,9–4,3:1 y no llega. #ff4b57 da 5,0–5,5:1 con el fondo real y 4,5–5,1:1 con los halos de
   `.lqc-lienzo::before` forzados a su pico: el margen es corto (a 768) y por eso no hay que
   oscurecerlo ni bajarle el peso. Hover (solo con mouse: `pointer-fine:hover:`) #ff858d,
   7,0:1 o más, y :active #ffc2c6, más claro aún: aclaran hacia el blanco, dentro de la familia.
   El `!` del :active es para que le gane al hover, que por llevar media query sale después.
   SIN DEPENDER DEL COLOR: subrayado fino (1 px, el rojo al 60 %) que en hover se vuelve de 2 px
   y entero, más el icono de «abre en pestaña nueva».
   ÁREA: `py-[3px]` en un enlace EN LÍNEA agranda la caja (y el área de toque y el anillo de
   foco) sin mover el renglón: el padding vertical de un inline no cuenta en la altura de línea.
   Así el rectángulo pasa de ~19 a ≥ 24 px de alto. `whitespace-nowrap` deja el icono pegado.
   HERENCIAS DE LA BASE `a` (index.css) que se desarman: el color #66a3ff y el cian de `a:hover`
   (las utilidades le ganan por capa), la barra de gradiente de `a::after` (`after:hidden`), el
   peso 500 (`font-semibold`, el de la frase) y la `transition: all` (`transition-none`: en esta
   página solo se animan transform y opacity; el cambio de color es instantáneo).
   Foco: el anillo cian de los CTA, con `outline-hidden` (no `outline-none`, que en Tailwind 4
   también apaga el contorno de alto contraste de Windows). El aria-label EMPIEZA con el texto
   visible (WCAG 2.5.3), como el del botón, y dice «página del torneo» para distinguirlo de la
   pastilla de ATAK.GG del header, que lleva a la lista de torneos de ATAK. */
function EnlaceAtak() {
  return (
    <a
      href={URL_TORNEO_ATAK}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="ATAK.GG, página del torneo (abre en pestaña nueva)"
      className="whitespace-nowrap rounded-[3px] py-[3px] font-semibold text-[#ff4b57] underline decoration-[#ff4b57]/60 decoration-1 underline-offset-[4px] transition-none [-webkit-tap-highlight-color:transparent] after:hidden focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-lqc-accent focus-visible:ring-offset-2 focus-visible:ring-offset-black active:text-[#ffc2c6]! active:decoration-[#ffc2c6]! active:decoration-2! pointer-fine:hover:text-[#ff858d] pointer-fine:hover:decoration-[#ff858d] pointer-fine:hover:decoration-2"
    >
      ATAK.GG
      <ExternalLink className="ml-[0.2em] inline-block size-[0.75em] align-[-0.04em]" strokeWidth={2.5} aria-hidden="true" />
    </a>
  )
}

/* FICHA DE DATO de la tarjeta del split (2026-12-18): lectura de HUD en vez del chip gris.
   Caja `.hud-chaflan-medio` (index.css) con anillo cian → azul y relleno tintado, icono en el
   hexágono de la marca y, al lado, etiqueta chica en mono + dato grande.
   ACCESIBLE: lo que se ve es una abreviatura en mayúsculas («25 AGO — 28 NOV 2026», «EQUIPOS
   19»), así que va entero `aria-hidden` y el lector recibe la frase completa de siempre en un
   `sr-only`. Sin `aria-label` en un <div> genérico: no todos los lectores lo leen. El `sr-only`
   vive FUERA del span con `uppercase`, que si no lo hereda.
   Tamaños en PX: bajo 768 la raíz baja a 14 px y un `text-xs` mediría 10,5. El dato escala
   15 → 16 (desde 360) → 17 px (desde `sm`) y la caja se aprieta hasta `sm`: medido en Chrome,
   «25 AGO — 28 NOV 2026» ocupa 176 px a 15 px y a 320 la ficha deja 182; con más letra o más
   aire se partía en dos renglones.
   CERRADAS DESDE 1024 (`FICHA_FILA_DE_TRES`): la ficha va en la fila de tres con el botón de
   ATAK (ver «FILA DE DATOS Y ACCIONES») y se aprieta: padding de 10 px, hueco de 9 y el dato
   sin `tracking`. Sin eso, con el respaldo «Hasta 32» (API caída) las dos fichas medían 288 +
   163 px y el botón, con su mínimo de 300, se salía de la grilla 21 px por la derecha. */
const FICHA_FILA_DE_TRES = INSCRIPCIONES_ABIERTAS
  ? { caja: '', dato: '' }
  : { caja: 'lg:gap-[9px] lg:px-[10px]', dato: 'lg:tracking-normal' }
function FichaDato({
  Icono,
  etiqueta,
  dato,
  frase
}: {
  Icono: LucideIcon
  etiqueta: string
  dato: string
  frase: string
}) {
  return (
    <div className={`hud-chaflan hud-chaflan-medio relative flex min-w-0 items-center gap-[9px] px-[10px] py-[8px] text-left sm:gap-3 sm:px-[14px] sm:py-[10px] ${FICHA_FILA_DE_TRES.caja}`}>
      <span
        className="hud-chaflan-borde bg-gradient-to-br from-lqc-accent/60 via-lqc-accent/25 to-lqc-500/50"
        aria-hidden="true"
      />
      <span
        className="hud-chaflan-relleno bg-gradient-to-r from-lqc-accent/[0.10] via-lqc-900/30 to-black/40"
        aria-hidden="true"
      />
      <span className="sr-only">{frase}</span>
      <span className="relative flex size-[30px] shrink-0 items-center justify-center sm:size-[34px]" aria-hidden="true">
        <span className={`absolute inset-0 bg-gradient-to-b from-lqc-accent to-lqc-500 ${HEXAGONO}`} />
        <span className={`absolute inset-[1.5px] bg-gradient-to-b from-lqc-800 to-lqc-900 ${HEXAGONO}`} />
        <Icono className="relative size-[16px] text-lqc-accent" />
      </span>
      <span className="relative min-w-0" aria-hidden="true">
        <span className="block font-mono text-[12px] font-semibold uppercase leading-none tracking-[0.2em] text-lqc-accent">
          {etiqueta}
        </span>
        <span className={`mt-[5px] block text-[15px] font-bold uppercase leading-tight text-white tabular-nums min-[360px]:text-[16px] sm:text-[17px] sm:tracking-[0.03em] ${FICHA_FILA_DE_TRES.dato}`}>
          {dato}
        </span>
      </span>
      {/* Filete que se apaga hacia la derecha: con dos columnas la ficha es más ancha que su dato
          y el hueco quedaba muerto. Solo desde `md`: entre 640 y 767 la columna de la fecha va
          justa y el hueco del filete (más el `gap`) partía el dato. Con inscripciones CERRADAS
          se apaga desde `lg`: ahí la ficha mide lo que su contenido (fila de tres, ver «FILA DE
          DATOS Y ACCIONES») y el filete, aun en 0 px, sumaba el `gap` como hueco muerto. */}
      <span
        className={`relative mb-[9px] hidden h-px min-w-0 flex-1 self-end bg-gradient-to-r from-lqc-accent/35 to-transparent md:block ${INSCRIPCIONES_ABIERTAS ? '' : 'lg:hidden'}`}
        aria-hidden="true"
      />
    </div>
  )
}

export default function Torneos() {
  /* La temporada inicial del selector es la primera VERIFICADA (la más nueva), no un literal:
     si la que estaba escrita acá se marca `verificado: false`, el selector no arranca
     apuntando a una temporada que no se pinta. Con la lista vacía queda en '' y no se usa. */
  const [activeSeason, setActiveSeason] = useState(temporadasVerificadas[0]?.season ?? '')

  /* El torneo en curso, de la API pública de ATAK. Se pide UNA vez acá y no dentro de
     <Clasificacion> porque esta página tiene dos consumidores del mismo dato: la tabla
     y el conteo de equipos del bloque destacado. Nunca lanza y nunca escribe en
     consola; si falla, `torneo` se queda en null y cada consumidor degrada solo. */
  const { torneo, cargando } = useTorneoAtak()

  /* El bracket va en su PROPIO sondeo y no junto al torneo: son dos endpoints distintos
     y cada uno falla por su cuenta. Que la clasificación no cargue no tiene por qué
     llevarse puestos los emparejamientos, ni al revés — cada sección degrada sola. */
  const { partidas, cargando: cargandoBracket } = useBracketAtak()

  /* Lo que el cierre del split deriva del MISMO bracket (ver lib/bracket.ts). Los dos
     quedan en null/false mientras carga y si la API falla, y con eso la página se ve
     exactamente como durante el suizo: sin campeón, con <Emparejamientos>. */
  const campeonato = partidas === null ? null : campeonDe(partidas)
  const hayPlayoffs = partidas !== null && rondasDePlayoffs(partidas).length > 0
  /* Las zonas de la clasificación: quién pasa directo, quién juega la primera ronda y quién no
     clasificó (ver Clasificacion.tsx). */
  const clasificados = partidas === null ? null : clasificadosDePlayoffs(partidas)

  /* `undefined` si no queda ninguna temporada verificada (el caso desde el 2026-12-10: las
     tres de 2025 venían de la plantilla inicial, ver lib/temporadas.ts). Con eso el archivo
     entero —selector, temporada, podio e historial— no se pinta. */
  const currentTournament: Temporada | undefined =
    temporadasVerificadas.find((t) => t.season === activeSeason) ?? temporadasVerificadas[0]

  return (
    <div className="min-h-screen text-white">
      <div className="relative z-10">
        {/* Hero de página interior (2026-12-11): la gramática de la portada en escala menor.
            Sin `subtitulo`: «Otoño 2026» repetía el título de la tarjeta de abajo («LQC Split
            Otoño 2026»), que es donde la temporada se nombra.
            La descripción (2026-12-18) va en ficha HUD y nombra las secciones de la página EN
            SU ORDEN, con las palabras de sus <h2> en el acento. ⚠ «Playoffs» vale mientras
            arriba esté el cuadro: cuando arranque el suizo del split siguiente, la primera
            sección vuelve a ser «Emparejamientos» y esa palabra hay que cambiarla.
            «ATAK.GG» (2026-12-19) es un enlace a la página del torneo: ver <EnlaceAtak>. */}
        <HeroPagina
          kicker="League Querétaro Championship"
          titulo="Torneos"
          descripcion={
            <>
              <Resalte>Playoffs</Resalte>, <Resalte>clasificación</Resalte> y{' '}
              <Resalte>resultados por serie</Resalte>, con datos de <EnlaceAtak />.
            </>
          }
          descripcionFicha
          logos
        />

        {/* SPLIT ACTUAL. Va acá, pegado al hero y ANTES de todo lo demás, porque es el único
            torneo del presente. Lo único de archivo que puede venir después —el selector, el
            podio y el historial— se pinta solo si hay temporadas verificadas en
            lib/temporadas.ts; desde el 2026-12-10 no hay ninguna y no se pinta.
            Sin `py` propio arriba —el hero (<HeroPagina>) ya trae `pb-12 md:py-28` abajo— y con `pb-20`
            abajo para despegarse de la sección que sigue.
            Reusa la tarjeta de gradiente que AGENTS.md marca como canon, que es la misma que
            llevaba la sección «Próxima Temporada» del final: esa se eliminó y su tratamiento
            se muda acá, así que la página no pierde el bloque destacado, lo asciende.
            CAMPEÓN (desde el 2026-12-06): durante el split la tarjeta no lo llevaba porque no
            había podio que mostrar. Ahora lo pinta <LineaCampeon> debajo del <h2>, y SOLO
            cuando el bracket trae una final con ganador (`campeonDe`). Si la API falla o el
            split siguiente arranca, la tarjeta vuelve sola a verse sin campeón. */}
        <section className="pb-20">
          <div className="container mx-auto px-6 max-w-4xl">
            {/* Tarjeta de póster (2026-12-06), la misma familia que el bloque del campeón de
                la portada: el decorado vive en <DecoradoPoster> y el contenido en un hijo
                `relative` para pintarse encima. */}
            <div className="relative overflow-hidden rounded-3xl border border-lqc-accent/25 bg-gradient-to-br from-lqc-800/50 via-lqc-900/70 to-black/80 px-5 py-8 text-center shadow-lqc-xl backdrop-blur-md sm:px-8 md:p-12">
              <DecoradoPoster />
              <div className="relative">
              {/* INSIGNIA DE LA CONVOCATORIA (pieza HUD desde el 2026-12-18): chaflán chico de
                  `.hud-chaflan` (index.css), con el icono en su celda a la izquierda separada por
                  un filete, y el texto en mono. El estado lo decide INSCRIPCIONES_ABIERTAS
                  (src/lib/inscripciones.ts); cerrado, la insignia NO desaparece: el estado de la
                  convocatoria es justo lo que alguien viene a mirar acá.
                  · ABIERTAS: esmeralda, la familia `emerald-300` del paso «Datos» de /registro
                    (texto `emerald-300`; borde y relleno propios de la pieza HUD), que es adonde
                    lleva el CTA de abajo. El punto late SOLO con `opacity` (`animate-pulse`, sin
                    escalar como hacía el `animate-ping` de antes) y con `prefers-reduced-motion`
                    queda quieto y entero (`motion-reduce:animate-none`, el reposo declarado).
                  · CERRADAS (rojo de ESTADO desde el 2026-12-19; antes acero `slate`, que se leía
                    como un dato más y no como «no disponible»): texto y candado `red-400`, borde
                    `red-400` → `red-500` y relleno casi opaco (`red-950` al 75 % → al 90 %).
                    Nada que lata: es un estado, no un aviso en curso.
                    NO es el carmesí de ATAK (#e8323c / #8d1a22) del botón de abajo, que en
                    cerradas es su protagonista relleno, ni el `rose-*` de los errores de
                    /registro. Se separan por forma y luz, no por tono (los tres rondan el
                    rojo): la insignia es CONTORNO fino y BRILLANTE con texto chico en mono; el
                    botón es un RELLENO grande y OSCURO con filo plateado y la daga. Y el texto es
                    `red-400` (saturado) y no `red-300`, que en pantalla es casi el `rose-300` de
                    los errores. `red-*` ya existe en el sitio con el mismo sentido de estado (el
                    punto «en vivo» del pie y la pastilla del visor de la transmisión). Ojo: la
                    pastilla de ATAK del Header también usa `red-500`/`red-400`, pero como
                    identidad de ATAK y acotada a su botón: es una coincidencia de clase, no
                    el mismo rol; no se «unifican».
                    Contraste del texto medido en píxeles sobre el relleno real (el píxel más
                    claro, de 320 a 1440): 5,63:1 o más. El relleno es casi opaco a propósito:
                    con `red-500` al 12 % arriba se transparentaba el decorado azul de la tarjeta
                    y el texto bajaba a 4,22:1.
                  El texto va en caja normal en el JSX y lo pone en mayúsculas el `uppercase`, así
                  un lector de pantalla lee la frase y no deletrea. Icono y punto, `aria-hidden`.
                  ANCHO: mono de 12 px con tracking corto hasta `sm` (a 320 la tarjeta deja ~243 px
                  útiles); desde `sm`, 13 px y tracking de rótulo. */}
              {INSCRIPCIONES_ABIERTAS ? (
                <div className="hud-chaflan hud-chaflan-chico relative inline-flex items-stretch font-mono text-[12px] font-semibold uppercase leading-none tracking-[0.06em] text-emerald-300 sm:text-[13px] sm:tracking-[0.16em] md:text-[14px]">
                  <span className="hud-chaflan-borde bg-emerald-300/50" aria-hidden="true" />
                  <span className="hud-chaflan-relleno bg-gradient-to-b from-emerald-900/40 to-emerald-950/60" aria-hidden="true" />
                  <span className="relative flex items-center border-r border-emerald-300/30 px-[10px]" aria-hidden="true">
                    <span className="relative flex size-[10px] items-center justify-center">
                      <span className="absolute inset-[-3px] rounded-full bg-emerald-300/20" />
                      <span className="size-[8px] animate-pulse rounded-full bg-emerald-300 motion-reduce:animate-none" />
                    </span>
                  </span>
                  <span className="relative py-[9px] pl-[11px] pr-[12px]">Inscripciones abiertas</span>
                </div>
              ) : (
                <div className="hud-chaflan hud-chaflan-chico relative inline-flex items-stretch font-mono text-[12px] font-semibold uppercase leading-none tracking-[0.06em] text-red-400 sm:text-[13px] sm:tracking-[0.16em] md:text-[14px]">
                  <span className="hud-chaflan-borde bg-gradient-to-r from-red-400/85 to-red-500/50" aria-hidden="true" />
                  <span className="hud-chaflan-relleno bg-gradient-to-b from-red-950/75 to-red-950/90" aria-hidden="true" />
                  <span className="relative flex items-center border-r border-red-400/35 px-[9px]" aria-hidden="true">
                    <Lock className="size-[14px] text-red-400" />
                  </span>
                  <span className="relative py-[9px] pl-[11px] pr-[12px]">Inscripciones cerradas</span>
                </div>
              )}

              <h2 className="titulo-seccion titulo-centrado mt-5 md:mt-6">LQC Split Otoño 2026</h2>

              {/* Con el split cerrado (`SE_ESPERA_CUADRO`), el lugar del campeón se guarda desde
                  el primer pintado con el alto del panel real: el bracket puede llegar tarde y
                  esta tarjeta está a la vista al cargar (ver <Reserva>, 2026-12-22). */}
              <Reserva
                cargando={SE_ESPERA_CUADRO && cargandoBracket}
                llego={campeonato !== null}
                esqueleto={<EsqueletoLineaCampeon />}
              >
                {campeonato && <LineaCampeon campeonato={campeonato} />}
              </Reserva>

              {/* El conteo de equipos YA NO es el techo escrito a mano. El comentario que
                  ocupaba este lugar decía que «Hasta 32 equipos» era el TECHO y no un conteo
                  «porque no hay nada en el repo que sepa cuántos equipos van inscritos, y un
                  número en vivo pediría una fuente». La fuente apareció: `teamsRegistered` de
                  la API pública de ATAK.
                  DICE «participantes», NO «19 de 32», y el cupo NO se menciona. Una fracción
                  comunica lugares libres —«quedan 13»— y este renglón está a cuatro líneas
                  del badge que dice «Inscripciones cerradas»: desde el 2026-08-25 no hay
                  cupo que ofrecer, así que la fracción invitaba a algo que ya no existe.
                  Es la razón por la que `teamsMax` ni siquiera está en el tipo `TorneoAtak`:
                  al salir de acá se quedó sin un solo consumidor en el repo.
                  El techo queda SOLO como respaldo para cuando la API no responde, y ahí es
                  un dato del reglamento —«máximo de 32 equipos»—, no un campo de ATAK: sin él
                  el bloque destacado perdería el renglón entero y se vería roto. El cero
                  cae también en el respaldo: «0 equipos participantes» es cierto y suena a
                  error, y pasa de verdad si algún día el slug apunta a un split que todavía
                  no arrancó.
                  La fecha NO sale de la API a propósito: `startDate` responde 2026-09-01 y el
                  reglamento oficial dice 25 de agosto. Hay un dato mal y no se resuelve acá. */}
              {/* FILA DE DATOS Y ACCIONES (2026-12-20). Desde el 2026-12-06 los dos datos van en
                  fichas en vez de separados por «•», y desde el 2026-12-18 son <FichaDato>
                  (etiqueta + dato, ver arriba). La etiqueta es «Fechas» y no «Temporada»: esa
                  palabra ya nombra el selector del archivo en esta página.
                  Desde el rediseño del 2026-12-20 los botones viven en la MISMA grilla que las
                  fichas (antes iban en una fila aparte, centrados y solos debajo), con el mismo
                  borde izquierdo y derecho que el panel del campeón:
                  · < 640: todo apilado a lo ancho: Fechas, Equipos, [Registrarme], Ver en ATAK.GG.
                    La fecha («25 AGO — 28 NOV 2026», 176 px a 15 px) no entra en media tarjeta a
                    375 (la columna deja ~85 px al dato), así que las fichas NO van de a dos.
                  · 640–1023: fichas de a dos (1,25 : 1 entre 640 y 767, porque la fecha no entra
                    en media tarjeta; parejas desde `md`) y debajo los botones.
                  · CERRADAS desde 1024: UNA fila de tres piezas de alto parejo —Fechas | Equipos |
                    Ver en ATAK.GG— con las fichas al ancho de su contenido (`auto`) y el botón en
                    lo que queda (≥ 300 px). Así las fichas no quedan anchas y vacías ni el botón
                    solo abajo.
                  · ABIERTAS: «Registrarme» es el CTA primario y va PRIMERO en la fila de las
                    acciones, que queda debajo de las fichas (de a dos desde 640, también en
                    escritorio: en una fila de cuatro no entran). «Ver en ATAK.GG» sigue en su
                    variante secundaria. 6 px más de aire arriba de las acciones para que no se
                    lean como una tercera ficha. */}
              <div className={`mt-5 grid gap-[10px] sm:grid-cols-[1.25fr_1fr] md:mt-6 md:grid-cols-2 ${INSCRIPCIONES_ABIERTAS ? '' : 'lg:grid-cols-[auto_auto_minmax(0,1fr)]'}`}>
                <FichaDato Icono={Calendar} etiqueta="Fechas" dato={FECHAS_CORTA} frase={FECHAS_LARGA} />
                {torneo?.teamsRegistered != null && torneo.teamsRegistered > 0 ? (
                  <FichaDato
                    Icono={Users}
                    etiqueta="Equipos"
                    dato={String(torneo.teamsRegistered)}
                    frase={`${torneo.teamsRegistered} equipos participantes`}
                  />
                ) : (
                  <FichaDato Icono={Users} etiqueta="Equipos" dato="Hasta 32" frase="Hasta 32 equipos" />
                )}
                {INSCRIPCIONES_ABIERTAS && (
                  <Link to="/registro" className={`${CLASE_CTA_PRIMARIO} mt-[6px] w-full`}>
                    <UserPlus className="w-5 h-5 shrink-0" aria-hidden="true" />
                    Registrarme
                    <ChevronRight className="w-5 h-5 shrink-0" aria-hidden="true" />
                  </Link>
                )}
                {/* El aria-label arranca con el texto visible EXACTO para no romper el control
                    por voz (WCAG 2.5.3, «Label in Name») y recién después avisa lo que el texto
                    no dice. Misma fórmula que los enlaces externos del footer y del header.
                    El botón lleva la identidad de ATAK.GG: ver «BOTÓN DE ATAK.GG», arriba. */}
                <a
                  href={URL_TORNEO_ATAK}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Ver en ATAK.GG (abre en pestaña nueva)"
                  className={`boton-hud boton-barrido hud-chaflan hud-chaflan-medio relative flex min-h-[56px] w-full items-center gap-[10px] py-[9px] pl-[11px] pr-[12px] text-left [-webkit-tap-highlight-color:transparent] after:hidden focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-lqc-accent focus-visible:ring-offset-2 focus-visible:ring-offset-black sm:gap-3 sm:pl-[14px] sm:pr-[18px] ${ATAK.enlace} ${INSCRIPCIONES_ABIERTAS ? 'mt-[6px]' : 'sm:col-span-2 lg:col-span-1'}`}
                >
                  <span className={`hud-chaflan-borde ${ATAK.borde}`} aria-hidden="true">
                    <span className={`hud-chaflan-luz ${ATAK.luz}`} />
                  </span>
                  <span className={`hud-chaflan-relleno ${ATAK.relleno}`} aria-hidden="true">
                    <span className="boton-barrido-luz" />
                    <span className={`absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r ${ATAK.filo}`} />
                  </span>
                  {/* La daga en su placa: casi negra (el fondo de ATAK), filo plateado y el corte
                      abajo a la derecha de los botones de ATAK. Decorativa: el nombre lo da el
                      texto. Ancho y alto declarados para que no mueva nada al cargar. */}
                  <span className="relative size-[34px] shrink-0 sm:size-[40px]" aria-hidden="true">
                    <span className={`absolute inset-0 bg-gradient-to-br from-[#e2e2e8] to-[#b6b6c0]/50 ${CORTE_ATAK}`} />
                    <span className={`absolute inset-px flex items-center justify-center bg-gradient-to-br from-[#121216] to-[#0a0a0c] ${CORTE_ATAK}`}>
                      <img
                        src="/assets/logo-atak-recorte.webp"
                        alt=""
                        width={128}
                        height={128}
                        decoding="async"
                        className="size-[26px] object-contain sm:size-[30px]"
                      />
                    </span>
                  </span>
                  <span className="relative flex min-w-0 flex-1 flex-col">
                    <span className={`text-[15px] font-bold uppercase leading-tight tracking-[0.08em] ${ATAK.titulo}`}>
                      Ver en ATAK.GG
                    </span>
                    <span className={`mt-[3px] font-mono text-[12px] leading-tight ${ATAK.dominio}`}>
                      atakgg.revolution505.com
                    </span>
                  </span>
                  <ArrowRight
                    className={`boton-hud-flecha relative hidden size-[18px] shrink-0 min-[360px]:block ${ATAK.flecha}`}
                    aria-hidden="true"
                  />
                </a>
              </div>
              </div>
            </div>
          </div>
        </section>

        {/* EMPAREJAMIENTOS DE LA RONDA EN CURSO. Va entre la tarjeta del split y la
            clasificación, y ese orden es deliberado: el emparejamiento es más PRESENTE
            que la tabla —es lo que se juega esta semana— y la tabla es el acumulado.
            Como la clasificación, el <section> y el <h2> viven DENTRO del componente:
            si la API falla no queda un encabezado colgado sobre un hueco.
            CON PLAYOFFS (desde el 2026-12-06) se oculta EN SU LUGAR y toma su sitio el cuadro
            de arriba: «la ronda en curso» deja de tener sentido cuando lo que hay es una
            llave, y sin esto mostraba la final como «Ronda 13». Mientras el bracket carga
            `hayPlayoffs` es false, así que el esqueleto de espera sigue siendo el suyo.
            SALVO con el split cerrado (`SE_ESPERA_CUADRO`, desde el 2026-12-22): ahí lo que se
            espera es el cuadro, y mientras carga <Reserva> guarda su alto real con
            `EsqueletoPlayoffs`, para que la clasificación, debajo, no baje cuando llegue. */}
        <Reserva
          cargando={SE_ESPERA_CUADRO && cargandoBracket}
          llego={hayPlayoffs}
          esqueleto={<EsqueletoPlayoffs />}
        >
          <BracketPlayoffs partidas={partidas} />
          {!hayPlayoffs && <Emparejamientos partidas={partidas} cargando={cargandoBracket} />}
        </Reserva>

        {/* CLASIFICACIÓN EN VIVO. Va acá por la misma razón que el bloque de arriba: es
            presente. Lo que viene después —el selector, el podio, el historial— es archivo,
            y solo existe si hay temporadas verificadas (hoy no hay: ver `currentTournament`).
            Pegada al split y antes de que empiece el pasado, si lo hay.
            Fuera de la tarjeta destacada y no adentro: esa tarjeta es un bloque de CTA
            centrado y 19 filas tabulares la convierten en un contenedor.
            El <section> y el <h2> viven DENTRO del componente: si la API falla no queda un
            encabezado colgado sobre un hueco, no se pinta nada. Ver Clasificacion.tsx. */}
        <Clasificacion
          variante="completa"
          torneo={torneo}
          cargando={cargando}
          campeon={campeonato?.campeon ?? null}
          cuadro={clasificados}
          cargandoCuadro={cargandoBracket}
        />

        {/* RESULTADOS POR SERIE (desde el 2026-12-06). Último bloque del presente: el detalle va
            después del acumulado. Si hay temporadas verificadas, después empieza el archivo; si
            no (el caso desde el 2026-12-10), la página termina acá. Las rondas de playoffs no
            se repiten acá (están en el cuadro). Sin datos no pinta nada. */}
        <HistorialSeries partidas={partidas} />

        {/* ARCHIVO DE TEMPORADAS: selector, temporada elegida, podio e historial. Va entero
            detrás de `currentTournament`, que solo existe si hay al menos una temporada con
            `verificado: true` en lib/temporadas.ts. Sin ninguna no queda nada colgando —ni
            encabezado, ni selector vacío, ni «0 temporadas»— y la página termina en el
            historial de series del split. Lo envuelto NO está re-indentado, a propósito (como
            en Registro.tsx): sangrarlo haría de un cambio de dos líneas un diff de doscientas. */}
        {currentTournament && (<>
        {/* Selector de Temporada */}
        <section className="py-16 bg-black/20">
          <div className="container mx-auto px-6 max-w-5xl">
            <div className="flex flex-col items-center gap-6">
              <h2 className="titulo-seccion titulo-centrado">Seleccionar Temporada</h2>

              {/* `aria-pressed` porque el estado seleccionado ahora se comunica SOLO con color
                  —fondo, borde y texto— y eso deja afuera a quien no lo percibe (WCAG 1.4.1).
                  Con el gradiente de la capa base encima ni siquiera había un estado visible
                  que anunciar; ahora que lo hay, hace falta decirlo también en el árbol de
                  accesibilidad. No cambia nada en pantalla.
                  Va acá y no dentro del `.map()`: un comentario entre llaves solo es comentario
                  JSX en posición de HIJO, y pegado antes del elemento raíz de un `=> ( … )` el
                  parser lo lee como código y descarrila el resto del archivo. */}
              <div className="flex flex-wrap justify-center gap-2 rounded-2xl border border-white/10 bg-black/40 p-2 shadow-lqc backdrop-blur-md">
                {temporadasVerificadas.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setActiveSeason(t.season)}
                    aria-pressed={activeSeason === t.season}
                    className={activeSeason === t.season ? BTN_TEMPORADA_ACTIVA : BTN_TEMPORADA}
                  >
                    {t.season}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Info principal del torneo seleccionado */}
        <section className="py-20">
          <div className="container mx-auto px-6 max-w-6xl">
            <div className="text-center mb-12 md:mb-16">
              <h2 className="titulo-seccion titulo-centrado mb-6">{currentTournament.name}</h2>
              <div className="flex flex-wrap justify-center gap-3">
                <span className={CHIP_DATO}>
                  <Calendar className="h-4 w-4 shrink-0 text-lqc-accent" aria-hidden="true" />
                  {currentTournament.date}
                </span>
                <span className={CHIP_DATO}>
                  <Users className="h-4 w-4 shrink-0 text-lqc-accent" aria-hidden="true" />
                  {currentTournament.participants} equipos
                </span>
                <span className={CHIP_DATO}>
                  <Award className="h-4 w-4 shrink-0 text-lqc-accent" aria-hidden="true" />
                  <span className="font-medium text-white">{currentTournament.prizePool}</span>
                </span>
              </div>
            </div>

            {/* Cifras en Orbitron, como el marcador de la portada. 2×2 en teléfono: en una
                sola columna eran cuatro tarjetas altas para cuatro números. */}
            <div className="mb-16 grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
              {[
                { valor: currentTournament.stats.matches, etiqueta: 'Partidos' },
                { valor: currentTournament.stats.viewers, etiqueta: 'Espectadores pico' },
                { valor: currentTournament.stats.duration, etiqueta: 'Duración' },
                { valor: currentTournament.participants, etiqueta: 'Equipos' }
              ].map((c) => (
                <div key={c.etiqueta} className={TARJETA_CIFRA}>
                  <div
                    className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-lqc-accent/60 to-transparent"
                    aria-hidden="true"
                  />
                  {/* «8 semanas»: el número va grande y la unidad chica debajo; entera en
                      Orbitron partía en dos renglones y estiraba las cuatro tarjetas. Solo
                      se parte para pintar: el dato del array sigue igual. */}
                  <div className="font-heading text-2xl font-black text-white [filter:drop-shadow(0_0_12px_rgba(0,212,255,0.35))] md:text-4xl">
                    {String(c.valor).split(' ')[0]}
                  </div>
                  {String(c.valor).includes(' ') && (
                    <div className="mt-1 text-sm text-gray-300">
                      {String(c.valor).split(' ').slice(1).join(' ')}
                    </div>
                  )}
                  <div className="mt-2 font-mono text-[11px] uppercase tracking-[0.2em] text-gray-400">
                    {c.etiqueta}
                  </div>
                </div>
              ))}
            </div>

            {/* Podio: el campeón en tarjeta de póster con su emblema (el mismo de la portada,
                en chico) y el subcampeón con el emblema sin medalla ni giro. «1.º» en el acento
                cian: antes iba en amarillo, fuera de la paleta. */}
            <div className="max-w-2xl mx-auto">
              <div className="mb-6 flex items-center justify-center gap-3">
                <Trophy className="h-5 w-5 text-lqc-accent" aria-hidden="true" />
                <h3 className="font-heading text-base font-bold uppercase tracking-[0.12em] md:text-lg">
                  Podio de la Temporada
                </h3>
              </div>

              <div className="space-y-4">
                <div className="relative overflow-hidden rounded-2xl border border-lqc-accent/40 bg-gradient-to-br from-lqc-800/60 via-lqc-900/70 to-black/80 p-5 shadow-lqc-lg backdrop-blur-sm md:p-6">
                  <DecoradoPoster halo="izquierda" esquinas={false} />
                  <div className="relative flex items-center gap-4 md:gap-6">
                    <EmblemaEquipo nombre={currentTournament.champion} tamano="chico" />
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-[11px] uppercase tracking-[0.3em] text-lqc-accent">
                        Campeón
                      </div>
                      <div className="mt-1 break-words font-heading text-xl font-black uppercase leading-tight tracking-[0.04em] text-white md:text-2xl">
                        {currentTournament.champion}
                      </div>
                    </div>
                    <div className="shrink-0 font-heading text-2xl font-black text-lqc-accent md:text-3xl">
                      1.º
                    </div>
                  </div>
                </div>

                <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-lqc-900/40 to-black/60 p-5 backdrop-blur-sm md:p-6">
                  <div className="relative flex items-center gap-4 md:gap-6">
                    <div className="opacity-80">
                      <EmblemaEquipo
                        nombre={currentTournament.finalist}
                        tamano="chico"
                        conTrofeo={false}
                        quieto
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-[11px] uppercase tracking-[0.3em] text-gray-400">
                        Subcampeón
                      </div>
                      <div className="mt-1 break-words font-heading text-lg font-bold uppercase leading-tight tracking-[0.04em] text-gray-200 md:text-xl">
                        {currentTournament.finalist}
                      </div>
                    </div>
                    <div className="shrink-0 font-heading text-2xl font-black text-gray-400 md:text-3xl">
                      2.º
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ACÁ NO HAY PESTAÑAS "Brackets / Clasificaciones / Estadísticas". Eran una barra de
            tabs sobre iframes de Battlefy, y se fueron las dos cosas: sin embeds, la barra no
            tenía nada que mostrar (y «Estadísticas» ya estaba `disabled` desde antes, o sea
            que de las tres pestañas ninguna llevaba a contenido vivo).
            Con ellas se fueron los arrays de embeds y los estados activeTab / activeBracket /
            activeStanding, que existían solo para elegir qué iframe pintar.
            Lo de arriba y lo de abajo NO dependía de eso y sigue igual: el selector de
            temporada, `currentTournament`, las tarjetas de stats, el podio y este historial
            salen de `temporadasVerificadas`, de lib/temporadas.ts, y se pintan solo si esa
            lista no está vacía (ver `currentTournament`). Debajo del historial no hay nada más.
            AL DÍA 2026-09-15: de las tres, «Clasificaciones» ya volvió — con datos reales de
            la API pública de ATAK y no con un iframe, en su propia sección pegada al split
            (ver más arriba), que es mejor lugar que una pestaña. La barra NO vuelve por eso:
            una barra de tres pestañas con una sola viva es peor que una sección sola.
            «Brackets» volvió el 2026-12-06 por el mismo camino: el endpoint /bracket de ATAK
            alimenta <BracketPlayoffs> y <HistorialSeries>, cada uno en su sección, más arriba.
            «Estadísticas» nunca tuvo contenido. La barra sigue sin volver. */}

        {/* Historial resumido */}
        <section className="py-20 bg-black/20">
          <div className="container mx-auto px-6 max-w-6xl">
            <h2 className="titulo-seccion mb-12">Historial de Temporadas</h2>

            {/* Una tarjeta de póster por temporada verificada. Los emblemas van QUIETOS: con
                más de una temporada, varios girando a la vez serían ruido (ver `quieto` en
                Campeon.tsx). */}
            <div className="space-y-5">
              {temporadasVerificadas.map((t) => (
                <div
                  key={t.id}
                  className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-lqc-900/50 to-black/60 p-6 backdrop-blur-sm transition-colors duration-300 hover:border-lqc-accent/40 md:p-8"
                >
                  <div
                    className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-lqc-accent/50 to-transparent"
                    aria-hidden="true"
                  />
                  <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                    <div className="min-w-0">
                      <div className="mb-4 flex flex-wrap items-center gap-3">
                        <h3 className="font-heading text-lg font-bold uppercase tracking-[0.06em] md:text-2xl">
                          {t.name}
                        </h3>
                        <span className="rounded-md border border-white/10 bg-black/40 px-2 py-0.5 font-mono text-[11px] uppercase tracking-[0.15em] text-gray-300">
                          {t.status}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <span className={CHIP_DATO}>
                          <Calendar className="h-4 w-4 shrink-0 text-lqc-accent" aria-hidden="true" />
                          {t.date}
                        </span>
                        <span className={CHIP_DATO}>
                          <Users className="h-4 w-4 shrink-0 text-lqc-accent" aria-hidden="true" />
                          {t.participants} equipos
                        </span>
                        <span className={CHIP_DATO}>
                          <Award className="h-4 w-4 shrink-0 text-lqc-accent" aria-hidden="true" />
                          <span className="font-medium text-white">{t.prizePool}</span>
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-4 border-t border-white/10 pt-5 lg:w-[22rem] lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                      <EmblemaEquipo nombre={t.champion} tamano="chico" quieto />
                      <div className="min-w-0 flex-1 text-sm">
                        <div className="font-mono text-[11px] uppercase tracking-[0.3em] text-lqc-accent">
                          Campeón
                        </div>
                        <div className="mt-1 break-words font-heading text-base font-bold uppercase tracking-[0.04em] text-white">
                          {t.champion}
                        </div>
                        <div className="mt-3 font-mono text-[11px] uppercase tracking-[0.3em] text-gray-400">
                          Subcampeón
                        </div>
                        <div className="mt-1 break-words text-gray-300">{t.finalist}</div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
        </>)}

        {/* ACÁ NO HAY UNA SECCIÓN «PRÓXIMA TEMPORADA». Se fue entera, y la reemplaza el bloque
            del split actual que ahora abre la página, pegado al hero. Tres razones:
            1. Anunciaba «Otoño 2026 • ¡Prepárate!», que es EXACTAMENTE el mismo torneo que el
               bloque de arriba. Dejar las dos era la misma temporada contada dos veces y con
               distinto estado —una «próxima», la otra con inscripciones abiertas—, que es una
               contradicción a la vista del mismo scroll.
            2. Su encabezado caducaba solo. El comentario que vivía acá lo decía: la liga
               empieza el 25/08/2026 según los organizadores, así que a partir de esa fecha
               «Próxima» pasaba a ser falso y había que cambiarlo a mano. El bloque nuevo no
               tiene ese problema porque no se llama «próxima» ni «actual»: se llama por su
               nombre y muestra sus fechas.
            3. Sus dos botones no llevaban a ningún lado. Eran <button> sin `onClick`:
               «Notificarme» no notificaba nada —no hay lista de correo en el proyecto— y «Ver
               detalles» no tenía detalles que abrir. Los del bloque nuevo sí navegan: «Ver en
               ATAK» al torneo, y «Registrarme» a /registro solo con INSCRIPCIONES_ABIERTAS
               (cerradas desde el 2026-08-25, así que hoy queda uno solo).
            Lo que NO hay que perder de lo que decía su comentario, porque sigue vigente para
            cualquier cifra que alguien quiera reponer en esta página: acá hubo tres stats
            hardcodeadas sin fuente y se borraron. «Enero / Inicio» era falsa de plano (una
            temporada de otoño que arrancaba en enero se contradecía con su propio nombre).
            «$50K+ Premios» contradecía al reglamento publicado, que dice «Premiación: Por
            definir» — el sitio prometía un monto que el documento oficial no promete. «20+
            Equipos» no se sabía falsa, pero tampoco tenía de dónde salir. La regla que dejaron:
            vuelven con cifras que tengan fuente, y anotándola. Así volvió el conteo de equipos
            del bloque de arriba: sale de `teamsRegistered` de ATAK, y «Hasta 32 equipos» —el
            techo, que es un dato de reglamento— queda solo de respaldo si la API no responde. */}
      </div>
    </div>
  )
}