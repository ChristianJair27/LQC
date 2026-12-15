/* `Award` se fue del import junto con la celda «$500K+ En Premios», que era su único uso.
   `Star` y `ChevronRight` se fueron por lo mismo, con la sección «El Equipo»: el primero era
   el avatar de las tarjetas y el segundo el chevron del botón «Contactar al equipo», y
   ninguno de los dos se usaba en otra parte del archivo. Con `noUnusedLocals` en
   tsconfig.app.json, dejarlos importados no es un detalle de prolijidad: rompe el build. */
import { Link } from 'react-router-dom'
import { Trophy, Users, MapPin, Calendar, Target, Globe, Heart, Shuffle, Swords } from 'lucide-react'
import { CLASE_CTA_PRIMARIO, CLASE_CTA_SECUNDARIO } from '../components/clasesCta'
import { EmblemaEquipo } from '../components/Campeon'
import DecoradoPoster from '../components/DecoradoPoster'
import HeroPagina from '../components/HeroPagina'
import { DISCORD_URL, TWITCH_CANAL, TWITCH_URL } from '../lib/enlaces'
import { temporadasVerificadas } from '../lib/temporadas'
import { campeonDe, marcadorDelCampeon, resumenDeSerie } from '../lib/bracket'
import type { Campeonato } from '../lib/bracket'
import { useTorneoAtak } from '../hooks/useTorneoAtak'
import { useBracketAtak } from '../hooks/useBracketAtak'

/* LO QUE NO ESTÁ VERIFICADO NO SE PUBLICA, PERO TAMPOCO SE BORRA. Cada dato de esta página
   que nadie respaldó lleva `verificado: false` y el render lo filtra; restaurarlo es cambiar
   el booleano. Si una sección queda vacía después de filtrar, tampoco se pinta su encabezado.

   Acá había cuatro cifras y se fueron dos: «200+ Equipos» y «$500K+ En Premios».
   Ninguna estaba verificada, y la de premios además CONTRADECÍA al reglamento
   publicado, que para esta temporada dice «Premiación: Por definir» — o sea que el
   sitio prometía medio millón mientras el documento oficial no promete nada.
   Las otras dos, «12+ Temporadas» y «1000+ Partidos», tampoco tienen fuente: desde el
   2026-12-10 quedan marcadas y en su lugar van las cifras VIVAS del split (ver
   `vivas` dentro del componente). Si alguien las respalda, se cambia el booleano y
   vuelven solas, en SU grupo: arriba y sin el rótulo de ATAK, porque son de toda la liga y
   no del split. */
const stats = [
  { value: "12+", label: "Temporadas", verificado: false },
  { value: "1000+", label: "Partidos", verificado: false },
]

/* Los hitos 2019-2025 no tienen respaldo en ninguna fuente del repo (ni el reglamento ni
   ATAK los mencionan), así que no se pintan. La línea de tiempo junta tres fuentes y cada
   una pasa por su filtro: estos hitos, las temporadas VERIFICADAS de lib/temporadas.ts (el
   mismo archivo de /torneos) y el split en curso, de ATAK. Desde el 2026-12-10 ninguna
   temporada del archivo está verificada (las tres de 2025 venían de la plantilla inicial),
   así que hoy la línea de tiempo es solo la ficha del split, y si ATAK no responde no queda
   ni el encabezado. */
const milestones = [
  { year: "2019", event: "Primera temporada del LQC", detail: "8 equipos participantes", verificado: false },
  { year: "2020", event: "Expansión a formato profesional", detail: "Stream oficial en Twitch", verificado: false },
  { year: "2022", event: "Alianza con patrocinadores", detail: "Premios en efectivo", verificado: false },
  { year: "2023", event: "Comunidad de 10K+", detail: "Cobertura regional", verificado: false },
  { year: "2024", event: "Formato competitivo", detail: "Sistema de playoffs", verificado: false },
  { year: "2025", event: "Ecosistema establecido", detail: "Temporadas regulares", verificado: false },
]

/* «Cómo se juega», en tres pasos. CADA DATO SALE DEL PDF del reglamento
   (public/reglamento-lqc-2026.pdf, «Fechas y horarios», «Formato de Juego» y «Restricciones
   y Modalidad de Juego»; se lee con `pdftotext -layout -enc UTF-8`) y nada más:
   · Pareo suizo, series al mejor de 3: «Se jugarán series al mejor de 3 en un sistema de
     pareo suizo».
   · Playoffs al cierre del suizo: «Play Offs: Fecha acorde a la finalización del pareo
     suizo» (en «Formato de Juego» el PDF dice «fase de grupos», pero es la misma fase).
   · Gran final: «Gran final: …». El PDF 2026 dice «final PRESENCIAL OBLIGATORIA», pero el
     organizador indicó (2026-12-14) que según la edición la final es en línea o presencial; por
     eso dice «Online o presencial» y no «Presencial», igual que Contacto («algunas ediciones»).
   El PDF NO dice a cuántas partidas son los playoffs ni la final, ni cuántos equipos pasan:
   por eso esos pasos no llevan formato. Que la final del Split Otoño 2026 fuera al mejor de
   5 sale de ATAK, no del reglamento, y no se publica como regla. Sin fechas ni nombre de
   split: esto describe el formato, no una temporada. */
const pasosFormato = [
  { titulo: 'Pareo suizo', detalle: 'Series al mejor de 3', icono: Shuffle },
  { titulo: 'Playoffs', detalle: 'Al cierre del suizo', icono: Swords },
  { titulo: 'Gran final', detalle: 'Online o presencial', icono: Trophy },
]

/* Tarjeta de cifra y chip de dato: las MISMAS clases que TARJETA_CIFRA y CHIP_DATO de
   Torneos.tsx (el archivo de temporadas). Copiadas y no importadas porque allá son
   constantes locales de la página; si se retoca una, mirar la otra. */
const TARJETA_CIFRA =
  'relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-lqc-900/50 to-black/60 p-5 text-center backdrop-blur-sm md:p-6'

const CHIP_DATO =
  'inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-black/40 px-4 py-2 text-sm text-gray-300'

/* Ancho de cada tarjeta de cifra. LA TARJETA MIDE LO MISMO HAYA UNA, DOS O TRES: la fila es
   un flex centrado y lo que sobra queda repartido a los costados. Antes era una grilla con
   columnas según la cantidad, y con una sola cifra (una de las dos APIs caída) la grilla
   seguía en dos columnas desde md: la tarjeta ocupaba media fila pegada a la izquierda.
   Cómo se arma, con `flex-1` más un tope en vez de un ancho fijo:
   · Teléfono, dos por renglón: `basis-[40%]` hace que entren dos (80% + hueco) y no tres
     (120%), y el `flex-1` las estira hasta el tope de media fila menos medio hueco
     (`gap-4`). La impar que queda sola NO se estira a todo el ancho: llega al mismo tope
     que las de arriba y se centra.
   · Desde md, tres por renglón: `basis-[25%]` entra tres veces (75% + dos huecos) y el tope
     es un tercio menos los dos huecos de `gap-6`.
   La base va por debajo del tope a propósito: con un ancho exacto (`w-1/3` menos huecos) el
   redondeo de subpíxeles puede mandar la tercera tarjeta al renglón siguiente.
   Los dos grupos (manuales y vivas) usan las mismas tarjetas, así que miden igual. */
const ANCHO_CIFRA =
  'min-w-0 flex-1 basis-[40%] max-w-[calc(50%_-_0.5rem)] md:basis-[25%] md:max-w-[calc((100%_-_3rem)/3)]'

/* Una cifra de la fila. `valor: null` es el esqueleto de la PRIMERA carga, y solo existe
   mientras el sondeo correspondiente dice `cargando`. */
type Cifra = { clave: string; etiqueta: string; valor: string | null }

/* Un grupo de cifras. Lo usan los dos grupos de la sección (las manuales de `stats` y las
   vivas de ATAK); quien lo llama decide si se pinta, así que nunca recibe una lista vacía. */
function FilaCifras({ cifras }: { cifras: Cifra[] }) {
  return (
    <div className="mx-auto flex max-w-4xl flex-wrap justify-center gap-4 md:gap-6">
      {cifras.map((c) => (
        <div key={c.clave} className={`${TARJETA_CIFRA} ${ANCHO_CIFRA}`}>
          <div
            className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-lqc-accent/60 to-transparent"
            aria-hidden="true"
          />
          {c.valor === null ? (
            <div
              className="mx-auto h-8 w-16 animate-pulse rounded-lg bg-white/[0.06] md:h-10 md:w-20"
              aria-hidden="true"
            />
          ) : (
            <div className="font-heading text-2xl font-black text-white [filter:drop-shadow(0_0_12px_rgba(0,212,255,0.35))] md:text-4xl">
              {c.valor}
            </div>
          )}
          <div className="mt-2 font-mono text-[11px] uppercase tracking-[0.2em] text-gray-400">
            {c.etiqueta}
          </div>
        </div>
      ))}
    </div>
  )
}

/* Una ficha de la línea de tiempo, con el canon de las tarjetas del historial de /torneos.
   `actual` es la ficha del split de ATAK, el último (su chip dice «Último split» desde que
   tiene campeón): borde y marca en cian, y su emblema gira (en el archivo de
   /torneos el que gira es el del split, y los del historial van quietos). */
function FichaTemporada({
  nombre,
  estado,
  datos,
  campeon,
  subcampeon,
  final,
  actual = false
}: {
  nombre: string
  estado: string
  datos: { icono: typeof Calendar; texto: string }[]
  campeon: string | null
  subcampeon: string | null
  final?: string | null
  actual?: boolean
}) {
  return (
    <li className="relative">
      {/* El nodo de la línea: un rombo sobre el filo del <ol>. `-left-6`/`md:-left-10` es el
          mismo valor que el padding del <ol>, así cae justo sobre su borde. */}
      <span
        aria-hidden="true"
        className={`absolute -left-6 top-8 h-3 w-3 -translate-x-1/2 rotate-45 border md:-left-10 md:top-10 ${
          actual
            ? 'border-lqc-accent bg-lqc-accent shadow-lqc'
            : 'border-lqc-accent/60 bg-lqc-900'
        }`}
      />
      <article
        className={`relative overflow-hidden rounded-2xl border bg-gradient-to-br from-lqc-900/50 to-black/60 p-6 backdrop-blur-sm transition-colors duration-300 hover:border-lqc-accent/40 md:p-8 ${
          actual ? 'border-lqc-accent/30' : 'border-white/10'
        }`}
      >
        <div
          className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-lqc-accent/50 to-transparent"
          aria-hidden="true"
        />
        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h4 className="font-heading text-lg font-bold uppercase tracking-[0.06em] md:text-2xl">
                {nombre}
              </h4>
              <span
                className={`rounded-md border px-2 py-0.5 font-mono text-[11px] uppercase tracking-[0.15em] ${
                  actual
                    ? 'border-lqc-accent/40 bg-lqc-accent/10 text-lqc-accent'
                    : 'border-white/10 bg-black/40 text-gray-300'
                }`}
              >
                {estado}
              </span>
            </div>
            {datos.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {datos.map(({ icono: Icono, texto }) => (
                  <span key={texto} className={CHIP_DATO}>
                    <Icono className="h-4 w-4 shrink-0 text-lqc-accent" aria-hidden="true" />
                    {texto}
                  </span>
                ))}
              </div>
            )}
          </div>

          {campeon && (
            <div className="flex shrink-0 items-center gap-4 border-t border-white/10 pt-5 lg:w-[22rem] lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
              <EmblemaEquipo nombre={campeon} tamano="chico" quieto={!actual} />
              <div className="min-w-0 flex-1 text-sm">
                <div className="font-mono text-[11px] uppercase tracking-[0.3em] text-lqc-accent">
                  Campeón
                </div>
                <div className="mt-1 break-words font-heading text-base font-bold uppercase tracking-[0.04em] text-white">
                  {campeon}
                </div>
                {subcampeon && (
                  <>
                    <div className="mt-3 font-mono text-[11px] uppercase tracking-[0.3em] text-gray-400">
                      Subcampeón
                    </div>
                    <div className="mt-1 break-words text-gray-300">
                      {subcampeon}
                      {final && ` · Final ${final}`}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </article>
    </li>
  )
}

/* Los datos del split en curso para su ficha. `null` si ATAK no trajo NADA que contar: una
   ficha con solo el nombre sería una tarjeta vacía. */
function fichaDelSplit(
  equipos: number | null,
  campeonato: Campeonato | null
): { datos: { icono: typeof Calendar; texto: string }[] } | null {
  const datos = equipos !== null ? [{ icono: Users, texto: `${equipos} equipos participantes` }] : []
  if (datos.length === 0 && campeonato === null) return null
  return { datos }
}

export default function Acerca() {
  /* Las dos fuentes de ATAK, las mismas de /torneos. Cada una falla por su cuenta y su
     cifra se va con ella; ninguna pinta un «0» de respaldo. */
  const { torneo, cargando: cargandoTorneo } = useTorneoAtak()
  const { partidas, cargando: cargandoBracket } = useBracketAtak()

  /* Equipos: el MISMO número y el mismo criterio que el chip del split de /torneos —
     `teamsRegistered`, «participantes», sin cupo ni fracción—. Un 0 no se pinta: allá cae
     en el respaldo del reglamento porque «0 equipos participantes» suena a error, y acá no
     hay respaldo que valga, así que la cifra simplemente no está. */
  const equipos =
    torneo?.teamsRegistered != null && torneo.teamsRegistered > 0 ? torneo.teamsRegistered : null
  const resumen = partidas === null ? null : resumenDeSerie(partidas)
  const campeonato = partidas === null ? null : campeonDe(partidas)

  /* Las cifras van en DOS grupos: las manuales que estén verificadas y las vivas del split,
     cada una con su lista. Juntas en una sola, una manual restaurada caía debajo del rótulo
     «datos de ATAK», que no es de donde sale. Una viva tiene
     tres destinos: esqueleto mientras su sondeo carga por primera vez, el número si llegó
     y es mayor que 0, o NADA (la API falló o no hay qué contar). Nunca un 0 de respaldo ni
     un esqueleto que se queda: `cargando` pasa a false también cuando el primer intento
     falla (ver los hooks). */
  const formato = (n: number) => n.toLocaleString('es-MX')
  const manuales: Cifra[] = stats
    .filter((s) => s.verificado)
    .map((s) => ({ clave: s.label, etiqueta: s.label, valor: s.value }))
  const vivas: Cifra[] = []
  if (equipos !== null) {
    vivas.push({ clave: 'equipos', etiqueta: 'Equipos participantes', valor: formato(equipos) })
  } else if (cargandoTorneo) {
    vivas.push({ clave: 'equipos', etiqueta: 'Equipos participantes', valor: null })
  }
  if (resumen !== null) {
    if (resumen.series > 0) {
      vivas.push({ clave: 'series', etiqueta: 'Series disputadas', valor: formato(resumen.series) })
    }
    if (resumen.partidas > 0) {
      vivas.push({ clave: 'partidas', etiqueta: 'Partidas jugadas', valor: formato(resumen.partidas) })
    }
  } else if (cargandoBracket) {
    vivas.push({ clave: 'series', etiqueta: 'Series disputadas', valor: null })
    vivas.push({ clave: 'partidas', etiqueta: 'Partidas jugadas', valor: null })
  }

  /* La línea de tiempo, de la más vieja a la actual (como iban los hitos): los hitos que
     estén verificados, las temporadas verificadas del archivo —que lib/temporadas.ts guarda
     de la más nueva a la más vieja, de ahí el `reverse` sobre una copia— y al final el split
     en curso, si ATAK trajo algo que contar. */
  const hitos = milestones.filter((m) => m.verificado)
  const archivo = [...temporadasVerificadas].reverse()
  const split = fichaDelSplit(equipos, campeonato)
  const marcadorFinal = campeonato ? marcadorDelCampeon(campeonato) : null
  const hayLineaDeTiempo = hitos.length > 0 || archivo.length > 0 || split !== null

  const values = [
    { title: "Competitividad", description: "Fomentamos el juego al más alto nivel con integridad deportiva", icon: Trophy },
    { title: "Comunidad", description: "Un espacio donde jugadores y fans se unen por la pasión al juego", icon: Users },
    { title: "Innovación", description: "Constantemente mejorando el formato y experiencia del torneo", icon: Target },
    { title: "Accesibilidad", description: "Oportunidades para equipos de todos los niveles en Querétaro", icon: Heart },
  ]

  return (
    <div className="min-h-screen text-white">
      <div className="relative z-10">
        <HeroPagina
          kicker="League Querétaro Championship"
          titulo="Acerca"
          descripcion="El torneo más competitivo y prestigioso de League of Legends en Querétaro, donde la pasión por los esports se encuentra con la excelencia competitiva."
          logos
        />

        {/* Estadísticas, en dos grupos que se pintan cada uno por su cuenta. Si no queda
            ninguna cifra —las manuales filtradas y la API caída— la sección entera no se
            pinta: no tiene encabezado, pero un `pb-14` vacío también es un hueco. Las
            tarjetas son las de las cifras del archivo de /torneos.
            SIN PADDING ARRIBA (solo `pb-14`): la sección sigue pegada al hero, y el `pb-12
            md:py-28` de <HeroPagina> ya separa la descripción de las cifras. Con el `py-20`
            de antes se sumaban los dos y quedaban 192 px de nada a 1440 (112 a 375).
            · Las MANUALES van primero y sin rótulo: «12+ Temporadas» o «1000+ Partidos» son
              de toda la liga, no del split.
            · Las VIVAS van después, debajo de su rótulo, que dice de dónde salen: sin él,
              «19 equipos» en la página de la liga se lee como el total histórico.
            En ese orden el rótulo queda ENTRE los dos grupos, encabezando el de abajo; al
            revés, las manuales quedarían colgando debajo de «datos de ATAK». */}
        {(manuales.length > 0 || vivas.length > 0) && (
          <section className="pb-14">
            <div className="container mx-auto px-6 max-w-6xl space-y-12">
              {manuales.length > 0 && <FilaCifras cifras={manuales} />}
              {vivas.length > 0 && (
                <div>
                  <p className="mb-6 text-center font-mono text-[11px] uppercase tracking-[0.3em] text-lqc-accent">
                    Split Otoño 2026 · datos de ATAK
                  </p>
                  <FilaCifras cifras={vivas} />
                </div>
              )}
            </div>
          </section>
        )}

        {/* Nuestra Historia */}
        <section className="py-14 bg-black/20">
          <div className="container mx-auto px-6 max-w-6xl">
            <h2 className="titulo-seccion mb-16">Nuestra Historia</h2>

            <div className="grid md:grid-cols-2 gap-12 mb-16">
              <div className="space-y-6">
                <h3 className="text-2xl font-light">Qué es el LQC</h3>
                <p className="text-gray-300 leading-relaxed text-lg">
                  El LQC (League Querétaro Championship) es una liga de League of Legends en Querétaro, organizada por Revolution505. Síguelo en Twitch, en el canal{' '}
                  {/* El canal va como enlace, como en Contacto y en el pie: un nombre de canal
                      en texto plano hay que buscarlo a mano. Clases de los enlaces de texto de
                      /registro (`after:hidden` apaga la barra de hover de `a::after`, pensada
                      para la navegación) más el anillo de foco del sitio. */}
                  <a
                    href={TWITCH_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${TWITCH_CANAL}, canal del LQC en Twitch (abre en pestaña nueva)`}
                    className="after:hidden rounded-sm font-medium text-lqc-accent underline underline-offset-4 decoration-lqc-accent/40 hover:decoration-lqc-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-lqc-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
                  >
                    {TWITCH_CANAL}
                  </a>
                  .
                </p>
              </div>
              
              {/* Los pasos de `pasosFormato`. Apilados en filas (icono a la izquierda) hasta lg,
                  y desde lg en tres columnas con el icono arriba: apilados, a 1440, los tres
                  pasos medirían unos 215 px contra 88 del párrafo de «Qué es el LQC» (cuenta
                  a mano, no medido) y el hueco se mudaría a la otra columna. En columnas
                  miden 130 (medido) y el desfase queda en 42. A 1024 «Pareo suizo» parte en
                  dos renglones: es esperable, no desborda. El filo entre pasos es un `after:` decorativo: vertical bajo el
                  icono en la pila (`left-9` = `p-4` + medio `w-10`, en rem para que siga al
                  root de 14 px) y horizontal sobre el hueco `gap-3` en lg. */}
              <div className="space-y-6">
                <h3 className="text-2xl font-light">Cómo se juega</h3>
                <ol className="grid gap-3 lg:grid-cols-3">
                  {pasosFormato.map(({ titulo, detalle, icono: Icono }, i) => (
                    <li
                      key={titulo}
                      className={`relative flex items-center gap-4 rounded-xl border border-white/10 bg-black/30 p-4 backdrop-blur-sm lg:flex-col lg:items-start lg:gap-3 ${
                        i < pasosFormato.length - 1
                          ? 'after:absolute after:left-9 after:top-full after:h-3 after:w-px after:bg-lqc-accent/40 lg:after:left-full lg:after:top-1/2 lg:after:h-px lg:after:w-3'
                          : ''
                      }`}
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-lqc-accent/30 bg-lqc-accent/10">
                        <Icono className="h-5 w-5 text-lqc-accent" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <div className="font-heading text-sm font-bold uppercase tracking-[0.06em] text-white">
                          {titulo}
                        </div>
                        <div className="mt-1 text-sm text-gray-400">{detalle}</div>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            {/* Línea de tiempo: un <ol> con un filo a la izquierda y un rombo por ficha. Las
                fichas son las del historial de /torneos. Si se filtra todo, no queda ni el
                encabezado. */}
            {hayLineaDeTiempo && (
              <div>
                <div className="flex items-center gap-4 mb-8">
                  <Calendar className="w-6 h-6 text-blue-400" aria-hidden="true" />
                  <h3 className="text-2xl font-light">Hitos Importantes</h3>
                </div>

                <ol className="space-y-5 border-l border-lqc-accent/20 pl-6 md:pl-10">
                  {hitos.map((h) => (
                    <FichaTemporada
                      key={h.year + h.event}
                      nombre={h.event}
                      estado={h.year}
                      datos={[{ icono: Calendar, texto: h.detail }]}
                      campeon={null}
                      subcampeon={null}
                    />
                  ))}
                  {archivo.map((t) => (
                    <FichaTemporada
                      key={t.id}
                      nombre={t.name}
                      estado={t.status}
                      datos={[
                        { icono: Calendar, texto: t.date },
                        { icono: Users, texto: `${t.participants} equipos` }
                      ]}
                      campeon={t.champion}
                      subcampeon={t.finalist}
                    />
                  ))}
                  {split && (
                    <FichaTemporada
                      nombre="LQC Split Otoño 2026"
                      estado="Último split"
                      datos={split.datos}
                      campeon={campeonato?.campeon ?? null}
                      subcampeon={campeonato?.subcampeon ?? null}
                      final={marcadorFinal}
                      actual
                    />
                  )}
                </ol>
              </div>
            )}
          </div>
        </section>

        {/* Misión y Valores. LOS DOS TÍTULOS COMPARTEN UNA FILA DE LA GRILLA desde lg: antes
            cada columna era su propio bloque y, a 1440, «Valores Fundamentales» parte en dos
            renglones y «Nuestra Misión» no, así que el contenido de la derecha arrancaba un
            renglón más abajo que el de la izquierda. Con los títulos en la fila 1 y el
            contenido en la 2, la fila 1 mide lo que el título más alto y los dos contenidos
            arrancan a la misma altura, mida lo que mida cada título. `self-end` apoya el título
            de un renglón sobre el mismo piso que el último renglón del otro.
            El tamaño del título NO se puede tocar desde acá: `.titulo-seccion` vive fuera de
            capas y le gana a cualquier `text-*` del <h2> (ver index.css).
            El orden del DOM es título, contenido, título, contenido: en teléfono se apila igual
            que antes y el lector de pantalla lee cada título con lo suyo. La ubicación en lg+
            va con `col-start`/`row-start` explícitos. `gap-y-10` es el `space-y-10` de antes
            entre título y contenido; el `mt-6` del segundo título repone, apilado, el `gap-16`
            que separaba las dos columnas (2,5 + 1,5 = 4 rem).
            DOS COLUMNAS DESDE lg Y NO DESDE md: entre 768 y 1023 px la palabra «FUNDAMENTALES»
            mide más que media columna (386 px contra 335 a 768, medido) y, como no se puede
            partir, estiraba la grilla y abría ~30 px de scroll horizontal en toda la página.
            VALORES EN 2×2 DESDE sm: en una sola columna los cuatro medían 661 px a 1440 contra
            385 de la misión, y quedaban 276 px muertos bajo las tarjetas de la izquierda. En la
            grilla de dos cada tarjeta va con el icono arriba (mide ~250 px de ancho y, con el
            icono al costado, al texto le quedarían ~125); en teléfono, una columna y en fila,
            como antes. Con 2×2 la derecha mide 441 y el desfase baja a 55 px (medido a 1440). */}
        <section className="py-14">
          <div className="container mx-auto px-6 max-w-6xl">
            <div className="grid gap-y-10 lg:grid-cols-2 lg:gap-x-16">
              <h2 className="titulo-seccion lg:col-start-1 lg:row-start-1 lg:self-end">Nuestra Misión</h2>
              <div className="space-y-10 lg:col-start-1 lg:row-start-2">
                <p className="text-gray-300 leading-relaxed text-lg">
                  Crear y mantener el ecosistema competitivo de esports más sólido en Querétaro, proporcionando a jugadores de todos los niveles una plataforma profesional para demostrar su talento, mientras construimos una comunidad unida alrededor de la pasión por League of Legends.
                </p>

                <div className="space-y-6 mt-10">
                  <div className="flex items-center gap-4 bg-black/30 backdrop-blur-sm p-5 rounded-xl border border-white/5">
                    <MapPin className="w-6 h-6 text-blue-400 flex-shrink-0" />
                    <div>
                      <div className="font-medium">Ubicación</div>
                      <div className="text-gray-400 text-sm">Querétaro, México</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 bg-black/30 backdrop-blur-sm p-5 rounded-xl border border-white/5">
                    <Globe className="w-6 h-6 text-blue-400 flex-shrink-0" />
                    <div>
                      <div className="font-medium">Alcance</div>
                      <div className="text-gray-400 text-sm">Comunidad regional y transmisiones en vivo</div>
                    </div>
                  </div>
                </div>
              </div>

              <h2 className="titulo-seccion mt-6 lg:col-start-2 lg:row-start-1 lg:mt-0 lg:self-end">
                Valores Fundamentales
              </h2>
              <div className="lg:col-start-2 lg:row-start-2">
                <div className="grid gap-5 sm:grid-cols-2">
                  {values.map((value, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-5 bg-black/30 backdrop-blur-sm p-6 rounded-2xl border border-white/5 hover:border-blue-500/30 transition-all duration-300 group sm:flex-col sm:gap-4 sm:p-5"
                    >
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-900/40 to-blue-800/30 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
                        <value.icon className="w-6 h-6 text-blue-300" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-lg font-medium mb-2">{value.title}</h3>
                        <p className="text-sm leading-relaxed text-gray-400">{value.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ACÁ NO HAY SECCIÓN «EL EQUIPO». Eran cuatro tarjetas de staff y se fueron enteras
            —encabezado, tarjetas y el CTA «Contactar al equipo» que colgaba de ellas—, no
            solo las tarjetas: un <h2> sobre un contenedor vacío es peor que no tener la
            sección, y el CTA preguntaba «¿Interesado en unirte al equipo?» justo debajo de
            un equipo que ya no se muestra.
            Los datos eran placeholder y no personas: los cuatro «nombres» eran cargos
            genéricos —«Director del Torneo», «Coordinador de Equipos», «Productor de
            Contenido», «Juez Principal»— con una experiencia inventada al lado («5+ años en
            esports»). O sea que el sitio presentaba como equipo real algo que nadie podía
            respaldar, que es el mismo criterio por el que ya se habían ido «200+ Equipos» y
            «$500K+ En Premios» de las estadísticas de más arriba.
            Vuelve cuando haya nombres de personas de verdad que quieran figurar.
            El botón además no llevaba a ningún lado: era un <button> sin onClick ni href. Si
            la sección vuelve, ese CTA necesita destino —/contacto es el candidato— antes de
            volver a pintarse. */}

        {/* CTA final. Tarjeta de póster, con el patrón de /torneos y de Contacto: el decorado
            en <DecoradoPoster> y el contenido en un hijo `relative` para pintarse encima. El
            fondo es el de las tarjetas oscuras de CTA del canon; los botones no cambian. */}
        <section className="py-20">
          <div className="container mx-auto px-6 max-w-4xl text-center">
            <div className="relative overflow-hidden bg-gradient-to-br from-blue-950/30 to-lqc-900/20 backdrop-blur-md border border-blue-800/20 rounded-3xl p-12 shadow-2xl shadow-black/50">
              <DecoradoPoster />
              <div className="relative">
                <h2 className="titulo-seccion titulo-centrado mb-6">Forma Parte de la Historia</h2>
                <p className="text-xl text-gray-300 mb-10 max-w-2xl mx-auto">
                  Ya sea como jugador, espectador o patrocinador, hay un lugar para ti en la comunidad del LQC. Entérate del siguiente split en nuestro Discord.
                </p>

                <div className="flex flex-wrap justify-center gap-6">
                  {/* Antes eran dos <button> sin destino: no hacían nada al hacer clic, y el
                      primero salía pintado como primario por el gradiente que index.css le pone
                      a todo <button>. Ahora son enlaces con las clases del canon
                      (components/clasesCta.ts). */}
                  <Link to="/torneos" className={CLASE_CTA_SECUNDARIO}>
                    Ver el último split
                  </Link>
                  <a
                    href={DISCORD_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Unirse a Discord (abre en pestaña nueva)"
                    className={CLASE_CTA_PRIMARIO}
                  >
                    Unirse a Discord
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        
      </div>
    </div>
  )
}