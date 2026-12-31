/* `Award` se fue del import junto con la celda «$500K+ En Premios», que era su único uso.
   `Star` y `ChevronRight` se fueron por lo mismo, con la sección «El Equipo»: el primero era
   el avatar de las tarjetas y el segundo el chevron del botón «Contactar al equipo», y
   ninguno de los dos se usaba en otra parte del archivo. Con `noUnusedLocals` en
   tsconfig.app.json, dejarlos importados no es un detalle de prolijidad: rompe el build. */
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { Trophy, Users, MapPin, Calendar, Target, Globe, Heart, Shuffle, Swords, Building2, Twitch } from 'lucide-react'
import { EmblemaEquipo } from '../components/Campeon'
import DecoradoPoster from '../components/DecoradoPoster'
import HeroPagina, { Resalte } from '../components/HeroPagina'
import { IconoFondo, IconoHexagonal, Letrero, TextoConClaves, type Clave } from '../components/Marcador'
import {
  MARCADOR_ENLACE_PLACA,
  MARCADOR_FILA_TEXTO,
  MARCADOR_FILA_TITULO,
  MARCADOR_FRASE,
  MARCADOR_LEVANTA,
  MARCADOR_ROTULO,
  MARCADOR_SUBTITULO,
  MARCADOR_TEXTO
} from '../components/clasesMarcador'
import { TONOS, type Tono } from '../components/tonos'
import { DISCORD_URL, TWITCH_CANAL, TWITCH_URL } from '../lib/enlaces'
import { temporadasVerificadas } from '../lib/temporadas'
import { campeonDe, marcadorDelCampeon, resumenDeSerie } from '../lib/bracket'
import { datosDeEquipo } from '../lib/equipos'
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
  { titulo: 'Pareo suizo', detalle: 'Series al mejor de 3', icono: Shuffle, tono: 'cian' },
  { titulo: 'Playoffs', detalle: 'Al cierre del suizo', icono: Swords, tono: 'azul' },
  { titulo: 'Gran final', detalle: 'Online o presencial', icono: Trophy, tono: 'ambar' },
] as const

/* El recorrido se calienta hacia la final: cian, azul y ámbar (ver tonos.ts). `linea` es el
   tramo que sale de ese paso hacia el siguiente. */
const COLOR_PASO = {
  cian: {
    circulo: 'bg-lqc-accent text-lqc-900',
    linea: 'from-lqc-accent to-lqc-500'
  },
  azul: {
    circulo: 'bg-lqc-500 text-white',
    linea: 'from-lqc-500 to-amber-300'
  },
  ambar: {
    circulo: 'bg-amber-300 text-lqc-900',
    linea: ''
  }
} as const

/* Una cifra de la fila. `valor: null` es el esqueleto de la PRIMERA carga, y solo existe
   mientras el sondeo correspondiente dice `cargando`. */
type Cifra = { clave: string; etiqueta: string; valor: string | null; tono?: Tono }

/* Un grupo de cifras en UNA placa, como un tablero, con diagonales entre números. Lo usan los dos
   grupos de la sección (las manuales de `stats` y las vivas de ATAK); quien lo llama decide si se
   pinta, así que nunca recibe una lista vacía. Con una o dos cifras (una API caída) la franja
   sigue a todo el ancho en teléfono y desde `sm` se angosta, para que no queden números sueltos
   en un renglón enorme. Clases ENTERAS: Tailwind solo genera las que encuentra escritas. */
const ANCHO_FRANJA: Record<number, string> = {
  1: 'grid-cols-1 sm:max-w-xs',
  2: 'grid-cols-2 sm:max-w-xl',
  3: 'grid-cols-3 px-[6px] max-[359px]:grid-cols-[1.4fr_1fr_1fr] sm:max-w-4xl'
}

function FilaCifras({ cifras }: { cifras: Cifra[] }) {
  return (
    <div
      data-tono="cian"
      className={`placa mx-auto grid py-[24px] md:py-10 ${
        ANCHO_FRANJA[Math.min(cifras.length, 3)]
      }`}
    >
      {cifras.map((c, i) => (
        <div key={c.clave} className="relative text-center">
          {i % 3 !== 0 && (
            <span
              aria-hidden="true"
              className="absolute -left-px top-0 h-[40px] w-[3px] -skew-x-[14deg] bg-gradient-to-b from-lqc-accent to-lqc-500 md:h-[78px] md:w-[4px]"
            />
          )}
          {c.valor === null ? (
            <div
              className="mx-auto h-[37px] w-[64px] animate-pulse rounded-lg bg-lqc-accent/15 md:h-[60px] md:w-[110px]"
              aria-hidden="true"
            />
          ) : (
            <div className={`bg-gradient-to-b from-white from-40% bg-clip-text font-heading text-[37px] font-black max-[359px]:text-[30px] leading-none text-transparent md:text-[76px] ${
                c.tono === 'verde'
                  ? 'to-green-400 [filter:drop-shadow(0_0_14px_rgba(74,222,128,0.45))]'
                  : 'to-[#6fe0ff] [filter:drop-shadow(0_0_14px_rgba(0,212,255,0.5))]'
              }`}>
              {c.valor}
            </div>
          )}
          {/* «PARTICIPANTES» mide 94 px y a 320 cada columna tiene 92,7: abajo de 360 se
              aprieta y su columna es más ancha (ANCHO_FRANJA). */}
          <div className={`mt-[9px] font-mono text-[12px] font-medium uppercase leading-[1.35] max-[359px]:tracking-[-0.04em] md:mt-3 md:text-[14px] md:tracking-[0.1em] ${TONOS[c.tono ?? 'cian'].texto}`}>
            {c.etiqueta}
          </div>
        </div>
      ))}
    </div>
  )
}

/* Tamaño del nombre del campeón: 36 px (52 desde md) o lo que haga entrar a su palabra más larga
   en la columna, que es contenedor (`@container`). El nombre llega de ATAK y no tiene tope de
   largo; 0,92 em por letra es Orbitron 900 redondeado hacia arriba. */
function tamanoNombre(nombre: string): CSSProperties {
  const letras = Math.max(1, ...nombre.split(/\s+/).map((palabra) => palabra.length))
  return { fontSize: `min(var(--nombre-tope), ${(100 / (letras * 0.92)).toFixed(2)}cqi)` }
}

/* Una temporada de la línea de tiempo, en su placa (ámbar si tiene campeón): chip y nombre, y debajo el campeón en grande
   con su emblema, el subcampeón y el marcador. `actual` es la del split de ATAK, el último: chip
   lleno, y su emblema gira (en el archivo de /torneos el que gira es el del split, y los del
   historial van quietos). El logo sale de `datosDeEquipo`; sin logo, `EmblemaEquipo` pone el
   monograma. */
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
  const { logo, fondoOpaco } = datosDeEquipo(campeon ?? '')
  return (
    <li data-tono={campeon ? 'ambar' : 'azul'} className="placa p-[20px] md:p-9">
      {campeon && <IconoFondo icono={Trophy} tono="ambar" />}
      <div className="flex flex-col items-start gap-[9px]">
        <span
          className={`px-[10px] py-[6px] font-mono text-[12px] font-medium uppercase leading-none tracking-[0.1em] [clip-path:polygon(7px_0,100%_0,100%_calc(100%_-_7px),calc(100%_-_7px)_100%,0_100%,0_7px)] ${
            actual ? 'bg-lqc-accent text-lqc-900' : 'bg-lqc-700 text-white'
          }`}
        >
          {estado}
        </span>
        <h4 className="font-heading text-[17px] font-extrabold uppercase leading-[1.2] tracking-normal text-white md:text-[22px]">
          {nombre}
        </h4>
      </div>

      {datos.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
          {datos.map(({ icono: Icono, texto }) => (
            <span key={texto} className="inline-flex items-center gap-2 text-[15px] text-lqc-50">
              <Icono className="size-[18px] shrink-0 text-lqc-accent" aria-hidden="true" />
              {texto}
            </span>
          ))}
        </div>
      )}

      {campeon && (
        <div className="mt-[18px] lg:flex lg:items-center lg:gap-14">
          <div className="flex items-center gap-[18px] md:gap-7 lg:min-w-0 lg:flex-1">
            <div className="shrink-0">
              <EmblemaEquipo
                nombre={campeon}
                logoUrl={logo}
                fondoOpaco={fondoOpaco}
                tamano="medio"
                conTrofeo={false}
                quieto={!actual}
              />
            </div>
            <div className="@container min-w-0 flex-1">
              <div className="flex items-center gap-[7px] font-mono text-[12px] font-medium uppercase leading-[1.3] tracking-[0.16em] text-amber-300 md:text-[14px]">
                <Trophy className="size-[16px] shrink-0" aria-hidden="true" />
                Campeón
              </div>
              <div
                className="mt-[6px] break-words font-heading font-black leading-[1.05] text-white [--nombre-tope:36px] max-[359px]:[--nombre-tope:32px] [text-shadow:0_0_22px_rgba(252,211,77,0.55)] md:[--nombre-tope:52px]"
                style={tamanoNombre(campeon)}
              >
                {campeon}
              </div>
            </div>
          </div>
          {subcampeon && (
            <div className="mt-[18px] flex items-center justify-between gap-4 border-t-2 border-amber-300/40 pt-[14px] lg:mt-0 lg:gap-12 lg:border-l-2 lg:border-t-0 lg:py-3 lg:pl-10">
              <div className="min-w-0">
                <div className={MARCADOR_ROTULO}>Subcampeón</div>
                <div className="mt-[5px] break-words font-heading text-[17px] font-bold leading-[1.2] text-white md:text-[20px]">
                  {subcampeon}
                </div>
              </div>
              {final && (
                <div className="shrink-0 text-right">
                  <div className={MARCADOR_ROTULO}>Final</div>
                  <div className="font-heading text-[30px] font-black leading-[1.1] tabular-nums text-amber-300 md:text-[36px]">
                    {final}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </li>
  )
}

/* Los datos del split en curso para su ficha. `null` si ATAK no trajo NADA que contar: una
   ficha con solo el nombre estaría vacía. Con campeón la ficha no repite los equipos, que ya
   están en la franja de cifras; sin él, son lo único que tiene para decir. */
function fichaDelSplit(
  equipos: number | null,
  campeonato: Campeonato | null
): { datos: { icono: typeof Calendar; texto: string }[] } | null {
  if (campeonato !== null) return { datos: [] }
  if (equipos === null) return null
  return { datos: [{ icono: Users, texto: `${equipos} equipos participantes` }] }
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
    vivas.push({ clave: 'equipos', etiqueta: 'Equipos participantes', valor: formato(equipos), tono: 'verde' })
  } else if (cargandoTorneo) {
    vivas.push({ clave: 'equipos', etiqueta: 'Equipos participantes', valor: null, tono: 'verde' })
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

  /* `claves`: lo que se lee de un vistazo, en el color del valor (ver tonos.ts). */
  const values: { title: string; description: string; icon: typeof Trophy; tono: Tono; claves: Clave[] }[] = [
    { title: "Competitividad", description: "Fomentamos el juego al más alto nivel con integridad deportiva", icon: Trophy, tono: 'ambar', claves: ['más alto nivel'] },
    { title: "Comunidad", description: "Un espacio donde jugadores y fans se unen por la pasión al juego", icon: Users, tono: 'verde', claves: ['jugadores y fans'] },
    { title: "Innovación", description: "Constantemente mejorando el formato y experiencia del torneo", icon: Target, tono: 'cian', claves: ['mejorando el formato'] },
    { title: "Accesibilidad", description: "Oportunidades para equipos de todos los niveles en Querétaro", icon: Heart, tono: 'azul', claves: ['todos los niveles'] },
  ]

  return (
    <div className="min-h-screen text-white">
      <div className="relative z-10">
        <HeroPagina
          kicker="League Querétaro Championship"
          titulo="Acerca"
          entrada={
            <>
              El torneo más <Resalte>competitivo</Resalte> y <Resalte tono="ambar">prestigioso</Resalte> de League of Legends en
              Querétaro,
            </>
          }
          descripcion={
            <span className="flex flex-wrap items-center justify-center gap-x-[14px] gap-y-[10px] pt-[4px] font-semibold text-white">
              donde la{' '}
              <Letrero piezas={[{ icono: Heart, colorIcono: 'text-green-300', color: 'bg-green-800', texto: 'pasión por los esports' }]} />{' '}
              <span className="hidden basis-full md:block" aria-hidden="true" />
              se encuentra con la{' '}
              <Letrero piezas={[{ icono: Trophy, color: 'bg-amber-400 text-[#001433]', texto: 'excelencia competitiva.' }]} />
            </span>
          }
        />

        {/* Estadísticas, en dos grupos que se pintan cada uno por su cuenta. Si no queda
            ninguna cifra —las manuales filtradas y la API caída— la sección entera no se
            pinta: no tiene encabezado, pero un relleno vacío también es un hueco.
            · Las MANUALES van primero y sin rótulo: «12+ Temporadas» o «1000+ Partidos» son
              de toda la liga, no del split.
            · Las VIVAS van después, debajo de su rótulo, que dice de dónde salen: sin él,
              «19 equipos» en la página de la liga se lee como el total histórico.
            En ese orden el rótulo queda ENTRE los dos grupos, encabezando el de abajo; al
            revés, las manuales quedarían colgando debajo de «datos de ATAK». */}
        {(manuales.length > 0 || vivas.length > 0) && (
          <section className="py-[30px] md:pb-14">
            <div className="container mx-auto px-6 max-w-6xl space-y-10">
              {manuales.length > 0 && <FilaCifras cifras={manuales} />}
              {vivas.length > 0 && (
                <div>
                  <p className="mb-[14px] text-center font-mono text-[12px] font-medium uppercase leading-[1.3] tracking-[0.1em] text-lqc-accent max-[359px]:tracking-[0.04em] md:text-[14px] md:tracking-[0.2em]">
                    Split Otoño 2026 · datos de ATAK
                  </p>
                  <FilaCifras cifras={vivas} />
                </div>
              )}
            </div>
          </section>
        )}

        {/* Nuestra Historia */}
        <section className="py-[30px] md:py-14">
          <div className="container mx-auto px-6 max-w-6xl">
            <h2 className="titulo-marcador">Nuestra Historia</h2>

            <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-9 md:mt-10 md:gap-12">
              {/* La frase sobre una foto de la liga: la recepción de Bloque en la final presencial. */}
              <div data-tono="azul" className="placa px-[18px] pb-[20px] pt-[196px] md:grid md:min-h-[330px] md:grid-cols-2 md:items-center md:p-[34px]">
                <span className="placa-recorte">
                  <img
                    src="/assets/liga-bloque.webp"
                    alt="La recepción de Bloque con la copa y el letrero de la final presencial"
                    width={1000}
                    height={682}
                    loading="lazy"
                    decoding="async"
                    className="liga-foto absolute right-0 top-0 h-[215px] w-full object-cover object-[60%_40%] md:h-full md:w-[60%]"
                  />
                </span>
                <div>
                  <p className={MARCADOR_FRASE}>
                    Una liga de <Resalte>League of Legends</Resalte> en <Resalte>Querétaro</Resalte>
                  </p>
                  <p className="mt-[16px] flex items-center gap-[14px] md:mt-[24px]">
                    <span className="hueco grid size-[48px] shrink-0 place-items-center" aria-hidden="true">
                      <Building2 className="size-[25px] text-lqc-accent" />
                    </span>
                    <span>
                      <span className={`block ${MARCADOR_ROTULO}`}>Organizada por</span>{' '}
                      <span className="mt-[2px] block font-heading text-[19px] font-extrabold leading-[1.2] text-white md:text-[22px]">
                        Revolution505
                      </span>
                    </span>
                  </p>
                  <div data-tono="azul" className={`placa placa-solida mt-[18px] md:mt-[24px] md:max-w-[340px] ${MARCADOR_LEVANTA}`}>
                    <a
                      href={TWITCH_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Síguelo en Twitch, en el canal ${TWITCH_CANAL} (abre en pestaña nueva)`}
                      className={MARCADOR_ENLACE_PLACA}
                    >
                      <Twitch className="size-[22px] shrink-0" aria-hidden="true" />
                      <span>Síguelo en Twitch</span>
                      <span className="rounded-[6px] bg-[#001433] px-[9px] py-[5px] font-sans text-[14px] text-lqc-accent">{TWITCH_CANAL}</span>
                    </a>
                  </div>
                </div>
              </div>

              {/* Los pasos de `pasosFormato`, como recorrido: una placa por paso y una línea que la
                  une con la siguiente, apiladas en teléfono y en tres columnas desde md. El número
                  gigante es decorativo; el orden lo dice el <ol>. */}
              <div>
                <h3 className={MARCADOR_SUBTITULO}>Cómo se juega</h3>
                <ol className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-[20px] md:mt-6 md:grid-cols-3 md:gap-9">
                  {pasosFormato.map(({ titulo, detalle, icono: Icono, tono }, i) => (
                    <li
                      key={titulo}
                      data-tono={tono}
                      className="placa flex items-center gap-[16px] p-[18px] md:flex-col md:items-start md:gap-[18px] md:p-[24px]"
                    >
                      {i < pasosFormato.length - 1 && (
                        <span
                          aria-hidden="true"
                          className={`absolute left-[44px] top-full -z-3 h-[20px] w-[5px] bg-gradient-to-b md:left-full md:top-1/2 md:h-[5px] md:w-9 md:bg-gradient-to-r ${COLOR_PASO[tono].linea}`}
                        />
                      )}
                      <span className="placa-recorte" aria-hidden="true">
                        <span
                          className={`absolute -bottom-[14px] right-[12px] select-none font-heading text-[104px] font-black leading-none opacity-[0.16] md:-bottom-[18px] md:text-[150px] ${TONOS[tono].texto}`}
                        >
                          {i + 1}
                        </span>
                      </span>
                      <span className={`grid size-[56px] shrink-0 place-items-center rounded-full shadow-[0_5px_0_#001026,0_12px_12px_rgba(0,0,0,0.5)] md:size-[68px] ${COLOR_PASO[tono].circulo}`}>
                        <Icono className="size-[27px] [stroke-width:2.6] md:size-[33px]" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <div className="font-heading text-[19px] font-extrabold uppercase leading-[1.15] text-white md:text-[21px]">
                          {titulo}
                        </div>
                        <div className={`mt-[4px] text-[16px] font-semibold leading-[1.4] ${TONOS[tono].suave}`}>{detalle}</div>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            {/* Línea de tiempo: una ficha debajo de otra, cada una en su placa.
                Si se filtra todo, no queda ni el encabezado. */}
            {hayLineaDeTiempo && (
              <div className="mt-9 md:mt-16">
                <h3 className={MARCADOR_SUBTITULO}>Hitos Importantes</h3>

                <ol className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-[18px] md:mt-6">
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
            El tamaño del título NO se puede tocar desde acá: `.titulo-marcador` vive fuera de
            capas y le gana a cualquier `text-*` del <h2> (ver index.css).
            El orden del DOM es título, contenido, título, contenido: en teléfono se apila igual
            que antes y el lector de pantalla lee cada título con lo suyo. La ubicación en lg+
            va con `col-start`/`row-start` explícitos.
            DOS COLUMNAS DESDE lg Y NO DESDE md: entre 768 y 1023 px la palabra «FUNDAMENTALES»
            mide más que media columna y, como no se puede partir, estiraba la grilla y abría
            scroll horizontal en toda la página.
            VALORES EN 2×2 DESDE sm: en una sola columna los cuatro medían mucho más que la misión.
            En la grilla de dos cada valor va con el icono arriba (con el icono al costado al texto
            le quedaría muy poco ancho); en teléfono, una placa debajo de otra. */}
        <section className="py-[30px] md:py-14">
          <div className="container mx-auto px-6 max-w-6xl">
            <div className="grid gap-y-5 lg:grid-cols-2 lg:gap-x-16 lg:gap-y-8">
              <h2 className="titulo-marcador lg:col-start-1 lg:row-start-1 lg:self-end">Nuestra Misión</h2>
              <div className="lg:col-start-1 lg:row-start-2">
                {/* Una sola oración en un solo <p>: la primera parte en grande y el resto, en sus dos ideas. */}
                <div data-tono="cian" className="placa p-[18px] md:p-[28px]">
                  <IconoFondo icono={Target} />
                  <p>
                    <span className={`block ${MARCADOR_FRASE}`}>
                      Crear y mantener el ecosistema competitivo de esports <Resalte>más sólido en Querétaro</Resalte>,
                    </span>{' '}
                    {[
                      {
                        icono: Trophy,
                        tono: 'cian' as const,
                        texto: (
                          <>
                            proporcionando a jugadores de todos los niveles una{' '}
                            <strong className="font-extrabold text-lqc-accent">plataforma profesional</strong> para demostrar su
                            talento,
                          </>
                        )
                      },
                      {
                        icono: Users,
                        tono: 'verde' as const,
                        texto: (
                          <>
                            mientras construimos una <strong className="font-extrabold text-green-400">comunidad unida</strong>{' '}
                            alrededor de la pasión por League of Legends.
                          </>
                        )
                      }
                    ].map(({ icono: Icono, tono, texto }) => (
                      <span key={tono} className={`hueco mt-[14px] flex items-center gap-[14px] border-l-4 p-[14px] md:mt-[18px] md:gap-[18px] md:p-[18px] ${TONOS[tono].borde}`}>
                        <Icono className={`size-[28px] shrink-0 md:size-[32px] ${TONOS[tono].texto}`} aria-hidden="true" />
                        <span className="text-[16px] font-medium leading-[1.5] text-white md:text-[17px]">{texto} </span>
                      </span>
                    ))}
                  </p>
                </div>

                <div className="mt-[18px] grid grid-cols-[minmax(0,1fr)] gap-[16px] sm:grid-cols-2 md:mt-6 md:gap-5">
                  {[
                    { icono: MapPin, rotulo: 'Ubicación', texto: 'Querétaro, México', tono: 'cian' as const },
                    { icono: Globe, rotulo: 'Alcance', texto: 'Comunidad regional y transmisiones en vivo', tono: 'verde' as const }
                  ].map(({ icono: Icono, rotulo, texto, tono }) => (
                    <div key={rotulo} data-tono={tono} className="placa flex items-center gap-[16px] p-[16px] md:gap-[20px] md:p-[20px]">
                      <span className="hueco grid size-[52px] shrink-0 place-items-center" aria-hidden="true">
                        <Icono className={`size-[27px] ${TONOS[tono].texto}`} />
                      </span>
                      <div>
                        <div className={MARCADOR_ROTULO}>{rotulo}</div>
                        <div className="mt-[3px] text-[16px] font-bold leading-[1.35] text-white md:text-[18px]">{texto}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <h2 className="titulo-marcador mt-10 lg:col-start-2 lg:row-start-1 lg:mt-0 lg:self-end">
                Valores Fundamentales
              </h2>
              <div className="lg:col-start-2 lg:row-start-2">
                <div className="grid grid-cols-[minmax(0,1fr)] gap-[16px] sm:grid-cols-2 sm:gap-5 lg:h-full lg:grid-rows-2">
                  {values.map((value) => (
                    <div
                      key={value.title}
                      data-tono={value.tono}
                      className={`placa flex items-center gap-[16px] p-[18px] sm:flex-col sm:items-start lg:justify-center md:p-[22px] ${MARCADOR_LEVANTA}`}
                    >
                      <IconoFondo icono={value.icon} tono={value.tono} />
                      <IconoHexagonal icono={value.icon} tono={value.tono} relieve />
                      <div className="min-w-0">
                        <h3 className={MARCADOR_FILA_TITULO}>{value.title}</h3>
                        <p className={MARCADOR_FILA_TEXTO}>
                          <TextoConClaves
                            texto={value.description}
                            claves={value.claves}
                            clase={`font-bold ${TONOS[value.tono].texto}`}
                          />
                        </p>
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
            fondo es una placa verde: es la invitación a entrar. */}
        <section className="py-20">
          <div className="container mx-auto px-6 max-w-4xl text-center">
            <div data-tono="verde" className="placa px-[20px] py-[40px] md:p-14">
              <div className="placa-recorte">
                <DecoradoPoster esquinas={false} />
              </div>
              <div className="relative">
                <h2 className="titulo-marcador titulo-centrado mb-6">Forma Parte de la Historia</h2>
                <p className="mx-auto mb-10 max-w-2xl text-balance">
                  <span className="block font-heading text-[17px] font-extrabold leading-[1.4] text-white md:text-[24px]">
                    Ya sea como jugador, espectador o patrocinador, hay <Resalte tono="verde">un lugar para ti</Resalte> en la comunidad del LQC.
                  </span>{' '}
                  <span className={`mt-[12px] block ${MARCADOR_TEXTO}`}>
                    Entérate del siguiente split en nuestro Discord.
                  </span>
                </p>

                <div className="mx-auto grid max-w-xl gap-[16px] sm:grid-cols-2 sm:gap-6">
                  {/* Antes eran dos <button> sin destino: no hacían nada al hacer clic, y el
                      primero salía pintado como primario por el gradiente que index.css le pone
                      a todo <button>. Ahora son enlaces,
                      cada uno dentro de su placa; Discord va en verde, como en Contacto. */}
                  <span data-tono="azul" className={`placa placa-chica ${MARCADOR_LEVANTA}`}>
                    <Link to="/torneos" className={MARCADOR_ENLACE_PLACA}>
                      Ver el último split
                    </Link>
                  </span>
                  <span data-tono="verde" className={`placa placa-solida ${MARCADOR_LEVANTA}`}>
                  <a
                    href={DISCORD_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Unirse a Discord (abre en pestaña nueva)"
                    className={MARCADOR_ENLACE_PLACA}
                  >
                    Unirse a Discord
                  </a>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        
      </div>
    </div>
  )
}