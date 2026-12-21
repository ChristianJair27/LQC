import { Link } from 'react-router-dom'
import { Twitch, Facebook, Mail, MapPin, ArrowUpRight, Lock, Info } from 'lucide-react'
import { INSCRIPCIONES_ABIERTAS } from '../../lib/inscripciones'
import { DISCORD_URL, TWITCH_URL } from '../../lib/enlaces'
import IconoDiscord from '../IconoDiscord'

/* Enlaces de las listas de Navegación y Recursos. Quedan en constantes para que las dos
   listas compartan el aspecto sin copiar la cadena.
   Desde el 2026-12-06 en `gray-400` y no `gray-500`: a `text-sm` sobre negro el 500 da
   ~4.3:1, bajo el 4.5:1 de AA; el 400 da ~7.6:1. En hover el enlace se corre 4 px y se
   enciende un rombo cian a su izquierda.
   Hover SOLO con mouse (`pointer-fine:`, igual que el rombo): con el `hover:` a secas, un
   táctil que declara `hover: hover` dejaba el texto blanco y corrido tras el toque, y el pie
   no se desmonta al navegar. Transición solo del desplazamiento; el blanco entra sin
   fundido. `relative` explícito porque el rombo `absolute` se ubica contra el enlace. El
   anillo de foco es el del resto del sitio. */
const CLASE_ENLACE =
  'relative text-sm text-gray-400 pointer-fine:hover:text-white pointer-fine:hover:translate-x-1 transition-transform duration-300 flex items-center gap-2.5 group rounded-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-lqc-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-black'

/* EL ROMBO, DESDE QUE ESTÁN LOS EMOJIS (2026-12-16). Antes era un rombo gris fijo delante de
   cada enlace que se volvía cian en hover. Con el emoji delante, rombo + emoji eran dos
   marcas seguidas por renglón, y la columna se leía recargada (comparado en capturas). El
   rombo quedó SOLO para el hover y el foco de teclado: invisible en reposo, aparece en cian
   a la izquierda del emoji. Va `absolute` contra el enlace (`relative` en CLASE_ENLACE),
   así que no ocupa sitio ni corre el texto, y cae en el margen de la columna: a 320 px su
   caja queda a ~1,75 px del borde de la pantalla y la punta girada a ~0,7 px, sin salirse.
   Solo `opacity`. El hover va con `pointer-fine:` además del `@media (hover: hover)` que
   ya pone `group-hover:`: un táctil que dice `hover: hover` lo dejaría pegado tras el
   toque. El foco de teclado va aparte y sin esa condición. */
const CLASE_PUNTO_HOVER =
  'absolute -left-3.5 top-1/2 size-1.5 -translate-y-1/2 rotate-45 bg-lqc-accent opacity-0 transition-opacity duration-300 pointer-fine:group-hover:opacity-100 group-focus-visible:opacity-100'

/* EMOJI DE CADA ENLACE (2026-12-16, pedido del dueño). Reglas:
   · `aria-hidden`: el texto ya nombra el destino. Sin eso el lector diría «casa, Inicio»,
     y el nombre accesible del enlace dejaría de ser el texto visible.
   · ANCHO FIJO (`w-5`, centrado): cada emoji mide distinto, y sin la caja fija el texto de
     cada renglón arrancaría en otra x. Medido: todos los textos alineados al píxel.
   · Tamaño en `em` (0,9 del enlace): sigue al `text-sm`, que con el root de 14 px de móvil
     mide 12,25 px.
   · `font-family` con las fuentes de emoji de cada sistema y SIN cargar ninguna: Segoe UI
     Emoji en Windows, Apple Color Emoji en macOS/iOS, Noto Color Emoji en Android/Linux.
     ⚠ EL ASPECTO VARÍA según el sistema: el mismo código se dibuja distinto en cada uno
     (revisado solo en Chrome/Windows). No es un defecto; si algún emoji se viera mal en
     un sistema, cambiarlo por otro sencillo, nunca por una imagen.
   · Solo emojis de un código (más el selector U+FE0F en el cuadro y el sobre, que pide la
     versión a color): nada de banderas, tonos de piel ni secuencias ZWJ, que en sistemas viejos se
     desarman en dos o tres dibujos.
   Escritos con escapes `\u{…}` para que el archivo no dependa de que el editor guarde bien
   un carácter fuera del plano básico. */
const CLASE_EMOJI =
  "w-5 shrink-0 text-center text-[0.9em] leading-none [font-family:'Segoe_UI_Emoji','Apple_Color_Emoji','Noto_Color_Emoji',sans-serif]"

function Emoji({ simbolo }: { simbolo: string }) {
  return (
    <span aria-hidden="true" className={CLASE_EMOJI}>
      {simbolo}
    </span>
  )
}

/* Encabezado de columna: el mismo «//» del título de sección (`.titulo-seccion`) pero en
   chico y hecho con un `before:`, porque acá el <h4> tiene que seguir siendo text-sm. */
const CLASE_ENCABEZADO =
  "flex items-center gap-2.5 text-sm font-bold text-white uppercase tracking-[0.2em] " +
  "before:content-[''] before:h-3.5 before:w-1.5 before:-skew-x-[20deg] before:bg-gradient-to-b before:from-lqc-accent before:to-lqc-500"

/* Botonera de iconos de "Conectar". En constante porque son cuatro enlaces con la misma
   caja; el de Twitch además le suma `group` para su punto pulsante.
   `after:hidden` desactiva la barra de gradiente que la regla base `a::after` de index.css
   dibuja al 100% del ancho en hover: pensada para enlaces de texto, en estos botones
   cuadrados con borde quedaba colgando 2px por debajo de la caja. Mismo parche —y misma
   razón— que `CLASE_ENLACE_COMUNIDAD` en Registro.tsx. */
/* Reskin del 2026-12-06: borde azul, ícono en gray-400 (el 500 no llegaba a 4.5:1) y en
   hover se enciende en cian con la sombra de marca y sube 2 px. ⚠ La CAJA no cambia: `p-2`,
   borde de 1 px e ícono `w-5` siguen dando los 38 px por botón de los que sale la cuenta de
   188 px de la grilla de abajo. Si tocás padding, borde o tamaño de ícono, rehacé esa cuenta. */
const CLASE_ICONO =
  'after:hidden p-2 border border-blue-900/60 bg-white/[0.02] text-gray-400 hover:text-lqc-accent hover:border-lqc-accent/60 hover:shadow-lqc hover:-translate-y-0.5 transition-all duration-300 rounded-lg'

/* El <ScrollToTop> global (components/ScrollToTop.tsx) ya sube al tope en cada cambio de ruta,
   Header incluido. Estos onClick cubren lo único que ese efecto no ve: el pie se renderiza en
   las mismas rutas a las que apuntan, así que pulsarlos estando ya en el destino no cambia el
   `pathname` y el efecto no corre. Scroll instantáneo, mismo criterio que el global. */
const irAlTope = () => window.scrollTo({ top: 0 })

/* Navegación: los mismos destinos que `navItems` de Header.tsx MENOS /registro, que se mudó
   al bloque "Recursos" de acá abajo (ver el comentario de ahí para el porqué). Son 5 de los
   6; el que falta no desapareció del pie, cambió de columna.
   Si se agrega o renombra una página hay que tocar los dos lugares (ver AGENTS.md, "Reglas
   de trabajo"). */
const NAVEGACION = [
  { label: 'Inicio', to: '/', emoji: '\u{1F3E0}' }, // casa
  { label: 'Torneos', to: '/torneos', emoji: '\u{1F3C6}' }, // trofeo
  { label: 'Galería', to: '/galeria', emoji: '\u{1F5BC}\u{FE0F}' }, // cuadro
  { label: 'Acerca', to: '/acerca', emoji: '\u{1F4A1}' }, // foco
  { label: 'Contacto', to: '/contacto', emoji: '\u{2709}\u{FE0F}' } // sobre
]

/* BLOQUE "RECURSOS": vuelve, pero solo con destinos que EXISTEN.
   Se había ido entero (f18aa5b) porque cuatro de sus cinco ítems —Reglamento, Calendario,
   Estadísticas y FAQ— apuntaban a '#'. Ahora el reglamento es un PDF real en public/, así que
   la sección tiene una razón de ser propia. Calendario, Estadísticas y FAQ SIGUEN AFUERA: la
   regla no cambió —un enlace a '#' no es un placeholder, es una promesa rota que el usuario
   descubre recién al hacer clic— y vuelven de a una, cuando cada página exista.

   «Registro» se MUDÓ acá desde Navegación; no está duplicado. El quinto ítem de la sección
   original era exactamente esa duplicación, y era la otra mitad del argumento para borrarla:
   un enlace que repetía el destino de la columna vecina con otro nombre. El PDF justifica que
   la sección vuelva a existir, no justifica que vuelva el duplicado, así que se repone una
   cosa y no la otra.
   Se llama «Registro» y no «Inscripciones» —como se llamó un rato— para decirle igual que el
   header a la misma página. El header es sticky, así que los dos nombres se veían a la vez y
   parecían dos destinos distintos. */

export default function Footer() {
  return (
    /* `relative` para colgarle el decorado de arriba (filo animado y halo). Sin z-index: el pie
       sigue sin contexto de apilamiento propio, igual que antes, así que su relación con el
       lienzo de `main` no cambia (ver AGENTS.md, «El lienzo de fondo»). Por eso el contenido
       va en un `relative` propio: un hijo posicionado se pinta por encima del decorado, que
       también lo es y viene antes en el árbol. */
    <footer className="relative bg-black border-t border-gray-900">
      <div aria-hidden="true">
        {/* Filo superior: una línea azul tenue y una chispa cian que la recorre cada 8 s
            (`pie-chispa`, index.css; arranca y termina fuera de la pantalla, así que con
            movimiento reducido queda apagada). */}
        <div className="absolute inset-x-0 -top-px h-px overflow-hidden bg-gradient-to-r from-transparent via-lqc-500/40 to-transparent">
          <div className="pie-chispa absolute inset-y-0 -left-1/4 w-1/4 bg-gradient-to-r from-transparent via-lqc-accent to-transparent" />
        </div>
        {/* Halo azul arriba al centro, al 10 % y muerto antes de los textos de la primera
            fila: un negro puro de punta a punta se leía como un bloque pegado al sitio. */}
        <div className="absolute inset-x-0 top-0 h-48 bg-[radial-gradient(ellipse_50%_100%_at_50%_0%,rgba(0,102,255,0.10),transparent)]" />
      </div>
      <div className="relative container mx-auto px-4 py-12">
        {/* Cinco bloques, pero NO cinco columnas iguales — y esa distinción es todo el
            comentario. La restricción de siempre: la botonera de "Conectar" mide 188px
            —4 botones de 38px (icono w-5 de 20 + p-2 de 16 + borde de 2) y 3 huecos de 12— y
            es el elemento más ancho que no se puede envolver sin que se parta en dos filas.
            Eso ya pasó una vez: la versión anterior a f18aa5b saltaba de 1 a 4 columnas en
            `md` (768px), donde cada una da 160px, y la botonera se partía. De ahí el escalón
            `md:grid-cols-2 lg:grid-cols-4` que la tablet resuelve en 2×2 (352px por columna).

            Al sumar el QR, `lg:grid-cols-5` habría repetido el mismo error: en `lg` el
            contenedor mide 1024px y quedan 992 útiles tras el px-4, así que cinco columnas
            iguales con `gap-8` dan (992 − 4 huecos de 32) / 5 = 172.8px. Otra vez por debajo
            de 188 y otra vez la botonera en dos filas.
            La salida es que el QR NO sea una columna igual: tiene una pista fija y el resto
            se reparte entre las cuatro de contenido. Son DOS grillas, según la bandera
            INSCRIPCIONES_ABIERTAS, porque la columna del QR solo existe con ella en true:
            · cerradas: `[1fr_1fr_1fr_1fr_7rem]` con `lg:gap-x-6` (24px), la de siempre. La
              pista de 112px queda vacía y las cuatro dan (992 − 4 huecos de 24 − 112) / 4 =
              196px: 8px de margen sobre los 188 de la botonera.
            · abiertas: `[1fr_1fr_1fr_1fr_9.5rem]` con `lg:gap-x-4` (16px). La pista de 112px
              medía lo que el cuadro del QR (108), pero no lo que su encabezado: «REGÍSTRATE»
              con CLASE_ENCABEZADO (bold, `tracking-[0.2em]`, barra de 6 + hueco de 10) pide
              148px. Con 112 el texto se salía de la columna, la barra quedaba aplastada a 0 y
              TODAS las páginas desbordaban 14px a 1024, 1280 y 1536 (bajando a 0 en los ~28px
              siguientes). Estuvo escondido porque la columna está apagada desde el
              2026-08-25 y el reskin del encabezado llegó después. 152px (9.5rem) lo aloja con
              4 de margen, y el gap a 16 compensa: (992 − 4 huecos de 16 − 152) / 4 = 194px
              por columna, 6px sobre los 188 de la botonera.
            Las dos cadenas van enteras y literales para que Tailwind las encuentre. El gap
            vertical sigue en 32 (`gap-8`) para no tocar el ritmo de `md`, donde las columnas
            se apilan de a dos. En `xl` (1280) y `2xl` (1536) sobra de todo.
            Medido en navegador el 2026-12-20, con un build de la bandera en true: sin
            desborde de 900 a 1560px en las cinco páginas. */}
        <div
          className={
            INSCRIPCIONES_ABIERTAS
              ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_9.5rem] gap-8 lg:gap-x-4"
              : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_7rem] gap-8 lg:gap-x-6"
          }
        >
          {/* Logo y descripción */}
          <div className="space-y-4">
            {/* La copa real de la liga en lugar del trofeo genérico de lucide. «QUERÉTARO»
                sube de gray-500 a gray-400: a text-xs el 500 no llega a AA. */}
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-lqc-700/50 to-lqc-900/60 border border-lqc-accent/30 shadow-lqc flex items-center justify-center">
                <img
                  src="/assets/logo-copa.webp"
                  alt=""
                  width={28}
                  height={28}
                  loading="lazy"
                  className="h-7 w-7 object-contain"
                />
              </div>
              <div>
                <div className="font-heading text-lg font-black tracking-[0.08em] text-white">LQC</div>
                <div className="font-mono text-[11px] text-gray-400 tracking-[0.25em]">QUERÉTARO</div>
              </div>
            </div>
            
            {/* NOMBRE Y DESCRIPCIÓN (2026-12-16). Antes iban en un solo <p> partido con `<br />`;
                ahora el nombre completo es un subtítulo propio, en mono y mayúsculas con un rombo
                cian delante (como el que aparece en hover en las listas), y el párrafo va solo,
                justificado hasta `lg`.
                MAYÚSCULAS SIN TOCAR EL LECTOR: Chromium expone el `text-transform` en el árbol
                accesible, así que con `uppercase` a secas el árbol diría «LEAGUE QUERÉTARO
                CHAMPIONSHIP» donde antes decía la forma normal. Por eso el subtítulo va dos veces:
                en `sr-only` con su forma normal y, a la vista, en `aria-hidden` + `select-none`
                (para que al copiar no salga duplicado). El `uppercase` va SOLO en el visual:
                puesto en el <p> lo heredaba también el `sr-only` (medido). Lo mismo la etiqueta de
                la ubicación, más abajo. Con eso el árbol del pie queda idéntico al de antes
                (medido en 7 anchos).
                Dónde va justificado y por qué: ver el comentario del párrafo. */}
            <div className="space-y-2">
              <p className="flex items-start gap-2 font-mono text-[12px] leading-[18px] tracking-[0.12em] text-lqc-accent">
                <span aria-hidden="true" className="mt-[6.5px] size-[5px] shrink-0 rotate-45 bg-lqc-accent" />
                <span className="sr-only">League Querétaro Championship</span>
                <span aria-hidden="true" className="select-none uppercase">League Querétaro Championship</span>
              </p>
              {/* JUSTIFICADO SOLO HASTA `lg`, medido. La métrica: en cada renglón que no es el
                  último, el hueco más ancho entre palabras dividido por el ancho de un espacio
                  normal; 2 o más es un «río». Con el guionado en español (`hyphens-auto` + el
                  `lang="es"` de index.html), barrido de 320 a 1440 px cada 4 px:
                  · <640: peor 1,77 a 375 px; solo 444–452 px pasan de 2 (2,26 como máximo).
                  · 640–767: entra en un renglón, no hay nada que estirar.
                  · 768–1023: 1,07.
                  · ≥1024 (columnas de 196 y 260 px): justificado daría 3,97 a 1024 y 2,45 a
                    1440. Antes de marcar la marca en inglés se salvaba partiendo «Lea-gue» y
                    «Le-gends» con reglas del español; ya no. Por eso desde `lg` va a la
                    izquierda y sin guionado (`lg:hyphens-manual`: en bandera no hace falta).
                  «League of Legends» va en `<span lang="en">`: el lector lo pronuncia en inglés
                  y el guionado español no lo corta (medido: abajo de `lg` solo se parte
                  «impor-tante»).
                  ⚠ SIN DICCIONARIO NO HAY GUIONADO, y sin guionado el justificado abre ríos
                  también abajo de `lg` (3,64 a 375, 2,02 a 768). Chrome en Windows baja el de
                  español por su actualizador de componentes y Android/iOS traen el del sistema;
                  el Chrome que lanza Playwright arranca SIN él (`--disable-component-update` y
                  perfil vacío), así que el arnés mide siempre el peor caso.
                  `text-justify: inter-word` pide estirar solo los espacios, no las letras:
                  Chromium y Safari no lo implementan; Firefox sí. */}
              <p className="text-sm text-gray-400 leading-relaxed text-justify hyphens-auto [text-justify:inter-word] lg:text-left lg:hyphens-manual">
                El torneo competitivo de <span lang="en">League of Legends</span> más importante de la región.
              </p>
            </div>

            {/* La ubicación como etiqueta, con la misma caja de chaflán que la tira de datos de
                arriba (`.hud-chaflan`, index.css): borde de 1 px a media luz y relleno azul
                translúcido. No es un enlace ni tiene hover. `w-fit` para que mida lo que su texto
                y no la columna entera (y `flex`, no `inline-flex`: en línea sumaba el hueco de
                la línea base debajo). */}
            <div className="hud-chaflan hud-chaflan-chico relative flex h-[30px] w-fit items-center gap-2 px-[10px]">
              <span aria-hidden="true" className="hud-chaflan-borde bg-lqc-accent/40" />
              <span aria-hidden="true" className="hud-chaflan-relleno bg-gradient-to-b from-lqc-500/25 to-lqc-500/[0.12]" />
              <MapPin aria-hidden="true" className="relative size-[14px] shrink-0 text-lqc-accent" />
              <span className="sr-only">Querétaro, México</span>
              <span aria-hidden="true" className="relative select-none font-mono text-[12px] uppercase leading-none tracking-[0.1em] text-gray-200">
                Querétaro, México
              </span>
            </div>
          </div>

          {/* Enlaces rápidos */}
          <div className="space-y-4">
            <h4 className={CLASE_ENCABEZADO}>Navegación</h4>
            <ul className="space-y-3">
              {NAVEGACION.map((item) => (
                <li key={item.label}>
                  {/* <Link> y no <a href>: en una SPA el <a> fuerza una recarga completa
                      del documento —vuelve a bajar el bundle y pierde el estado— aunque el
                      destino sea correcto. Mismo criterio que Header.tsx. */}
                  <Link to={item.to} onClick={irAlTope} className={CLASE_ENLACE}>
                    <span aria-hidden="true" className={CLASE_PUNTO_HOVER} />
                    <Emoji simbolo={item.emoji} />
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Recursos */}
          <div className="space-y-4">
            <h4 className={CLASE_ENCABEZADO}>Recursos</h4>
            <ul className="space-y-3">
              <li>
                {/* Apunta a /reglamento, la página con el visor, y NO al PDF directo como
                    hacía antes. Al ser ruta interna vuelve a ser <Link> + irAlTope, igual que
                    Navegación: ya no hay pestaña nueva que avisar ni archivo que anunciar, así
                    que tampoco necesita aria-label —el texto visible ya es el nombre completo
                    del destino—. Esas dos cosas ahora las dice la página, que es donde el
                    usuario decide si abrir o descargar. */}
                <Link to="/reglamento" onClick={irAlTope} className={CLASE_ENLACE}>
                  <span aria-hidden="true" className={CLASE_PUNTO_HOVER} />
                  {/* pergamino */}
                  <Emoji simbolo={'\u{1F4DC}'} />
                  Reglamento
                </Link>
              </li>
              <li>
                <Link to="/registro" onClick={irAlTope} className={CLASE_ENLACE}>
                  <span aria-hidden="true" className={CLASE_PUNTO_HOVER} />
                  {/* hoja con lápiz */}
                  <Emoji simbolo={'\u{1F4DD}'} />
                  Registro
                </Link>
              </li>
              <li>
                {/* Va último de Recursos: es lo más liviano de los tres —un generador para
                    compartir en redes— y no un documento que alguien necesite para competir. */}
                <Link to="/carta" onClick={irAlTope} className={CLASE_ENLACE}>
                  <span aria-hidden="true" className={CLASE_PUNTO_HOVER} />
                  {/* comodín */}
                  <Emoji simbolo={'\u{1F0CF}'} />
                  Carta de jugador
                </Link>
              </li>
            </ul>
          </div>

          {/* Redes sociales y contacto. Solo canales que EXISTEN: acá vivían iconos de Twitter
              e Instagram apuntando a '#', que abrían una pestaña nueva con esta misma página y
              prometían cuentas que no hay. Si aparece un canal nuevo se repone con su URL real,
              nunca con '#'.
              Los iconos son mudos —no tienen texto visible— así que cada uno necesita su
              `aria-label`; sin él un lector de pantalla cae al href y lee la URL cruda. Los que
              abren pestaña nueva lo avisan en el propio nombre accesible, igual que
              Registro.tsx. Las URLs de Facebook y Discord son las mismas que ese archivo. */}
          <div className="space-y-4">
            <h4 className={CLASE_ENCABEZADO}>Conectar</h4>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={TWITCH_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LQC en Twitch (abre en pestaña nueva)"
                className={`${CLASE_ICONO} group`}
              >
                <Twitch className="w-5 h-5" />
                {/* El punto de «en vivo» del hover. Va en DOS elementos: el `animate-pulse`
                    anima `opacity`, y puesto en el mismo nodo que el `opacity-0` lo pisaba —
                    el punto latía visible siempre, no solo en hover—. Ahora el de afuera se
                    muestra y se oculta, y el de adentro late. */}
                <span className="absolute -top-1 -right-1 opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden="true">
                  <span className="block w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                </span>
              </a>

              <a
                href="https://www.facebook.com/lolqrochampionship/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LQC en Facebook (abre en pestaña nueva)"
                className={CLASE_ICONO}
              >
                <Facebook className="w-5 h-5" />
              </a>

              <a
                href={DISCORD_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LQC en Discord (abre en pestaña nueva)"
                className={CLASE_ICONO}
              >
                <IconoDiscord className="w-5 h-5" />
              </a>

              <a
                href="mailto:contactolqc@revolution505.com"
                aria-label="Escribir a contactolqc@revolution505.com"
                className={CLASE_ICONO}
              >
                <Mail className="w-5 h-5" />
              </a>
            </div>
          </div>

          {/* QR al registro, como bloque propio y último de la grilla — o sea la columna de la
              derecha en `lg`. Antes colgaba del final de «Conectar», que lo dejaba leyéndose
              como un apéndice de las redes sociales y no como lo que es: un quinto destino.
              Con encabezado propio, en el mismo `<h4>` uppercase que los otros tres, ya es un
              par de ellos y no algo pegado abajo.
              La otra ubicación posible —la franja legal del final— sigue descartada: es una
              fila de tres cajas chicas de 26 a 68 px de alto, y un bloque de 108px le duplicaba
              el alto a la fila y descolocaba el aviso de Riot.
              Cómo se acomoda en cada tamaño:
              · `lg`: pista fija de 152px (ver el comentario de la grilla). El cuadro mide 108,
                así que el contenido pasa a vertical —`lg:flex-col`— y el texto cae DEBAJO del
                código, envolviendo en dos o tres líneas. De lado no entraría.
              · `md` (2×2): quedan cinco bloques en dos columnas, así que este cae solo en la
                tercera fila, en la celda izquierda de 352px. Para que no se lea huérfano el
                contenido va en horizontal: cuadro y texto uno al lado del otro ocupan ~265px
                de esos 352 y llenan la celda en vez de dejar un cuadradito suelto.
              · móvil (1 columna): mismo horizontal, a lo ancho de la pantalla.
              Mismo tratamiento que el QR de «¿Vas a competir?» en Home.tsx: si se toca uno,
              mirar el otro. No están extraídos a un componente compartido porque son dos cajas
              de cinco líneas con tamaños y textos distintos, y el envoltorio costaría más de lo
              que ahorra.
              Con la convocatoria cerrada la columna entera se oculta: el QR apunta al
              registro y su SVG no se puede reapuntar desde el repo —es puro <path>, la URL
              no está en el archivo—, así que lo único posible es no ofrecerlo. El enlace
              «Registro» del bloque Recursos de acá arriba SÍ se queda: la página existe y
              ahora es donde se informa el cierre.
              Ojo: en `lg` esta columna tiene pista propia y la grilla cambia con la bandera
              (ver el comentario de la grilla). Cerradas, la pista de 112px queda vacía y las
              otras cuatro no se reacomodan: es lo buscado. Abiertas, la pista es de 152px
              porque el encabezado «Regístrate» pide 148: con la de 112 que tuvo hasta el
              2026-12-20 se salía de la columna y la página desbordaba 14px. Si cambia
              CLASE_ENCABEZADO o este texto, medir el pie con la bandera en true. */}
          {INSCRIPCIONES_ABIERTAS && (
          <div className="space-y-4">
            <h4 className={CLASE_ENCABEZADO}>Regístrate</h4>
            <div className="flex items-center gap-3 lg:flex-col lg:items-start">
              {/* El SVG ya trae su propio `<rect fill="white">`, así que este `bg-white` no tapa
                  transparencia: extiende ese blanco por detrás del `p-1.5` para que la esquina
                  redondeada quede limpia y el código no corte a filo contra el negro del pie.
                  El `ring` en gris es el mismo registro de los bordes de acá (`border-gray-800`
                  de CLASE_ICONO): sin él, un cuadrado blanco puro sobre `bg-black` se lee como
                  una imagen que no cargó bien. */}
              <div className="rounded-lg bg-white p-1.5 shadow-lg shadow-black/50 ring-1 ring-gray-800">
                {/* 96px es lo que entraba en la pista de 112px que tuvo esta columna: 96 + los
                    12 del `p-1.5` dan los 108 del cuadro. La pista pasó a 152 por el encabezado
                    (ver la grilla) y el QR NO se agrandó con ella. Sirve como marca visual y
                    escanea de cerca, pero no es un QR "de cartel": son 37 módulos (versión 5) en
                    96px, o sea 2.1px por módulo. Para que escanee con holgura harían falta
                    ~144px (cuadro de 156): eso pide ensanchar otra vez la pista y achicar las
                    otras cuatro, que hoy dan 194px contra los 188 de la botonera de «Conectar».
                    El grande es el de Home, que tiene la tarjeta entera para él.
                    `width`/`height` además de las clases porque el SVG declara `width="45mm"`
                    —unos 170px intrínsecos— y sin medidas explícitas se pintaría a ese tamaño.
                    `block` evita el hueco de línea base de una imagen `inline`, que acá se
                    vería como más blanco abajo que arriba. */}
                <img
                  src="/assets/qr_lqc_azul.svg"
                  alt="Código QR para registrarse en LQC"
                  width={96}
                  height={96}
                  loading="lazy"
                  className="block h-24 w-24"
                />
              </div>
              {/* Sin `<br />`: el texto tiene que poder acomodarse solo, porque cambia de forma
                  según el tamaño —una línea al lado del cuadro en móvil y `md`, dos o tres
                  debajo en `lg`— y un salto fijo lo rompería en alguno de los dos.
                  `text-gray-400` y no `gray-500`: a `text-xs` sobre negro, gray-500 da ~4.3:1 y
                  queda por debajo del 4.5:1 que pide AA para texto normal. Es el mismo ajuste
                  —y la misma razón— que el enlace de «Acceso administradores» de más abajo. */}
              <span className="text-xs text-gray-400 leading-snug">
                Escanéame para registrarte
              </span>
            </div>
          </div>
          )}
        </div>

        {/* Separador: línea que se apaga hacia los costados en vez de un filo gris parejo. */}
        <div className="my-8 h-px bg-gradient-to-r from-transparent via-blue-900/70 to-transparent"></div>

        {/* CRÉDITO DE REVOLUTION505, en franja propia entre la grilla y lo legal.
            Va acá y no como sexta columna porque la grilla de arriba tiene su ancho contado al
            píxel —la botonera de «Conectar» mide 188px y no se puede envolver, ver el
            comentario de la grilla—: una columna más la rompía. Y tampoco dentro de la franja
            legal, que es tipografía chica y un logo la desbalancea, el mismo motivo por el que
            el QR terminó arriba y no ahí.
            Reemplaza al «Design by Revolution505» que vivía suelto en el centro de la franja
            legal, en gray-600 y sin enlace. No conviven: era el mismo crédito, y dejar los dos
            habría puesto a Revolution505 tres veces en el mismo pie (con el correo de contacto).
            «Diseñado y desarrollado» —no solo «diseñado»— y en español, confirmado al pedir
            este cambio. El texto viejo estaba en inglés, único caso en un sitio cuya regla es
            que la UI va toda en español.

            Presencia, no anuncio: una sola caja centrada, del ancho de su contenido, con el
            fondo apenas levantado del negro (el mismo `bg-white/[0.02]` de las celdas de
            patrocinadores de Home). El logo mide 32px, menos que el bloque de marca de LQC
            arriba a la izquierda, para que el pie siga siendo de LQC.
            El bloque ENTERO es el enlace, no solo el nombre: da un área de toque cómoda en
            móvil y evita el patrón de «clic acá» minúsculo. `group` engancha el hover del texto
            al marco, así que todo se ilumina junto.
            `after:hidden` mata la barra de gradiente que la regla base de index.css le dibuja a
            todo enlace al 100% del ancho en hover, que en una caja con borde queda colgando por
            debajo. El anillo de foco va explícito porque index.css solo se lo da a los botones.
            El nombre accesible sale del contenido más un `sr-only` (ver NOMBRE ACCESIBLE abajo);
            el logo va con alt vacío para no duplicarlo. */}
        {/* VITRINA DEL ESTUDIO (reskin del 2026-12-06). El dueño pidió que el crédito «muestre
            de lo que es capaz el estudio». Tres cosas, todas sobre la misma caja:
              · un borde de energía: un degradado cónico que GIRA detrás de una caja negra con
                1 px de margen (`credito-giro`, index.css; ciclo cerrado de 360°, así que con
                movimiento reducido queda quieto en su pose de reposo);
              · «Revolution505» en Orbitron 900 con el barrido de luz del nombre del campeón
                (`texto-barrido`);
              · en hover el logo se enciende, la flecha se corre y sube la sombra de marca.
            MÁS PRESENCIA (2026-12-07): el dueño pidió que la caja se lea como un estudio de
            desarrollo de verdad y no como una firma al pie. Lo que se sumó:
              · el logo en su propia placa con borde y glow, y un separador vertical (desde `sm`);
              · el nombre más grande desde `sm` y, debajo, el dominio en mono: el único dato del
                estudio que se puede afirmar desde el repo. No se agregó ninguna frase
                descriptiva: años, servicios o clientes no figuran en ningún lado y no se
                inventan;
              · a la derecha, «Visitar sitio» como pastilla en vez de la flecha suelta (desde
                `sm`; en teléfono no entra);
              · esquinas de HUD dentro de la caja y un brillo que la cruza cada 9 s
                (`credito-brillo`, index.css: arranca y termina fuera de la caja).
            NOMBRE ACCESIBLE: ya no va en `aria-label`. Sale del propio contenido, más un
            `sr-only` con el aviso de pestaña nueva; así es por construcción el texto visible
            completo y en orden (WCAG 2.5.3), y el día que cambie una línea no hay una copia que
            desincronizar. El logo sigue con alt vacío.
            Lo que NO cambió y no hay que perder: el enlace es el bloque entero, `after:hidden` y
            anillo de foco explícito.
            Contraste: «Diseñado y desarrollado por» y el dominio en gray-400 (~7.6:1 sobre
            negro); la pastilla en cian (~11:1); el nombre, blanco y cian claro. Nada en gray-500.
            En teléfono: placa, nombre y tracking más chicos y sin separador ni pastilla; a
            320 px la caja mide 285 px de los 292 útiles, con el kicker en un renglón. Medido
            en Chrome. */}
        <div className="flex justify-center">
          <a
            href="https://revolution505.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="after:hidden group relative inline-flex max-w-full overflow-hidden rounded-2xl p-px shadow-lqc-lg transition-shadow duration-300 hover:shadow-lqc-xl focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-lqc-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
          >
            <span
              aria-hidden="true"
              className="credito-giro absolute left-1/2 top-1/2 aspect-square w-[260%] -translate-x-1/2 -translate-y-1/2 bg-[conic-gradient(from_0deg,#0a1a33_0deg,#0a1a33_200deg,#0066ff_260deg,#00d4ff_310deg,#0a1a33_360deg)]"
            />
            <span className="relative flex items-center gap-3.5 overflow-hidden rounded-[15px] bg-gradient-to-br from-lqc-900/80 via-black to-black px-3.5 py-4 sm:gap-5 sm:px-7 sm:py-5">
              {/* `absolute inset-0`: sin eso este envoltorio vacío es un ítem más del flex y se
                  come un `gap` entero, que a 320 px partía el kicker en dos renglones. */}
              <span className="pointer-events-none absolute inset-0" aria-hidden="true">
                <span className="credito-brillo pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/[0.07] to-transparent" />
                <span className="pointer-events-none absolute left-2 top-2 h-2.5 w-2.5 border-l border-t border-lqc-accent/50" />
                <span className="pointer-events-none absolute right-2 top-2 h-2.5 w-2.5 border-r border-t border-lqc-accent/50" />
                <span className="pointer-events-none absolute bottom-2 left-2 h-2.5 w-2.5 border-b border-l border-lqc-accent/50" />
                <span className="pointer-events-none absolute bottom-2 right-2 h-2.5 w-2.5 border-b border-r border-lqc-accent/50" />
              </span>
              <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-lqc-accent/30 bg-gradient-to-br from-lqc-800/70 to-black shadow-lqc transition-[border-color] duration-300 group-hover:border-lqc-accent/70 sm:h-14 sm:w-14">
                <img
                  src="/images/revolution505-logo.png"
                  alt=""
                  width={40}
                  height={40}
                  loading="lazy"
                  className="h-7 w-7 rounded object-contain [filter:drop-shadow(0_0_6px_rgba(0,212,255,0.35))] transition-[filter] duration-300 group-hover:[filter:drop-shadow(0_0_12px_rgba(0,212,255,0.75))] sm:h-9 sm:w-9"
                />
              </span>
              <span className="relative hidden h-12 w-px shrink-0 bg-gradient-to-b from-transparent via-lqc-accent/40 to-transparent sm:block" aria-hidden="true" />
              <span className="relative min-w-0 text-left">
                <span className="block font-mono text-[11px] uppercase tracking-[0.1em] text-gray-400 sm:tracking-[0.18em] transition-colors duration-300 group-hover:text-gray-300">
                  Diseñado y desarrollado por
                </span>{' '}
                <span className="texto-barrido mt-1 block font-heading text-lg font-black uppercase leading-tight tracking-[0.04em] sm:text-2xl sm:tracking-[0.08em]">
                  Revolution505
                </span>{' '}
                <span className="mt-1 block font-mono text-xs tracking-[0.12em] text-gray-400">
                  revolution505.com
                </span>
              </span>
              <span className="relative ml-2 hidden shrink-0 items-center gap-1.5 rounded-lg border border-lqc-accent/30 bg-lqc-accent/[0.06] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.2em] text-lqc-accent transition-colors duration-300 group-hover:border-lqc-accent/60 group-hover:bg-lqc-accent/10 sm:inline-flex">
                Visitar sitio
                <ArrowUpRight
                  className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </span>
              <span className="sr-only"> (abre en pestaña nueva)</span>
            </span>
          </a>
        </div>

        <div className="my-8 h-px bg-gradient-to-r from-transparent via-blue-900/70 to-transparent"></div>

        {/* Información legal y copyright.
            HISTORIA (hasta el 2026-12-16): eran tres celdas de texto con tres alineaciones
            distintas que en móvil quedaban desalineadas; se resolvió centrando en el contenedor
            y alineando cada celda desde `md`. El texto legal subió de gray-600 (~2.8:1) a
            gray-400 (~7.6:1): es justo lo que alguien puede necesitar leer de verdad. Hoy el
            alineado y los colores son los de abajo.

            PIEZAS HUD (2026-12-16, pedido del dueño: «hoy son texto plano»). Los tres textos son
            los mismos, palabra por palabra; cambia el envase, con la caja de chaflán de la tira y
            del chip de ubicación (`.hud-chaflan`, index.css). El alineado ya no lo da
            `text-center` sino el `justify-*` de cada celda: centrado en móvil (apiladas, un solo
            eje) y en `md` izquierda / centro / derecha como antes. Adentro de cada caja el texto
            va a la izquierda: centrado, un renglón partido quedaba en escalera junto al ícono.
            Texto en 12 px ABSOLUTOS: el `text-xs` de antes medía 10,5 px con la raíz de 14 px
            de abajo de `lg`. Jerarquía de color: copyright y aviso en gray-300 (texto legal,
            para leer), el acceso al panel en gray-400 (ver ACCESO AL PANEL). */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6 md:items-center">
          {/* COPYRIGHT: placa con el año en mono cian y un filete vertical de acento que lo
              separa del nombre, como etiqueta y dato de la tira. Cada pieza es un ítem del flex,
              así que si el nombre no entra (a 768 la celda mide ~200 px) envuelve en su propia
              columna y no debajo del año. Altura mínima, nunca fija: crece si envuelve. */}
          <div className="flex justify-center md:justify-start">
            <div className="hud-chaflan hud-chaflan-chico relative flex min-h-[30px] w-fit max-w-full items-center gap-2.5 px-[10px] py-[6px] text-left text-[12px] leading-[18px] text-gray-300">
              <span aria-hidden="true" className="hud-chaflan-borde bg-lqc-accent/30" />
              <span aria-hidden="true" className="hud-chaflan-relleno bg-gradient-to-b from-lqc-500/[0.16] to-lqc-500/[0.06]" />
              <span className="relative shrink-0 font-mono tracking-[0.08em] text-lqc-accent">
                © {new Date().getFullYear()}
              </span>
              <span aria-hidden="true" className="relative h-3.5 w-px shrink-0 bg-lqc-accent/50" />
              <span className="relative">League Querétaro Championship</span>
            </div>
          </div>

          {/* ACCESO AL PANEL. Va en esta franja y no en «Recursos» —ni en el header, que es
              público y siempre visible— por dos razones. Una, de contenido: es una puerta para
              el staff, no un recurso para los equipos; entre Reglamento y Registro habría
              quedado como un tercer destino más para el capitán que viene a inscribirse. Dos,
              de forma: acá la tipografía chica (text-xs) ya existe, así que el enlace queda
              visible para quien lo busca sin llamar la atención de quien no. En «Recursos»
              habría heredado el text-sm de CLASE_ENLACE y pesado igual que ellos, que es justo
              lo contrario de lo que se pide.
              Sobre el color: este enlace ya estaba en gray-400 cuando el resto de la franja iba
              en gray-600, porque ahí daba ~2.8:1 y no llegaba al mínimo AA. Ahora los otros dos
              subieron al mismo gray-400 por esa misma razón, así que el enlace dejó de
              distinguirse por color y se distingue por ser enlace (ver PASTILLA DISCRETA abajo).
              Desde el 2026-12-16 los otros dos van en gray-300 y este sigue en gray-400: es lo
              más tenue de la franja. No bajarlo de ahí: a 12 px el gray-500 no llega a AA.
              Apunta a /admin y NO a /admin/login: RutaProtegida ya decide —panel si hay sesión,
              login si no (ver App.tsx)—, y saltar directo al login mandaría a rehacer el
              trámite a quien ya está dentro.
              Dice «administradores» y no «Iniciar sesión»: el sitio no tiene cuentas de
              jugador, así que un «Iniciar sesión» a secas le prometería una al capitán y lo
              haría buscar la suya.
              El anillo de foco es el mismo patrón del resto del sitio (Home.tsx, Registro.tsx)
              porque index.css solo le da outline propio a los <button>.
              PASTILLA DISCRETA (2026-12-16). Desde que es una caja con chaflán ya NO lleva la
              barra de `a::after` (`after:hidden`): con borde quedaba colgando debajo, como en
              CLASE_ICONO. Lo que dice «pulsable» ahora es la propia forma de botón, el cursor y,
              con mouse, el texto a blanco y el borde que se enciende en cian (`.boton-hud`,
              index.css, que también lo enciende con el foco de teclado y le da el `:active`).
              Discreta a propósito, para no competirle a los enlaces públicos: TODO gris en
              reposo —borde blanco al 15 %, relleno casi nulo, candado gray-500, texto gray-400
              y peso normal (la base `a` pone 500)—, el texto más tenue de la franja y más chico
              que el `text-sm` de las listas. Ningún cian hasta que alguien la busca. 26 px de
              alto: por encima de los 24 del mínimo de WCAG 2.5.8 para tocarla.
              El anillo va en el <a>, que no lleva `clip-path` (recortaría el anillo): la caja
              la dibujan las capas de adentro, como en BotonTwitch.tsx. */}
          <div className="flex justify-center">
            <Link
              to="/admin"
              className="hud-chaflan hud-chaflan-chico boton-hud group relative flex h-[26px] [-webkit-tap-highlight-color:transparent] items-center gap-1.5 px-[9px] text-[12px] font-normal leading-none text-gray-400 after:hidden pointer-fine:hover:text-white focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-lqc-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
            >
              <span aria-hidden="true" className="hud-chaflan-borde bg-white/15">
                <span className="hud-chaflan-luz bg-lqc-accent/60" />
              </span>
              <span aria-hidden="true" className="hud-chaflan-relleno bg-white/[0.03]" />
              <Lock aria-hidden="true" className="relative size-3 shrink-0 text-gray-500 pointer-fine:group-hover:text-gray-300" />
              <span className="relative">Acceso administradores</span>
            </Link>
          </div>
          
          {/* Acá había tres enlaces —Términos, Privacidad y Cookies— apuntando a '#'. En
              una franja legal eso es peor que en cualquier otro lugar del sitio: promete
              documentos exigibles que no existen, y quien los busca es justo quien más
              necesita encontrarlos.
              El aviso de privacidad SÍ está escrito: vive dentro de /registro. Cuando se
              extraiga a su propia página, este enlace vuelve apuntando a esa ruta. Los otros
              dos documentos todavía no existen ni redactados.
              AVISO DE RIOT (2026-12-16): caja de aviso con el chaflán medio (10 px, la caja es
              más alta que las otras dos), borde cian a media luz y el ícono `Info` —no
              `ShieldAlert`: es una aclaración, no una alerta—. Texto íntegro en un solo nodo,
              en gray-300.
              Tope de 200 px al texto + `text-balance`, medido: la frase mide 378 px de corrido y
              la caja necesita 46 más, así que en ninguna celda de `md` en adelante (200, 315 y
              400 px) entra en un renglón. Sin tope, al partirse la caja seguía midiendo la celda
              entera y a 1440 quedaba un hueco de ~140 px a la derecha del texto. Con el tope la
              caja abraza dos renglones parejos (tres a 768, donde la celda es más angosta), y en
              móvil queda centrada, abrazando su texto como las otras dos. */}
          <div className="flex justify-center md:justify-end">
            <div className="hud-chaflan hud-chaflan-medio relative flex w-fit max-w-full items-start gap-2 px-3 py-2 text-left text-[12px] leading-[18px] text-gray-300">
              <span aria-hidden="true" className="hud-chaflan-borde bg-lqc-accent/30" />
              <span aria-hidden="true" className="hud-chaflan-relleno bg-gradient-to-b from-lqc-500/[0.14] to-lqc-500/[0.05]" />
              <Info aria-hidden="true" className="relative mt-[2px] size-[14px] shrink-0 text-lqc-accent" />
              <span className="relative max-w-[200px] text-balance">
                Este evento no está afiliado con Riot Games ni League of Legends.
              </span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}