import { Link } from 'react-router-dom'
import { ChevronRight, UserPlus } from 'lucide-react'
import { useState, useEffect } from 'react'
import Reveal from '../components/Reveal'
import Clasificacion from '../components/Clasificacion'
import { BloqueCampeon, EsqueletoCampeon } from '../components/Campeon'
import Reserva from '../components/Reserva'
import { SE_ESPERA_CUADRO } from '../lib/atak'
import PruebaCarta from '../components/PruebaCarta'
import { useTorneoAtak } from '../hooks/useTorneoAtak'
import { useBracketAtak } from '../hooks/useBracketAtak'
import { campeonDe, clasificadosDePlayoffs } from '../lib/bracket'
import { INSCRIPCIONES_ABIERTAS } from '../lib/inscripciones'
import { TWITCH_CANAL } from '../lib/enlaces'
import { RUTA_COMO_JUGAR } from '../lib/comoJugar'
import { CLASE_CTA_PRIMARIO } from '../components/clasesCta'
import { MARCADOR_LEVANTA } from '../components/clasesMarcador'
import '../components/placa.css'
import CopaGiro from '../components/CopaGiro'
import ToqueCopa from '../components/ToqueCopa'
import SeccionConPausa from '../components/transmision/SeccionConPausa'
import EscenarioTransmision from '../components/transmision/EscenarioTransmision'
/* La marca «//» de los dos lados de «Otoño 2026» en el hero; el porqué del dibujo, allá. */
import { MARCA_HUD, MARCA_HUD_ESPEJO } from '../components/marcaHud'

/* Dominio que la IANA reserva para ejemplos y documentación (RFC 2606). Acá es el relleno
   de los patrocinadores cuyo sitio todavía no se consiguió. Hoy lo lleva 1 de los 9
   (Space Riders); llegó a ser 7 de 10, así que el número se mueve — no lo hardcodees. */
const DOMINIO_PLACEHOLDER = 'example.com'

/* Si una celda navega o no se decide por el VALOR de la url, no por una bandera en el
   array ni editando los datos. Es a propósito: el día que alguien reemplace un
   example.com por el sitio real, esa celda se vuelve enlace sola, sin tocar esta lógica
   ni acordarse de que existe.
   Se compara por HOSTNAME y no por cadena exacta para que no se escape una variante
   —`http://`, una barra final, `www.`, un subdominio—: cualquiera de esas seguiría siendo
   el placeholder y la celda igual llevaría al sitio de la IANA. Y se compara con
   `endsWith('.example.com')` y no con `includes`, para no confundir a un
   `notexample.com` o a un `example.com.mx`, que son dominios distintos y reales.
   El filtro de protocolo es un guardarraíl, no una formalidad. Hoy no hace falta: todas
   las urls del array son https. Pero esta función es una REGLA sobre datos que se van a
   editar —ese es todo su propósito—, y `new URL('javascript:alert(1)')` no lanza y
   devuelve hostname vacío, así que sin el filtro pasaría el control y ese valor terminaría
   como `href` renderizado. Aceptar solo http/https cuesta dos líneas y cierra la puerta
   antes de que alguien pegue lo que le mandaron por WhatsApp.
   Una url vacía, con otro esquema o que el parser no entienda tampoco enlaza: un href
   roto es peor que ninguno, y la celda igual muestra el logo y el nombre. */
function tieneSitioReal(url: string): boolean {
  try {
    const destino = new URL(url)
    if (destino.protocol !== 'https:' && destino.protocol !== 'http:') return false
    const host = destino.hostname.toLowerCase().replace(/^www\./, '')
    if (!host) return false
    return host !== DOMINIO_PLACEHOLDER && !host.endsWith(`.${DOMINIO_PLACEHOLDER}`)
  } catch {
    return false
  }
}

/* Celda del muro de patrocinadores: una placa (placa.css) con el logo en una vitrina oscura y el
   nombre debajo. La que navega y la que no son IDÉNTICAS en reposo; el `group`, que engancha todo el
   hover, va solo en la que navega. El <a> es la celda entera, dentro de la placa y no sobre ella (la
   base usa `a::after`, que acá se apaga con `after:hidden`). El nombre fija su color y su peso porque
   la regla base `a` trae los suyos, que se heredan. Nada de `scale` en el hover: son marcas. */
const CLASE_PLACA_PATROCINADOR = 'placa placa-chica min-w-0 [filter:none]!'
const CLASE_CELDA_PATROCINADOR = 'relative flex h-full flex-col p-[10px] pb-[8px] lg:p-[12px] lg:pb-[10px]'
const CLASE_CELDA_PATROCINADOR_ENLACE =
  `group after:hidden ${CLASE_CELDA_PATROCINADOR} ` +
  'focus-visible:outline-hidden focus-visible:inset-ring-2 focus-visible:inset-ring-white'

/* LOGO DE UNA CELDA, con su esqueleto de carga (desde el 2026-12-06). Los logos son
   estáticos de /public, así que no hay fetch que esperar: lo que se espera es la IMAGEN, y
   con `loading="lazy"` en un teléfono eso se nota al scrollear. Mientras no llega, un bloque
   que late ocupa la caja; al llegar, el logo entra con un fundido.
   Tres estados y no un booleano, por el error: si el logo no carga se van la <img> Y el
   esqueleto —que si no latiría para siempre— y el nombre de abajo queda como única
   identificación. El manejador NO apunta a un archivo de reserva a propósito: un fallback que
   a su vez no cargue vuelve a disparar onError y entra en bucle. Esto ya fue un bug; no lo
   "mejores" apuntándolo a una imagen.
   El `onLoad` no se pierde con una imagen que ya estaba en caché: React engancha `load` y
   `error` en el <img> antes de ponerle el `src`.
   `alt=""` porque el nombre ya está en texto visible justo abajo: repetirlo haría que un
   lector de pantalla lo dijera dos veces. En las celdas que enlazan, además, el nombre
   accesible ya lo fija el aria-label del <a>.
   El logo va SIEMPRE al 100 % una vez cargado, sin atenuar. Tuvo una atenuación al 70 % que
   solo se levantaba en hover, y como solo las celdas con sitio real son `.group`, los logos
   sin sitio se quedaban apagados para siempre. Lo único que hace en hover es subir 4 px, y
   solo en las celdas que enlazan: en reposo todas son idénticas.
   La caja mantiene su alto aunque la <img> se vaya, así la fila no se desalinea.
   TAMAÑO (2026-12-30): los originales de /sponsors traían hasta un 90 % de lienzo vacío y por eso se
   veían diminutos. Los `-recorte.webp` son esos mismos archivos recortados a lo visible, sin tocar
   proporción ni color (167 KB los nueve contra 1,9 MB). `fondo` es para el logo que trae el suyo. */
function LogoPatrocinador({ src, fondo }: { src: string; fondo?: string }) {
  const [estado, setEstado] = useState<'cargando' | 'listo' | 'error'>('cargando')

  return (
    <span
      className="hueco relative flex h-[104px] w-full items-center justify-center overflow-hidden p-[12px] lg:h-[128px] lg:p-[16px]"
      style={fondo ? { backgroundColor: fondo } : undefined}
    >
      {estado === 'cargando' && (
        <span
          className="absolute inset-y-1 left-1/2 w-3/4 max-w-36 -translate-x-1/2 animate-pulse rounded-lg bg-gradient-to-r from-white/[0.05] via-white/[0.1] to-white/[0.05]"
          aria-hidden="true"
        />
      )}
      {estado !== 'error' && (
        <img
          src={src}
          alt=""
          loading="lazy"
          onLoad={() => setEstado('listo')}
          onError={() => setEstado('error')}
          className={`relative h-full w-full object-contain transition-[opacity,translate] duration-500 group-hover:-translate-y-1 ${
            estado === 'listo' ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </span>
  )
}

const sponsors: { id: number; name: string; logo: string; url: string; fondo?: string }[] = [
  /* Las redes sociales van sin parámetros de sesión: el `?hl=es` que Instagram agrega a
     los perfiles es el idioma de QUIEN copió el enlace, no parte de la dirección. */
  { id: 1, name: 'Yuri Japonesa', logo: '/sponsors/yuri-japonesa-recorte.webp', url: 'https://www.instagram.com/yurijaponesa/' },
  { id: 2, name: 'TableTop', logo: '/sponsors/tabletop-recorte.webp', url: 'https://www.facebook.com/tabletop.academy.tcg/' },
  { id: 3, name: 'Los Arcos CQ', logo: '/sponsors/los-arcos-cq-recorte.webp', url: 'https://cqarcos.com/' },
  { id: 4, name: 'Ser Sejuve', logo: '/sponsors/ser-sejuve-recorte.webp', url: 'https://queretaro.gob.mx/web/sejuve' },
  { id: 5, name: 'La Forja', logo: '/sponsors/la-forja-recorte.webp', url: 'https://www.facebook.com/p/La-Forja-100087039951910/' },
  { id: 6, name: 'Querétaro Con Futuro', logo: '/sponsors/queretaro-con-futuro-recorte.webp', url: 'https://www.queretaro.gob.mx/' },
  /* El ÚNICO que sigue en el placeholder: Space Riders todavía no tiene sitio. Su celda se
     renderiza como <div> y no como <a> — ver `tieneSitioReal`. No la borres ni le pongas
     una url de relleno "que se parezca": el placeholder es la señal de que falta el dato. */
  { id: 7, name: 'Space Riders', logo: '/sponsors/space-riders-recorte.webp', url: 'https://example.com' },
  { id: 8, name: 'Revolution 505', logo: '/sponsors/revolution505-recorte.webp', url: 'https://revolution505.com' },
  /* La url va con la ñ y NO en punycode (`xn--lapeadesantiago-1qb.com`). Son la misma
     dirección —el navegador codifica el hostname al navegar— pero esta es la que alguien
     puede leer y verificar de un vistazo. Ojo si algún día se toca: `new URL()` normaliza
     el hostname a punycode al parsear, así que `tieneSitioReal` compara contra la forma
     codificada. Da `true` igual: lo que se compara contra el placeholder es el hostname, y
     `xn--lapeadesantiago-1qb.com` tampoco lo es. */
  { id: 10, name: 'La Peña de Santiago', logo: '/sponsors/la-pena-de-santiago-recorte.webp', fondo: '#000', url: 'https://lapeñadesantiago.com/' },
  /* Va último y con `id: 9`, que era el único hueco de la secuencia —el array salta del 8 al
     10— así que no hace falta estrenar un 11. El id solo es la `key` de React; el orden lo da
     la posición en el array, no el número.
     Su logo sale de `assets/logo-atakkgg.png`, el original grande: el del header mide 79 px de ancho. */
  { id: 9, name: 'ATAK.GG', logo: '/sponsors/atak-recorte.webp', url: 'https://atakgg.revolution505.com/' },
]

/* Estado real del stream: lo responde la Edge Function `twitch-status`, que consulta la API
   de Twitch del lado del servidor y devuelve `{ online: boolean }`. Tiene que ser server-side
   porque la API de Twitch pide un token de app, y un token en el bundle es un token público.

   La URL se ARMA desde `VITE_SUPABASE_URL` en vez de escribir el host acá: es la misma
   variable que ya lee `src/lib/supabase.ts`, así que no hay dos lugares donde apunta el
   backend y un cambio de entorno no deja este fetch apuntando al viejo. La anon key sale de
   la misma variable que el cliente; es pública por diseño (ver el comentario de seguridad de
   `lib/supabase.ts`), lo que la contiene es RLS y la propia función.

   Sin credenciales en el build las dos quedan `undefined`: entonces `URL_ESTADO_STREAM` es
   null y no se consulta nada, igual que `obtenerSupabase()` devuelve null. El badge se queda
   apagado, que es el lado seguro. */
const URL_SUPABASE = import.meta.env.VITE_SUPABASE_URL
const CLAVE_ANON = import.meta.env.VITE_SUPABASE_ANON_KEY
const URL_ESTADO_STREAM = URL_SUPABASE
  ? `${URL_SUPABASE.replace(/\/+$/, '')}/functions/v1/twitch-status`
  : null
/* Corte propio: `fetch` no trae timeout, y sin esto una función que no responde deja la
   petición colgada hasta que el navegador se aburra, encimándose con la del minuto siguiente. */
const CORTE_MS = 8000
/* Cada cuánto se vuelve a preguntar, mientras la pestaña está a la vista. */
const INTERVALO_MS = 60000

export default function Home() {
  /* Tres estados, no dos. 'cargando' es el INICIAL y significa «todavía no sé».
     Existe desde que la sección renderiza cosas DISTINTAS según el estado: antes el player se
     pintaba igual estuviera al aire o no, así que arrancar en 'offline' no se notaba; ahora
     arrancar ahí mostraría el bloque de «fuera de línea» en cada carga de la portada, durante
     todo el viaje de ida y vuelta del fetch, para después saltar al player.
     Lo que NO cambia es la regla de fondo, que sigue siendo la de antes: ante la duda se cae a
     'offline' y nunca a 'online'. 'cargando' no la relaja porque no afirma nada —no dice «EN
     VIVO» ni «FUERA DE LÍNEA», solo pinta un esqueleto neutro— y el único camino a 'online'
     sigue siendo una respuesta explícita con `online === true`.
     Es un estado de arranque, no un ciclo: ninguna rama vuelve a 'cargando'. Las consultas
     siguientes —las del intervalo y la de la vuelta a la pestaña— reemplazan un estado ya
     resuelto por otro, sin pasar por el esqueleto, así que el player no parpadea. */
  const [streamStatus, setStreamStatus] = useState<'online' | 'offline' | 'cargando'>('cargando')
  const twitchChannel = TWITCH_CANAL

  /* Clasificación en vivo del split, de la API pública de ATAK. Nunca lanza ni escribe en
     consola; si falla, `torneo` se queda en null y la sección entera no se pinta. */
  const { torneo, cargando: cargandoTorneo } = useTorneoAtak()

  /* El campeón del split sale de la FINAL del bracket, que es otro endpoint y otro sondeo
     (el mismo hook que usa /torneos). Si falla o todavía no hay final con ganador,
     `campeonato` es null y la portada queda como estaba.
     Del mismo bracket salen las ZONAS de la clasificación (quién clasificó a los playoffs; ver
     Clasificacion.tsx), sin otra petición. */
  const { partidas, cargando: cargandoBracket } = useBracketAtak()
  const campeonato = partidas === null ? null : campeonDe(partidas)
  const clasificados = partidas === null ? null : clasificadosDePlayoffs(partidas)
  
  useEffect(() => {
    /* `montado` antes de cada setState —el mismo patrón de Login.tsx y RutaProtegida.tsx—:
       la respuesta puede llegar después de que alguien se fue de la portada. */
    let montado = true
    let enVuelo: AbortController | null = null

    const consultarEstado = async () => {
      /* Build sin credenciales: no hay a quién preguntarle. No se dispara un fetch a
         `undefined/functions/...` que solo ensuciaría la consola de red.
         El setState SÍ hace falta desde que existe 'cargando', y es la única línea que este
         camino gana: sin él nadie resolvería el estado inicial y la portada se quedaría con el
         esqueleto girando para siempre —el preview local sin `.env` es exactamente ese caso—.
         Cae en 'offline', que es el mismo lado seguro que ya elegía antes por omisión. */
      if (!URL_ESTADO_STREAM || !CLAVE_ANON) {
        if (montado) setStreamStatus('offline')
        return
      }

      /* Aborta la anterior antes de lanzar la nueva: si la pestaña vuelve a la vista con una
         consulta todavía en vuelo, no se apilan ni pueden resolverse fuera de orden y pisarse
         entre sí. */
      enVuelo?.abort()
      const propio = new AbortController()
      enVuelo = propio
      const corte = setTimeout(() => propio.abort(), CORTE_MS)

      try {
        const respuesta = await fetch(URL_ESTADO_STREAM, {
          headers: { Authorization: `Bearer ${CLAVE_ANON}` },
          signal: propio.signal
        })
        /* `fetch` NO rechaza por 4xx/5xx: sin este guard, un 500 con cuerpo HTML seguiría a
           .json(), y peor, un 200 vacío se leería como "sin online" en vez de como fallo. */
        if (!respuesta.ok) throw new Error(String(respuesta.status))
        const datos = (await respuesta.json()) as { online?: unknown }
        /* `=== true` y no un truthy: cualquier cosa que no sea exactamente el booleano true
           —undefined, null, la cadena "true", un JSON con otra forma— cae en 'offline'. */
        if (montado) setStreamStatus(datos?.online === true ? 'online' : 'offline')
      } catch {
        /* Todo lo que salga mal termina acá y siempre en el mismo lado: red caída, timeout,
           4xx/5xx, JSON inválido y el propio abort. Nunca deja el badge en 'online'.
           Con una excepción, que no toca esa regla: la consulta a la que ya REEMPLAZÓ otra más
           nueva (`enVuelo` ya no es ella) no escribe nada. Su abort no es un fallo del canal, y si
           escribiera 'offline' el reproductor se desmontaría un instante hasta que respondiera
           la nueva —un parpadeo que la vuelta a la pestaña hace más probable—. La nueva
           consulta decide, y si falla cae en 'offline' igual.
           Sin logs: el invariante de cero salida por consola vale para todo `src/`. */
        if (montado && enVuelo === propio) setStreamStatus('offline')
      } finally {
        clearTimeout(corte)
      }
    }

    /* SONDEO QUIETO CON LA PESTAÑA OCULTA (2026-12-15). Nadie ve el badge ni el reproductor
       en una pestaña de fondo, así que no se consulta: el intervalo se detiene al ocultarse y,
       al volver a la vista, se pregunta EN EL ACTO —lo que había puede tener minutos— y se
       reprograma. La consulta en vuelo NO se aborta al ocultar: su abort caería en 'offline' y
       desmontaría el reproductor de quien solo cambió de pestaña; que llegue y escriba.
       La primera consulta va siempre, aun con la pestaña cargada en segundo plano: sin ella el
       estado se quedaría en 'cargando' hasta que alguien la mire. */
    let intervalo: ReturnType<typeof setInterval> | null = null
    const programar = () => {
      if (intervalo === null) intervalo = setInterval(consultarEstado, INTERVALO_MS)
    }
    const detener = () => {
      if (intervalo !== null) {
        clearInterval(intervalo)
        intervalo = null
      }
    }
    const alCambiarVisibilidad = () => {
      if (document.visibilityState === 'visible') {
        consultarEstado()
        programar()
      } else {
        detener()
      }
    }

    consultarEstado()
    if (document.visibilityState === 'visible') programar()
    document.addEventListener('visibilitychange', alCambiarVisibilidad)
    return () => {
      montado = false
      enVuelo?.abort()
      detener()
      document.removeEventListener('visibilitychange', alCambiarVisibilidad)
    }
  }, [])

  return (
    <div className="min-h-screen text-white">
      <ToqueCopa />
      {/* Contenido principal */}
      <div className="relative z-10">
        {/* Hero - más limpio y centrado. Padding desde el 2026-12-15: era `pt-28 pb-16 md:py-40`
            y bajo «Otoño 2026» quedaban 240 px vacíos hasta «Transmisión en Vivo» a 1440 (126
            en el teléfono). Ese aire pagó los logos más grandes: quedan 160 y 112 px, que
            siguen separando el hero de la sección de abajo sin dejarla pegada. */}
        <section className="pt-20 pb-12 md:pt-24 md:pb-20">
          <div className="container mx-auto px-6 max-w-5xl text-center">
            <div className="flex flex-col items-center gap-6">
              {/* <CopaGiro> gira al tocarla. El glow es el de <LogoBrillo>: la <img> lleva el `filter` de reposo, así que no
                  se le suma ningún otro. Un `drop-shadow-*` en el `className` se ignoraría en
                  silencio: escribe la MISMA propiedad `filter` y `.brillo-hero > img` le gana por
                  especificidad dentro de la misma capa. La regla vive en
                  index.css (`.brillo-hero`) y NO en un <style> al final de este archivo, que es
                  como estuvo `animate-float-slow`, repetido en seis páginas hasta que la copa de
                  fondo se mudó a LayoutPublico.
                  SOLO LA COPA (2026-12-30). Antes la acompañaba el logo con las letras «LQC», y la
                  portada decía la sigla dos veces: ahí y en el título de abajo.
                  `logo-copa-recorte.webp` (422×448, 16 KB) está recortado a lo visible, así que la
                  clase ES el tamaño: 112/176 px (teléfono/escritorio). `width`/`height` son los
                  intrínsecos: reservan la caja antes de que llegue la imagen (sin salto de
                  layout). `fetchPriority="high"` y sin `loading="lazy"` porque es lo primero que
                  se ve. */}
              <CopaGiro etiqueta="Copa LQC: hazla girar" className="h-32 md:h-44 w-auto object-contain" />

              {/* TÍTULO DE PORTADA (2026-12-07). Compuesto como la portada de un torneo, en tres
                  pisos: el nombre oficial chico arriba, «LQC» como pieza central y la temporada
                  abajo entre dos marcas «//». Es la energía de `.titulo-seccion` —Orbitron 900 en
                  mayúsculas, degradado blanco → cian claro, glow por `drop-shadow`— pero NO usa
                  esa clase: aquella arma una sola línea con su línea a la derecha, y esto son
                  tres piezas de tamaños distintos. Es la portada: las páginas interiores usan
                  <HeroPagina> (src/components/HeroPagina.tsx), la misma gramática en escala menor,
                  y este <h1> se queda aparte (ver AGENTS.md, «Canon del título de hero»).
                  La línea de arriba dice el nombre OFICIAL de la liga y no «League of Legends»:
                  el pie aclara que el evento no está afiliado con Riot Games ni con League of
                  Legends, y la marca de Riot como titular de la portada diría lo contrario.
                  Tres trampas de la base de index.css que este <h1> tiene que desarmar:
                  · `h1` trae un degradado metálico recortado al texto, `color: transparent` y un
                    `text-shadow`, y las tres se HEREDAN a los <span>. `bg-none` y
                    `[text-shadow:none]` las apagan; cada piso pinta su propio color.
                  · El `h1 { font-size: clamp(...) }` del `@media (max-width: 768px)` está fuera de
                    capas y le gana a cualquier `text-*` puesto en el <h1>. Por eso el tamaño va
                    en cada <span> y no en el <h1>.
                  · El `letter-spacing: -0.025em` de h1–h6 apelmaza la caja alta: cada piso lleva
                    su `tracking`. El margen derecho negativo igual al tracking compensa el espacio que el
                    tracking deja después de la última letra, que corría el texto del centro.
                  Texto en minúsculas en el JSX y `uppercase` en CSS (salvo «LQC», que es sigla):
                  un lector de pantalla lee «League Querétaro Championship» y no deletrea. Los
                  `{' '}` entre pisos son para el nombre accesible del <h1>: sin ellos queda
                  «ChampionshipLQCOtoño». En un flex no ocupan lugar. */}
              <h1 className="flex flex-col items-center bg-none [text-shadow:none]">
                <span className="flex items-center gap-2.5 font-mono text-xs font-medium uppercase tracking-[0.2em] text-lqc-accent sm:gap-4 sm:text-sm sm:tracking-[0.4em] md:text-base">
                  <span className="h-px w-5 shrink-0 bg-gradient-to-r from-transparent to-lqc-accent/70 sm:w-12" aria-hidden="true" />
                  <span className="-mr-[0.2em] sm:-mr-[0.4em]">League Querétaro Championship</span>
                  <span className="h-px w-5 shrink-0 bg-gradient-to-l from-transparent to-lqc-accent/70 sm:w-12" aria-hidden="true" />
                </span>{' '}
                {/* «LQC», la pieza central. Detrás, la misma palabra en CONTORNO azul y corrida
                    un poco hacia abajo y a la derecha: el eco de las portadas de esports, que le
                    da volumen sin otra sombra. Es una copia, así que va `aria-hidden`. */}
                <span className="relative mt-3 block font-heading text-[5.5rem] font-black leading-[0.9] tracking-[0.06em] sm:mt-4 sm:text-[8rem] md:text-[10rem]">
                  <span
                    className="absolute inset-0 translate-x-[0.045em] translate-y-[0.045em] select-none text-transparent [-webkit-text-stroke:2px_rgba(0,102,255,0.6)]"
                    aria-hidden="true"
                  >
                    LQC
                  </span>
                  <span className="relative -mr-[0.06em] block bg-gradient-to-b from-white via-blue-100 to-[#8be9ff] bg-clip-text text-transparent [filter:drop-shadow(0_0_28px_rgba(0,212,255,0.45))]">
                    LQC
                  </span>
                </span>{' '}
                <span className="mt-4 flex items-center gap-3 font-heading text-xl font-black uppercase leading-none tracking-[0.3em] sm:mt-5 sm:gap-4 sm:text-3xl md:text-4xl">
                  <span className="hidden h-px w-8 shrink-0 bg-gradient-to-r from-transparent to-lqc-accent/60 min-[360px]:block sm:w-16" aria-hidden="true" />
                  <span className={MARCA_HUD} aria-hidden="true" />
                  <span className="-mr-[0.3em] whitespace-nowrap bg-gradient-to-b from-white via-blue-100 to-[#8be9ff] bg-clip-text text-transparent [filter:drop-shadow(0_0_16px_rgba(0,212,255,0.3))]">
                    Otoño 2026
                  </span>
                  <span className={MARCA_HUD_ESPEJO} aria-hidden="true" />
                  <span className="hidden h-px w-8 shrink-0 bg-gradient-to-l from-transparent to-lqc-accent/60 min-[360px]:block sm:w-16" aria-hidden="true" />
                </span>
              </h1>

              {/* CTA principal de la portada. Antes el único enlace de acción de toda la
                  página mandaba a Twitch, o sea afuera del sitio: quien llegaba por la
                  campaña de inscripciones no tenía ni un camino a /registro.
                  <Link> y no <a href>: en una SPA el <a> fuerza una recarga completa del
                  documento aunque el destino sea correcto. */}
              {/* Agrupados con su propio gap: como hermanos sueltos heredaban el `gap-6` del
                  contenedor y la línea de apoyo quedaba flotando lejos del botón. */}
              {/* El estado de la convocatoria ya NO está escrito a mano acá: lo decide
                  INSCRIPCIONES_ABIERTAS (src/lib/inscripciones.ts). El comentario que vivía
                  en este lugar avisaba que el día del cierre había que borrar la línea
                  «Inscripciones abiertas» a mano; ese día llegó (2026-08-25) y el flag es
                  lo que lo reemplaza.
                  El CTA se OCULTA con la convocatoria cerrada, no se reetiqueta: un botón
                  primario que lleva a un cartel de «cerrado» es una promesa rota a un clic
                  de distancia. Con esto el hero se queda sin CTA primario y suben a
                  primario los dos que siguen siendo posibles: el de la carta de jugador y,
                  desde el 2026-12-15, el de Twitch de «Transmisión en Vivo» (BotonTwitch). */}
              {INSCRIPCIONES_ABIERTAS && (
                <div className="flex flex-col items-center gap-3">
                  <Link
                    to="/registro"
                    className={CLASE_CTA_PRIMARIO}
                  >
                    <UserPlus className="w-5 h-5 shrink-0" aria-hidden="true" />
                    Registrarme
                    <ChevronRight className="w-5 h-5 shrink-0" aria-hidden="true" />
                  </Link>
                  <p className="text-sm font-semibold text-green-400">Inscripciones abiertas</p>
                </div>
              )}
              {/* Con la convocatoria cerrada, el botón lleva a cómo entrar al siguiente split (2026-12-31):
                  no promete un registro que hoy no existe. */}
              {!INSCRIPCIONES_ABIERTAS && (
                <Link to={RUTA_COMO_JUGAR} className={CLASE_CTA_PRIMARIO}>
                  Cómo jugar la LQC
                  <ChevronRight className="w-5 h-5 shrink-0" aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* Transmisión en vivo - sin bordes duros */}
        {/* <SeccionConPausa> es un <section> que detiene todas sus animaciones infinitas mientras
            está fuera de pantalla (src/components/transmision/SeccionConPausa.tsx). */}
        <Reveal>
          {/* La sección entera —título, foto, video, chat, días y botón— vive en EscenarioTransmision
              porque va de borde a borde. Solo lee `streamStatus`: la lógica se queda acá arriba. */}
          <SeccionConPausa>
            <EscenarioTransmision estado={streamStatus} canal={twitchChannel} />
          </SeccionConPausa>
        </Reveal>

        {/* CAMPEÓN DEL SPLIT (desde el 2026-12-06). Antes de la clasificación porque es el
            resultado que cierra la temporada, y la tabla es el camino hasta ahí. Sin tinte
            de fondo: el tinte lo lleva la clasificación de abajo, y dos bandas tintadas
            seguidas se leerían como una sola. Como ella, el <section> y el <h2> viven DENTRO
            del componente: sin campeón no se pinta nada y el <Reveal> queda en un <div>
            vacío. Con el split cerrado (`SE_ESPERA_CUADRO`, desde el 2026-12-22) su lugar se
            guarda desde el primer pintado con el alto del bloque real: el bracket puede llegar
            después que la clasificación, que está justo debajo (ver <Reserva>). */}
        <Reveal>
          <Reserva
            cargando={SE_ESPERA_CUADRO && cargandoBracket}
            llego={campeonato !== null}
            esqueleto={<EsqueletoCampeon />}
          >
            <BloqueCampeon campeonato={campeonato} />
          </Reserva>
        </Reveal>

        {/* STANDINGS VOLVIÓ, acá abajo y en su ubicación original. BRACKETS Y "EQUIPOS
            INSCRITOS" NO. Las tres eran secciones con iframes de Battlefy y se fueron enteras
            —encabezado, caja e iframe—, no solo el iframe: un <h2> sobre un contenedor vacío
            es peor que no tener la sección. (Ubicación original: Brackets y Standings iban
            justo acá; «Equipos Inscritos» NO, iba después de Patrocinadores.)
            La condición que este comentario puso para que volvieran era «torneo en curso Y
            ATAK exponiendo los datos», y para la clasificación se cumplió el 2026-09-15: el
            Split Otoño 2026 está en juego y la API pública sirve `standings` con las 19 filas
            (ver src/lib/atak.ts y docs/INTEGRACION-ATAK.md). Con datos primero, como decía la
            regla — y con datos propios, no con un iframe ajeno.
            Las otras dos siguen sin volver a la portada:
            1. Brackets — la fuente ya existe (el endpoint /bracket de ATAK) y el cuadro vive
               en /torneos desde el 2026-12-06. Acá llega solo su resultado: el bloque del
               campeón, justo arriba de la clasificación.
            2. «Equipos Inscritos» — `teams` sí existe en la respuesta, pero esa sección
               arrastraba un párrafo que prometía "Conoce a los equipos… Actualizado en tiempo
               real" y una plantilla pensada para logos y rosters que la API no da. Reponerla
               es una sección nueva, no destapar un iframe.
            Lo que sí cambió para siempre: Battlefy dejó de ser la fuente, es ATAK. */}
        {/* El <section>, el <h2> y el tinte viven DENTRO de <Clasificacion>: si la API falla,
            la portada queda exactamente como si esta sección no existiera. El <Reveal> es por
            consistencia con sus vecinas; envolviendo un null renderiza un <div> sin
            clases ni contenido, que no ocupa nada. */}
        <Reveal>
          <Clasificacion
            variante="compacta"
            torneo={torneo}
            cargando={cargandoTorneo}
            campeon={campeonato?.campeon ?? null}
            cuadro={clasificados}
            cargandoCuadro={cargandoBracket}
          />
        </Reveal>

        {/* Segundo camino al registro. Existe por el móvil: arriba está el hero, pero entre
            medio quedó la sección de Transmisión, que es la más alta de la página (video 16:9
            + chat de 256–320px + la barra lateral del horario). Para cuando alguien llega acá
            scrolleando ya pasaron dos o tres pantallas y el CTA del hero hace rato que no se
            ve. Sin esto, el único camino al registro obliga a volver arriba.
            Va ANTES de Patrocinadores a propósito: es la acción que la portada quiere.
            Sobre el ritmo de fondos: esta sección se lleva el `bg-black/20` que tenía
            Patrocinadores, que pasa a ir sin fondo. Si las dos lo llevaran quedarían pegadas
            en una sola banda tintada —el mismo defecto que se corrigió al sacar los embeds—, y
            si esta fuera sin fondo serían tres seguidas sin tintar. Así queda alternado:
            Hero (sin fondo) → Transmisión (sin fondo) → este CTA (tintado) → Patrocinadores
            (sin fondo). Y de paso el tinte ayuda a que el bloque se despegue.
            El texto no promete fechas, cupos ni premios: nada de eso está confirmado. Lo que
            dice del roster sí lo está: son los mismos MIN_JUGADORES y MAX_JUGADORES que
            /registro hace cumplir y que la RPC valida (ver Registro.tsx y la FAQ de
            Contacto).
            Y describe el modelo de registro VIGENTE —cada quien se registra solo y elige su
            equipo de las sugerencias—, que ya cambió dos veces. Si vuelve a cambiar, esta
            copia miente en silencio: es una de las tres en prosa que nada sincroniza.
            Con la convocatoria cerrada la sección ENTERA se oculta, QR incluido: sin
            registro posible no hay «segundo camino al registro» que ofrecer, y dejar la
            tarjeta con el botón fuera sería un encabezado preguntando «¿Vas a competir?»
            sin ninguna forma de responder que sí.
            El ritmo de fondos lo retomó la CLASIFICACIÓN, que se sumó arriba el 2026-09-15
            y es hoy la única sección tintada de la portada: Hero (sin fondo) → Transmisión
            (sin fondo) → Clasificación (tintada) → Carta (sin fondo) → Patrocinadores (sin
            fondo). Sin ella —y sin este CTA— eran cuatro seguidas sin tintar. Ojo con eso al
            tocar fondos: la clasificación DESAPARECE si la API falla, así que el tinte no
            está garantizado y ninguna otra sección puede depender de él para despegarse. */}
        {INSCRIPCIONES_ABIERTAS && (
        <section className="py-20 bg-black/20">
          <div className="container mx-auto px-6 max-w-4xl text-center">
            {/* Tarjeta oscura de CTA, con el gradiente que AGENTS.md marca como canon. */}
            <div className="bg-gradient-to-br from-blue-950/30 to-lqc-900/20 backdrop-blur-md border border-blue-800/20 rounded-3xl p-10 md:p-12 shadow-2xl shadow-black/50">
              <h2 className="titulo-seccion titulo-centrado mb-4">¿Vas a competir?</h2>
              <p className="text-lg text-lqc-100 mb-8 max-w-2xl mx-auto leading-relaxed">
                Cada jugador se registra por su cuenta y elige su equipo de la lista. Un
                equipo compite con 5 a 7 jugadores.
              </p>
              <Link to="/registro" className={CLASE_CTA_PRIMARIO}>
                <UserPlus className="w-5 h-5 shrink-0" aria-hidden="true" />
                Registrarme
                <ChevronRight className="w-5 h-5 shrink-0" aria-hidden="true" />
              </Link>

              {/* El QR va DEBAJO del botón y centrado, no a su lado. Al lado —un `flex-row` con
                  `justify-center`— lo que queda centrado es el CONJUNTO, así que el botón se
                  corre a la izquierda del eje de la tarjeta y deja de alinear con el <h2> y el
                  párrafo de arriba, que son `text-center`. Abajo, el botón no se mueve ni un
                  píxel y el orden de lectura queda en el orden de importancia: primero la
                  acción, después el atajo.
                  El texto va ANTES del QR y no después: es lo que explica para qué sirve el
                  cuadro que viene, y sin él un código pegado bajo un botón no dice nada. */}
              <div className="mt-10 flex flex-col items-center gap-3">
                <p className="text-sm text-lqc-200">o escanea para registrarte</p>
                {/* Cuadro blanco. El SVG ya trae su propio `<rect fill="white">` de fondo, así
                    que este `bg-white` no está tapando ninguna transparencia: lo que hace es
                    extender ese blanco por detrás del `p-2` para que el borde redondeado se vea
                    limpio y el código no termine en un canto duro contra la tarjeta oscura.
                    El `ring` retoma el `border-blue-800/20` de la tarjeta que lo contiene —es lo
                    que evita que el blanco se lea como un parche— y la sombra lo apoya sobre el
                    fondo en vez de dejarlo flotando. */}
                <div className="rounded-xl bg-white p-2 shadow-lg shadow-black/40 ring-1 ring-blue-800/30">
                  {/* `width`/`height` además de las clases: el SVG declara `width="45mm"`, o sea
                      ~170px intrínsecos, y sin medidas explícitas se pintaría a ese tamaño.
                      Los atributos le dan al navegador la proporción antes de que aplique el
                      CSS; las clases son las que mandan. `block` mata el hueco que el navegador
                      deja bajo una imagen `inline` por la línea base, que acá se vería como un
                      borde blanco más grueso abajo que arriba. */}
                  <img
                    src="/assets/qr_lqc_azul.svg"
                    alt="Código QR para registrarse en LQC"
                    width={104}
                    height={104}
                    loading="lazy"
                    className="block h-26 w-26"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
        )}

        {/* Generador de carta de jugador: se prueba acá mismo (PruebaCarta.tsx). Con inscripciones
            abiertas su botón baja a secundario, para no competirle a «Registrarme». */}
        <Reveal>
          <section className="py-20">
            <div className="container mx-auto px-6 max-w-6xl">
              <h2 className="titulo-seccion mb-12">Arma tu carta de jugador</h2>

              <PruebaCarta />
            </div>
          </section>
        </Reveal>

        {/* Patrocinadores. Sin fondo tintado: el ritmo de la portada lo fija el comentario
            de la sección CTA de más arriba (Hero → Transmisión → CTA tintado → Carta → esta). */}
        <Reveal>
          <section className="py-20">
            <div className="container mx-auto px-6 max-w-6xl">
              <h2 className="titulo-seccion mb-12">Nuestros Patrocinadores</h2>

              {/* Muro de logos, no una lista de fichas. Antes era un CARRUSEL que mostraba
                  un patrocinador por vez en una tarjeta enorme y rotaba solo cada 3 s: con
                  10 marcas, nueve de cada diez logos estaban siempre ocultos y ver uno en
                  particular exigía esperar el turno o navegar a mano. Una grilla los muestra
                  todos a la vez y escala sin tocar nada — con 6, con 10 o con 20 lo único
                  que cambia es la cantidad de filas.
                  (De paso se va un problema de accesibilidad: la rotación automática no
                  tenía forma de pausarse —`isPlaying` no tenía setter—, que es justo lo que
                  pide WCAG 2.2.2 para cualquier movimiento que arranque solo y dure más de
                  cinco segundos.)
                  Las columnas suben de 2 a 5 y la última fila queda alineada a la izquierda
                  cuando no completa: es lo normal en un muro de marcas y evita que agregar
                  un patrocinador reacomode toda la sección. */}
              <div className="grid grid-cols-2 gap-x-[12px] gap-y-[14px] md:grid-cols-5 md:gap-x-[10px] lg:gap-[18px]">
                {sponsors.map((sponsor, indice) => {
                  /* Quién apunta al placeholder se mueve cada vez que un patrocinador
                     consigue o pierde su sitio —ver el comentario de DOMINIO_PLACEHOLDER, que
                     es el único lugar donde ese conteo está escrito—, así que acá no va
                     ningún número: la rama se decide por el valor de la url, no por una lista.
                     Con la celda entera convertida en enlace, cada placeholder sería un área
                     de toque grande que lleva al sitio de la IANA en una pestaña nueva.
                     El que no tiene sitio se pinta igual pero como <div>: sin href, así que
                     no navega; sin ser tabulable, así que quien usa teclado no tropieza con
                     una parada muerta; y sin aria-label, así que a nadie se le anuncia una
                     pestaña nueva que no va a abrirse. Lo que sí conserva es el nombre en
                     texto visible, que es toda la información que la celda tenía para dar. */
                  const navega = tieneSitioReal(sponsor.url)

                  /* El contenido se escribe UNA vez y lo envuelve una u otra caja: si se
                     duplicara en las dos ramas, el próximo retoque del logo o del nombre se
                     haría en una sola y las celdas dejarían de verse idénticas — que es
                     justo lo que este cambio tiene que garantizar. */
                  const contenido = (
                    <>
                      {/* El brillo cruza la vitrina cada 9 s, con un retraso por posición: se ve una ola
                          que recorre el muro (`.patro-brillo`, index.css). */}
                      <span className="placa-recorte" aria-hidden="true">
                        <span
                          className="patro-brillo absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-lqc-accent/20 to-transparent"
                          style={{ animationDelay: `${indice * 0.3}s` }}
                        />
                      </span>
                      <LogoPatrocinador src={sponsor.logo} fondo={sponsor.fondo} />
                      <span className="relative flex flex-1 items-center justify-center pt-[8px] text-center text-[14px]/[18px] font-bold text-white transition-colors duration-300 group-hover:text-lqc-accent md:text-[15px]/[19px]">
                        {sponsor.name}
                      </span>
                    </>
                  )

                  if (!navega) {
                    return (
                      <div key={sponsor.id} className={CLASE_PLACA_PATROCINADOR}>
                        <div className={CLASE_CELDA_PATROCINADOR}>{contenido}</div>
                      </div>
                    )
                  }

                  return (
                    <div key={sponsor.id} className={`${CLASE_PLACA_PATROCINADOR} ${MARCADOR_LEVANTA}`}>
                      {/* El aria-label arranca con el texto visible EXACTO (WCAG 2.5.3, «Label in
                          Name») y recién después avisa lo que el texto no dice. */}
                      <a
                        href={sponsor.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${sponsor.name} (abre en pestaña nueva)`}
                        className={CLASE_CELDA_PATROCINADOR_ENLACE}
                      >
                        {contenido}
                      </a>
                    </div>
                  )
                })}
              </div>
            </div>
          </section>
        </Reveal>

      </div>
    </div>
  )
}