import { useEffect, useState } from 'react'
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  ImageOff,
  LayoutGrid,
  Video as VideoIcon,
  X
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { obtenerSupabase } from '../lib/supabase'
import HeroPagina, { Resalte } from '../components/HeroPagina'
import { IconoHexagonal } from '../components/Marcador'
import { MARCADOR_FRASE, MARCADOR_PANEL, MARCADOR_TEXTO } from '../components/clasesMarcador'

/* ------------------------------------------------------------------ */
/*  Datos                                                              */
/* ------------------------------------------------------------------ */

/* La galería dejó de ser un array escrito a mano y ahora sale de `public.galeria_media`.
   Lo que había antes: dos videos literales y VEINTE fotos generadas con dos `Array.from`
   que asumían cuántos archivos hay en `public/galeria/` —`length: 14` y `length: 6`—.
   Publicar una foto era subir el archivo al repo Y editar ese número; si alguien hacía
   solo una de las dos cosas, la foto no aparecía o quedaba un hueco roto.

   Los archivos viejos SIGUEN en `public/galeria/` a propósito: migrarlos al bucket es un
   paso posterior. Mientras tanto esta página ya no los lee, así que hasta que la tabla
   tenga filas la galería se ve vacía. Eso es lo esperado, no un fallo.

   Tres datos se fueron y no vuelven sin una columna que los respalde:
   - `views`: era `Math.floor(Math.random() * 15 + 5)`. Se pintaba como «12.4K vistas» en
     la grilla y en el modal, o sea que el sitio publicaba una métrica inventada que
     además cambiaba en cada render.
   - `duration`: solo lo llevaban los dos videos literales, escrito a mano.
   - `tags`: se declaraba en el tipo y se poblaba en los tres bloques, pero NO se
     renderizaba en ningún lado. Era peso muerto.
   `poster` tampoco vuelve: ya estaba desactivado porque `/galeria/posters/` no existe. */
const TABLA = 'galeria_media'
const BUCKET = 'galeria'

/* Nombre e icono de cada filtro. Un tipo que no esté acá se muestra con el valor de la base. */
const ETIQUETAS_FILTRO: Record<string, { texto: string; icono: LucideIcon } | undefined> = {
  todos: { texto: 'Todos', icono: LayoutGrid },
  foto: { texto: 'Fotos', icono: ImageIcon },
  video: { texto: 'Videos', icono: VideoIcon }
}

/* Fila tal como llega de PostgREST. `titulo`, `ancho` y `alto` son nullables en el
   esquema, así que el tipo lo dice y el render lo contempla. */
type FilaGaleria = {
  id: string
  storage_path: string
  titulo: string | null
  tipo: string
  es_vertical: boolean
  ancho: number | null
  alto: number | null
}

/* Lo que consume el render. Es la fila más las URLs públicas ya resueltas: `getPublicUrl` se
   llama al cargar y no en cada render, que con la grilla completa serían decenas de
   llamadas por repintado.
   - `url`: el archivo original del bucket. Es la red de seguridad (ver `FotoGaleria`).
   - `miniatura` / `miniaturas`: la grilla, por el transformador de Storage. `miniatura` es
     el `src` y `miniaturas` el `srcSet` con los anchos de `ANCHOS_MINIATURA`.
   - `grande`: lo que abre el modal. */
type UrlsMedia = { url: string; miniatura: string; miniaturas: string; grande: string }
type MediaItem = FilaGaleria & UrlsMedia

/* ------------------------------------------------------------------ */
/*  Imágenes optimizadas                                               */
/* ------------------------------------------------------------------ */

/* Las fotos del bucket pesan ~140 KB y miden 960×1280 o 1280×960, pero en la grilla se
   pintan a ~290 px de ancho. Storage las redimensiona al vuelo con
   `/storage/v1/render/image/…?width=…&quality=…` (imgproxy en el servidor de Supabase, con
   Cloudflare delante que las cachea), así que la grilla pide miniaturas y el navegador
   elige el ancho con `srcSet` + `sizes`.

   Medido el 2026-12-14 con una foto de 152 KB: 320 → 13 KB, 480 → 24 KB, 720 → 42 KB, y
   1600 → 99 KB a calidad 70. imgproxy NO agranda: pedir 1600 de un original de 1280 da
   la misma imagen que pedir 1280, solo recomprimida. Así que `ANCHO_GRANDE` en la práctica
   es «el original entero, recomprimido», y si algún día se suben fotos más grandes, las
   recorta a 1600.

   Tres anchos y no más: cada ancho distinto es una petición distinta al transformador por
   foto (62 fotos × 3 anchos + 62 del modal = 248 URLs posibles), y Cloudflare cachea cada
   una por separado. Más anchos = más trabajo en frío para imgproxy. */
const ANCHOS_MINIATURA = [320, 480, 720] as const
const CALIDAD_MINIATURA = 70
const ANCHO_GRANDE = 1600
const CALIDAD_GRANDE = 75

/* Ancho real de cada tarjeta según la grilla `columns-1 sm:columns-2 lg:columns-3
   xl:columns-4` dentro de `container max-w-7xl px-6`, medido en Chrome el 2026-12-14:
   ≥1280 px fijo en 290; de 1024 a 1279, tres columnas de (100vw − 96)/3; de 640 a 1023,
   dos de ~(100vw − 64)/2; debajo de 640, una de 100vw − 42.
   Si cambian las columnas, el padding o el `gap` de la grilla, hay que volver a medir esto:
   un `sizes` más chico que la realidad baja miniaturas borrosas, uno más grande baja de
   más. Las media queries van en rem porque así están los breakpoints de Tailwind 4. */
const SIZES_GRILLA = [
  '(min-width: 80rem) 290px',
  '(min-width: 64rem) calc((100vw - 96px) / 3)',
  '(min-width: 40rem) calc((100vw - 64px) / 2)',
  'calc(100vw - 42px)'
].join(', ')

/* Cuántas fotos de la primera pantalla van con prioridad (`eager` + `fetchPriority`). El
   resto queda `lazy`. Ver `idsPrioritarios`. */
const FOTOS_PRIORITARIAS = 6

type Estado = 'cargando' | 'listo' | 'error'

/* Proporción del hueco de cada ítem, en formato de `aspect-ratio`.

   Va como estilo en línea y no como clase de Tailwind porque el valor sale de los datos:
   Tailwind compila leyendo el código como texto, así que una clase armada en tiempo de
   ejecución nunca se genera.

   Para qué sirve: reservar el alto ANTES de que la imagen cargue. Sin esto la grilla
   masonry se rearma a medida que van llegando las imágenes y el contenido salta bajo el
   cursor. Con `ancho`/`alto` reales el hueco es exacto.

   Si la fila no los trae —son nullables— se cae a la proporción típica de cada
   orientación. Es una aproximación: la imagen puede no calzar exacta, pero `object-cover`
   la recorta y el hueco no cambia de tamaño, que es lo que se busca. */
function proporcion(item: FilaGaleria): string {
  if (item.ancho && item.alto && item.ancho > 0 && item.alto > 0) {
    return `${item.ancho} / ${item.alto}`
  }
  return item.es_vertical ? '9 / 16' : '16 / 9'
}

/* Lectura defensiva, mismo criterio que `leerSugerencias` en Registro.tsx: la fila se
   acepta solo si tiene la forma exacta y se descarta si no.
   Lo que de verdad importa acá es `storage_path`: una fila sin él produciría una URL
   pública inválida y un hueco roto en la grilla. Vale más no pintarla. */
function normalizarItems(cuerpo: unknown, resolverUrls: (path: string) => UrlsMedia): MediaItem[] {
  if (!Array.isArray(cuerpo)) return []

  const items: MediaItem[] = []
  for (const fila of cuerpo) {
    if (typeof fila !== 'object' || fila === null) continue

    const { id, storage_path, titulo, tipo, es_vertical, ancho, alto } = fila as {
      id?: unknown
      storage_path?: unknown
      titulo?: unknown
      tipo?: unknown
      es_vertical?: unknown
      ancho?: unknown
      alto?: unknown
    }

    if (typeof id !== 'string' || !id) continue
    if (typeof storage_path !== 'string' || !storage_path) continue
    if (typeof tipo !== 'string' || !tipo) continue

    items.push({
      id,
      storage_path,
      titulo: typeof titulo === 'string' && titulo ? titulo : null,
      tipo,
      /* Cualquier cosa que no sea exactamente `true` cuenta como horizontal: es la
         orientación de la mayoría y la que menos molesta si el dato viniera raro. */
      es_vertical: es_vertical === true,
      ancho: typeof ancho === 'number' && Number.isFinite(ancho) ? ancho : null,
      alto: typeof alto === 'number' && Number.isFinite(alto) ? alto : null,
      ...resolverUrls(storage_path)
    })
  }
  return items
}

/* Cuántas columnas pinta HOY la grilla. Mismos cortes que `sm:` / `lg:` / `xl:`.
   Se lee una sola vez al montar: solo decide qué fotos cargan con prioridad la primera
   vez, así que no vale la pena seguir el resize. */
function columnasGrilla(): number {
  if (typeof window === 'undefined' || !window.matchMedia) return 1
  if (window.matchMedia('(min-width: 80rem)').matches) return 4
  if (window.matchMedia('(min-width: 64rem)').matches) return 3
  if (window.matchMedia('(min-width: 40rem)').matches) return 2
  return 1
}

/* Qué fotos se ven primero. NO son las primeras N del array: la grilla es de COLUMNAS
   CSS, que llenan de arriba abajo la primera columna y recién después pasan a la segunda.
   Con cuatro columnas, las fotos 0 a ~15 son la columna de la izquierda entera; la fila
   de arriba es la 0, la ~16, la ~31 y la ~47.

   Así que se simula el reparto como lo hace el navegador: como todas las tarjetas tienen
   el mismo ancho, el alto de cada una es proporcional a alto/ancho; las columnas miden lo
   MÍNIMO que deja meter todo en N columnas, y cada una se llena en orden hasta que la
   foto siguiente no entra entera (`break-inside-avoid`). Ese alto mínimo se busca por
   bisección. Después se ordenan las fotos por su altura dentro de la columna.
   Es una aproximación —el ancho real de la columna cambia el peso del hueco—, pero en
   Chrome eligió las mismas 6 que se ven arriba a 1440, 1024, 768 y 375 px. */
function idsPrioritarios(items: FilaGaleria[], columnas: number, cuantas: number): Set<string> {
  /* Los videos ocupan alto en las columnas, así que entran en la simulación, pero no en
     el resultado: un `<video>` no tiene `fetchPriority` y ya va con `preload="metadata"`. */
  if (items.length === 0) return new Set()

  /* El hueco vertical (`space-y-6`, 24 px) en unidades de ancho de tarjeta (~290 px). En
     el corte de columna el navegador lo trunca, así que la primera de cada columna no lo
     lleva. */
  const HUECO = 24 / 290
  const altos = items.map((item) => {
    const [ancho, alto] = proporcion(item).split('/').map(Number)
    return alto / ancho
  })

  /* Reparte con columnas de alto `limite`; devuelve dónde arranca cada foto. */
  const repartir = (limite: number) => {
    let columna = 0
    let arriba = 0
    return altos.map((alto, i) => {
      const inicio = arriba === 0 ? 0 : arriba + HUECO
      if (arriba > 0 && inicio + alto > limite) {
        columna++
        arriba = alto
        return { id: items[i].id, arriba: 0, columna }
      }
      arriba = inicio + alto
      return { id: items[i].id, arriba: inicio, columna }
    })
  }

  const total = altos.reduce((suma, a) => suma + a + HUECO, 0)
  let bajo = Math.max(...altos)
  let alto = total
  for (let paso = 0; paso < 40; paso++) {
    const medio = (bajo + alto) / 2
    const ultima = repartir(medio).at(-1)
    if (ultima && ultima.columna < columnas) alto = medio
    else bajo = medio
  }

  const posiciones = repartir(alto)
  posiciones.sort((a, b) => a.arriba - b.arriba || a.columna - b.columna)
  const videos = new Set(items.filter((i) => i.tipo === 'video').map((i) => i.id))
  return new Set(
    posiciones
      .filter((p) => !videos.has(p.id))
      .slice(0, cuantas)
      .map((p) => p.id)
  )
}

/* Una foto con red de seguridad.

   El transformador de Storage es imgproxy en un servidor casero: no puede ser un punto
   único de fallo. Si la versión optimizada no carga, se pide UNA vez el archivo original
   (sin `srcSet`, para que el navegador no vuelva a elegir una miniatura). Si el original
   tampoco carga, la foto se desmonta y queda el hueco con su fondo, en vez del icono de
   imagen rota.

   No hay bucle posible: la fase solo avanza (`optimizada` → `original` → `rota`) y en
   `rota` no hay `<img>` que pueda volver a disparar `onError`. Eso ya fue un bug en el
   muro de patrocinadores de Home.tsx; no lo "simplifiques" con un `onError` que reasigne
   el `src` directo en el DOM.

   Lo que NO cubre: si imgproxy se cuelga sin responder, el navegador espera su propio
   timeout antes de disparar `onError`. Un 5xx o un corte de conexión sí caen rápido.

   El padre tiene que ser `relative`: el esqueleto es `absolute inset-0`.

   Mientras carga se ve un esqueleto que late (`animate-pulse`); al cargar, la foto entra
   con un fundido. Las dos animaciones las apaga la manta de `prefers-reduced-motion` de
   index.css. */
type Fase = 'optimizada' | 'original' | 'rota'

function FotoGaleria({
  src,
  srcSet,
  sizes,
  original,
  alt,
  ancho,
  alto,
  prioritaria = false,
  className = ''
}: {
  src: string
  srcSet?: string
  sizes?: string
  original: string
  alt: string
  ancho?: number | null
  alto?: number | null
  prioritaria?: boolean
  className?: string
}) {
  const [fase, setFase] = useState<Fase>('optimizada')
  const [cargada, setCargada] = useState(false)

  if (fase === 'rota') return null

  const optimizada = fase === 'optimizada'

  return (
    <>
      {!cargada && (
        <div aria-hidden="true" className="absolute inset-0 animate-pulse bg-lqc-500/15" />
      )}
      <img
        /* Al crear el `<img>`, React 19 asigna `srcSet` y `src` al final, después de
           `sizes` y `loading`, sin importar el orden del JSX: el navegador nunca baja el
           `src` antes de ver el `srcSet`. Al pasar a `original` sí sigue este orden: quita
           `srcset` y `sizes` antes de cambiar el `src`. */
        srcSet={optimizada ? srcSet : undefined}
        sizes={optimizada ? sizes : undefined}
        src={optimizada ? src : original}
        alt={alt}
        width={ancho ?? undefined}
        height={alto ?? undefined}
        loading={prioritaria ? 'eager' : 'lazy'}
        fetchPriority={prioritaria ? 'high' : undefined}
        decoding={prioritaria ? undefined : 'async'}
        className={`relative transition-opacity duration-500 ${cargada ? 'opacity-100' : 'opacity-0'} ${className}`}
        onLoad={() => setCargada(true)}
        onError={() => {
          setCargada(false)
          setFase(optimizada && original !== src ? 'original' : 'rota')
        }}
      />
    </>
  )
}

/* ------------------------------------------------------------------ */
/*  Estados de carga                                                   */
/* ------------------------------------------------------------------ */

/* Esquinas cortadas de las fotos, arriba a la izquierda y abajo a la derecha. */
const ESQUINAS =
  '[clip-path:polygon(18px_0,100%_0,100%_calc(100%_-_18px),calc(100%_-_18px)_100%,0_100%,0_18px)]'

/* Esqueleto con la misma grilla masonry que el contenido real, para que al llegar los
   datos no salte de una disposición a otra. Molde tomado de `Esqueleto()` en
   ListaInscripciones.tsx: `role="status"`, el texto para lector de pantalla en `sr-only`
   y el resto con `aria-hidden` porque son cajas sin significado. */
function EsqueletoGaleria() {
  return (
    <div role="status">
      <span className="sr-only">Cargando la galería…</span>
      <div
        className="columns-1 gap-6 space-y-6 sm:columns-2 lg:columns-3 xl:columns-4"
        aria-hidden="true"
      >
        {['16 / 9', '9 / 16', '16 / 9', '9 / 16', '16 / 9', '16 / 9', '9 / 16', '16 / 9'].map(
          (ratio, i) => (
            <div
              key={i}
              style={{ aspectRatio: ratio }}
              className={`animate-pulse break-inside-avoid bg-lqc-500/15 ${ESQUINAS}`}
            />
          )
        )}
      </div>
    </div>
  )
}

/* Error genérico, familia `rose` y `role="alert"`. Nunca se expone el error real de
   Supabase: el estado es un enum y no guarda el objeto. Mismo molde que `ErrorCarga()`. */
function ErrorGaleria() {
  return (
    <div
      role="alert"
      className="mx-auto flex max-w-2xl items-start gap-3 border-l-4 border-rose-400 bg-rose-950/60 p-5"
    >
      <AlertCircle className="mt-0.5 h-6 w-6 shrink-0 text-rose-300" />
      <div>
        <p className="font-heading text-[18px] font-extrabold leading-[1.3] text-white md:text-[22px]">
          No pudimos cargar la galería.
        </p>
        <p className="mt-[6px] text-[15px] text-rose-100 md:text-[16px]">
          Recarga la página e inténtalo de nuevo en unos minutos.
        </p>
      </div>
    </div>
  )
}

/* Vacío: no es un error, es un mensaje amable. Es el estado que se ve HOY, con la tabla
   recién creada y todavía sin filas. Mismo molde que `VacioEquipos()`. */
function VacioGaleria() {
  return (
    <div data-tono="cian" className="placa mx-auto flex max-w-2xl flex-col items-center px-[20px] py-[34px] text-center md:p-12">
      <IconoHexagonal icono={ImageOff} relieve />
      <p className={`mt-[16px] ${MARCADOR_FRASE}`}>
        Todavía no hay nada publicado en la galería.
      </p>
      <p className={`mt-[10px] max-w-md ${MARCADOR_TEXTO}`}>
        En cuanto subamos las fotos y los videos de la temporada, aparecerán aquí.
      </p>
    </div>
  )
}

/* Flechas de navegación del modal. Misma receta que los filtros y que el botón de cerrar:
   `bg-none` para que `bg-black/70` no quede debajo del gradiente que index.css:159 le pone
   a TODO <button>, y `hover:[transform:none]` para matar el salto de -2px de index.css:167
   —en una flecha pegada al borde ese brinco se lee como un glitch—.
   El azul sólido y el hover van bajo `enabled:` para que la flecha del extremo, ya atenuada, no
   reaccione. */
const BTN_FLECHA = `
  pointer-events-auto rounded-none border-2 !p-[10px] md:!p-[14px] transition-colors duration-200
  bg-none bg-black/70 border-lqc-500 text-white hover:[transform:none] hover:shadow-none
  enabled:hover:bg-lqc-500 enabled:hover:border-lqc-accent
  disabled:opacity-25 disabled:cursor-default
`

/* ------------------------------------------------------------------ */
/*  Componente                                                         */
/* ------------------------------------------------------------------ */

export default function Galeria() {
  /* Sin cliente (build sin credenciales o URL inválida) el estado arranca en 'error' desde
     el inicializador, en vez de con un setState síncrono dentro del efecto.
     `obtenerSupabase()` es idempotente y nunca lanza: memoiza el cliente. */
  const [estado, setEstado] = useState<Estado>(() => (obtenerSupabase() ? 'cargando' : 'error'))
  const [items, setItems] = useState<MediaItem[]>([])
  const [filtro, setFiltro] = useState('todos')
  /* El id ahora es un uuid, así que el seleccionado es `string | null` y no `number | null`. */
  const [seleccionado, setSeleccionado] = useState<string | null>(null)
  const [columnas] = useState(columnasGrilla)

  useEffect(() => {
    let montado = true

    const supabase = obtenerSupabase()
    if (!supabase) return

    void (async () => {
      try {
        const { data, error } = await supabase
          .from(TABLA)
          .select('*')
          .order('orden', { ascending: true })
          .order('creado_en', { ascending: false })

        if (!montado) return
        /* No se guarda `error` en estado ni se loguea: solo se marca el enum. */
        if (error || !data) {
          setEstado('error')
          return
        }

        /* `getPublicUrl` es SÍNCRONO —no pega a la red, arma la URL con la del proyecto—
           así que se puede resolver acá mismo, al normalizar, y no en el render.
           El bucket es público: la URL sirve directo en un `src`, sin firmar nada. Con
           `transform` apunta a `/render/image/public/…` en vez de a `/object/public/…`.
           El orden de los parámetros lo fija la librería, así que la URL de cada ancho
           sale idéntica para todos los visitantes y Cloudflare la sirve de su caché. */
        const almacen = supabase.storage.from(BUCKET)
        const transformada = (path: string, width: number, quality: number) =>
          almacen.getPublicUrl(path, { transform: { width, quality } }).data.publicUrl

        setItems(
          normalizarItems(data, (path) => ({
            url: almacen.getPublicUrl(path).data.publicUrl,
            miniatura: transformada(path, 480, CALIDAD_MINIATURA),
            miniaturas: ANCHOS_MINIATURA.map(
              (ancho) => `${transformada(path, ancho, CALIDAD_MINIATURA)} ${ancho}w`
            ).join(', '),
            grande: transformada(path, ANCHO_GRANDE, CALIDAD_GRANDE)
          }))
        )
        setEstado('listo')
      } catch {
        if (montado) setEstado('error')
      }
    })()

    return () => {
      montado = false
    }
  }, [])

  /* Los filtros salen de los DATOS, no de una lista fija. Antes estaban cableados a 'foto'
     y 'video' porque el array tenía los dos a mano; con la tabla, mientras solo haya fotos
     el filtro sería una barra de tres botones donde dos no hacen nada y el tercero no
     filtra nada. Así aparece sola el día que se suba el primer video, y no antes. */
  const tipos = Array.from(new Set(items.map((i) => i.tipo))).sort()
  const hayVariosTipos = tipos.length > 1

  /* El filtro se ignora si no hay barra: así un valor viejo no puede dejar la grilla vacía
     sin ningún control a la vista que explique por qué. */
  const visibles =
    hayVariosTipos && filtro !== 'todos' ? items.filter((i) => i.tipo === filtro) : items

  const prioritarias = idsPrioritarios(
    visibles,
    columnas,
    FOTOS_PRIORITARIAS
  )

  /* Se busca UNA vez, no cinco como hacía el modal antes (un `find` por cada campo que
     pintaba). Si el id ya no está en la lista, `?? null` cierra el modal solo. */
  const itemAbierto = seleccionado === null ? null : (items.find((i) => i.id === seleccionado) ?? null)

  /* La navegación del modal se mueve por `visibles`, NO por `items`: si el usuario está
     viendo un subconjunto filtrado, siguiente/anterior tienen que quedarse dentro de ese
     subconjunto. Por eso el índice se busca en la lista filtrada.
     Con el modal cerrado —o si el abierto quedara fuera del filtro— da -1 y las dos
     flechas quedan inertes. */
  const indiceActual = seleccionado === null ? -1 : visibles.findIndex((i) => i.id === seleccionado)
  const hayAnterior = indiceActual > 0
  const haySiguiente = indiceActual >= 0 && indiceActual < visibles.length - 1

  /* Un índice fuera de rango devuelve `undefined` y no hace nada. De ahí sale gratis el
     requisito de no envolver: en la última foto, `visibles[length]` no existe y no se
     salta a la primera. */
  const irAlIndice = (indice: number) => {
    const destino = visibles[indice]
    if (destino) setSeleccionado(destino.id)
  }

  /* Teclado: ← anterior, → siguiente, Escape cierra.
     Con el modal cerrado el efecto sale antes de registrar nada, así que la galería en
     reposo no tiene ningún listener puesto; el cleanup lo quita tanto al cerrar como al
     desmontar.
     La navegación va en línea y no llamando a `irAlIndice` para que las dependencias del
     efecto sean exactamente lo que el handler lee. `visibles` es un array nuevo en cada
     render, así que el listener se vuelve a registrar en cada repintado: es barato
     (add/removeEventListener) y garantiza que el handler nunca navegue sobre una lista
     vieja. */
  useEffect(() => {
    if (seleccionado === null) return

    const alTeclear = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') {
        setSeleccionado(null)
        return
      }

      const paso = evento.key === 'ArrowLeft' ? -1 : evento.key === 'ArrowRight' ? 1 : 0
      if (paso === 0) return

      const destino = visibles[indiceActual + paso]
      if (destino) setSeleccionado(destino.id)
    }

    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [seleccionado, visibles, indiceActual])

  return (
    <div className="min-h-screen text-white">
      <div className="relative z-10">
        <HeroPagina
          kicker="League Querétaro Championship"
          titulo="Galería"
          entrada={
            <>
              <Resalte>Momentos legendarios</Resalte>, jugadas inolvidables y celebraciones
            </>
          }
          descripcion="que definieron nuestras temporadas."
        />

        {/* Filtros. Solo se montan si hay más de un tipo que filtrar — ver el comentario de
            `hayVariosTipos`. Con la tabla vacía o con solo fotos, esta banda no existe. */}
        {estado === 'listo' && hayVariosTipos && (
          <section className="pt-[20px]">
            <div className="container mx-auto px-6 max-w-2xl">
              <div className="canto-panel grid auto-cols-fr grid-flow-col">
                {['todos', ...tipos].map((id) => {
                  const cantidad = id === 'todos' ? items.length : items.filter((i) => i.tipo === id).length
                  const { texto, icono: Icono } = ETIQUETAS_FILTRO[id] ?? { texto: id, icono: ImageIcon }
                  const activo = filtro === id
                  return (
                    <button
                      key={id}
                      onClick={() => setFiltro(id)}
                      aria-pressed={activo}
                      /* `bg-none` y los dos `hover:` neutralizan lo que index.css le pone a
                         TODO <button>: el gradiente azul de fondo (index.css:152-164) y, en
                         hover, el salto de -2px con halo azul (index.css:166-169).
                         Sin `bg-none` esto se veía mal de una forma concreta: `background` es
                         la abreviada, así que setea `background-image`, mientras que
                         `bg-lqc-500` solo setea `background-color` y
                         quedaba DETRÁS de un gradiente opaco. O sea que los dos estados se
                         pintaban idénticos y el activo no se distinguía del inactivo.
                         Misma receta que BTN_TEMPORADA en Torneos.tsx. */
                      className={`
                        flex flex-col-reverse items-center gap-[8px] rounded-none border-0 !px-[4px] !pt-[16px] !pb-[12px]
                        tracking-normal transition-colors duration-200 bg-none hover:[transform:none] hover:shadow-none
                        ${MARCADOR_PANEL}
                        focus-visible:!outline-offset-[-6px]
                        ${activo
                          ? 'bg-lqc-500 border-b-lqc-accent'
                          : 'bg-[#04204a] border-b-lqc-500 hover:bg-lqc-700'
                        }
                      `}
                    >
                      <span className="flex items-center gap-[6px] font-mono text-[12px] font-bold uppercase leading-none tracking-[0.06em] min-[360px]:text-[13px] text-white md:text-[15px]">
                        <Icono className="hidden size-[15px] shrink-0 min-[360px]:block" aria-hidden="true" />
                        {texto}
                      </span>
                      <span className={`font-heading text-[38px] font-black leading-none md:text-[52px] ${activo ? 'text-white' : 'text-lqc-accent'}`}>
                        {cantidad}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </section>
        )}

        {/* El lugar del total mientras carga, sin pintarse: al llegar las fotos no empuja la grilla. */}
        {estado === 'cargando' && (
          <div className="invisible flex justify-center px-6 pt-[18px] md:pt-4" aria-hidden="true">
            <p className="placa px-[30px] py-[16px] md:px-12 md:py-[20px]">
              <span className="block text-[52px] leading-none md:text-[72px]">0</span>
            </p>
          </div>
        )}

        {/* Con un solo tipo no hay nada que filtrar: queda el total, en el mismo formato. */}
        {estado === 'listo' && !hayVariosTipos && items.length > 0 && (
          <div className="flex justify-center px-6 pt-[18px] md:pt-4">
          <p data-tono="cian" className="placa flex items-center justify-center gap-[16px] px-[30px] py-[16px] md:px-12 md:py-[20px]">
            <span className="font-heading text-[52px] font-black leading-none text-lqc-accent md:text-[72px]">
              {items.length}
            </span>{' '}
            <span className="border-l-4 border-lqc-500 py-[4px] pl-[12px] font-heading text-[20px] font-extrabold uppercase leading-none text-white md:text-[28px]">
              {ETIQUETAS_FILTRO[items[0].tipo]?.texto ?? items[0].tipo}
            </span>
          </p>
          </div>
        )}

        {/* Grilla masonry */}
        <section className="pt-[30px] pb-20 md:pt-12">
          <div className="container mx-auto px-6 max-w-7xl">
            {estado === 'cargando' && <EsqueletoGaleria />}
            {estado === 'error' && <ErrorGaleria />}
            {estado === 'listo' && visibles.length === 0 && <VacioGaleria />}

            {estado === 'listo' && visibles.length > 0 && (
              <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-6 space-y-6">
                {visibles.map(item => (
                  <div
                    key={item.id}
                    className="group break-inside-avoid cursor-pointer"
                    onClick={() => setSeleccionado(item.id)}
                  >
                    {/* Marco de 2 px con canto grueso abajo, como una placa: la capa de afuera asoma
                        por detrás, con el mismo recorte. Sin la sombra de `.placa`: un `filter` por
                        foto, con 62 fotos, cuesta en teléfono. */}
                    <div className={`bg-gradient-to-b from-lqc-accent via-lqc-500 to-[#0044b3] p-[2px] pb-[9px] transition-transform duration-300 pointer-fine:group-hover:-translate-y-[6px] ${ESQUINAS}`}>
                    <div className={`relative overflow-hidden bg-[#04204a] ${ESQUINAS}`}>
                      {/* El hueco reserva su alto con la proporción real de la fila, así la
                          grilla no se rearma a medida que cargan las imágenes. Antes el alto
                          salía de clases fijas y `es_vertical` era `Math.random() > 0.6`, o
                          sea que la disposición cambiaba en CADA render. Ahora es estable. */}
                      <div style={{ aspectRatio: proporcion(item) }} className="relative">
                        {item.tipo === 'video' ? (
                          <video
                            src={item.url}
                            className="w-full h-full object-cover"
                            autoPlay
                            muted
                            loop
                            playsInline
                            preload="metadata"
                            controls={false}
                          />
                        ) : (
                          /* Miniatura con `srcSet`; si el transformador falla, cae UNA vez
                             al original y, si tampoco está, deja el hueco con su fondo. Una
                             fila cuyo `storage_path` ya no esté en el bucket llega igual al
                             render, así que ese último caso existe. Ver `FotoGaleria`. */
                          <FotoGaleria
                            src={item.miniatura}
                            srcSet={item.miniaturas}
                            sizes={SIZES_GRILLA}
                            original={item.url}
                            alt={item.titulo ?? ''}
                            prioritaria={prioritarias.has(item.id)}
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>

                      {/* Overlay. Solo con título: las «vistas» que se mostraban acá salían
                          de Math.random(). Sin título no se monta — una franja negra vacía
                          al pasar el mouse no aporta nada. */}
                      {item.titulo && (
                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-400 flex flex-col justify-end p-6">
                          <h3 className="font-heading text-[18px] font-extrabold tracking-normal text-white truncate">{item.titulo}</h3>
                        </div>
                      )}

                      {/* El badge de tipo solo tiene sentido si hay más de uno: con pura foto,
                          repetir "foto" en cada tarjeta es ruido. */}
                      {hayVariosTipos && (
                        <div className="absolute top-0 right-0 flex items-center gap-[6px] bg-lqc-500 py-[7px] pl-[20px] pr-[14px] font-mono text-[13px] font-bold uppercase leading-none text-white [clip-path:polygon(0_0,100%_0,100%_100%,10px_100%)]">
                          {item.tipo === 'video' ? <VideoIcon className="w-4 h-4" /> : <ImageIcon className="w-4 h-4" />}
                          {item.tipo}
                        </div>
                      )}
                    </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Modal */}
        {/* `pt` = alto del header + 12 px. El modal vive dentro del `relative z-10` de la
            página, así que el header (`z-50`) se pinta encima: sin ese margen, en una foto
            vertical tapaba el botón de cerrar. */}
        {itemAbierto && (
          <div
            /* `data-visor`: con él puesto, la copa del chat se oculta (chat/copa.css). */
            data-visor
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-xl px-4 pb-[12px] pt-[calc(4.5rem+12px)] md:pt-[calc(5rem+12px)]"
            onClick={() => setSeleccionado(null)}
          >
            <div
              className="relative max-w-6xl w-full max-h-full overflow-hidden border-2 border-lqc-500 shadow-lqc-xl"
              onClick={e => e.stopPropagation()}
            >
              {/* Mismo parche que los filtros: sin `bg-none` este botón se pintaba con el
                  gradiente de la capa base en vez de con su `bg-lqc-500`. Los dos `hover:`
                  matan el salto y el halo que index.css le da a todo <button> al pasar el mouse. */}
              <button
                className="absolute top-0 right-0 z-20 !p-[12px] rounded-none border-0 bg-none bg-lqc-500 text-white hover:bg-lqc-600 hover:[transform:none] hover:shadow-none transition-colors focus-visible:!outline-offset-[-5px]"
                onClick={() => setSeleccionado(null)}
                aria-label="Cerrar"
              >
                <X className="w-7 h-7" />
              </button>

              {/* Flechas. Van DENTRO de la caja del modal porque tiene `overflow-hidden`:
                  colgadas por fuera quedarían recortadas. El contenedor es
                  `pointer-events-none` para no tapar la foto ni los controles del video, y
                  cada botón se los devuelve con `pointer-events-auto`.
                  El centrado vertical sale de `items-center`, NO de `-translate-y-1/2`: el
                  `hover:[transform:none]` que hace falta contra index.css borraría ese
                  translate y la flecha se desplomaría al pasar el mouse.
                  Con una sola foto visible no se montan: dos flechas muertas no aportan. */}
              {visibles.length > 1 && (
                <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-between px-4">
                  <button
                    className={BTN_FLECHA}
                    onClick={() => irAlIndice(indiceActual - 1)}
                    disabled={!hayAnterior}
                    aria-label="Foto anterior"
                  >
                    <ChevronLeft className="w-7 h-7" />
                  </button>
                  <button
                    className={BTN_FLECHA}
                    onClick={() => irAlIndice(indiceActual + 1)}
                    disabled={!haySiguiente}
                    aria-label="Foto siguiente"
                  >
                    <ChevronRight className="w-7 h-7" />
                  </button>
                </div>
              )}

              {itemAbierto.tipo === 'video' ? (
                <div style={{ aspectRatio: proporcion(itemAbierto) }} className="bg-black">
                  <video
                    src={itemAbierto.url}
                    controls
                    autoPlay
                    className="w-full h-full object-contain"
                  />
                </div>
              ) : (
                /* La versión grande, no el original de entrada. `key` reinicia la fase de
                   la red de seguridad en cada foto: si una cayó al original, la siguiente
                   vuelve a probar la optimizada.
                   `width`/`height` le dan al `<img>` su proporción ANTES de cargar, así el
                   modal no nace con alto 0 y salta cuando llega la foto: la grilla ya no
                   deja el original en caché, así que esta foto siempre es una descarga. */
                <div className="relative">
                  <FotoGaleria
                    key={itemAbierto.id}
                    src={itemAbierto.grande}
                    original={itemAbierto.url}
                    alt={itemAbierto.titulo ?? ''}
                    ancho={itemAbierto.ancho}
                    alto={itemAbierto.alto}
                    prioritaria
                    className="w-full h-auto max-h-[calc(100dvh-4.5rem-28px)] object-contain md:max-h-[calc(100dvh-5rem-28px)]"
                  />
                </div>
              )}

              {itemAbierto.titulo && (
                <div className="absolute bottom-0 left-0 right-0 p-8 bg-gradient-to-t from-black/90 to-transparent">
                  <h3 className="font-heading text-[22px] font-extrabold tracking-normal text-white md:text-[32px]">{itemAbierto.titulo}</h3>
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
