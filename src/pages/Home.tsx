import { Link } from 'react-router-dom'
import { Twitch, Calendar, ChevronRight, UserPlus, IdCard } from 'lucide-react'
import { useState, useEffect } from 'react'
import Reveal from '../components/Reveal'
import Clasificacion from '../components/Clasificacion'
import { BloqueCampeon } from '../components/Campeon'
import DecoradoPoster from '../components/DecoradoPoster'
import { useTorneoAtak } from '../hooks/useTorneoAtak'
import { useBracketAtak } from '../hooks/useBracketAtak'
import { campeonDe } from '../lib/bracket'
import { INSCRIPCIONES_ABIERTAS } from '../lib/inscripciones'

/* Canon del CTA primario (AGENTS.md, "Canon del CTA primario"). Al ser un <a>/<Link> y no un
   <button> necesita dos cosas que la capa base de index.css no le da: `text-white` explícito
   —si no, `a { color: #66a3ff }` le pisa el texto y el contraste sobre azul se cae— y el
   anillo de foco, que index.css solo aplica a <button>. `after:hidden` mata la barra de
   gradiente de `a::after`, pensada para enlaces de texto, que en un botón queda colgando. */
/* `outline-hidden` y no `outline-none`: en Tailwind 4 `outline-none` compila a
   `outline-style: none` a secas, y como el anillo de foco es un `box-shadow` —que el modo de
   alto contraste forzado de Windows no pinta— el foco desaparecería del todo ahí.
   `outline-hidden` deja un outline transparente que ese modo sí convierte en visible. */
const CLASE_CTA_PRIMARIO =
  'after:hidden inline-flex items-center justify-center gap-3 px-8 py-4 rounded-xl ' +
  'bg-gradient-to-r from-lqc-700 to-lqc-500 hover:from-lqc-600 hover:to-lqc-400 ' +
  'font-medium text-white transition-all duration-300 shadow-lg shadow-blue-900/30 ' +
  'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-lqc-accent/60 ' +
  'focus-visible:ring-offset-2 focus-visible:ring-offset-black'

/* Secundario. Ojo con `bg-none`: acá NO hace nada. El gradiente de la capa base que AGENTS.md
   manda desactivar en los secundarios vive en `button { background: var(--gradient-primary) }`
   (index.css:152) y esto es un <a>, al que la base solo le toca `color` y el `::after`
   (index.css:124-149). Queda puesto porque la constante es compartida y salva el día que
   alguien se la pegue a un <button>, que es el caso que el documento describe.
   Lo que sí hace falta en un <a> es `text-gray-200`, que pisa `a { color: #66a3ff }`. */
const CLASE_CTA_SECUNDARIO =
  'after:hidden inline-flex items-center justify-center gap-3 px-8 py-4 rounded-xl ' +
  'bg-none bg-black/40 border border-blue-800/40 text-gray-200 ' +
  'hover:bg-blue-950/40 hover:border-blue-600/60 hover:text-white ' +
  'font-medium transition-all duration-300 ' +
  'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-lqc-accent/60 ' +
  'focus-visible:ring-offset-2 focus-visible:ring-offset-black'

/* La marca «//» de `.titulo-seccion` (index.css), en un <span> para poder ponerla a los dos
   lados de «Otoño 2026» en el hero. Mismo dibujo —un paralelogramo recortado cian → hueco →
   azul— y medidas en `em`, así escala con el texto de al lado. La de la derecha va en espejo,
   igual que la variante `titulo-centrado`. Decorado: siempre con `aria-hidden`. */
const MARCA_HUD =
  'h-[1em] w-[0.62em] shrink-0 ' +
  'bg-[linear-gradient(90deg,#00d4ff_0_42%,transparent_42%_58%,#0066ff_58%_100%)] ' +
  '[clip-path:polygon(45%_0,100%_0,55%_100%,0_100%)]'
const MARCA_HUD_ESPEJO =
  'h-[1em] w-[0.62em] shrink-0 ' +
  'bg-[linear-gradient(90deg,#0066ff_0_42%,transparent_42%_58%,#00d4ff_58%_100%)] ' +
  '[clip-path:polygon(0_0,55%_0,100%_100%,45%_100%)]'

/* Piezas del reproductor de «Transmisión en Vivo» (desde el 2026-12-07).
   ESQUINA_VISOR: las cuatro «L» del marco de visor, FUERA de la tarjeta (en `-2`), como el
   recuadro de una cámara. Van afuera y no adentro como en `DecoradoPoster` porque adentro
   pisarían el badge «EN VIVO» del reproductor, que está a 16 px de la esquina.
   ESCANEO: la banda de luz que baja por la pantalla en «Fuera de línea» y en el esqueleto de
   carga (`transmision-escaneo`, index.css: arranca y termina fuera de la caja). */
const ESQUINA_VISOR = 'pointer-events-none absolute h-6 w-6 border-lqc-accent/60'
const CLASE_ESCANEO =
  'transmision-escaneo pointer-events-none absolute inset-x-0 top-0 h-1/4 ' +
  'bg-gradient-to-b from-transparent via-lqc-accent/[0.07] to-transparent'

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
     del header, y duplicarlo en la otra carpeta serían 268 KB repetidos que el día que alguien
     reemplace la daga se actualizarían en un lado y en el otro no. La ruta absoluta desde
     `public/` funciona igual desde cualquier carpeta; lo que se pierde es la convención, y a
     cambio hay una sola fuente para el mismo logo.
     Sin tratamiento especial de ningún tipo: mismo objeto de cuatro campos que los otros
     nueve, así que hereda la misma tarjeta, la misma altura de logo y la misma decisión de
     `tieneSitioReal` —su url es https y no es el placeholder, así que la celda enlaza—. */
  { id: 9, name: 'ATAK.GG', logo: '/assets/logo-atakkgg.png', url: 'https://atakgg.revolution505.com/' },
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

/* Lo que ocupa el hueco del player cuando el canal NO está al aire.
   Reemplaza al iframe de Twitch, que en offline pinta su propio cartel gris —ajeno a la marca,
   en inglés y con la carátula del último VOD— justo debajo de un encabezado que dice
   «Transmisión en Vivo».
   Deliberadamente NO repite los horarios ni el botón «Ir al canal»: los dos ya están en la
   columna de la derecha, a la altura de este bloque en escritorio y a un scroll corto en
   móvil. Duplicarlos daría dos botones idénticos en la misma pantalla, y el día que se toque
   uno el otro queda distinto. Si algún día el sidebar se va, esto hay que revisarlo.
   Va como componente y no en línea porque la rama entera son ~35 líneas de decorado: dentro
   del ternario del player tapaba las otras dos ramas, que son las que hay que poder leer de un
   vistazo. Sin props: no depende de `twitchChannel` justamente porque no lleva el botón.
   Las cuatro capas de textura van con `aria-hidden`: son fondo, no contenido. El único texto
   real es el título y su línea de apoyo. */
function BloqueSinTransmision() {
  return (
    <div className="relative aspect-video overflow-hidden bg-gradient-to-br from-lqc-900/60 via-black to-black">
      {/* Trama de puntos: era el motivo del fondo de todas las páginas públicas, y queda acá
          para que el bloque se lea como parte del sitio y no como un cuadro pegado. Del fondo
          se retiró el 2026-09-16, junto con la copa continua, por el lienzo azul —blanco al 3 %
          sobre azul sube la luminancia de toda la pantalla—; acá vive sobre el negro propio del
          bloque y no tiene ese problema. */}
      <div
        className="absolute inset-0 opacity-[0.06] bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:22px_22px]"
        aria-hidden="true"
      />
      {/* Franjas diagonales, el recurso de cualquier gráfica de esports. Al 8 % de un azul de
          la paleta: tiene que leerse como textura al pasar, no competir con el título. */}
      <div
        className="absolute inset-0 bg-[repeating-linear-gradient(115deg,transparent_0px,transparent_28px,rgba(0,102,255,0.08)_28px,rgba(0,102,255,0.08)_30px)]"
        aria-hidden="true"
      />
      {/* Halo azul detrás del texto: es lo que despega el título del fondo y da el volumen que
          un rectángulo plano no tiene. Sobredimensionado y centrado para que el degradado
          muera antes de llegar a los bordes y no se vea el corte. */}
      <div
        className="absolute left-1/2 top-1/2 h-[140%] w-[140%] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(ellipse_at_center,rgba(0,102,255,0.25),transparent_65%)]"
        aria-hidden="true"
      />
      {/* Filo superior en degradado, el mismo gesto que la barra vertical del encabezado. */}
      <div
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-lqc-accent/40 to-transparent"
        aria-hidden="true"
      />
      {/* Desde el 2026-12-07: la banda de escaneo que baja por la pantalla y, arriba a la
          izquierda, la lectura de HUD «Sin señal» con su punto apagado. La etiqueta repite lo
          que dice el título, así que va `aria-hidden`, y solo desde `sm`: en 375 px la caja
          mide 184 px de alto y chocaba con el ícono. */}
      <div className={CLASE_ESCANEO} aria-hidden="true" />
      <div
        className="absolute left-4 top-4 hidden items-center gap-2 font-mono text-[11px] uppercase tracking-[0.25em] text-gray-400 sm:flex"
        aria-hidden="true"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-gray-500" />
        Sin señal
      </div>

      <div className="relative flex h-full flex-col items-center justify-center gap-3 px-6 text-center sm:gap-4">
        {/* El radar (2026-12-07): un barrido cónico que gira alrededor del ícono, sobre un aro
            fijo, y una onda que sale del ícono y se apaga. «Buscando señal», sin decirlo.
            `transmision-radar` y `transmision-onda` están en index.css y son seguras con
            movimiento reducido (ver el comentario de allá). Todo `aria-hidden`. */}
        <span className="relative flex items-center justify-center">
          <span className="absolute -inset-2.5 rounded-full border border-lqc-accent/10 sm:-inset-5" aria-hidden="true" />
          <span
            className="transmision-radar absolute -inset-2.5 rounded-full bg-[conic-gradient(from_0deg,transparent_0deg,transparent_270deg,rgba(0,212,255,0.28)_360deg)] sm:-inset-5"
            aria-hidden="true"
          />
          <span className="transmision-onda absolute inset-0 rounded-full border border-lqc-accent/50" aria-hidden="true" />
          <span className="relative flex h-11 w-11 items-center justify-center rounded-full border border-lqc-accent/30 bg-lqc-900/60 shadow-lg shadow-lqc-500/20 sm:h-14 sm:w-14">
            {/* Anillo que respira. `animate-pulse-slow` es la utilidad del propio proyecto
                (index.css) y no el `animate-pulse` de Tailwind: 3 s en vez de 2 y sin bajar de
                0.7 de opacidad — acá es una señal de vida discreta, no un elemento cargando.
                La regla global de `prefers-reduced-motion` de index.css ya la desactiva sola. */}
            <span
              className="absolute inset-0 rounded-full border border-lqc-accent/20 animate-pulse-slow"
              aria-hidden="true"
            />
            <Twitch className="h-5 w-5 text-lqc-accent sm:h-7 sm:w-7" aria-hidden="true" />
          </span>
        </span>

        {/* El <h3> toma Orbitron y el peso 700 de la regla base de index.css (h1–h6), que es la
            tipografía de títulos de la marca. Se queda en 700 a propósito: desde el 2026-12-06
            index.html carga Orbitron también en 800 y 900 (para `.titulo-seccion`), pero esta
            sección no se tocó en ese cambio. El volumen sale del tamaño, las mayúsculas y el
            `tracking`.
            El texto va en minúsculas en el JSX y lo pone en caja alta el `uppercase`: así un
            lector de pantalla lee «Fuera de línea» y no deletrea las mayúsculas.
            `tracking` explícito porque la regla base de h1–h6 trae `-0.025em`, que en un título
            corto en caja alta apelmaza las letras — acá tiene que abrirse, no cerrarse.
            Escala verificada contra el caso más angosto: en 375 px la caja 16:9 mide 184 px de
            alto y ~279 px útiles de ancho, y con `text-2xl` el título entra en UNA línea. */}
        <h3 className="relative text-2xl uppercase tracking-[0.08em] bg-gradient-to-b from-white via-blue-100 to-lqc-accent bg-clip-text text-transparent sm:text-4xl sm:tracking-[0.14em] md:text-5xl">
          Fuera de línea
        </h3>

        <span
          className="h-px w-24 bg-gradient-to-r from-transparent via-lqc-accent/70 to-transparent sm:w-32"
          aria-hidden="true"
        />

        {/* Los días SÍ salen de `streamSchedule` (Martes y Jueves) — están escritos acá y no
            leídos del array porque esto es una frase, no una tabla: el sidebar ya muestra el
            dato completo con horarios. Si algún día cambian los días de transmisión, esta línea
            hay que tocarla a mano; es la razón de este comentario.
            No promete fecha, rival ni hora: nada de eso está confirmado en el repo. */}
        <p className="max-w-md text-xs text-gray-400 sm:text-sm">
          Transmitimos martes y jueves. Nos vemos en la próxima fecha.
        </p>
      </div>
    </div>
  )
}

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
     siguientes del intervalo reemplazan un estado ya resuelto por otro, sin pasar por el
     esqueleto, así que el player no parpadea una vez por minuto. */
  const [streamStatus, setStreamStatus] = useState<'online' | 'offline' | 'cargando'>('cargando')
  const twitchChannel = "lqroc"

  /* Clasificación en vivo del split, de la API pública de ATAK. Nunca lanza ni escribe en
     consola; si falla, `torneo` se queda en null y la sección entera no se pinta. */
  const { torneo, cargando: cargandoTorneo } = useTorneoAtak()

  /* El campeón del split sale de la FINAL del bracket, que es otro endpoint y otro sondeo
     (el mismo hook que usa /torneos). Si falla o todavía no hay final con ganador,
     `campeonato` es null y la portada queda como estaba. */
  const { partidas } = useBracketAtak()
  const campeonato = partidas === null ? null : campeonDe(partidas)
  
  const streamSchedule = [
    { day: 'Martes', time: '20:30 - 22:00', type: 'Grupos' },
    { day: 'Jueves', time: '21:00 - 22:00', type: 'Grupos' },
    
  ]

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

      /* Aborta la anterior antes de lanzar la nueva: si una respuesta se demora más que el
         intervalo, no se apilan ni pueden resolverse fuera de orden y pisarse entre sí. */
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
           Sin logs: el invariante de cero salida por consola vale para todo `src/`. */
        if (montado) setStreamStatus('offline')
      } finally {
        clearTimeout(corte)
      }
    }

    consultarEstado()
    const interval = setInterval(consultarEstado, 60000)
    return () => {
      montado = false
      enVuelo?.abort()
      clearInterval(interval)
    }
  }, [])

  return (
    <div className="min-h-screen text-white">
      {/* Contenido principal */}
      <div className="relative z-10">
        {/* Hero - más limpio y centrado */}
        <section className="pt-28 pb-16 md:py-40">
          <div className="container mx-auto px-6 max-w-5xl text-center">
            <div className="flex flex-col items-center gap-6">
              {/* `animate-hero-glow` REEMPLAZA a `drop-shadow-xl`, no se suma. Las dos escriben
                  la propiedad `filter`, que es una sola: con ambas puestas gana la que el
                  bundle emita última dentro de `@layer utilities`, o sea que el resultado
                  dependería del orden de compilación. El glow azul es lo que se quiere
                  dominante, así que es el único filtro.
                  La clase vive en index.css —keyframe, token y utilidad— y NO en un <style>
                  al final de este archivo, que es como estuvo `animate-float-slow`, repetido en
                  seis páginas hasta que la copa de fondo se mudó a LayoutPublico. Ver el
                  comentario de la regla allá. */}
              <div className="flex items-center justify-center gap-6 flex-wrap">
                <img
                  src="/assets/2 LQC.png"
                  alt="LQC Querétaro Logo"
                  className="h-24 md:h-32 w-auto object-contain animate-hero-glow"
                />
                <img
                  src="/assets/logo-copa.webp"
                  alt="Copa LQC"
                  className="h-20 md:h-28 w-auto object-contain animate-hero-glow"
                />
              </div>
              
              {/* TÍTULO DE PORTADA (2026-12-07). Compuesto como la portada de un torneo, en tres
                  pisos: el nombre oficial chico arriba, «LQC» como pieza central y la temporada
                  abajo entre dos marcas «//». Es la energía de `.titulo-seccion` —Orbitron 900 en
                  mayúsculas, degradado blanco → cian claro, glow por `drop-shadow`— pero NO usa
                  esa clase: aquella arma una sola línea con su línea a la derecha, y esto son
                  tres piezas de tamaños distintos. Desde este cambio el hero de Home ya no sigue
                  el canon de h1 de las otras seis páginas (ver AGENTS.md, «Canon del título de
                  hero»): es la portada.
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
                  de distancia. Con esto la portada se queda sin CTA primario y el de la
                  carta de jugador pasa a ser la única acción — es correcto, es la única
                  que sigue siendo posible. */}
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
        <Reveal>
          <section className="py-20">
            <div className="container mx-auto px-6 max-w-6xl">
              {/* Desde el 2026-12-07 el <h2> usa el título de sección del resto de la portada
                  (el dueño pidió «más vida» acá). `flex-1 min-w-0` hace que la línea del
                  `::after` corra hasta el badge de estado, que queda a la derecha como lectura de
                  HUD; en teléfono la línea se oculta y el título cede renglón antes que el badge.
                  El badge no se tocó: ni su lógica ni su aspecto. */}
              {/* `flex-wrap` + `basis-[min-content]`: el título no se encoge por debajo de su
                  palabra más larga («TRANSMISIÓN»); si no entra junto al badge (≈320 px), el
                  badge baja a otra fila en vez de recortar la palabra. */}
              <div className="mb-12 flex flex-wrap items-center gap-x-4 gap-y-3">
                <h2 className="titulo-seccion min-w-0 flex-1 basis-[min-content]">Transmisión en Vivo</h2>
                <div className={`px-4 py-1.5 text-sm rounded-full flex items-center gap-2 backdrop-blur-sm ${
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

              <div className="grid lg:grid-cols-3 gap-10">
                <div className="lg:col-span-2 space-y-10">
                  {/* Marco de visor (2026-12-07): las cuatro «L» afuera de la tarjeta y, en su filo
                      de arriba, una chispa que lo recorre (`transmision-chispa`). Es el mismo en
                      los tres estados: no lee `streamStatus`. El filo va con `z-10` y
                      `pointer-events-none` para pasar por encima del iframe sin robarle clics. */}
                  <div className="relative">
                    <div aria-hidden="true">
                      <span className={`${ESQUINA_VISOR} -left-2 -top-2 rounded-tl-lg border-l-2 border-t-2`} />
                      <span className={`${ESQUINA_VISOR} -right-2 -top-2 rounded-tr-lg border-r-2 border-t-2`} />
                      <span className={`${ESQUINA_VISOR} -bottom-2 -left-2 rounded-bl-lg border-b-2 border-l-2`} />
                      <span className={`${ESQUINA_VISOR} -bottom-2 -right-2 rounded-br-lg border-b-2 border-r-2`} />
                    </div>
                  <div className="relative rounded-2xl overflow-hidden shadow-2xl shadow-black/60 bg-black/60 backdrop-blur-md border border-lqc-accent/15">
                    <div
                      className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px overflow-hidden bg-gradient-to-r from-transparent via-lqc-500/50 to-transparent"
                      aria-hidden="true"
                    >
                      <div className="transmision-chispa absolute inset-y-0 -left-1/4 w-1/4 bg-gradient-to-r from-transparent via-lqc-accent to-transparent" />
                    </div>
                    {/* Tres ramas para el MISMO hueco 16:9, y por eso las tres llevan
                        `aspect-video`: así la columna mide igual en los tres estados y resolver
                        el estado no empuja el resto de la página.
                        El pie de la tarjeta (LQROC / Canal oficial / Idioma) queda AFUERA del
                        condicional a propósito: identifica al canal, y el canal existe transmita
                        o no. */}
                    {streamStatus === 'online' ? (
                      <div className="relative aspect-video">
                        <iframe
                          src={`https://player.twitch.tv/?channel=${twitchChannel}&parent=${window.location.hostname}&autoplay=true`}
                          height="100%"
                          width="100%"
                          allowFullScreen
                          className="border-0"
                          title="Twitch Stream"
                        />
                        {/* Este badge perdió su ternario, no su apariencia: la rama entera solo se
                            pinta con el canal al aire, así que la variante gris «⚪ OFFLINE» era
                            código muerto —nunca podría verse—. Lo que se ve en pantalla es
                            idéntico a lo que se veía antes en estado 'online'. */}
                        <div className="absolute top-4 left-4">
                          <div className="px-4 py-1.5 rounded-full text-sm font-medium shadow-lg bg-red-600 text-white">
                            🔴 EN VIVO
                          </div>
                        </div>
                      </div>
                    ) : streamStatus === 'cargando' ? (
                      /* Esqueleto NEUTRO. No dice «EN VIVO» ni «FUERA DE LÍNEA» porque en este
                         punto todavía no se sabe: cualquiera de las dos sería una afirmación que
                         la respuesta puede desmentir medio segundo después.
                         Sin texto visible —un cartel de "cargando" que dura 300 ms es ruido—;
                         lo que hay para un lector de pantalla va en el `sr-only`, y el resto es
                         decoración con `aria-hidden`. */
                      <div className="relative aspect-video bg-black/70">
                        <div
                          className="absolute inset-0 animate-pulse bg-gradient-to-br from-white/5 via-white/2 to-transparent"
                          aria-hidden="true"
                        />
                        <div className={CLASE_ESCANEO} aria-hidden="true" />
                        <div className="relative flex h-full items-center justify-center">
                          <span
                            className="h-9 w-9 animate-spin rounded-full border-2 border-white/15 border-t-lqc-accent/70 sm:h-11 sm:w-11"
                            aria-hidden="true"
                          />
                          <span className="sr-only">Consultando el estado de la transmisión</span>
                        </div>
                      </div>
                    ) : (
                      <BloqueSinTransmision />
                    )}
                    <div className="p-5 bg-gradient-to-t from-black/80 to-transparent">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-lqc-900/40 to-blue-900/40 border border-lqc-accent/20 flex items-center justify-center">
                            <Twitch className="w-6 h-6 text-lqc-accent" />
                          </div>
                          <div>
                            <div className="font-medium">LQROC</div>
                            <div className="text-sm text-gray-400">Canal oficial LQC</div>
                          </div>
                        </div>
                        {/* `gray-400` y no `gray-500`: a `text-sm` el 500 no llega a AA. */}
                        <div className="text-sm text-gray-400 hidden sm:block">
                          Idioma: Español
                        </div>
                      </div>
                    </div>
                  </div>
                  </div>

                  {/* El chat desaparece ENTERO en offline —marco y encabezado incluidos—, no solo
                      el iframe: un cuadro rotulado «Chat de Twitch» con un panel vacío adentro es
                      peor que no tener la caja, el mismo criterio con el que se fueron los embeds
                      de Battlefy (ver el comentario más abajo).
                      En 'cargando' sí se conserva el marco, con un esqueleto en lugar del iframe.
                      Es a propósito: la mayoría de las visitas terminan en un estado u otro, y
                      dejando la caja puesta la transición a 'online' cambia el contenido sin mover
                      nada de lugar. Si termina en offline, la caja se va una sola vez. */}
                  {streamStatus !== 'offline' && (
                    <div className="rounded-2xl overflow-hidden shadow-2xl shadow-black/60 bg-black/40 backdrop-blur-md border border-lqc-accent/15">
                      <div className="flex items-center gap-2.5 bg-gradient-to-r from-gray-900/60 to-gray-800/40 px-5 py-4">
                        <span className="h-1.5 w-1.5 rotate-45 bg-lqc-accent" aria-hidden="true" />
                        <div className="font-medium">Chat de Twitch</div>
                      </div>
                      <div className="h-64 sm:h-80">
                        {streamStatus === 'online' ? (
                          <iframe
                            src={`https://www.twitch.tv/embed/${twitchChannel}/chat?parent=${window.location.hostname}&darkpopout`}
                            height="100%"
                            width="100%"
                            className="border-0"
                            title="Twitch Chat"
                          />
                        ) : (
                          <div
                            className="h-full animate-pulse bg-gradient-to-b from-white/4 to-transparent"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Sidebar sigue similar pero más limpio */}
                <div className="space-y-10">
                  {/* Horario */}
                  <div className="space-y-6">
                    <div className="flex items-center gap-4">
                      <Calendar className="w-6 h-6 text-lqc-accent" aria-hidden="true" />
                      <h3 className="text-xl font-medium">Horario de Transmisiones</h3>
                    </div>
                    {/* Panel de horario (2026-12-07): franjas y filo de póster, cada día como
                        rótulo de HUD y la hora en su caja. La hora en Inter con `tabular-nums`:
                        el 0 de Orbitron lleva barra y a este tamaño se lee «Ø». */}
                    <div className="relative overflow-hidden rounded-2xl border border-lqc-accent/15 bg-black/30 p-6 backdrop-blur-sm">
                      <div aria-hidden="true">
                        <div className="absolute inset-0 bg-[repeating-linear-gradient(115deg,transparent_0px,transparent_22px,rgba(0,102,255,0.07)_22px,rgba(0,102,255,0.07)_24px)]" />
                        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-lqc-accent/50 to-transparent" />
                      </div>
                      <div className="relative space-y-4">
                        {streamSchedule.map((schedule, i) => (
                          <div key={i} className="flex justify-between items-center gap-4 py-2 border-b border-white/5 last:border-0">
                            <div className="flex items-center gap-3">
                              <span className="h-2 w-2 shrink-0 rotate-45 bg-lqc-accent shadow-[0_0_10px_rgba(0,212,255,0.6)]" aria-hidden="true" />
                              <div>
                                <div className="font-heading text-sm font-bold uppercase tracking-[0.12em] text-white">{schedule.day}</div>
                                <div className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.2em] text-gray-400">{schedule.type}</div>
                              </div>
                            </div>
                            <div className="shrink-0 rounded-lg border border-white/10 bg-black/50 px-3 py-1.5 text-sm font-medium tabular-nums text-gray-200">{schedule.time}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Ir al canal. Pasó de primario a SECUNDARIO: llevaba el gradiente del canon
                      —el que marca la acción principal de una pantalla— siendo el único CTA de
                      la portada, así que la acción más destacada del sitio mandaba a Twitch en
                      vez de al registro. Sigue acá y sigue siendo útil; lo que cambia es la
                      jerarquía. */}
                  <div>
                    <a
                      href={`https://www.twitch.tv/${twitchChannel}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Ir al canal de Twitch de LQC (abre en pestaña nueva)"
                      className={`${CLASE_CTA_SECUNDARIO} w-full`}
                    >
                      <Twitch className="w-5 h-5 shrink-0" aria-hidden="true" />
                      Ir al canal de Twitch
                      <ChevronRight className="w-5 h-5 shrink-0" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </Reveal>

        {/* CAMPEÓN DEL SPLIT (desde el 2026-12-06). Antes de la clasificación porque es el
            resultado que cierra la temporada, y la tabla es el camino hasta ahí. Sin tinte
            de fondo: el tinte lo lleva la clasificación de abajo, y dos bandas tintadas
            seguidas se leerían como una sola. Como ella, el <section> y el <h2> viven DENTRO
            del componente: sin campeón no se pinta nada y el <Reveal> queda en un <div>
            vacío. */}
        <Reveal>
          <BloqueCampeon campeonato={campeonato} />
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
          <Clasificacion variante="compacta" torneo={torneo} cargando={cargandoTorneo} />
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
              <h2 className="titulo-seccion mb-12">Armá tu carta de jugador</h2>

              {/* `group` engancha el abanico del mazo al pasar el mouse por la tarjeta entera. */}
              <div className="group relative overflow-hidden rounded-3xl border border-lqc-accent/25 bg-gradient-to-br from-lqc-800/50 via-lqc-900/70 to-black/80 shadow-lqc-xl backdrop-blur-md">
                <DecoradoPoster halo="derecha" esquinas={false} />

                <div className="relative grid items-center gap-10 p-8 md:grid-cols-[1fr_auto] md:gap-12 md:p-12">
                  <div className="min-w-0">
                    <p className="font-mono text-xs uppercase tracking-[0.3em] text-lqc-accent">
                      Carta de jugador
                    </p>
                    <p className="mt-4 text-lg text-gray-200 leading-relaxed md:max-w-xl">
                      Elegí tu campeón, poné tu nick y descargá una carta con los colores del LQC
                      para compartir en tus redes.
                    </p>

                    {/* Los tres pasos, en SUSTANTIVOS: el texto de arriba ya dice qué hacer, y
                        así esta lista no toma partido entre «elegí» y «elige». */}
                    <ol className="mt-8 grid gap-3 sm:grid-cols-3">
                      {['Tu campeón', 'Tu nick', 'Tu carta en PNG'].map((paso, i) => (
                        <li
                          key={paso}
                          className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/30 px-4 py-3"
                        >
                          <span
                            className="font-heading text-lg font-black text-lqc-accent [filter:drop-shadow(0_0_8px_rgba(0,212,255,0.5))]"
                            aria-hidden="true"
                          >
                            {String(i + 1).padStart(2, '0')}
                          </span>
                          <span className="text-sm font-medium text-gray-100">{paso}</span>
                        </li>
                      ))}
                    </ol>

                    <Link
                      to="/carta"
                      className={`${INSCRIPCIONES_ABIERTAS ? CLASE_CTA_SECUNDARIO : CLASE_CTA_PRIMARIO} mt-8 w-full sm:w-auto`}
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