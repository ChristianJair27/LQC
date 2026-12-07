import { Link } from 'react-router-dom'
import { Trophy, Calendar, Users, UserPlus, ChevronRight, Award } from 'lucide-react'
import { useState } from 'react'
import { INSCRIPCIONES_ABIERTAS } from '../lib/inscripciones'
import { SLUG_TORNEO } from '../lib/atak'
import Clasificacion from '../components/Clasificacion'
import Emparejamientos from '../components/Emparejamientos'
import BracketPlayoffs from '../components/BracketPlayoffs'
import HistorialSeries from '../components/HistorialSeries'
import { EmblemaEquipo, LineaCampeon } from '../components/Campeon'
import DecoradoPoster from '../components/DecoradoPoster'
import { useTorneoAtak } from '../hooks/useTorneoAtak'
import { useBracketAtak } from '../hooks/useBracketAtak'
import { campeonDe, rondasDePlayoffs } from '../lib/bracket'

/* Los dos CTA del bloque destacado, con el canon de AGENTS.md. Son copia de las constantes
   homónimas de Home.tsx —no están exportadas allá y el cambio no podía tocar ese archivo—,
   así que si se retoca una hay que mirar la otra.
   Lo que un <a>/<Link> necesita y un <button> no: `text-white` explícito, porque la regla base
   `a { color: #66a3ff }` de index.css le pisaría el texto y el contraste sobre azul se caería;
   el anillo de foco, que index.css solo le da a <button>; y `after:hidden`, que mata la barra
   de gradiente de `a::after` —pensada para enlaces de texto— que en un botón queda colgando.
   `outline-hidden` y no `outline-none`: en Tailwind 4 este último compila a `outline-style:
   none` a secas, y como el anillo es un `box-shadow` que el modo de alto contraste de Windows
   no pinta, el foco desaparecería del todo ahí. */
const CLASE_CTA_PRIMARIO =
  'after:hidden inline-flex items-center justify-center gap-3 px-8 py-4 rounded-xl ' +
  'bg-gradient-to-r from-lqc-700 to-lqc-500 hover:from-lqc-600 hover:to-lqc-400 ' +
  'font-medium text-white transition-all duration-300 shadow-lg shadow-blue-900/30 ' +
  'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-lqc-accent/60 ' +
  'focus-visible:ring-offset-2 focus-visible:ring-offset-black'

/* Secundario. `bg-none` en un <a> no hace nada —el gradiente que AGENTS.md manda desactivar en
   los secundarios vive en `button { background: var(--gradient-primary) }`— pero va puesto por
   si alguien pega esta constante en un <button>, que es el caso que el documento describe.
   Lo que sí hace falta en un <a> es `text-gray-200`, que pisa el color base de los enlaces. */
const CLASE_CTA_SECUNDARIO =
  'after:hidden inline-flex items-center justify-center gap-3 px-8 py-4 rounded-xl ' +
  'bg-none bg-black/40 border border-blue-800/40 text-gray-200 ' +
  'hover:bg-blue-950/40 hover:border-blue-600/60 hover:text-white ' +
  'font-medium transition-all duration-300 ' +
  'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-lqc-accent/60 ' +
  'focus-visible:ring-offset-2 focus-visible:ring-offset-black'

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

/* Chip de dato (fecha, equipos, premio), el mismo de la tarjeta del split. */
const CHIP_DATO =
  'inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-black/40 px-4 py-2 text-sm text-gray-300'

/* Tarjeta de cifra del archivo: póster en chico, con el filo cian arriba. */
const TARJETA_CIFRA =
  'relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-lqc-900/50 to-black/60 p-5 text-center backdrop-blur-sm md:p-6'

export default function Torneos() {
  const [activeSeason, setActiveSeason] = useState("Otoño 2025")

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

  const tournaments = [
    {
      id: 1,
      name: "LQC Otoño 2025",
      season: "Otoño 2025",
      date: "Octubre - Diciembre 2025",
      participants: 24,
      prizePool: "$45,000 MXN",
      champion: "Galaxy Gaming",
      finalist: "CROW GAMING",
      status: "Finalizado",
      stats: {
        matches: 156,
        viewers: "12.5K",
        duration: "8 semanas"
      }
    },
    {
      id: 2,
      name: "LQC Verano 2025",
      season: "Verano 2025",
      date: "Julio - Septiembre 2025",
      participants: 20,
      prizePool: "$40,000 MXN",
      champion: "CROW GAMING",
      finalist: "Galaxy Gaming",
      status: "Finalizado",
      stats: {
        matches: 132,
        viewers: "10.2K",
        duration: "7 semanas"
      }
    },
    {
      id: 3,
      name: "LQC Primavera 2025",
      season: "Primavera 2025",
      date: "Marzo - Junio 2025",
      participants: 18,
      prizePool: "$35,000 MXN",
      champion: "Querétaro Warriors",
      finalist: "CROW GAMING",
      status: "Finalizado",
      stats: {
        matches: 120,
        viewers: "8.7K",
        duration: "6 semanas"
      }
    }
  ]

  const currentTournament = tournaments.find(t => t.season === activeSeason) || tournaments[0]

  return (
    <div className="min-h-screen text-white">
      <div className="relative z-10">
        {/* Hero */}
        <section className="pt-28 pb-16 md:py-40">
          <div className="container mx-auto px-6 max-w-5xl text-center">
            <div className="flex flex-col items-center gap-6">
              <div className="flex items-center justify-center gap-6 flex-wrap">
                <img
                  src="/assets/2 LQC.png"
                  alt="LQC Logo"
                  className="h-24 md:h-32 w-auto object-contain drop-shadow-xl"
                />
                <Trophy className="w-20 md:w-28 h-20 md:h-28 text-blue-500 opacity-80" />
              </div>

              <h1 className="font-heading font-bold uppercase text-4xl sm:text-5xl md:text-7xl tracking-tight leading-[0.95] [text-shadow:0_0_40px_rgba(0,212,255,0.35)] bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-blue-300 to-lqc-accent">
                Archivo de Torneos
              </h1>
              {/* Línea divisoria estilo póster */}
              <div className="h-px w-40 bg-gradient-to-r from-transparent via-lqc-accent/60 to-transparent" />

              <p className="text-xl text-gray-300 max-w-3xl mt-6 leading-relaxed">
                Revive campeones, resultados y momentos históricos de todas las temporadas del League Querétaro Championship.
              </p>

              <div className="inline-flex items-center gap-4 mt-8">
                <span className="px-6 py-2.5 text-base bg-blue-950/40 text-blue-300 backdrop-blur-sm border border-blue-800/30 rounded-full shadow-lg">
                  Histórico Completo
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* SPLIT ACTUAL. Va acá, pegado al hero y ANTES de todo lo demás, porque es el único
            torneo del presente: el selector, el podio y el historial que siguen son archivo.
            Sin `py` propio arriba —el hero ya trae `py-32 md:py-40` de sobra— y con `pb-20`
            abajo para despegarse de la banda tintada del selector.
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
              {/* El badge tiene que leerse como lo OPUESTO al «Finalizado» gris de las tarjetas
                  del historial (`bg-gray-800/80`, sin movimiento). Va en verde y no en azul por
                  dos razones: el verde es el código que el sitio YA usa para «pasando ahora»
                  —es el mismo `bg-green-950/50 / text-green-300 / border-green-800/40` del
                  badge «EN VIVO» de la portada— y porque un azul más en esta página, que es
                  azul de arriba a abajo, no se distinguiría de nada.
                  El punto lleva dos capas: una fija y otra que se expande con `animate-ping`.
                  Eso es lo que da la sensación de latido; la regla global de
                  `prefers-reduced-motion` de index.css ya la desactiva sola.
                  El texto va en minúsculas en el JSX y lo pone en caja alta el `uppercase`, así
                  un lector de pantalla lee la frase y no deletrea las mayúsculas.
                  El estado ya NO está escrito a mano acá: lo decide INSCRIPCIONES_ABIERTAS
                  (src/lib/inscripciones.ts). El comentario que ocupaba este lugar avisaba que
                  «Inscripciones abiertas» estaba en DOS archivos y que había que borrarlas a
                  mano el día del cierre; ese día llegó (2026-08-25) y el flag es lo que lo
                  reemplaza.
                  Cerrado, el badge NO desaparece: la fecha de inicio del split es el 25 de
                  agosto y el estado de la convocatoria es justamente lo que alguien viene a
                  mirar acá. Lo que cambia es el registro visual — se va el verde de «pasando
                  ahora» y se va el latido, porque ya no hay nada en curso que anunciar, y
                  queda el gris neutro emparentado con el «Finalizado» del historial. El punto
                  se queda en una sola capa, sin `animate-ping`: da la forma del badge sin
                  fingir actividad. */}
              {INSCRIPCIONES_ABIERTAS ? (
                <div className="inline-flex items-center gap-2.5 rounded-full border border-green-800/40 bg-green-950/50 px-4 py-1.5 text-sm font-medium uppercase tracking-wide text-green-300 shadow-lg shadow-green-900/20">
                  <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-60" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-green-400" />
                  </span>
                  Inscripciones abiertas
                </div>
              ) : (
                <div className="inline-flex items-center gap-2.5 rounded-full border border-gray-700/60 bg-gray-900/70 px-4 py-1.5 text-sm font-medium uppercase tracking-wide text-gray-300 shadow-lg shadow-black/30">
                  <span className="inline-flex h-2.5 w-2.5 rounded-full bg-gray-500" aria-hidden="true" />
                  Inscripciones cerradas
                </div>
              )}

              <h2 className="titulo-seccion titulo-centrado mt-6">LQC Split Otoño 2026</h2>

              {campeonato && <LineaCampeon campeonato={campeonato} />}

              {/* Los dos datos duros, con el mismo separador «•» que ya usan las filas de
                  metadatos de esta página. El punto va con `aria-hidden`: es decoración, y sin
                  eso un lector de pantalla lo lee como «bala» entre dos frases.
                  El conteo de equipos YA NO es el techo escrito a mano. El comentario que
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
              {/* Desde el 2026-12-06 los dos datos van en fichas en vez de separados por «•»:
                  la ficha ya los separa, y el punto entre dos fichas era ruido. */}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-sm text-gray-200">
                <span className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-black/40 px-4 py-2">
                  <Calendar className="w-4 h-4 text-lqc-accent shrink-0" aria-hidden="true" />
                  25 de agosto — 28 de noviembre 2026
                </span>
                <span className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-black/40 px-4 py-2">
                  <Users className="w-4 h-4 text-lqc-accent shrink-0" aria-hidden="true" />
                  {torneo?.teamsRegistered != null && torneo.teamsRegistered > 0
                    ? `${torneo.teamsRegistered} equipos participantes`
                    : 'Hasta 32 equipos'}
                </span>
              </div>

              {/* Apilados en móvil y en fila desde `sm`. `w-full sm:w-auto` para que apilados
                  midan lo mismo: con el ancho por contenido, «Registrarme» y «Ver en ATAK»
                  quedarían de anchos distintos, uno debajo del otro y centrados, que se lee
                  como un error de maquetación.
                  Con la convocatoria cerrada queda un solo botón y ese apareo deja de
                  importar, pero las clases NO se tocan: el `w-full sm:w-auto` que le queda a
                  «Ver en ATAK» solo lo estira a lo ancho en móvil, que es como ya se veía, y
                  quitarlo obligaría a reponerlo al reabrir. */}
              <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
                {INSCRIPCIONES_ABIERTAS && (
                  <Link to="/registro" className={`${CLASE_CTA_PRIMARIO} w-full sm:w-auto`}>
                    <UserPlus className="w-5 h-5 shrink-0" aria-hidden="true" />
                    Registrarme
                    <ChevronRight className="w-5 h-5 shrink-0" aria-hidden="true" />
                  </Link>
                )}
                {/* El aria-label arranca con el texto visible EXACTO para no romper el control
                    por voz (WCAG 2.5.3, «Label in Name») y recién después avisa lo que el texto
                    no dice. Misma fórmula que los enlaces externos del footer y del header. */}
                <a
                  href={`https://atakgg.revolution505.com/tournaments/${SLUG_TORNEO}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Ver en ATAK (abre en pestaña nueva)"
                  className={`${CLASE_CTA_SECUNDARIO} w-full sm:w-auto`}
                >
                  <Trophy className="w-5 h-5 shrink-0" aria-hidden="true" />
                  Ver en ATAK
                  <ChevronRight className="w-5 h-5 shrink-0" aria-hidden="true" />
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
            `hayPlayoffs` es false, así que el esqueleto de espera sigue siendo el suyo. */}
        <BracketPlayoffs partidas={partidas} />
        {!hayPlayoffs && <Emparejamientos partidas={partidas} cargando={cargandoBracket} />}

        {/* CLASIFICACIÓN EN VIVO. Va acá por la misma razón que el bloque de arriba: es
            presente, y todo lo que sigue —el selector, el podio, el historial— es archivo.
            Pegada al split y antes de que empiece el pasado.
            Fuera de la tarjeta destacada y no adentro: esa tarjeta es un bloque de CTA
            centrado y 19 filas tabulares la convierten en un contenedor.
            El <section> y el <h2> viven DENTRO del componente: si la API falla no queda un
            encabezado colgado sobre un hueco, no se pinta nada. Ver Clasificacion.tsx. */}
        <Clasificacion variante="completa" torneo={torneo} cargando={cargando} />

        {/* RESULTADOS POR SERIE (desde el 2026-12-06). Último bloque del presente, antes de
            que empiece el archivo: el detalle va después del acumulado. Las rondas de
            playoffs no se repiten acá (están en el cuadro). Sin datos no pinta nada. */}
        <HistorialSeries partidas={partidas} />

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
                {tournaments.map((t) => (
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
                en chico) y el subcampeón con el emblema sin medalla ni giro. «1°» en el acento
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
                      1°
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
                      2°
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
            salen del array `tournaments`, que es local (el CTA de más abajo está hardcodeado
            en el JSX, ni siquiera pasa por ahí).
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

            {/* Una tarjeta de póster por temporada. Los emblemas van QUIETOS: tres girando a
                la vez serían ruido (ver `quieto` en Campeon.tsx). */}
            <div className="space-y-5">
              {tournaments.map((t) => (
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

        {/* ACÁ NO HAY UNA SECCIÓN «PRÓXIMA TEMPORADA». Se fue entera, y la reemplaza el bloque
            del split actual que ahora abre la página, arriba del selector. Tres razones:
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
               detalles» no tenía detalles que abrir. Los dos del bloque nuevo sí navegan: uno
               a /registro y el otro al torneo en ATAK.
            Lo que NO hay que perder de lo que decía su comentario, porque sigue vigente para
            cualquier cifra que alguien quiera reponer en esta página: acá hubo tres stats
            hardcodeadas sin fuente y se borraron. «Enero / Inicio» era falsa de plano (una
            temporada de otoño que arrancaba en enero se contradecía con su propio nombre).
            «$50K+ Premios» contradecía al reglamento publicado, que dice «Premiación: Por
            definir» — el sitio prometía un monto que el documento oficial no promete. «20+
            Equipos» no se sabía falsa, pero tampoco tenía de dónde salir. La regla que dejaron:
            vuelven con cifras que tengan fuente, y anotándola. Es la misma razón por la que el
            bloque de arriba dice «Hasta 32 equipos» —el techo, que es un dato de reglamento— y
            no un conteo de inscritos, que nadie en el repo sabe. */}
      </div>
    </div>
  )
}