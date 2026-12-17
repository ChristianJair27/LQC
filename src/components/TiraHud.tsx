import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Thermometer } from 'lucide-react'
import { LATITUD_QRO, LONGITUD_QRO } from '../lib/clima'
import { useClimaQro } from '../hooks/useClimaQro'
import { useHoraLocal } from '../hooks/useHoraLocal'

/* Tira de datos del sitio público: dónde, qué temperatura y qué hora es en Querétaro.

     [● QUERÉTARO, MÉXICO ◆ 20.59°N 100.39°W] ◆ [TEMPERATURA 22 °C] ◆ [HORA DE QUERÉTARO (UTC-6) 15:47]

   Tres cajas con el chaflán del sitio (`.hud-chaflan`, el de BotonTwitch y el bloque compacto
   de la clasificación), separadas por rombos. Desde el 2026-12-16 cada dato lleva su ETIQUETA
   en español: la versión anterior era la línea del póster pelada («QRO · MX · 20.59°N … · 22°C
   · 21:47 CST (UTC-6)») y el dueño la encontró críptica —hay que saber qué es «QRO» o «CST»
   para leerla— y apagada, gris sobre negro. Ahora:
   · la HORA es el dato protagonista: blanca, más grande, en la caja de borde más encendido.
     Su etiqueta dice «Hora de Querétaro (UTC-6)», la MISMA redacción que el panel de horarios
     de transmisión (HorarioTransmisiones.tsx), y el mismo formato de hora (24 h, «15:47», de
     `useHoraLocal`): dos rótulos distintos para la misma hora harían dudar de cuál es la buena.
     «CST» ya no aparece: era la parte anglosajona e ilegible del rótulo.
   · la temperatura va en segundo plano: mismo cuerpo que las etiquetas, gris claro;
   · las coordenadas son el dato más secundario y solo se ven desde `lg`.

   QUÉ SE VE EN CADA ANCHO:
   · <640 px: «● QUERÉTARO» · «🌡 22 °C» · «HORA (UTC-6) 15:47». Sin rombos ni líneas
     laterales: no hay sitio. Por debajo de 360 px el «(UTC-6)» se cae —es lo único que no
     entra a 320 con las tres cajas— y lo sigue diciendo el texto para lector.
   · ≥640: la etiqueta de la hora se completa («HORA DE QUERÉTARO (UTC-6)»), y aparecen los
     rombos entre cajas y las líneas laterales.
   · ≥768: «, MÉXICO».
   · ≥1024: la etiqueta «TEMPERATURA» y las coordenadas.
   Ojo al sumar algo: el `container` mide 560 px de 640 a 767, 672 a 768 justos y 768 de 769
   a 1023 (sus topes van en rem y el root es de 14 px hasta 768 inclusive; los `gap` también
   van en rem). Medido el 2026-12-16 con JetBrains Mono: a 640 las cajas suman 470 de 490 px
   libres; a 768, 549 de 602; a 360, 327 de 332: sobra menos de un carácter, así que una
   temperatura de tres («-12 °C») ya envuelve a dos filas a ese ancho.
   Lo que se cae primero es lo que menos dice; la hora no se parte nunca (cada caja es
   `whitespace-nowrap`) y si un día algo no entrara, las cajas envuelven a otra fila en vez de
   desbordar (`flex-wrap`).

   DÓNDE VIVE Y POR QUÉ. La monta `LayoutPublico`, como primer hijo del <main>. Un solo
   punto de inserción que cubre las 8 páginas públicas más el 404 en línea de App.tsx, y que
   deja fuera a /admin POR CONSTRUCCIÓN: las rutas del panel son hermanas de LayoutPublico,
   no hijas, así que nunca montan ese <main>. Cero `useLocation`, cero condicionales.
   Y como el layout es el elemento de la ruta PADRE, React Router no lo desmonta al navegar
   entre páginas hijas: el reloj y el sondeo del clima se montan una vez y sobreviven a la
   navegación. Puesto en cada página, cada clic del nav dispararía un fetch nuevo.

   EL `relative z-10` NO ES DECORATIVO. `<main>` lleva `lqc-lienzo`, cuyos dos pseudos son
   hijos suyos posicionados en `z-index: 0`. Un hijo de `main` SIN posicionar se pinta antes
   que ellos y recibiría los tintes del lienzo POR ENCIMA en vez de por debajo — sobre un
   texto eso lo atenúa, no lo realza. Es el mismo defecto que tuvo el 404 y que está anotado
   en App.tsx. Ver AGENTS.md, «contrato de apilamiento».

   AL SCROLLEAR no hace nada, y eso es el efecto. El header es `sticky top-0 z-50` y OPACO,
   y esta tira está en el flujo dentro de `main` (z-10): al subir el scroll se mete debajo
   del header y se funde con su negro, sin convertirse en una segunda barra flotante. No hay
   listener de scroll, no hay animación ligada al scroll, no hay una segunda fuente de verdad
   de la altura del header, y vuelve sola al volver arriba.
   Ojo con la tentación de resolver esto con `animation-timeline: scroll()`: la manta de
   `prefers-reduced-motion` de index.css pone `animation-duration: 0.01ms !important` sobre
   todo, y a una animación de scroll no la acelera, la deja PLANTADA en su fotograma final.
   Quien reduce movimiento vería la tira permanentemente en el estado colapsado.

   SIN SALTOS DE ALTO. Las cajas tienen alto FIJO por ancho (26 / 28 / 30 px) y el párrafo un
   `line-height` igual a ese alto, así que el alto de la tira no depende de la fuente, de si
   llegó el clima ni de los íconos. Alto y cuerpo de letra en px absolutos y no en rem:
   index.css baja el root a 14 px hasta 768 y `text-xs` daría 10,5 px.

   LOS DETALLES (2026-12-16). Cuatro adornos, todos `aria-hidden`, sin un dato nuevo:
   · una línea de 1 px a cada lado de las cajas que se apaga hacia afuera, la misma gramática
     que las del kicker de <HeroPagina> (desde 640 px; abajo no hay sitio);
   · un punto de señal cian que late antes de «QUERÉTARO»;
   · los dos puntos de la hora, que parpadean una vez por segundo;
   · un filo inferior de 1 px, muy tenue, con un barrido de luz cada 8 s (el mismo gesto que
     la chispa del filo del pie).
   Las tres animaciones viven en index.css (bloque «TIRA DE DATOS») y mueven SOLO `opacity`
   y `transform`. Con `prefers-reduced-motion` la manta las corta y cada una vuelve al reposo
   declarado en su regla: punto y dos puntos visibles y fijos, barrido invisible.

   PAUSA FUERA DE PANTALLA. Son animaciones infinitas en TODAS las páginas públicas, así que
   siguen la regla de AGENTS.md: mientras la tira no se ve, su contenedor lleva
   `data-fuera-de-pantalla` y la regla de index.css que usa <SeccionConPausa> las congela.
   No se usa ese componente porque renderiza un <section>, y esto no es una sección; el
   mecanismo es el mismo, copiado en cinco líneas (abajo).
   SIN `rootMargin`, a diferencia de <SeccionConPausa>: ahí el margen despierta la sección
   antes de que asome. Acá eso ya lo hace el header: la tira vuelve a cortar el viewport
   mientras todavía está tapada por él, así que el observador la despierta 64–81 px de
   scroll antes de que se vea (la altura del header en teléfono y en escritorio, medida el
   2026-12-16). El precio es el simétrico: al bajar, sigue animando tapada esos mismos
   píxeles hasta salir por arriba. Medir la altura del header para afinarlo
   sería una segunda fuente de verdad, que es justo lo que la tira evita. */

/* Las coordenadas salen de las MISMAS constantes que alimentan la consulta del clima, no de
   dos cadenas escritas a mano: una sola fuente, y el formato se deriva. Dos decimales
   alcanzan para ubicar la ciudad. */
function coordenada(valor: number, positivo: string, negativo: string): string {
  return `${Math.abs(valor).toFixed(2)}°${valor >= 0 ? positivo : negativo}`
}

const COORDENADAS = `${coordenada(LATITUD_QRO, 'N', 'S')} ${coordenada(LONGITUD_QRO, 'E', 'W')}`

/* «UTC-6» en voz alta sale como «UTC guion seis», que no es lo que dice. Para el texto
   del lector de pantalla se deletrea el signo. El símbolo visible no se toca: ahí «UTC-6»
   es exactamente la forma que se reconoce de un vistazo. */
function offsetHablado(offset: string): string {
  const signo = offset.slice(3, 4)
  const horas = offset.slice(4)
  if (signo === '-') return `UTC menos ${horas}`
  if (signo === '+') return `UTC más ${horas}`
  return offset
}

/* Las etiquetas: mono, mayúsculas, en cian. El cian (#00d4ff) sobre el relleno da ~8:1 en
   las cajas normales y más de 6,5:1 en la de la hora, la del relleno más cargado (medido por
   píxel de glifo el 2026-12-16), así que no hace falta atenuarlo con alfa para que no compita: lo que
   lo pone por debajo del dato es el tamaño y el peso. */
const ETIQUETA = 'uppercase tracking-[0.04em] text-lqc-accent sm:tracking-[0.06em]'

/* El rombo entre cajas: el de las filas del horario de transmisiones (un cuadrado girado),
   desde 640 px. Viaja DENTRO del segmento que precede a su caja, así que ocultar el segmento
   se lo lleva y nunca queda un rombo colgando. Funciona porque la ubicación es siempre la
   primera caja y nunca se oculta. `rotate-45` es un giro fijo, no una animación. */
function Rombo({ oculto = false }: { oculto?: boolean }) {
  return (
    <span
      className={`hidden size-[5px] shrink-0 rotate-45 bg-lqc-accent/60 sm:block ${oculto ? 'invisible' : ''}`}
    />
  )
}

/* UNA CAJA con el chaflán del sitio (index.css, «BOTÓN DE TWITCH» → `.hud-chaflan`): el borde
   es un anillo recortado en `evenodd` y el relleno va 1 px adentro con su propio chaflán, así
   que el relleno puede ser translúcido sin que el borde se le vea por detrás. Sin `clip-path`
   en la caja misma, por lo mismo que en el botón: no recorta nada de lo que lleve adentro.
   El contenido va `relative` para pintarse encima de las dos capas absolutas.
   `oculta` es el hueco de la primera carga del clima: `visibility: hidden` se hereda, así
   que borde, relleno y texto desaparecen juntos y la caja sigue ocupando su sitio.
   `destacada` es la de la hora: borde en degradado cian → azul, como el botón de Twitch, y un
   relleno un poco más cargado. Las otras dos, borde cian liso a media luz. */
function Caja({
  children,
  destacada = false,
  oculta = false
}: {
  children: ReactNode
  destacada?: boolean
  oculta?: boolean
}) {
  return (
    <span
      className={`hud-chaflan hud-chaflan-chico relative inline-flex h-[26px] shrink-0 items-center whitespace-nowrap px-[7px] md:h-[28px] md:px-[9px] lg:h-[30px] lg:px-[10px] ${
        oculta ? 'invisible' : ''
      }`}
    >
      <span
        className={`hud-chaflan-borde ${
          destacada ? 'bg-gradient-to-br from-lqc-accent to-lqc-500' : 'bg-lqc-accent/40'
        }`}
      />
      <span
        className={`hud-chaflan-relleno ${
          destacada
            ? 'bg-gradient-to-b from-lqc-500/35 to-lqc-500/20'
            : 'bg-gradient-to-b from-lqc-500/25 to-lqc-500/[0.12]'
        }`}
      />
      <span className="relative inline-flex items-center gap-[5px] leading-none md:gap-1.5">{children}</span>
    </span>
  )
}

/* «21:47» partido en horas, dos puntos y minutos, para que parpadeen SOLO los dos puntos.
   El parpadeo es de `opacity`: el carácter sigue ocupando su lugar y la línea no se mueve.
   `inline-block` para que el navegador pueda componer esa opacidad en su propia capa; un
   bloque atómico abre puntos de corte a sus lados, y el `whitespace-nowrap` del envoltorio
   los vuelve a cerrar —«21:47» nunca se parte—.
   Si algún día la cadena no trae «:», sale entera y sin parpadeo. */
function HoraConPulso({ hora }: { hora: string }) {
  const i = hora.indexOf(':')
  if (i === -1) return <>{hora}</>
  return (
    <span className="whitespace-nowrap">
      {hora.slice(0, i)}
      <span className="tira-hud-dos-puntos inline-block">:</span>
      {hora.slice(i + 1)}
    </span>
  )
}

export default function TiraHud() {
  const { temperatura, cargando } = useClimaQro()
  const hora = useHoraLocal()

  /* La pausa fuera de pantalla: ver «PAUSA FUERA DE PANTALLA» arriba. Arranca SIN la marca y
     el observador la pone si hace falta: sin IntersectionObserver lo peor que pasa es que
     anime de más, nunca que se quede congelada a la vista. Mismo criterio que
     <SeccionConPausa>. */
  const ref = useRef<HTMLDivElement>(null)
  const [fuera, setFuera] = useState(false)

  useEffect(() => {
    const elemento = ref.current
    if (!elemento || typeof IntersectionObserver !== 'function') return

    const observador = new IntersectionObserver(([entrada]) => {
      if (entrada) setFuera(!entrada.isIntersecting)
    })
    observador.observe(elemento)
    return () => observador.disconnect()
  }, [])

  /* El offset sale de Intl (`leerHoraQro`), no está escrito: si México vuelve a cambiar de
     horario, la etiqueta cambia sola. Si el runtime no lo da, se omite con sus paréntesis,
     igual que en el panel de horarios. */
  const offset = hora?.offset ?? null

  /* Texto para lector de pantalla: dice todo lo que se ve —coordenadas incluidas, aunque en
     móvil no estén a la vista—, con «°N», «°C» y «UTC-6» desplegados en palabras. Empieza por
     «Querétaro»: es el dato que identifica la tira. Se prefiere esto a `<abbr title>`, que
     los lectores no anuncian de forma confiable.
     NO va en una región viva: la hora cambia sola cada minuto y anunciarla sería
     interrumpir a alguien que está leyendo otra cosa. Sin `aria-live`, el cambio
     simplemente no se anuncia, que es lo que se quiere. */
  const descripcion = [
    'Querétaro, México.',
    `Coordenadas ${Math.abs(LATITUD_QRO).toFixed(2)} norte, ${Math.abs(LONGITUD_QRO).toFixed(2)} oeste.`,
    temperatura !== null ? `Temperatura ${temperatura} grados Celsius.` : null,
    hora !== null
      ? `Hora de Querétaro${offset !== null ? ` (${offsetHablado(offset)})` : ''}: ${hora.hora}.`
      : null
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div
      ref={ref}
      data-fuera-de-pantalla={fuera ? '' : undefined}
      className="relative z-10 container mx-auto px-4 py-[6px] sm:px-6 lg:py-[7px]"
    >
      {/* LAS LÍNEAS DE LOS EXTREMOS NO PUEDEN MOVER LAS CAJAS. Grilla de tres columnas
          `1fr auto 1fr`: las cajas van en la del medio (`col-start-2`), que toma su ancho
          natural, y las dos laterales se reparten por IGUAL lo que sobra — así quedan
          centradas al píxel. Las laterales son `minmax(0, 1fr)`: si no sobra nada miden 0 en
          vez de empujar. Por debajo de 640 px las líneas no se muestran y el `gap` es 0:
          ahí cada píxel es de las cajas (a 320 px quedan 292). */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-0 sm:gap-4">
        <span
          aria-hidden="true"
          className="hidden h-px w-full max-w-28 justify-self-end bg-gradient-to-r from-transparent to-lqc-accent/50 sm:block lg:max-w-40"
        />

        {/* `leading-[…]` igual al alto de las cajas: el párrafo mide una «línea» por fila de
            cajas, y si alguna vez envolviera se notaría en la medida. `tabular-nums` aunque la
            fuente sea monoespaciada: es el seguro de que el minuto no haga saltar la línea el
            día que la fuente no cargue y se caiga a otra. */}
        <p
          aria-hidden="true"
          className="col-start-2 flex flex-wrap items-center justify-center gap-[5px] font-mono text-[12px] leading-[26px] tabular-nums sm:gap-2.5 md:leading-[28px] lg:gap-3 lg:text-[13px] lg:leading-[30px]"
        >
          <Caja>
            {/* El punto de señal, en el flujo: ahora va dentro de la caja, delante del
                nombre, y la caja ya reserva su sitio. */}
            <span className="tira-hud-senal size-[5px] shrink-0 rounded-full bg-lqc-accent" />
            <span className="font-medium uppercase tracking-[0.04em] text-gray-100 sm:tracking-[0.06em]">
              Querétaro<span className="hidden md:inline">, México</span>
            </span>
            <span className="hidden items-center gap-1.5 lg:inline-flex">
              <span className="size-[4px] shrink-0 rotate-45 bg-lqc-accent/60" />
              <span className="text-gray-400">{COORDENADAS}</span>
            </span>
          </Caja>

          {/* Tres estados. Con dato, la caja. En la PRIMERA carga, la misma caja pero
              invisible, para que las cajas centradas no se corran cuando llegue la respuesta.
              Si falló, NADA: ni «--°C» ni «n/d», que son mensajes de error disfrazados de
              dato. El rombo se va con la caja. */}
          {temperatura !== null || cargando ? (
            <>
              <Rombo oculto={temperatura === null} />
              <Caja oculta={temperatura === null}>
                <Thermometer className="size-[13px] shrink-0 text-lqc-accent" strokeWidth={2.25} />
                <span className={`hidden lg:inline ${ETIQUETA}`}>Temperatura</span>
                <span className="text-gray-200">{temperatura ?? '00'}&nbsp;°C</span>
              </Caja>
            </>
          ) : null}

          {hora !== null && (
            <>
              <Rombo />
              <Caja destacada>
                <span className={ETIQUETA}>
                  Hora<span className="hidden sm:inline"> de Querétaro</span>
                  {offset !== null && <span className="hidden min-[360px]:inline"> ({offset})</span>}
                </span>
                <span className="text-[15px] font-medium text-white md:text-[16px] lg:text-[18px]">
                  <HoraConPulso hora={hora.hora} />
                </span>
              </Caja>
            </>
          )}
        </p>

        <span
          aria-hidden="true"
          className="hidden h-px w-full max-w-28 justify-self-start bg-gradient-to-l from-transparent to-lqc-accent/50 sm:block lg:max-w-40"
        />
      </div>

      {/* Filo inferior: 1 px azul muy tenue que se apaga en las dos puntas, y una franja cian
          que lo recorre cada 8 s (`tira-hud-barrido`, index.css). La franja nace a la
          izquierda FUERA del filo (`right-full`) y el `overflow-hidden` la recorta, así que
          su reposo —lo que deja la manta de movimiento reducido— es «apagada». Absoluto: no
          suma alto a la tira. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px overflow-hidden bg-gradient-to-r from-transparent via-lqc-500/30 to-transparent"
      >
        <span className="tira-hud-barrido absolute inset-y-0 right-full w-1/4 bg-gradient-to-r from-transparent via-lqc-accent to-transparent" />
      </div>

      <span className="sr-only">{descripcion}</span>
    </div>
  )
}
