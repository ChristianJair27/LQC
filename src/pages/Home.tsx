import { Link } from 'react-router-dom'
import { ChevronRight, UserPlus, IdCard, Swords, PencilLine, ImageDown } from 'lucide-react'
import { useState, useEffect } from 'react'
import Reveal from '../components/Reveal'
import Clasificacion from '../components/Clasificacion'
import { BloqueCampeon, EsqueletoCampeon } from '../components/Campeon'
import Reserva from '../components/Reserva'
import { SE_ESPERA_CUADRO } from '../lib/atak'
import DecoradoPoster from '../components/DecoradoPoster'
import { useTorneoAtak } from '../hooks/useTorneoAtak'
import { useBracketAtak } from '../hooks/useBracketAtak'
import { campeonDe, clasificadosDePlayoffs } from '../lib/bracket'
import { INSCRIPCIONES_ABIERTAS } from '../lib/inscripciones'
import { TWITCH_CANAL } from '../lib/enlaces'
import { CLASE_CTA_PRIMARIO, CLASE_CTA_SECUNDARIO } from '../components/clasesCta'
import LogoBrillo from '../components/LogoBrillo'
import SeccionConPausa from '../components/transmision/SeccionConPausa'
import VisorTransmision from '../components/transmision/VisorTransmision'
import HorarioTransmisiones from '../components/transmision/HorarioTransmisiones'
import BotonTwitch from '../components/transmision/BotonTwitch'
/* La marca «//» de los dos lados de «Otoño 2026» en el hero; el porqué del dibujo, allá. */
import { MARCA_HUD, MARCA_HUD_ESPEJO } from '../components/marcaHud'

/* La silueta del hexágono de los números de los pasos de la carta: la de `HEXAGONO` de
   Campeon.tsx, BotonTwitch.tsx y BotonFelicitar.tsx. Si una cambia, que cambien todas: es la
   misma pieza del lenguaje del sitio. */
const HEXAGONO = '[clip-path:polygon(50%_0,93.3%_25%,93.3%_75%,50%_100%,6.7%_75%,6.7%_25%)]'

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

/* Celda del muro de patrocinadores, en dos capas.
   BASE es todo lo que define cómo se ve la celda EN REPOSO, y la comparten las dos formas
   —la que navega y la que no— para que sean indistinguibles hasta que alguien interactúe.
   Sin `group`: esa clase es lo que engancha el `group-hover:` del nombre, que vive en el
   contenido compartido y no acá. Dejarla afuera de la base es lo que hace que una celda
   sin sitio no reaccione al pasar el mouse. No alcanza con quitarle las clases `hover:` a
   este contenedor: mientras siga siendo `.group`, el nombre se aclara igual. */
const CLASE_CELDA_PATROCINADOR_BASE =
  'relative flex flex-col items-center overflow-hidden rounded-2xl border border-white/10 ' +
  'bg-gradient-to-b from-white/[0.05] to-white/[0.01] p-5 md:p-6 transition-colors duration-300'

/* ENLACE agrega lo que solo tiene sentido si la celda navega: el `group` que enciende el
   hover del nombre, el hover del propio marco y el anillo de foco.
   El <a> ES la celda entera —no un enlace chico dentro de una tarjeta—: es lo que se
   espera de un muro de logos y de paso da un área de toque cómoda en móvil, donde cada
   celda mide media pantalla de ancho.
   Dos cosas que la capa base de index.css obliga a desactivar o reponer en cualquier <a>
   que no sea un enlace de texto: `after:hidden` mata la barra de gradiente que `a::after`
   dibuja al 100% del ancho en hover —acá cruzaría la tarjeta por debajo— y el anillo de
   foco va explícito porque index.css se lo da a <button> y no a <a>.
   Hay una tercera, y no está en ninguna de estas dos constantes: la regla `a` también
   trae `color: #66a3ff` y `font-weight: 500`, que se HEREDAN al texto de adentro. Las dos
   las neutraliza el <span> del nombre, en `contenido`, con `text-gray-400 font-medium`.
   Vive ahí y no acá porque tiene que aplicarse igual a las celdas que NO son <a>: es lo
   que las hace indistinguibles en reposo.
   El hover se ilumina en el marco (borde, fondo, esquinas de HUD y una línea abajo), aclara
   el nombre y sube el logo 4 px. Nada de `scale` ni de saltos grandes: son marcas, no
   llamados a la acción, y con 10 o 20 celdas cualquier movimiento grande convierte la
   sección en un tembladeral. Nada de atenuar el logo en reposo —ver `LogoPatrocinador`—. */
const CLASE_CELDA_PATROCINADOR_ENLACE =
  `group after:hidden ${CLASE_CELDA_PATROCINADOR_BASE} ` +
  'hover:border-lqc-accent/40 hover:bg-lqc-900/40 ' +
  'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-lqc-accent/60 ' +
  'focus-visible:ring-offset-2 focus-visible:ring-offset-black'

/* Los logos vienen en proporciones muy distintas —hoy 7 de 9 son cuadrados y los otros dos
   apaisados, hasta 3.5:1—, así que se normalizan por ALTURA: caja de alto fijo +
   `object-contain`. Con eso ninguno se deforma, ninguno pasa de la franja vertical y todas
   las filas alinean. Sin el alto fijo pasaría lo contrario de lo que uno teme: los que se
   comerían la celda serían los CUADRADOS, que al escalar por ancho crecerían hasta el alto
   de la columna, mientras el apaisado quedaría como el más chico.
   Lo que la altura fija NO hace es igualar el área: un logo 3.5:1 llega al ancho completo
   y el cuadrado no, así que sigue habiendo alguno más presente. Igualar eso de verdad
   pediría recortar o normalizar los archivos, que es trabajo de diseño y no de layout.
   La caja mantiene su alto aunque la <img> se oculte, que es lo que pasa cuando el archivo
   no carga: así la fila no se desalinea y el nombre no salta hacia arriba. */
const ALTO_LOGO_PATROCINADOR = 'h-14 md:h-16'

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
   La caja mantiene su alto aunque la <img> se vaya, así la fila no se desalinea. */
function LogoPatrocinador({ src }: { src: string }) {
  const [estado, setEstado] = useState<'cargando' | 'listo' | 'error'>('cargando')

  return (
    <span className={`relative flex w-full items-center justify-center px-2 ${ALTO_LOGO_PATROCINADOR}`}>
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

/* Esquina de HUD de cada celda: una «L» que en hover se alarga y se enciende. */
const ESQUINA_PATROCINADOR =
  'pointer-events-none absolute h-3 w-3 border-lqc-accent/35 transition-all duration-300 ' +
  'group-hover:h-5 group-hover:w-5 group-hover:border-lqc-accent'

const sponsors = [
  /* Las redes sociales van sin parámetros de sesión: el `?hl=es` que Instagram agrega a
     los perfiles es el idioma de QUIEN copió el enlace, no parte de la dirección. */
  { id: 1, name: 'Yuri Japonesa', logo: '/sponsors/YuriJaponesa.png', url: 'https://www.instagram.com/yurijaponesa/' },
  { id: 2, name: 'TableTop', logo: '/sponsors/5 Tabletop.png', url: 'https://www.facebook.com/tabletop.academy.tcg/' },
  { id: 3, name: 'Los Arcos CQ', logo: '/sponsors/6 Los Arcos CQ.png', url: 'https://cqarcos.com/' },
  { id: 4, name: 'Ser Sejuve', logo: '/sponsors/10 Ser Sejuve.png', url: 'https://queretaro.gob.mx/web/sejuve' },
  { id: 5, name: 'La Forja', logo: '/sponsors/8 La Forja.png', url: 'https://www.facebook.com/p/La-Forja-100087039951910/' },
  { id: 6, name: 'Queretaro Con Futuro', logo: '/sponsors/9 Queretaro Con Futuro.png', url: 'https://www.queretaro.gob.mx/' },
  /* El ÚNICO que sigue en el placeholder: Space Riders todavía no tiene sitio. Su celda se
     renderiza como <div> y no como <a> — ver `tieneSitioReal`. No la borres ni le pongas
     una url de relleno "que se parezca": el placeholder es la señal de que falta el dato. */
  { id: 7, name: 'Space Riders', logo: '/sponsors/7 Space Riders.png', url: 'https://example.com' },
  { id: 8, name: 'Revolution 505', logo: '/sponsors/LOGONUEVOREV.png', url: 'https://revolution505.com' },
  /* La url va con la ñ y NO en punycode (`xn--lapeadesantiago-1qb.com`). Son la misma
     dirección —el navegador codifica el hostname al navegar— pero esta es la que alguien
     puede leer y verificar de un vistazo. Ojo si algún día se toca: `new URL()` normaliza
     el hostname a punycode al parsear, así que `tieneSitioReal` compara contra la forma
     codificada. Da `true` igual: lo que se compara contra el placeholder es el hostname, y
     `xn--lapeadesantiago-1qb.com` tampoco lo es. */
  { id: 10, name: 'La Peña de Santiago', logo: '/sponsors/penaLogoNaran.jpeg', url: 'https://lapeñadesantiago.com/' },
  /* Va último y con `id: 9`, que era el único hueco de la secuencia —el array salta del 8 al
     10— así que no hace falta estrenar un 11. El id solo es la `key` de React; el orden lo da
     la posición en el array, no el número.
     Su logo es el ÚNICO que no vive en `/sponsors/`: es el mismo archivo que ya usa el botón
     del header, y duplicarlo en la otra carpeta dejaría dos copias que el día que alguien
     reemplace la daga se actualizarían en un lado y en el otro no. La ruta absoluta desde
     `public/` funciona igual desde cualquier carpeta; lo que se pierde es la convención, y a
     cambio hay una sola fuente para el mismo logo.
     Sin tratamiento especial de ningún tipo: mismo objeto de cuatro campos que los otros
     nueve, así que hereda la misma tarjeta, la misma altura de logo y la misma decisión de
     `tieneSitioReal` —su url es https y no es el placeholder, así que la celda enlaza—. */
  { id: 9, name: 'ATAK.GG', logo: '/assets/logo-atak-header.webp', url: 'https://atakgg.revolution505.com/' },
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
      {/* Contenido principal */}
      <div className="relative z-10">
        {/* Hero - más limpio y centrado. Padding desde el 2026-12-15: era `pt-28 pb-16 md:py-40`
            y bajo «Otoño 2026» quedaban 240 px vacíos hasta «Transmisión en Vivo» a 1440 (126
            en el teléfono). Ese aire pagó los logos más grandes: quedan 160 y 112 px, que
            siguen separando el hero de la sección de abajo sin dejarla pegada. */}
        <section className="pt-20 pb-12 md:pt-24 md:pb-20">
          <div className="container mx-auto px-6 max-w-5xl text-center">
            <div className="flex flex-col items-center gap-6">
              {/* El glow es el de <LogoBrillo>: la <img> lleva el `filter` de reposo, así que no
                  se le suma ningún otro. Un `drop-shadow-*` en el `className` se ignoraría en
                  silencio: escribe la MISMA propiedad `filter` y `.brillo-hero > img` le gana por
                  especificidad dentro de la misma capa. La regla vive en
                  index.css (`.brillo-hero`) y NO en un <style> al final de este archivo, que es
                  como estuvo `animate-float-slow`, repetido en seis páginas hasta que la copa de
                  fondo se mudó a LayoutPublico.
                  TAMAÑO (2026-12-15). Antes se veían chicos por el ARCHIVO, no por la clase:
                  «2 LQC.png» es un lienzo de 2000×2000 donde las letras ocupan el 75 % del
                  ancho y el 25 % del alto, así que a `h-24` el «LQC» se pintaba con 21 px de alto
                  en el teléfono y 32 en escritorio. La copa (`logo-copa.webp`) ocupa el 73 × 78 %
                  de su lienzo. Acá van recortes al contenido visible, en WebP sin pérdida y con
                  4 px de aire: `lqc-logo-recorte.webp` (600×208, 6 KB) y
                  `logo-copa-recorte.webp` (422×448, 16 KB). Los originales NO se tocan: los usan
                  el encabezado, el pie, la copa de fondo (LayoutPublico), otra sección de este
                  mismo archivo, /admin, /carta, <HeroPagina> e index.html (JSON-LD y
                  <noscript>). Con el recorte la clase ES
                  el tamaño visible: letras de 37/54 px y copa de 89/141 px (teléfono/escritorio),
                  +60 % o más sobre lo que se veía. Como el lienzo ya no trae aire, lo ponen
                  `gap-8 md:gap-12` entre los dos y `mb-2 md:mb-4` contra el kicker.
                  `width`/`height` son los intrínsecos: reservan la caja antes de que llegue la
                  imagen (sin salto de layout). `fetchPriority="high"` y sin `loading="lazy"`
                  porque es lo primero que se ve. Medido con la convocatoria cerrada: a 1440×900
                  logos, «LQC» y «Otoño 2026» entran en el primer pantallazo (la temporada termina
                  en y≈638); a 375×667 el nombre de la liga queda en y≈289; a 320 no desborda. */}
              <div className="mb-2 flex items-center justify-center gap-8 flex-wrap md:mb-4 md:gap-12">
                <LogoBrillo
                  src="/assets/lqc-logo-recorte.webp"
                  alt="LQC Querétaro Logo"
                  width={600}
                  height={208}
                  fetchPriority="high"
                  decoding="async"
                  className="h-11 md:h-14 w-auto object-contain"
                />
                <LogoBrillo
                  src="/assets/logo-copa-recorte.webp"
                  alt="Copa LQC"
                  width={422}
                  height={448}
                  fetchPriority="high"
                  decoding="async"
                  className="h-26 md:h-36 w-auto object-contain"
                />
              </div>
              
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
                  <p className="text-sm text-gray-400">Inscripciones abiertas</p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Transmisión en vivo - sin bordes duros */}
        {/* <SeccionConPausa> es un <section> que detiene todas sus animaciones infinitas mientras
            está fuera de pantalla (src/components/transmision/SeccionConPausa.tsx). */}
        <Reveal>
          {/* `pb-12` y no `py-20` (2026-12-18): abajo viene el campeón con su propio `pt-20`, y
              la suma dejaba 160 px vacíos que se leían como un hueco. En escritorio quedan 40 px
              bajo los marcos de esquina del visor (sobresalen 8) en offline y cargando, y 48 bajo
              la caja del chat en vivo; en teléfono, con la raíz en 14 px, 42 bajo el botón. */}
          <SeccionConPausa className="pt-20 pb-12">
            <div className="container mx-auto px-6 max-w-6xl">
              {/* Desde el 2026-12-07 el <h2> usa el título de sección del resto de la portada
                  (el dueño pidió «más vida» acá). `flex-1 min-w-0` hace que la línea del
                  `::after` corra hasta el badge de estado, que queda a la derecha como lectura de
                  HUD; en teléfono la línea se oculta y el título cede renglón antes que el badge.
                  El badge no cambió ahí: ni su lógica ni su aspecto. */}
              {/* `flex-wrap` + `basis-[min-content]`: el título no se encoge por debajo de su
                  palabra más larga («TRANSMISIÓN»); si no entra junto al badge (hasta 357 px), el
                  badge baja a otra fila en vez de recortar la palabra.
                  RENGLÓN RESERVADO (2026-12-22): en 'cargando' el badge es solo el puntito y sí
                  entraba al lado; al llegar «OFFLINE» o «EN VIVO» bajaba de fila y corría 40 px
                  todo lo de abajo. Hasta 357 px —desde 358 las dos etiquetas entran al lado— el
                  título ocupa la fila entera (`basis-full`) y el badge nace abajo, con el alto que
                  tiene con etiqueta: 2rem (renglón de `text-sm` + `py-1.5`) + 2px de borde. Si
                  cambia el texto, el padding o la tipografía, hay que volver a medir el 358. */}
              <div className="mb-12 flex flex-wrap items-center gap-x-4 gap-y-3">
                <h2 className="titulo-seccion min-w-0 flex-1 basis-[min-content] max-[358px]:basis-full">Transmisión en Vivo</h2>
                <div className={`px-4 py-1.5 text-sm rounded-full flex items-center gap-2 backdrop-blur-sm max-[358px]:min-h-[calc(2rem+2px)] ${
                  streamStatus === 'online' 
                    ? 'bg-green-950/50 text-green-300 border border-green-800/40' 
                    : 'bg-gray-900/50 text-gray-400 border border-gray-800/40'
                }`}>
                  {/* El fondo del badge no distingue 'cargando' de 'offline' —los dos caen en la
                      rama gris de arriba— y está bien: lo que cambia entre esos dos estados es el
                      puntito, que en 'cargando' late, y la etiqueta, que en 'cargando' no está.
                      El latido va con `animate-pulse-slow` (la utilidad del proyecto, 3 s) y no
                      con el `animate-pulse` de Tailwind que usa 'online': el verde tiene que
                      llamar la atención, este gris solo indica que algo está pasando. */}
                  <div className={`w-3 h-3 rounded-full ${
                    streamStatus === 'online'
                      ? 'bg-green-400 animate-pulse'
                      : streamStatus === 'cargando'
                        ? 'bg-gray-500 animate-pulse-slow'
                        : 'bg-gray-500'
                  }`} />
                  {/* 'cargando' va SIN etiqueta, a propósito. Cualquier palabra acá dura los
                      milisegundos del fetch y se lee como un parpadeo, que es justo lo que el
                      tercer estado vino a sacar. Y una palabra tiene que ser falsa o vaga: el
                      badge todavía no sabe nada que decir.
                      Tampoco lleva `sr-only`: el esqueleto del player ya anuncia «Consultando el
                      estado de la transmisión», y repetirlo acá lo haría sonar dos veces.
                      Sin segundo hijo el `gap-2` del contenedor no aplica —solo separa elementos
                      existentes—, así que el puntito no queda con un hueco colgando al lado. */}
                  {streamStatus === 'cargando' ? null : streamStatus === 'online' ? 'EN VIVO' : 'OFFLINE'}
                </div>
              </div>

              {/* GRILLA (2026-12-18). Visor, chat y barra lateral son hijos DIRECTOS de la grilla
                  y desde `xl` se ubican a mano: visor en la fila 1 (columnas 1-2), chat en la
                  fila 2 (columnas 1-2) y la barra en la columna 3 de la fila 1. Así la fila 1 la
                  fija el visor y no visor + chat: la barra se estira solo hasta el borde inferior
                  de la tarjeta, el panel de horario absorbe la diferencia (`grow`) y el botón
                  queda anclado abajo, en línea con la tarjeta, en los tres estados del canal.
                  En offline y en cargando el chat no existe y la fila 2 tampoco: no queda un `gap`
                  colgando.
                  Abajo de `xl` todo se apila en el orden del DOM (visor → chat → horario →
                  botón).
                  POR QUÉ `xl` Y NO `lg`: a 1024 la columna lateral mide ~299 px, el título del
                  horario parte en dos renglones y la barra queda ~100 px más alta que el visor;
                  ningún ajuste de márgenes lo absorbe. Entre 1024 y 1279 el visor va a todo el
                  ancho y, debajo, horario y botón en dos columnas (ver la barra lateral). Desde 1280 el contenedor ya está en su tope (`max-w-6xl`): el visor
                  mide lo mismo a 1280 que a 1440 y el margen de la barra no cambia.
                  ⚠ EL MARGEN: la barra (título + panel + botón) tiene que caber en el alto del
                  visor, 495 px. Con dos filas de horario y la línea «Próxima transmisión» en dos
                  renglones (el caso más largo) ocupa 480: sobran 15. Una TERCERA fila no entra:
                  la fila crece y el botón queda 60 px abajo de la tarjeta (no se rompe nada, solo
                  se pierde la alineación). Medido con Playwright el 2026-12-18. */}
              <div className="grid gap-10 xl:grid-cols-3">
                {/* El visor —marco, reproductor, esqueleto, «Fuera de línea» y pie del canal—
                    vive en src/components/transmision/VisorTransmision.tsx desde el 2026-12-15.
                    Solo lee `streamStatus`: la lógica del estado se queda acá arriba. */}
                <div className="xl:col-span-2 xl:col-start-1 xl:row-start-1">
                  <VisorTransmision estado={streamStatus} canal={twitchChannel} />
                </div>

                {/* El chat se pinta SOLO en 'online', y entero —marco y encabezado incluidos—: un
                    cuadro rotulado «Chat de Twitch» sin chat adentro es peor que no tener la caja,
                    el mismo criterio con el que se fueron los embeds de Battlefy (ver el
                    comentario más abajo).
                    En 'cargando' TAMPOCO hay caja (2026-12-22). Antes se pintaba con un esqueleto,
                    suponiendo que así resolver el estado no movía nada. Era falso: el canal está
                    fuera de línea casi todo el tiempo, y en cada una de esas visitas la caja se
                    quitaba al llegar la respuesta y subía todo lo de abajo (−311 px a 375, −420
                    desde 1024; CLS de 0,29 a 0,38 leyendo la clasificación). Ahora, en el caso
                    común, el chat no mueve nada, y el costo queda en el raro: con el canal en vivo
                    la caja entra una vez y baja lo que tiene debajo, un solo desplazamiento. No le
                    pongas una reserva ni un esqueleto: devuelve el salto.
                    `animate-fade-in` es el mismo fundido (solo opacidad) con el que entra el
                    reproductor: la caja ocupa su alto desde el primer fotograma, la pausa de
                    <SeccionConPausa> no lo congela y con movimiento reducido aparece directa. */}
                {streamStatus === 'online' && (
                  <div className="animate-fade-in rounded-2xl overflow-hidden shadow-2xl shadow-black/60 bg-black/40 backdrop-blur-md border border-lqc-accent/15 xl:col-span-2 xl:col-start-1 xl:row-start-2">
                    <div className="flex items-center gap-2.5 bg-gradient-to-r from-gray-900/60 to-gray-800/40 px-5 py-4">
                      <span className="h-1.5 w-1.5 rotate-45 bg-lqc-accent" aria-hidden="true" />
                      <div className="font-medium">Chat de Twitch</div>
                    </div>
                    <div className="h-64 sm:h-80">
                      <iframe
                        src={`https://www.twitch.tv/embed/${twitchChannel}/chat?parent=${window.location.hostname}&darkpopout`}
                        height="100%"
                        width="100%"
                        className="border-0"
                        title="Twitch Chat"
                      />
                    </div>
                  </div>
                )}

                {/* Barra lateral. `flex-col` + el `grow` de adentro de HorarioTransmisiones: el
                    panel crece hasta llenar y el botón queda abajo con su alto natural. El botón
                    NO lleva `grow`: si lo llevara, se repartiría el sobrante y se estiraría.
                    `gap-6` y no los 40 px de antes: es parte del margen de arriba.
                    ENTRE 1024 Y 1279 (`lg:max-xl:`) es una grilla de dos columnas debajo del
                    visor: el horario a la izquierda y el botón a la derecha, de hasta 22rem y
                    anclado abajo (`items-end`), en línea con el pie del panel. Apilado ahí, el
                    botón medía 976 px de ancho y la sección 92 px más. */}
                <div className="flex flex-col gap-6 lg:max-xl:grid lg:max-xl:grid-cols-[1fr_minmax(0,22rem)] lg:max-xl:items-end lg:max-xl:gap-10 xl:col-start-3 xl:row-start-1">
                  {/* Panel de horario y botón al canal, cada uno en su archivo desde el
                      2026-12-15 (src/components/transmision/). El horario sale de
                      src/lib/horarioTransmisiones.ts; el botón lee `streamStatus` para su texto
                      y la convocatoria para su jerarquía. */}
                  <HorarioTransmisiones />
                  <BotonTwitch estado={streamStatus} canal={twitchChannel} />
                </div>
              </div>
            </div>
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
              <p className="text-lg text-gray-300 mb-8 max-w-2xl mx-auto leading-relaxed">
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
                <p className="text-sm text-gray-400">o escanea para registrarte</p>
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

        {/* Generador de carta de jugador.
            DESDE EL 2026-12-06 ES UNA INVITACIÓN, no un párrafo con un botón: el dueño dijo que
            «casi ni se nota» y no comunicaba que detrás hay algo divertido. Tarjeta de póster
            con un mazo de cartas de muestra a la derecha y los tres pasos en sustantivos.
            LA JERARQUÍA DEL BOTÓN DEPENDE DE LA CONVOCATORIA, y es la regla de siempre dicha
            de otra forma: una sola acción primaria por pantalla. Con inscripciones ABIERTAS la
            primaria es «Registrarme» (hero y «¿Vas a competir?») y esta queda SECUNDARIA para
            no competirle. Con inscripciones CERRADAS —hoy— esos dos CTA no se pintan y esta es
            la única acción de la portada, así que lleva el primario del canon.
            Sin fondo tintado de sección: la tarjeta ya trae su propio fondo. */}
        <Reveal>
          <section className="py-20">
            <div className="container mx-auto px-6 max-w-6xl">
              <h2 className="titulo-seccion mb-12">Arma tu carta de jugador</h2>

              {/* `group` engancha el abanico del mazo al pasar el mouse por la tarjeta entera. */}
              <div className="group relative overflow-hidden rounded-3xl border border-lqc-accent/25 bg-gradient-to-br from-lqc-800/50 via-lqc-900/70 to-black/80 shadow-lqc-xl backdrop-blur-md">
                <DecoradoPoster halo="derecha" esquinas={false} />

                <div className="relative grid items-center gap-10 p-8 md:grid-cols-[1fr_auto] md:gap-12 md:p-12">
                  <div className="min-w-0">
                    {/* EL RÓTULO (2026-12-18): una etiqueta HUD y no texto suelto —el dueño lo veía
                        «diminuto»—. Chaflán chico de `.hud-chaflan` (index.css), anillo y relleno
                        cian, rombo de acento y un filete que se apaga hacia la derecha. Medidas en
                        PX: bajo 768 la raíz baja a 14 px y un `text-xs` mediría 10,5. El texto
                        sigue siendo texto y sigue en mayúsculas por CSS, como antes: el lector
                        recibe lo mismo que recibía. */}
                    <div className="flex items-center gap-3">
                      <p className="hud-chaflan hud-chaflan-chico relative inline-flex shrink-0 items-center gap-2 px-[12px] py-[7px] font-mono text-[13px] font-semibold uppercase leading-none tracking-[0.2em] text-lqc-accent">
                        <span className="hud-chaflan-borde bg-lqc-accent/60" aria-hidden="true" />
                        <span className="hud-chaflan-relleno bg-lqc-accent/10" aria-hidden="true" />
                        <span className="relative size-[6px] shrink-0 rotate-45 bg-lqc-accent" aria-hidden="true" />
                        <span className="relative">Carta de jugador</span>
                      </p>
                      <span
                        className="h-px max-w-40 flex-1 bg-gradient-to-r from-lqc-accent/50 to-transparent"
                        aria-hidden="true"
                      />
                    </div>
                    {/* EL TEXTO: un gancho y una línea de apoyo, que son el POR QUÉ; los pasos de
                        abajo son el CÓMO. El gancho es un `<p>` y no un encabezado: es una frase de
                        la sección que abre el `<h2>`, no una subsección. Va en Orbitron, la voz de
                        póster, y crece por escalones (`lg`, `xl`) para caber en un renglón donde la
                        columna da. El acento va solo en «tu main». El brillo es `text-shadow`: los
                        tokens `--shadow-lqc*` son sombras de caja y no aplican a texto.
                        LA LÍNEA DE APOYO VA EN UNA CAJA HUD (2026-12-18): el dueño la leía como
                        «párrafo gris». Chaflán medio con anillo en degradado cian → azul, relleno
                        tintado de cian que se apaga hacia la derecha y una barra de acento a la
                        izquierda. Adentro, Inter semibold BLANCA a 16/17 px y no Orbitron: en
                        Orbitron la frase se iba a tres renglones y estiraba la tarjeta; en Inter
                        entra en dos desde `lg`. El acento va en «tu nombre en grande» y
                        «presumir», las dos ideas de la frase (que se vea, que se comparta); el
                        resto, en blanco. «Tu nombre en grande» no se parte (`whitespace-nowrap`):
                        a 768 quedaba «tu nombre en / grande», con el acento cortado en dos. La
                        frase habla del RESULTADO (arte, nombre, logo) y no repite los pasos: la
                        primera versión decía «Tu nick y el arte de tu campeón» y el revisor la
                        marcó por calcar los pasos 01 y 02. */}
                    <p className="mt-4 text-balance font-heading text-xl font-black leading-snug text-white lg:text-2xl xl:text-3xl">
                      Que todos sepan quién es{' '}
                      <span className="text-lqc-accent [text-shadow:0_0_18px_rgba(0,212,255,0.45)]">tu main</span>.
                    </p>
                    <div className="hud-chaflan hud-chaflan-medio relative mt-3 md:max-w-xl">
                      <span
                        className="hud-chaflan-borde bg-gradient-to-br from-lqc-accent/70 via-lqc-accent/25 to-lqc-500/50"
                        aria-hidden="true"
                      />
                      <span
                        className="hud-chaflan-relleno bg-gradient-to-r from-lqc-accent/[0.14] via-lqc-500/[0.07] to-black/20"
                        aria-hidden="true"
                      />
                      <span
                        className="absolute inset-y-[12px] left-0 w-[3px] bg-gradient-to-b from-lqc-accent to-lqc-500"
                        aria-hidden="true"
                      />
                      <p className="relative py-[11px] pl-[20px] pr-[16px] text-pretty text-[16px] font-semibold leading-snug text-white md:text-[17px]">
                        El arte de tu favorito, <span className="whitespace-nowrap text-lqc-accent">tu nombre en grande</span> y el
                        logo del LQC, listos para <span className="text-lqc-accent">presumir</span> en tus redes.
                      </p>
                    </div>

                    {/* LOS PASOS (2026-12-18): una SECUENCIA y no tres etiquetas. Cada uno lleva su
                        número en un hexágono con el acento (la silueta de `HEXAGONO`, la del emblema
                        del campeón y el botón de Twitch), un icono, el título y una frase de qué se
                        hace ahí, verificada contra /carta (Carta.tsx). Iconos: `Swords` y no
                        `Search` para el campeón —la lupa se leería como un buscador en la portada, y
                        la frase ya dice «búscalo»—; `PencilLine` para el nick, que se escribe;
                        `ImageDown` para el PNG, que es una imagen que te bajas (`Download` solo no
                        dice «imagen»).
                        DISPOSICIÓN: hasta `lg`, lista vertical con un filete que baja de un hexágono
                        al siguiente; la columna de texto mide 220 px a 320 y 374 a 768, y en tres
                        columnas de ~115 px ni el título «Tu carta en PNG» entraba en un renglón.
                        Desde `lg` (columna de 574 a 702 px, pasos de 183 a 226), tres columnas con
                        el filete y un chevrón en la fila del hexágono, que llevan el ojo al paso
                        siguiente. A 768 la lista vertical estira la tarjeta (el alto ya no lo fija el
                        mazo sino la columna, 408 px contra 280; el mazo queda centrado): es el precio
                        de que cada paso diga qué se hace. Agrandar el mazo ahí no sirve: a lo ancho
                        le quita columna al texto, que crece más; a lo alto, las cartas quedan flacas.
                        EL ORDEN es el del formulario de /carta (nick, después campeón, después
                        formato y descarga): con flechas entre pasos se lee como una secuencia, y
                        tiene que ser la de la herramienta.
                        Todo lo decorativo —números, iconos, filetes— va `aria-hidden`: la secuencia
                        la da el orden del DOM (`role="list"` porque el `list-style: none` del reset
                        le quita la semántica de lista en WebKit), y el título y su frase se leen
                        juntos en su `<li>`.
                        ⚠ ALTO: a 1440 la tarjeta mide ~473 px contra un tope de 481 (+15 % sobre
                        418, el pedido del dueño). Un renglón o un margen más lo pasa.
                        El texto de arriba dice para qué sirve la carta y esto cómo se hace: si se
                        toca uno de los dos, que no vuelvan a decir lo mismo. */}
                    <ol role="list" className="mt-5 grid gap-y-[14px] lg:mt-5 lg:grid-cols-3 lg:gap-x-3">
                      {[
                        { titulo: 'Tu nick', detalle: 'Escríbelo; si quieres, suma equipo o frase.', Icono: PencilLine },
                        { titulo: 'Tu campeón', detalle: 'Búscalo por nombre y elígelo de la lista.', Icono: Swords },
                        { titulo: 'Tu carta en PNG', detalle: 'Elige vertical u horizontal y descárgala.', Icono: ImageDown }
                      ].map(({ titulo, detalle, Icono }, i, pasos) => (
                        <li key={titulo} className="relative flex items-start gap-4 lg:flex-col lg:gap-2.5">
                          <div className="flex shrink-0 items-center lg:w-full" aria-hidden="true">
                            <span className="relative flex size-[36px] shrink-0 items-center justify-center [filter:drop-shadow(0_0_8px_rgba(0,212,255,0.35))]">
                              <span className={`absolute inset-0 bg-gradient-to-b from-lqc-accent to-lqc-500 ${HEXAGONO}`} />
                              <span className={`absolute inset-[1.5px] bg-gradient-to-b from-lqc-800 to-lqc-900 ${HEXAGONO}`} />
                              <span className="relative font-heading text-[15px] font-black leading-none text-lqc-accent">
                                {String(i + 1).padStart(2, '0')}
                              </span>
                            </span>
                            {i < pasos.length - 1 && (
                              <>
                                <span className="ml-3 hidden h-px flex-1 bg-gradient-to-r from-lqc-accent/60 to-lqc-accent/15 lg:block" />
                                <ChevronRight className="-ml-1 hidden size-4 shrink-0 text-lqc-accent/60 lg:block" />
                              </>
                            )}
                          </div>
                          {/* El filete vertical (hasta `lg`): del pie de este hexágono a 4 px del
                              siguiente, a través del hueco de 14 px entre pasos. */}
                          {i < pasos.length - 1 && (
                            <span
                              className="absolute left-[18px] top-[40px] -translate-x-1/2 -bottom-[10px] w-px bg-gradient-to-b from-lqc-accent/60 to-lqc-accent/10 lg:hidden"
                              aria-hidden="true"
                            />
                          )}
                          <div className="min-w-0 pt-[1px] lg:pt-0">
                            <p className="flex items-center gap-2 text-[15px] font-bold leading-tight text-white">
                              <Icono className="size-4 shrink-0 text-lqc-accent" aria-hidden="true" />
                              {titulo}
                            </p>
                            <p className="mt-1 text-balance text-[13px] leading-snug text-gray-300">{detalle}</p>
                          </div>
                        </li>
                      ))}
                    </ol>

                    <Link
                      to="/carta"
                      className={`${INSCRIPCIONES_ABIERTAS ? CLASE_CTA_SECUNDARIO : CLASE_CTA_PRIMARIO} mt-6 w-full sm:w-auto lg:mt-7`}
                    >
                      <IdCard className="w-5 h-5 shrink-0" aria-hidden="true" />
                      Crear mi carta
                      <ChevronRight className="w-5 h-5 shrink-0" aria-hidden="true" />
                    </Link>
                  </div>

                  {/* EL MAZO: tres cartas de muestra hechas con CSS, todo `aria-hidden` —es una
                      ilustración, no contenido—. No usa arte de campeones: eso pediría imágenes
                      de Riot en la portada, con su aviso legal, que vive en /carta. «TU NICK» es
                      un rótulo de muestra, no un dato.
                      En teléfono va ARRIBA del texto (`order-first`): es el gancho visual.
                      Movimiento: la carta del frente flota (`carta-flota`) y un brillo la cruza
                      cada tanto (`carta-brillo`); las dos de atrás se abren en abanico en hover.
                      Las dos animaciones son ciclos que terminan donde empiezan, así que la manta
                      de `prefers-reduced-motion` las deja en reposo (ver index.css). */}
                  <div
                    className="relative order-first mx-auto h-64 w-56 md:order-none md:h-80 md:w-64"
                    aria-hidden="true"
                  >
                    <div className="absolute inset-x-6 top-4 bottom-4 rounded-2xl border border-lqc-accent/20 bg-gradient-to-br from-lqc-700/60 to-lqc-900/90 shadow-lqc transition-transform duration-500 [transform:rotate(-11deg)_translateX(-22px)] group-hover:[transform:rotate(-17deg)_translateX(-44px)]" />
                    <div className="absolute inset-x-6 top-4 bottom-4 rounded-2xl border border-lqc-accent/20 bg-gradient-to-br from-lqc-600/50 to-lqc-900/90 shadow-lqc transition-transform duration-500 [transform:rotate(9deg)_translateX(22px)] group-hover:[transform:rotate(15deg)_translateX(44px)]" />

                    <div className="carta-flota absolute inset-x-6 top-4 bottom-4">
                      <div className="relative h-full w-full overflow-hidden rounded-2xl border border-lqc-accent/60 bg-gradient-to-b from-lqc-700 via-lqc-900 to-black shadow-lqc-lg">
                        {/* «Arte»: la copa sobre un halo, en el lugar donde va el campeón. */}
                        <div className="absolute inset-x-0 top-0 h-3/5 bg-[radial-gradient(ellipse_at_center,rgba(0,212,255,0.35),transparent_70%)]" />
                        <img
                          src="/assets/logo-copa.webp"
                          alt=""
                          loading="lazy"
                          className="absolute left-1/2 top-[14%] h-[42%] w-auto -translate-x-1/2 object-contain opacity-90"
                        />
                        <img
                          src="/assets/2 LQC.png"
                          alt=""
                          loading="lazy"
                          className="absolute left-3 top-2 h-8 w-auto object-contain"
                        />
                        <div className="absolute inset-x-0 bottom-0 p-4">
                          <div className="h-px w-full bg-gradient-to-r from-lqc-accent/80 to-transparent" />
                          <p className="mt-3 font-heading text-xl font-black uppercase tracking-[0.06em] text-white md:text-2xl">
                            Tu nick
                          </p>
                          <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.2em] text-lqc-accent">
                            Tu campeón
                          </p>
                        </div>
                        <div className="carta-brillo absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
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
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-5 lg:grid-cols-4 xl:grid-cols-5">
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
                      {/* Decorado de la celda, igual en reposo para las que enlazan y las
                          que no: cuatro esquinas de HUD, una línea que crece desde el centro
                          en hover y un brillo diagonal que cruza la celda cada 9 s.
                          El brillo lleva un retraso por posición, así que en vez de
                          encenderse todas a la vez se ve una ola que recorre el muro. Ver
                          `.patro-brillo` en index.css. */}
                      <span aria-hidden="true">
                        <span className={`${ESQUINA_PATROCINADOR} left-2 top-2 border-l border-t`} />
                        <span className={`${ESQUINA_PATROCINADOR} right-2 top-2 border-r border-t`} />
                        <span className={`${ESQUINA_PATROCINADOR} bottom-2 left-2 border-b border-l`} />
                        <span className={`${ESQUINA_PATROCINADOR} bottom-2 right-2 border-b border-r`} />
                        <span className="absolute bottom-0 left-1/2 h-px w-0 -translate-x-1/2 bg-gradient-to-r from-transparent via-lqc-accent to-transparent transition-all duration-500 group-hover:w-3/4" />
                        <span
                          className="patro-brillo absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-lqc-accent/10 to-transparent"
                          style={{ animationDelay: `${indice * 0.3}s` }}
                        />
                      </span>
                      <LogoPatrocinador src={sponsor.logo} />
                      {/* `text-sm` y no `text-xs`: index.css baja la raíz a 14px por debajo
                          de 768px, así que ahí `text-xs` rinde 10.5px reales. Es el único
                          texto de la celda y el que identifica a la marca cuando el logo no
                          carga — y, en las celdas sin sitio, todo lo que la celda comunica.
                          `font-medium` NO es decorativo: sin él, este texto HEREDA el peso
                          de su contenedor, y la regla base `a { font-weight: 500 }` de
                          index.css hace que las celdas enlazadas lo pinten en 500 y las que
                          no, en el 400 de `:root`. Con `font-synthesis: none` no hay nada que
                          lo disimule, y en una fila mezclada se ven dos pesos distintos lado
                          a lado sin que nadie haya interactuado — justo lo que este cambio
                          tiene que evitar. Va en 500 y no en 400 porque es el peso que las
                          celdas ya tenían cuando todas eran enlaces.
                          `gray-300` y no `gray-400` desde el 2026-12-06: sube de 7:1 a 12:1
                          sobre el azul del lienzo. */}
                      <span className="relative mt-4 text-center text-sm font-medium leading-snug text-gray-300 transition-colors duration-300 group-hover:text-white">
                        {sponsor.name}
                      </span>
                    </>
                  )

                  if (!navega) {
                    return (
                      <div key={sponsor.id} className={CLASE_CELDA_PATROCINADOR_BASE}>
                        {contenido}
                      </div>
                    )
                  }

                  return (
                    <a
                      key={sponsor.id}
                      href={sponsor.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      /* Arranca con el texto visible EXACTO —el nombre, que está en el <span>
                         de abajo— para no romper el control por voz (WCAG 2.5.3, "Label in
                         Name") y recién después avisa lo que el texto no dice. Misma fórmula
                         que los enlaces de comunidad de /registro. */
                      aria-label={`${sponsor.name} (abre en pestaña nueva)`}
                      className={CLASE_CELDA_PATROCINADOR_ENLACE}
                    >
                      {contenido}
                    </a>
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