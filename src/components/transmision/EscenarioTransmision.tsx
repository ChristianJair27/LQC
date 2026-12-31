import { useState } from 'react'
import type { ReactNode } from 'react'
import { Clock, MessageSquare, Radio, Twitch, VideoOff, X } from 'lucide-react'
import { useHoraLocal } from '../../hooks/useHoraLocal'
import { TWITCH_CANAL } from '../../lib/enlaces'
import {
  HORARIO_TRANSMISIONES,
  NOMBRE_DIA,
  SPLIT_TERMINADO,
  proximaTransmision,
  textoFalta,
  textoHora12
} from '../../lib/horarioTransmisiones'
import { Resalte } from '../HeroPagina'
import { Letrero } from '../Marcador'
import BotonTwitch from './BotonTwitch'
import { MARCADOR_LEVANTA } from '../clasesMarcador'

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

const canalVisible = TWITCH_CANAL.toUpperCase()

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

/* LOS DÍAS como hojas de calendario. Salen de HORARIO_TRANSMISIONES; con un split en juego, la que sigue va
   encendida en cian. La hora va en Inter: el 0 de Orbitron lleva barra. */
function Dias({ ahora, enVivo = false }: { ahora: Reloj; enVivo?: boolean }) {
  const proxima = proximaTransmision(ahora)
  const falta = proxima && !proxima.enCurso && !enVivo ? textoFalta(proxima.faltan) : null
  if (HORARIO_TRANSMISIONES.length === 0)
    return <p className="text-[16px] font-semibold text-white">Sin transmisiones programadas por ahora.</p>
  return (
    <div>
      <ul className="flex flex-wrap gap-[12px] md:gap-[16px]" aria-label="Días de transmisión">
        {HORARIO_TRANSMISIONES.map((t) => {
          const [hora, sufijo] = textoHora12(t.inicio).split('\u00a0')
          const alAire = enVivo && t.dia === ahora?.dia
          const sigue = !enVivo && proxima?.transmision === t
          return (
            <li key={`${t.dia}-${t.inicio}`} className="relative w-[128px] pt-[6px] text-center md:w-[148px]">
              {/* Las argollas de la hoja. */}
              <span className="absolute inset-x-[26px] top-0 z-10 flex justify-between" aria-hidden="true">
                <span className="h-[14px] w-[6px] rounded-full bg-lqc-100" />
                <span className="h-[14px] w-[6px] rounded-full bg-lqc-100" />
              </span>
              <span
                className={`block overflow-hidden rounded-[10px] border-2 bg-[#03122e] shadow-[0_6px_0_#021a4a] ${
                  alAire ? 'border-red-500' : sigue ? 'border-lqc-accent' : 'border-lqc-500'
                }`}
              >
                <span
                  className={`block pb-[5px] pt-[9px] font-heading text-[15px] font-extrabold uppercase leading-[1.2] tracking-[0.04em] md:text-[17px] ${
                    alAire
                      ? 'bg-red-700 text-white'
                      : sigue
                        ? 'bg-lqc-accent text-[#001433]'
                        : 'bg-lqc-600 text-white'
                  }`}
                >
                  {NOMBRE_DIA[t.dia]}
                </span>{' '}
                <span className="block whitespace-nowrap pb-[8px] pt-[5px] font-extrabold leading-[1.15] tabular-nums text-white">
                  <span className="text-[31px] md:text-[38px]">{hora}</span>{' '}
                  <span className="text-[14px] text-lqc-accent md:text-[16px]">{sufijo}</span>
                </span>
              </span>
            </li>
          )
        })}
      </ul>
      {/* Un letrerito como el de arriba: lo fijo en azul y lo que hay que tener en cuenta, encendido. */}
      <p className="ml-[4px] mt-[20px] flex">
        <Letrero
          piezas={[
            { icono: Clock, colorIcono: 'text-lqc-accent', color: 'bg-lqc-600', texto: falta ? 'La próxima es' : 'Hora de Querétaro' },
            { color: `text-[#001433] ${falta ? 'bg-lqc-accent' : 'bg-amber-400'}`, texto: falta ?? 'Puede variar' }
          ]}
        />
      </p>
    </div>
  )
}

/* EL LETRERO: qué es esto (Twitch y el canal) y si está al aire, con dibujo, color y palabra. Tiene la misma
   forma en los tres estados. Los dos rojos no se confunden: al aire está ENCENDIDO (rojo entero, ondas y brillo) y
   fuera de línea, APAGADO (fondo oscuro, filo rojo y la cámara tachada en su bloque). En 'cargando' va en
   azul y no afirma nada: todavía no se sabe. */
const LADO = 'flex h-full items-center gap-[7px] whitespace-nowrap px-[10px] min-[360px]:gap-[9px] min-[360px]:px-[14px] md:gap-[12px] md:px-[20px]'
function Estado({ estado }: { estado: EstadoStream }) {
  const enVivo = estado === 'online'
  return (
    <p className="ml-[6px] flex h-[46px] w-fit max-w-full -skew-x-12 text-[14px] font-extrabold leading-none text-white shadow-[0_6px_18px_rgba(0,8,30,0.55)] min-[360px]:text-[17px] md:h-[58px] md:text-[22px]">
      {estado === 'offline' && (
        <span className="bg-red-600">
          <span className="flex h-full skew-x-12 items-center px-[9px] min-[360px]:px-[12px] md:px-[16px]">
            <VideoOff className="size-[21px] min-[360px]:size-[23px] md:size-[30px]" strokeWidth={2.5} aria-hidden="true" />
          </span>
        </span>
      )}
      <span
        className={
          enVivo
            ? 'bg-red-700 shadow-[0_0_22px_rgba(239,68,68,0.75)]'
            : estado === 'offline'
              ? 'border-y-2 border-red-600 bg-[#4a0a14]'
              : 'bg-lqc-600'
        }
      >
        <span className={`${LADO} skew-x-12`}>
          {estado === 'cargando' ? (
            <>
              <span className="size-[14px] rounded-full bg-white animate-pulse-slow" aria-hidden="true" />
              <span className="sr-only">Consultando el estado de la transmisión</span>
            </>
          ) : (
            <>
              {enVivo && (
                <span className="relative shrink-0" aria-hidden="true">
                  <Radio className="size-[21px] min-[360px]:size-[23px] md:size-[30px]" strokeWidth={2.5} />
                  <span className="transmision-onda absolute inset-0 rounded-full border-2 border-white" />
                </span>
              )}
              <span className="uppercase">{enVivo ? 'En vivo' : 'Fuera de línea'}</span>
            </>
          )}
        </span>
      </span>
      <span className="bg-[#0a2c6b]">
        <span className={`${LADO} skew-x-12`}>
          <Twitch className="size-[21px] shrink-0 text-lqc-accent md:size-[28px]" strokeWidth={2.5} aria-hidden="true" />
          <span className="sr-only">Canal de Twitch: </span>
          {canalVisible}
        </span>
      </span>
    </p>
  )
}

/* AL AIRE. Se arma igual que fuera de línea: a la izquierda qué pasa, los calendarios y el botón; a la
   derecha, donde estaba la foto, la pantalla. La foto queda de telón. En el teléfono la pantalla va primero.
   El chat empieza cerrado (era un bloque enorme en el teléfono) y su iframe no se carga hasta abrirlo. */
function EnVivo({ titulo, ahora, canal }: { titulo: ReactNode; ahora: Reloj; canal: string }) {
  const [chat, setChat] = useState(false)
  const IconoChat = chat ? X : MessageSquare
  const IFRAME = 'absolute inset-0 size-full rounded-none! border-0 shadow-none! transform-none!'

  return (
    <div className={`relative isolate overflow-hidden pt-20 pb-12 lg:pb-20 ${FUNDIDO}`}>
      <div className="transmision-telon absolute inset-x-0 top-[70px] -z-10 h-[400px] lg:top-0 lg:h-full" aria-hidden="true">
        <img
          src="/assets/transmision-final.webp"
          srcSet="/assets/transmision-final-800.webp 800w, /assets/transmision-final.webp 1200w"
          sizes="100vw"
          alt=""
          width={1200}
          height={1100}
          className="size-full object-cover object-[50%_24%]"
        />
        <div className="absolute inset-0 bg-[#001433]/80 lg:bg-transparent lg:bg-linear-to-r lg:from-[#001433]/90 lg:from-35% lg:to-[#001433]/45" />
        <div className="absolute inset-0 bg-[radial-gradient(60%_70%_at_50%_70%,rgb(220_38_38/0.45),transparent)] lg:bg-[radial-gradient(45%_70%_at_72%_55%,rgb(220_38_38/0.5),transparent)]" />
      </div>
      <div className={ANCHO}>
        {titulo}
        <div
          data-transmision=""
          className="mt-[26px] grid grid-cols-[minmax(0,1fr)] gap-x-[44px] lg:mt-[46px] lg:grid-cols-[360px_minmax(0,1fr)] lg:grid-rows-[auto_1fr]"
        >
          <p className="font-heading text-[34px] font-black leading-[1.08] text-white [text-shadow:0_2px_14px_rgba(0,10,30,0.9)] min-[360px]:text-[38px] md:text-[52px]">
            ¡Estamos <span className="block text-[#ff8a8a]">en vivo!</span>
          </p>

          {/* LA PANTALLA: el letrero va montado en su esquina, así el estado y el video son una sola cosa. */}
          <div className="mt-[22px] -mx-[12px] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mx-0 lg:mt-0">
            <Estado estado="online" />
            <div className="relative rounded-[14px] rounded-tl-none border-[3px] border-red-600 bg-black shadow-[0_0_46px_rgba(220,38,38,0.55),0_18px_40px_rgba(0,0,0,0.6)]">
              <div className="relative aspect-video overflow-hidden rounded-[11px] rounded-tl-none">
                <iframe
                  src={`https://player.twitch.tv/?channel=${canal}&parent=${window.location.hostname}&autoplay=true`}
                  allowFullScreen
                  className={IFRAME}
                  title="Transmisión de la LQC en Twitch"
                />
              </div>
            </div>
            {chat && (
              <div className="relative mt-[14px] h-[340px] overflow-hidden rounded-[14px] border-2 border-lqc-500 bg-[#03122e]">
                <iframe
                  src={`https://www.twitch.tv/embed/${canal}/chat?parent=${window.location.hostname}&darkpopout`}
                  className={IFRAME}
                  title="Chat de Twitch"
                />
              </div>
            )}
          </div>

          <div className="mt-[20px] flex flex-col gap-[26px] lg:mt-[30px] lg:flex-col-reverse lg:justify-end">
            <div className="grid gap-[12px] min-[360px]:grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1fr)]">
              <BotonTwitch estado="online" canal={canal} />
              <div data-tono="azul" className={`placa placa-chica ${MARCADOR_LEVANTA}`}>
                <button
                  type="button"
                  aria-expanded={chat}
                  onClick={() => setChat(!chat)}
                  className="flex h-full min-h-[62px] w-full items-center justify-center gap-[9px] rounded-none! border-0 bg-none! px-[16px]! py-0! not-focus-visible:outline-none! font-heading text-[16px]! font-extrabold text-white shadow-none! transform-none! min-[360px]:text-[18px]!"
                >
                  <IconoChat className="size-[22px] shrink-0 text-lqc-accent" strokeWidth={2.5} aria-hidden="true" />
                  <span>
                    Chat<span className="sr-only"> de la transmisión</span>
                  </span>
                </button>
              </div>
            </div>
            <Dias ahora={ahora} enVivo />
          </div>
        </div>
      </div>
    </div>
  )
}

export default function EscenarioTransmision({ estado, canal }: { estado: EstadoStream; canal: string }) {
  const ahora = useHoraLocal()
  const titulo = <h2 className="titulo-seccion">Transmisión en vivo</h2>

  if (estado === 'online') return <EnVivo titulo={titulo} ahora={ahora} canal={canal} />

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
            className={`mt-[18px] text-balance md:mt-[24px] font-heading text-[31px] font-black leading-[1.12] text-white [text-shadow:0_2px_14px_rgba(0,10,30,0.9)] md:text-[52px] ${
              estado === 'cargando' ? 'invisible' : FUNDIDO
            }`}
          >
            <Frase ahora={ahora} />
          </p>
          <div className="mt-[22px] md:mt-[30px]">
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
