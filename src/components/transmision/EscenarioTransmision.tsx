import { useHoraLocal } from '../../hooks/useHoraLocal'
import { TWITCH_TEXTO } from '../../lib/enlaces'
import {
  HORARIO_TRANSMISIONES,
  NOMBRE_DIA,
  SPLIT_TERMINADO,
  proximaTransmision,
  textoFalta,
  textoHora12
} from '../../lib/horarioTransmisiones'
import { Resalte } from '../HeroPagina'
import BotonTwitch from './BotonTwitch'

/* El estado que decide Home con su sondeo a `twitch-status`. Este archivo solo lo LEE: la regla
   «ante la duda, offline» y el ciclo cargando → online/offline viven en Home.tsx. */
export type EstadoStream = 'online' | 'offline' | 'cargando'

/* «TRANSMISIÓN EN VIVO» COMO ESCENARIO (2026-12-30, pedido del dueño: ni las cajas de antes ni las
   placas). Una sola pieza de borde a borde, sin tarjetas:
   · FUERA DE LÍNEA manda la foto de la final presencial (foto propia de la liga, de la galería), fundida
     con la página por `.transmision-foto` (index.css). En el teléfono va arriba; desde `lg`, a la derecha.
   · EN VIVO la foto se va y manda el video: de orilla a orilla en el teléfono y con el chat al lado desde
     `lg`, como en Twitch.
   · En 'cargando' se pinta el escenario sin frase (reserva su alto): el canal está fuera de línea casi
     siempre, y así resolver el estado no mueve nada. El costo queda en el caso raro, al aire. */

/* Las dos caras entran fundiéndose (solo opacidad; no lo congela la pausa de <SeccionConPausa>). */
const FUNDIDO = 'animate-fade-in'
const ANCHO = 'container mx-auto max-w-6xl px-6'

type Reloj = ReturnType<typeof useHoraLocal>

/* LO QUE SE DICE SIN SEÑAL. Con el split terminado no hay fecha que dar; con el horario marcando AHORA no
   dice «volvemos», que sería falso. */
function Frase({ ahora }: { ahora: Reloj }) {
  const proxima = proximaTransmision(ahora)
  if (SPLIT_TERMINADO !== null)
    return (
      <>
        Nos vemos en el <Resalte>próximo split</Resalte>
      </>
    )
  if (proxima === null)
    return (
      <>
        Nos vemos en la <Resalte>próxima fecha</Resalte>
      </>
    )
  const { dia, inicio } = proxima.transmision
  return (
    <>
      {proxima.enCurso
        ? 'Programada hoy desde las '
        : `Volvemos ${dia === ahora?.dia && proxima.faltan < 1440 ? 'hoy' : `el ${NOMBRE_DIA[dia]}`} a\u00a0las\u00a0`}
      <span className="font-sans tabular-nums">
        <Resalte>{textoHora12(inicio)}</Resalte>
      </span>
    </>
  )
}

/* LOS DÍAS, sueltos y en grande, con la diagonal del título de sección como separador. Salen de
   HORARIO_TRANSMISIONES. La hora va en Inter: el 0 de Orbitron lleva barra. */
function Dias({ ahora }: { ahora: Reloj }) {
  const proxima = proximaTransmision(ahora)
  if (HORARIO_TRANSMISIONES.length === 0)
    return <p className="text-[16px] font-semibold text-white">Sin transmisiones programadas por ahora.</p>
  return (
    <div>
      <ul className="flex flex-wrap gap-x-[20px] gap-y-[14px] md:gap-x-[30px]" aria-label="Días de transmisión">
        {HORARIO_TRANSMISIONES.map((t) => (
          <li key={`${t.dia}-${t.inicio}`} className="flex gap-[12px]">
            <span className="w-[6px] shrink-0 -skew-x-12 bg-gradient-to-b from-lqc-accent to-lqc-500" aria-hidden="true" />
            <span>
              <span className="block font-heading text-[17px] font-extrabold capitalize leading-[1.2] text-white md:text-[20px]">
                {NOMBRE_DIA[t.dia]}
              </span>{' '}
              <span className="mt-[2px] block whitespace-nowrap text-[23px] font-extrabold leading-[1.15] tabular-nums text-lqc-accent md:text-[30px]">
                {textoHora12(t.inicio)}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-[14px] text-balance text-[14px] font-medium leading-[1.4] text-lqc-50 md:text-[15px]">
        {proxima && !proxima.enCurso
          ? `La próxima es ${textoFalta(proxima.faltan)}. Hora de Querétaro.`
          : 'Hora de Querétaro. Varía según equipos y casters.'}
      </p>
    </div>
  )
}

/* El estado se dice UNA vez. En 'cargando' solo late el punto: todavía no se sabe. */
function Estado({ estado }: { estado: EstadoStream }) {
  if (estado === 'online')
    return (
      <p className="flex flex-wrap items-center gap-x-[14px] gap-y-[8px]">
        <span className="flex h-[36px] -skew-x-12 items-center bg-red-700 px-[16px] text-[17px] font-extrabold uppercase tracking-[0.04em] text-white">
          <span className="flex skew-x-12 items-center gap-[9px]">
            <span className="relative size-[10px] rounded-full bg-white" aria-hidden="true">
              <span className="transmision-onda absolute inset-0 rounded-full border-2 border-white" />
            </span>
            En vivo
          </span>
        </span>
        <span className="text-[16px] font-bold text-white">{TWITCH_TEXTO}</span>
      </p>
    )
  return (
    <p className="flex min-h-[24px] items-center gap-[10px] text-[15px] font-bold leading-[24px] text-white md:text-[17px]">
      <span
        className={`size-[10px] shrink-0 rounded-full bg-lqc-accent ${estado === 'cargando' ? 'animate-pulse-slow' : ''}`}
        aria-hidden="true"
      />
      {estado === 'cargando' ? (
        <span className="sr-only">Consultando el estado de la transmisión</span>
      ) : (
        <span>Fuera de línea en {TWITCH_TEXTO}</span>
      )}
    </p>
  )
}

export default function EscenarioTransmision({ estado, canal }: { estado: EstadoStream; canal: string }) {
  const ahora = useHoraLocal()
  const titulo = <h2 className="titulo-seccion">Transmisión en vivo</h2>

  if (estado === 'online')
    return (
      <div data-transmision="" className={`pt-20 pb-12 ${FUNDIDO}`}>
        <div className={`${ANCHO} grid gap-[22px]`}>
          {titulo}
          <Estado estado={estado} />
        </div>
        <div className="mx-auto mt-[18px] max-w-6xl lg:px-6">
          <div className="border-y-4 border-red-600 bg-black lg:grid lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="relative aspect-video">
              <iframe
                src={`https://player.twitch.tv/?channel=${canal}&parent=${window.location.hostname}&autoplay=true`}
                allowFullScreen
                className="absolute inset-0 size-full rounded-none! border-0 shadow-none! transform-none!"
                title="Transmisión de la LQC en Twitch"
              />
            </div>
            {/* El chat solo existe al aire. Desde `lg` toma el alto del video. */}
            <div className="relative h-[300px] lg:h-auto">
              <iframe
                src={`https://www.twitch.tv/embed/${canal}/chat?parent=${window.location.hostname}&darkpopout`}
                className="absolute inset-0 size-full rounded-none! border-0 shadow-none! transform-none!"
                title="Chat de Twitch"
              />
            </div>
          </div>
        </div>
        <div className={`${ANCHO} mt-[24px] grid gap-[24px] lg:grid-cols-[1fr_320px] lg:items-center lg:gap-[40px]`}>
          <Dias ahora={ahora} />
          <BotonTwitch estado={estado} canal={canal} />
        </div>
      </div>
    )

  return (
    <div className="relative isolate overflow-hidden pt-20 pb-12 lg:pb-20">
      <div className={ANCHO}>
        {titulo}
        {/* Debajo de `lg` va en el flujo, a todo el ancho de la ventana, y el texto le sube encima; desde
            `lg` se sale del flujo y ocupa el lado derecho de la sección entera. */}
        <img
          src="/assets/transmision-final.webp"
          srcSet="/assets/transmision-final-800.webp 800w, /assets/transmision-final.webp 1200w"
          sizes="(min-width: 1024px) 62vw, 100vw"
          alt="El edificio de Bloque con la pantalla de la LQC anunciando la final presencial"
          width={1200}
          height={1100}
          loading="lazy"
          className="transmision-foto relative -z-10 -mt-[14px] ml-[calc(50%-50vw)] h-[350px] w-screen max-w-none object-cover object-[50%_30%] md:h-[560px] lg:absolute lg:right-0 lg:top-0 lg:m-0 lg:h-full lg:w-[62%] lg:object-[50%_36%]"
        />
        <div data-transmision="" className="-mt-[76px] md:-mt-[92px] lg:mt-[56px] lg:max-w-[560px]">
          <Estado estado={estado} />
          <p
            className={`mt-[10px] text-balance font-heading text-[31px] font-black leading-[1.12] text-white [text-shadow:0_2px_14px_rgba(0,10,30,0.9)] md:text-[52px] ${
              estado === 'cargando' ? 'invisible' : FUNDIDO
            }`}
          >
            <Frase ahora={ahora} />
          </p>
          <div className="mt-[26px] md:mt-[34px]">
            <Dias ahora={ahora} />
          </div>
          <div className="mt-[26px] md:max-w-[380px]">
            <BotonTwitch estado={estado} canal={canal} />
          </div>
        </div>
      </div>
    </div>
  )
}
