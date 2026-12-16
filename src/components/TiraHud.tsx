import { useEffect, useRef, useState } from 'react'
import { LATITUD_QRO, LONGITUD_QRO } from '../lib/clima'
import { useClimaQro } from '../hooks/useClimaQro'
import { useHoraLocal } from '../hooks/useHoraLocal'

/* Tira de datos del sitio público: dónde, qué temperatura y qué hora es en Querétaro.

       QRO · MX · 20.59°N 100.39°W · 22°C · 21:47 CST (UTC-6)

   Es la línea monoespaciada de los pósters de la liga llevada a la web. Universal a
   propósito: coordenadas, grados Celsius y offset UTC se leen igual en cualquier idioma, y
   por eso no se traduce ni se localiza el formato.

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

   LOS DETALLES (2026-12-16). Cuatro adornos, todos `aria-hidden`, sin un dato nuevo:
   · una línea de 1 px a cada lado del texto que se apaga hacia afuera, la misma gramática
     que las del kicker de <HeroPagina>;
   · un punto de señal cian que late antes de «QRO»;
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
   dos cadenas escritas a mano: una sola fuente, y el formato se deriva. Dos decimales es lo
   que pide la línea del póster y alcanza para ubicar la ciudad. */
function coordenada(valor: number, positivo: string, negativo: string): string {
  return `${Math.abs(valor).toFixed(2)}°${valor >= 0 ? positivo : negativo}`
}

const COORDENADAS = `${coordenada(LATITUD_QRO, 'N', 'S')} ${coordenada(LONGITUD_QRO, 'E', 'W')}`

/* «UTC-6» en voz alta sale como «UTC guion seis», que no es lo que dice. Para el texto
   del lector de pantalla se deletrea el signo. El símbolo visible no se toca: ahí «UTC-6»
   es exactamente la forma que se reconoce de un vistazo. */
function offsetHablado(offset: string | null): string {
  if (offset === null) return ''
  const signo = offset.slice(3, 4)
  const horas = offset.slice(4)
  if (signo === '-') return `, UTC menos ${horas}`
  if (signo === '+') return `, UTC más ${horas}`
  return `, ${offset}`
}

/* El separador viaja DENTRO del segmento que precede, y es lo que hace que ocultar un
   segmento no deje un `·` colgando. Funciona porque «QRO» es siempre el primero y nunca se
   oculta, así que ningún segmento visible empieza la línea con un separador. */
function Sep() {
  return <span className="text-lqc-accent/70"> · </span>
}

/* «21:47» partido en horas, dos puntos y minutos, para que parpadeen SOLO los dos puntos.
   El parpadeo es de `opacity`: el carácter sigue ocupando su lugar y la línea no se mueve.
   `inline-block` para que el navegador pueda componer esa opacidad en su propia capa; un
   bloque atómico abre puntos de corte a sus lados, y el `whitespace-nowrap` del envoltorio
   los vuelve a cerrar —«21:47» nunca se partía y sigue sin partirse—.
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

  /* Dos formas de la hora, porque en móvil no entra la completa. En ≥640px va
     «21:47 CST (UTC-6)»; abajo, «21:47 UTC-6». Lo que se cae es la ABREVIATURA y no el
     offset: lo universal es el offset —un coreano sabe al instante qué hora es acá— y
     «CST» es la parte anglosajona.
     Si el runtime no supo dar la abreviatura, los paréntesis pierden su razón de ser
     (existen para separarla del offset) y las dos formas colapsan en la misma.
     Acá va solo lo que sigue a «21:47»: la hora en sí la pinta <HoraConPulso>. */
  const offsetSuelto = hora !== null && hora.offset !== null ? ` ${hora.offset}` : ''

  const sufijoLargo =
    hora !== null && hora.abreviatura !== null && hora.offset !== null
      ? ` ${hora.abreviatura} (${hora.offset})`
      : offsetSuelto

  const sufijoCorto = offsetSuelto

  /* Texto para lector de pantalla, en español y con las abreviaturas desplegadas: «QRO»,
     «°N» y «CST» leídos en voz alta son ruido. Se prefiere esto a `<abbr title>`, que los
     lectores no anuncian de forma confiable.
     NO va en una región viva: la hora cambia sola cada minuto y anunciarla sería
     interrumpir a alguien que está leyendo otra cosa. Sin `aria-live`, el cambio
     simplemente no se anuncia, que es lo que se quiere. */
  const descripcion = [
    'Querétaro, México.',
    `Coordenadas ${Math.abs(LATITUD_QRO).toFixed(2)} norte, ${Math.abs(LONGITUD_QRO).toFixed(2)} oeste.`,
    temperatura !== null ? `Temperatura ${temperatura} grados Celsius.` : null,
    hora !== null ? `Hora local ${hora.hora}${offsetHablado(hora.offset)}.` : null
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div
      ref={ref}
      data-fuera-de-pantalla={fuera ? '' : undefined}
      className="relative z-10 container mx-auto px-6 py-2.5"
    >
      {/* LAS LÍNEAS DE LOS EXTREMOS NO PUEDEN MOVER EL TEXTO. Grilla de tres columnas
          `1fr auto 1fr`: el texto va en la del medio, que toma su ancho natural, y las dos
          laterales se reparten por IGUAL lo que sobra — o sea que el texto queda centrado
          al píxel en la caja, igual que con el `text-center` de antes. Las laterales son
          `minmax(0, 1fr)`: si no sobra nada, miden 0 y la línea desaparece en vez de empujar
          o hacer envolver al texto. Cada línea se pega al texto (`justify-self`) con un tope
          de ancho; a 320 px quedan en ~29 px. El único costo es el `gap` de los dos lados,
          que el texto pierde aun con las líneas en 0: 28 px de los 278 que hay a 320, y la
          forma corta mide 191. */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-4">
        <span
          aria-hidden="true"
          className="h-px w-full max-w-28 justify-self-end bg-gradient-to-r from-transparent to-lqc-accent/50 lg:max-w-40"
        />

        {/* `text-[11px]` en px absolutos y no `text-xs`: index.css baja el root a 14px por
            debajo de 768px, así que `text-xs` daría 10.5px — ilegible para un dato que se
            quiere leer. Sin `whitespace-nowrap` a propósito: si alguna mono resultara más
            ancha de lo estimado, que envuelva en vez de desbordar.
            `tabular-nums` aunque la fuente sea monoespaciada: es el seguro de que el minuto
            no haga saltar la línea el día que la fuente no cargue y se caiga a otra. */}
        <p
          aria-hidden="true"
          className="text-center font-mono text-[11px] tabular-nums text-gray-400 md:text-xs md:tracking-[0.1em] lg:text-[13px]"
        >
          {/* El punto de señal cuelga a la IZQUIERDA de «QRO», fuera del flujo (`absolute
              right-full`): no suma ancho a la línea, así que no la descentra. Cae en el
              `gap` de la grilla, entre la línea izquierda y el texto. */}
          <span className="relative">
            <span className="tira-hud-senal absolute top-1/2 right-full mr-1.5 size-[5px] -translate-y-1/2 rounded-full bg-lqc-accent" />
            QRO
          </span>

          <span>
            <Sep />
            MX
          </span>

          {/* El segmento más ancho —19 de los 54 caracteres— y el más redundante: dice lo
              mismo que «QRO» con más píxeles. Por eso es el primero que se cae. */}
          <span className="hidden sm:inline">
            <Sep />
            {COORDENADAS}
          </span>

          {/* Tres estados. Con dato, el valor. En la PRIMERA carga, el mismo hueco pero
              invisible, para que la línea centrada no se corra ~40px cuando llegue la
              respuesta. Si falló, NADA: ni «--°C» ni «n/d», que son mensajes de error
              disfrazados de dato. El separador se va con el segmento, así que no queda
              ningún `·` suelto. */}
          {temperatura !== null ? (
            <span>
              <Sep />
              {temperatura}°C
            </span>
          ) : cargando ? (
            <span className="invisible">
              <Sep />
              00°C
            </span>
          ) : null}

          {hora !== null && (
            <span className="hidden sm:inline">
              <Sep />
              <HoraConPulso hora={hora.hora} />
              {sufijoLargo}
            </span>
          )}
          {hora !== null && (
            <span className="sm:hidden">
              <Sep />
              <HoraConPulso hora={hora.hora} />
              {sufijoCorto}
            </span>
          )}
        </p>

        <span
          aria-hidden="true"
          className="h-px w-full max-w-28 justify-self-start bg-gradient-to-l from-transparent to-lqc-accent/50 lg:max-w-40"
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
