import { BadgeCheck, Languages, Twitch } from 'lucide-react'
import { useHoraLocal } from '../../hooks/useHoraLocal'
import { TWITCH_TEXTO } from '../../lib/enlaces'
import { HORARIO_TRANSMISIONES, NOMBRE_DIA, SPLIT_TERMINADO, proximaTransmision } from '../../lib/horarioTransmisiones'

/* El estado que decide Home con su sondeo a `twitch-status`. Este archivo solo lo LEE: la regla
   «ante la duda, offline» y el ciclo cargando → online/offline viven en Home.tsx. */
export type EstadoStream = 'online' | 'offline' | 'cargando'

/* EL VISOR de «Transmisión en Vivo» (desde el 2026-12-15 en su propio archivo; antes vivía
   dentro de Home.tsx). Es el marco con sus cuatro «L», la tarjeta 16:9 con sus tres ramas
   —reproductor, esqueleto y «Fuera de línea»— y el pie del canal.

   ESQUINA_VISOR: las cuatro «L» del marco de visor, FUERA de la tarjeta (en `-2`), como el
   recuadro de una cámara. Van afuera y no adentro como en `DecoradoPoster` porque adentro
   pisarían el badge «EN VIVO» del reproductor, que está a 16 px de la esquina. El color lo
   pone cada estado: azul de reposo, o el acento «en vivo» que respira con el canal al aire.
   ESCANEO: la banda de luz que baja por la pantalla en «Fuera de línea» y en el esqueleto de
   carga (`transmision-escaneo`, index.css: arranca y termina fuera de la caja).

   Todas las animaciones de este archivo son de `opacity` o `transform`, y ninguna corre fuera
   de pantalla: la sección que lo envuelve es <SeccionConPausa>. */
const ESQUINA_VISOR = 'pointer-events-none absolute h-6 w-6'
const CLASE_ESCANEO =
  'transmision-escaneo pointer-events-none absolute inset-x-0 top-0 h-1/4 ' +
  'bg-gradient-to-b from-transparent via-lqc-accent/[0.07] to-transparent'

/* FUNDIDO ENTRE ESTADOS: las ramas «en vivo» y «fuera de línea» montan con `animate-fade-in`
   (la de «cargando» no: es la primera que se ve y no viene de otro estado) (index.css, 0.8 s, el
   `opacity: 0` vive en el keyframe). Como cada estado es un árbol distinto, el cambio de
   offline a online desmonta una rama y monta la otra, que entra fundiéndose en vez de aparecer
   de golpe. El sondeo de cada minuto NO la vuelve a disparar: si la respuesta repite el
   estado, React no vuelve a montar nada. Con movimiento reducido la manta la corta y la rama
   aparece directa, que es su reposo. La pausa de <SeccionConPausa> NO lo congela (ver la regla
   de `data-fuera-de-pantalla` en index.css): una rama que monta fuera de pantalla quedaría en
   opacidad 0. */
const FUNDIDO = 'animate-fade-in'

/* Lo que ocupa el hueco del player cuando el canal NO está al aire.
   Reemplaza al iframe de Twitch, que en offline pinta su propio cartel gris —ajeno a la marca,
   en inglés y con la carátula del último VOD— justo debajo de un encabezado que dice
   «Transmisión en Vivo».
   Deliberadamente NO repite los horarios ni el botón «Ir al canal»: los dos ya están en la
   columna de la derecha, a la altura de este bloque en escritorio y a un scroll corto en
   móvil. Duplicarlos daría dos botones idénticos en la misma pantalla, y el día que se toque
   uno el otro queda distinto. Lo único que sí dice es CUÁNDO es la próxima, en una línea.
   Las capas de textura van con `aria-hidden`: son fondo, no contenido. El texto real es el
   título y su línea de apoyo. */
/* Los días del arreglo en una frase: «martes y jueves». Para cuando no hay reloj (Intl falló)
   pero sí horario: la frase sale del arreglo y no se queda vieja si cambian los días. */
function diasDelHorario() {
  const dias = [...new Set(HORARIO_TRANSMISIONES.map((t) => NOMBRE_DIA[t.dia]))]
  return dias.length < 2 ? dias.join('') : `${dias.slice(0, -1).join(', ')} y ${dias[dias.length - 1]}`
}

function BloqueSinTransmision({ canal }: { canal: string }) {
  /* Reloj de Querétaro, una vez por minuto y quieto con la pestaña oculta (useHoraLocal). Solo
     corre mientras este bloque está montado, o sea, solo en «Fuera de línea». */
  const ahora = useHoraLocal()
  const proxima = proximaTransmision(ahora)

  return (
    <div className={`relative aspect-video overflow-hidden bg-gradient-to-br from-lqc-900/60 via-black to-black ${FUNDIDO}`}>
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
      {/* La banda de escaneo que baja por la pantalla y dos lecturas de HUD en las esquinas:
          arriba «Sin señal» con su punto apagado; abajo el canal y la señal, con un cursor que
          parpadea (`transmision-cursor`, solo opacidad). Repiten lo que dicen el título y el pie
          de la tarjeta, así que van `aria-hidden`, y solo desde `sm`: en 375 px la caja mide
          184 px de alto y chocaban con el ícono y el texto. */}
      <div className={CLASE_ESCANEO} aria-hidden="true" />
      <div
        className="absolute left-4 top-4 hidden items-center gap-2 font-mono text-[11px] uppercase tracking-[0.25em] text-gray-400 sm:flex"
        aria-hidden="true"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-gray-500" />
        Sin señal
      </div>
      <div
        className="absolute bottom-4 left-4 hidden items-center font-mono text-[11px] tracking-[0.18em] text-gray-400 sm:flex"
        aria-hidden="true"
      >
        CANAL: <span className="ml-[0.6em] text-lqc-accent/80">{canal}</span>
        <span className="mx-[0.8em] text-gray-600">·</span>
        SEÑAL: <span className="ml-[0.6em]">—</span>
        <span className="transmision-cursor ml-1.5 inline-block h-3 w-1.5 bg-lqc-accent/70" />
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
            tipografía de títulos de la marca. El volumen sale del tamaño, las mayúsculas y el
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

        {/* La próxima fecha SALE DEL ARREGLO (src/lib/horarioTransmisiones.ts), en hora de
            Querétaro, y se recalcula cada minuto. Con el horario marcando AHORA y el canal sin
            señal no dice «próxima» —sería falso—, dice que está programada. Con el split
            terminado (SPLIT_TERMINADO) no hay fecha que dar: «próximo split». Sin próxima hay
            otros dos casos: arreglo vacío (horario no vigente) → solo «Nos vemos en la próxima
            fecha», sin días; reloj ilegible con horario → los días del arreglo, sin hora. */}
        <p className="max-w-md text-xs text-gray-400 sm:text-sm">
          {SPLIT_TERMINADO !== null ? (
            <span className="text-white">
              Nos vemos en el <span className="font-semibold text-lqc-accent">próximo split</span>
            </span>
          ) : proxima === null ? (
            HORARIO_TRANSMISIONES.length === 0 ? (
              'Nos vemos en la próxima fecha.'
            ) : (
              `Transmitimos ${diasDelHorario()}. Nos vemos en la próxima fecha.`
            )
          ) : proxima.enCurso ? (
            <>
              Programada hoy de{' '}
              <span className="tabular-nums text-gray-200">
                {proxima.transmision.inicio} a {proxima.transmision.fin}
              </span>
            </>
          ) : (
            <>
              Próxima transmisión:{' '}
              <span className="tabular-nums text-gray-200">
                {NOMBRE_DIA[proxima.transmision.dia]} {proxima.transmision.inicio}
              </span>
            </>
          )}
        </p>
      </div>
    </div>
  )
}

export default function VisorTransmision({ estado, canal }: { estado: EstadoStream; canal: string }) {
  const enVivo = estado === 'online'
  /* Acento «en vivo» de las esquinas: el cian pleno de la marca, que respira junto al halo. El
     rojo se queda en el badge y en el halo (≤ 30 % de alfa); el resto del marco sigue azul. */
  const colorEsquina = enVivo ? 'border-lqc-accent transmision-vivo-respira' : 'border-lqc-accent/60'

  return (
    <div className="relative">
      <div aria-hidden="true">
        <span className={`${ESQUINA_VISOR} ${colorEsquina} -left-2 -top-2 rounded-tl-lg border-l-2 border-t-2`} />
        <span className={`${ESQUINA_VISOR} ${colorEsquina} -right-2 -top-2 rounded-tr-lg border-r-2 border-t-2`} />
        <span className={`${ESQUINA_VISOR} ${colorEsquina} -bottom-2 -left-2 rounded-bl-lg border-b-2 border-l-2`} />
        <span className={`${ESQUINA_VISOR} ${colorEsquina} -bottom-2 -right-2 rounded-br-lg border-b-2 border-r-2`} />
      </div>
      <div className="relative rounded-2xl overflow-hidden shadow-2xl shadow-black/60 bg-black/60 backdrop-blur-md border border-lqc-accent/15">
        {/* Filo de arriba con una chispa que lo recorre (`transmision-chispa`). El mismo en los
            tres estados. `z-10` y `pointer-events-none` para pasar por encima del iframe sin
            robarle clics. */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px overflow-hidden bg-gradient-to-r from-transparent via-lqc-500/50 to-transparent"
          aria-hidden="true"
        >
          <div className="transmision-chispa absolute inset-y-0 -left-1/4 w-1/4 bg-gradient-to-r from-transparent via-lqc-accent to-transparent" />
        </div>
        {/* Tres ramas para el MISMO hueco 16:9, y por eso las tres llevan `aspect-video`: así
            la columna mide igual en los tres estados y resolver el estado no empuja el resto de
            la página.
            El pie de la tarjeta queda AFUERA del condicional a propósito: identifica al canal,
            y el canal existe transmita o no. */}
        {estado === 'online' ? (
          <div className={`relative aspect-video ${FUNDIDO}`}>
            <iframe
              src={`https://player.twitch.tv/?channel=${canal}&parent=${window.location.hostname}&autoplay=true`}
              height="100%"
              width="100%"
              allowFullScreen
              className="border-0"
              title="Twitch Stream"
            />
            {/* El badge «EN VIVO», ahora con un anillo que late hacia afuera
                (`transmision-vivo-anillo`: escala y opacidad; su reposo es invisible). El único
                rojo sólido de la sección. */}
            <div className="absolute top-4 left-4">
              <div className="relative px-4 py-1.5 rounded-full text-sm font-medium shadow-lg bg-red-600 text-white">
                <span
                  className="transmision-vivo-anillo pointer-events-none absolute inset-0 rounded-full border-2 border-red-500"
                  aria-hidden="true"
                />
                🔴 EN VIVO
              </div>
            </div>
          </div>
        ) : estado === 'cargando' ? (
          /* Esqueleto NEUTRO. No dice «EN VIVO» ni «FUERA DE LÍNEA» porque en este punto
             todavía no se sabe: cualquiera de las dos sería una afirmación que la respuesta
             puede desmentir medio segundo después.
             Sin texto visible —un cartel de "cargando" que dura 300 ms es ruido—; lo que hay
             para un lector de pantalla va en el `sr-only`, y el resto es decoración con
             `aria-hidden`. */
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
          <BloqueSinTransmision canal={canal} />
        )}
        {/* PIE DEL CANAL: el mismo en los tres estados (está fuera del ternario de arriba), así
            que su alto no puede saltar al pasar de «cargando» a «en vivo» o «fuera de línea».
            Dos etiquetas HUD —borde fino cian, esquinas rectas, texto mono—:
            · «OFICIAL» al lado del nombre del canal, con `BadgeCheck`.
            · El IDIOMA a la derecha: una cajita con `Languages`, «ES» en mono y «Español» al
              lado desde `sm`. En teléfono queda solo la cajita y «ES»: a 320 px el pie tiene
              unos 243 px útiles y la palabra entera empujaba al nombre del canal a dos renglones.
            · Por lo mismo, el círculo del icono de Twitch baja a `h-10 w-10` en teléfono
              (`sm:h-12`): sin esos 8 px «LQROC» y «OFICIAL» no entran en una fila a 320 px.
            ACCESIBILIDAD: lo visible de las dos etiquetas va `aria-hidden` y el lector recibe la
            frase completa en un `sr-only` («Canal oficial», «Idioma: español»): «OFICIAL» suelto
            o «ES» no dicen nada fuera de contexto, y así el lector oye lo mismo en todos los
            anchos aunque en teléfono «Español» no se vea.
            CONTRASTE: el texto de las etiquetas es cian (`lqc-accent`) o `gray-200` sobre fondos
            casi negros; nada de `gray-500`, que a `text-xs` no llega a AA. */}
        <div className="p-5 bg-gradient-to-t from-black/80 to-transparent">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3 sm:gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-lqc-accent/20 bg-gradient-to-br from-lqc-900/40 to-blue-900/40 sm:h-12 sm:w-12">
                <Twitch className="h-5 w-5 text-lqc-accent sm:h-6 sm:w-6" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-medium">LQROC</span>
                  <span className="inline-flex items-center gap-1 border border-lqc-accent/40 bg-lqc-accent/10 px-1.5 py-0.5 font-mono text-xs leading-none tracking-wider text-lqc-accent">
                    <BadgeCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span aria-hidden="true">OFICIAL</span>
                    <span className="sr-only">Canal oficial</span>
                  </span>
                </div>
                {/* La dirección del canal sale de TWITCH_TEXTO (src/lib/enlaces.ts), como en
                    Contacto: si el canal cambia, cambia acá solo. Texto y no enlace: el botón
                    al canal (BotonTwitch) está a un lado y dos enlaces al mismo sitio en la
                    misma pantalla son ruido. */}
                <div className="mt-0.5 font-mono text-xs text-lqc-accent">{TWITCH_TEXTO}</div>
              </div>
            </div>
            <div className="flex shrink-0 items-stretch border border-lqc-accent/40 bg-black/50">
              <span
                className="flex items-center justify-center border-r border-lqc-accent/30 bg-lqc-accent/10 px-1.5"
                aria-hidden="true"
              >
                <Languages className="h-3.5 w-3.5 text-lqc-accent" />
              </span>
              <span className="flex items-center gap-1.5 px-2 py-1" aria-hidden="true">
                <span className="font-mono text-xs font-semibold tracking-wider text-lqc-accent">ES</span>
                <span className="hidden text-sm text-gray-200 sm:inline">Español</span>
              </span>
              <span className="sr-only">Idioma: español</span>
            </div>
          </div>
        </div>
      </div>
      {/* Halo del marco con el canal al aire: una sombra ESTÁTICA (rojo al 28 % y azul al 25 %)
          en una capa que solo anima su opacidad. Va DESPUÉS de la tarjeta en el DOM, o sea encima:
          antes iba detrás y la `shadow-2xl` negra de la propia tarjeta lo tapaba entero. Encima
          no tapa nada, porque es una sombra EXTERIOR sobre una caja sin fondo: dentro de la
          tarjeta no pinta, y `pointer-events-none` deja pasar los clics al reproductor.
          El fundido de entrada va en un envoltorio y no en la misma capa: las dos clases
          escriben `animation` y la de `animate-fade-in` (fuera de capas) le ganaría al latido,
          que se quedaría quieto después del primer fundido. */}
      {enVivo && (
        <div className={`pointer-events-none absolute inset-0 ${FUNDIDO}`} aria-hidden="true">
          <div className="transmision-vivo-halo absolute inset-0 rounded-2xl" />
        </div>
      )}
    </div>
  )
}
