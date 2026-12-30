import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChevronRight, List, Mail, X } from 'lucide-react'
import IconoDiscord from '../IconoDiscord'
import { TextoConClaves } from '../Marcador'
import { TONOS } from '../tonos'
import { DISCORD_URL } from '../../lib/enlaces'
import CopaMascota from './CopaMascota'
import { ABRIR_CHAT, CORREO, PREGUNTAS } from './respuestas'
import type { Enlace, Pregunta } from './respuestas'
import './copa.css'

/* EL CHAT DE LA COPA (2026-12-29, pedido del dueño): un botón flotante con la copa que brinca al
   tocarla y abre preguntas con respuesta fija (respuestas.ts). Sin IA, sin red y sin guardar nada.

   · Vive DENTRO del <main> de LayoutPublico con z-30: por debajo del header y del menú, y
     por encima del contenido y del pie. Con el visor de Galería abierto se oculta (copa.css).
   · NO TAPA CONTROLES: al desplazarse se fija si debajo hay un botón, enlace o campo, y si lo hay
     se hace a un lado hasta que ese lugar queda libre. Con el teclado siempre aparece.
   · No es modal: la página sigue usable. Escape cierra y el foco vuelve al botón. */

const CHISPAS: readonly { dx: string; dy: string; color: string }[] = [
  { dx: '-46px', dy: '-30px', color: 'bg-amber-300' },
  { dx: '-26px', dy: '-56px', color: 'bg-lqc-accent' },
  { dx: '0px', dy: '-66px', color: 'bg-amber-300' },
  { dx: '24px', dy: '-54px', color: 'bg-white' },
  { dx: '40px', dy: '-26px', color: 'bg-lqc-accent' },
  { dx: '-48px', dy: '4px', color: 'bg-white' }
]

const sinMovimiento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

const CONTROLES = 'a, button, input, select, textarea, summary, iframe, [role="button"]'

/* ¿Hay un control debajo de la caja del botón? Los muy altos (una tarjeta que es enlace entera) no
   cuentan, porque taparles una esquina no estorba; el reproductor sí. */
function tapaAlgo(caja: HTMLElement): boolean {
  const r = caja.getBoundingClientRect()
  /* Cada 8 px de alto: los enlaces del pie miden 18 y con menos puntos se escapaban. */
  for (let y = r.top + 1; y < r.bottom; y += 8) {
    for (const fx of [0.02, 0.35, 0.65, 0.98]) {
      for (const el of document.elementsFromPoint(r.left + r.width * fx, y)) {
        if (caja.contains(el)) continue
        const control = el.closest(CONTROLES)
        if (control && (control.tagName === 'IFRAME' || control.getBoundingClientRect().height < 200)) return true
      }
    }
  }
  return false
}

const FOCO = 'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-lqc-accent'
/* Apaga lo que la base de `button` (index.css) agrega: degradado, salto y sombra al pasar, y el
   marco de foco al tocarlo con el dedo o el mouse (con teclado se conserva). */
const BOTON_LIMPIO =
  'bg-none hover:[transform:none] hover:shadow-none [&:focus:not(:focus-visible)]:outline-none'

/* Verde = disponible, como en cualquier chat: la Copa contesta a toda hora porque sus respuestas son
   fijas. Va fuera de `copa-cuerpo` para no girar con el brinco. */
function PuntoDisponible({ className }: { className: string }) {
  return (
    <span className={`absolute rounded-full bg-green-400 shadow-[0_0_0_2px_#001433] ${className}`} aria-hidden="true">
      <span className="copa-latido absolute inset-0 rounded-full bg-green-400" />
    </span>
  )
}

function BotonEnlace({ enlace, alNavegar }: { enlace: Enlace; alNavegar: () => void }) {
  const clase = `after:hidden inline-flex min-h-[44px] items-center gap-[4px] rounded-lg border border-lqc-accent/60 bg-lqc-500/25 px-[14px] text-[15px] font-bold text-white hover:bg-lqc-500/45 ${FOCO}`
  const contenido = (
    <>
      {enlace.texto}
      <ChevronRight className="size-[18px] text-lqc-accent" aria-hidden="true" />
    </>
  )
  return 'ruta' in enlace ? (
    <Link to={enlace.ruta} onClick={alNavegar} className={clase}>
      {contenido}
    </Link>
  ) : (
    <a
      href={enlace.href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${enlace.texto} (abre en pestaña nueva)`}
      className={clase}
    >
      {contenido}
    </a>
  )
}

export default function ChatCopa() {
  const { pathname } = useLocation()
  const [abierto, setAbierto] = useState(false)
  const [festeja, setFesteja] = useState(false)
  const [apartada, setApartada] = useState(false)
  const [charla, setCharla] = useState<Pregunta[]>([])
  const [escribiendo, setEscribiendo] = useState(false)
  const [verTodas, setVerTodas] = useState(true)
  const caja = useRef<HTMLDivElement>(null)
  const boton = useRef<HTMLButtonElement>(null)
  const titulo = useRef<HTMLParagraphElement>(null)
  const ultima = useRef<HTMLDivElement>(null)
  const relojes = useRef<number[]>([])
  /* Entre el toque y que abre: un segundo toque no reinicia el brinco. */
  const abriendo = useRef(false)

  const luego = (fn: () => void, ms: number) => {
    relojes.current.push(window.setTimeout(fn, ms))
  }
  useEffect(() => {
    const lista = relojes.current
    return () => lista.forEach((t) => window.clearTimeout(t))
  }, [])

  /* Se aparta al instante y vuelve cuando la página lleva un momento quieta. */
  useEffect(() => {
    if (abierto) return
    let cuadro = 0
    let vuelta = 0
    const revisar = () => {
      cuadro = 0
      if (!caja.current) return
      window.clearTimeout(vuelta)
      if (tapaAlgo(caja.current)) setApartada(true)
      else vuelta = window.setTimeout(() => setApartada(false), 250)
    }
    const pedir = () => {
      if (cuadro === 0) cuadro = window.requestAnimationFrame(revisar)
    }
    /* La página cambia de alto sin desplazarse: datos que llegan, un acordeón que se abre. */
    const alto = new ResizeObserver(pedir)
    alto.observe(document.body)
    window.addEventListener('scroll', pedir, { passive: true })
    window.addEventListener('resize', pedir)
    pedir()
    return () => {
      alto.disconnect()
      window.removeEventListener('scroll', pedir)
      window.removeEventListener('resize', pedir)
      window.cancelAnimationFrame(cuadro)
      window.clearTimeout(vuelta)
    }
  }, [abierto, pathname])

  useEffect(() => {
    const abrirYa = () => setAbierto(true)
    window.addEventListener(ABRIR_CHAT, abrirYa)
    return () => window.removeEventListener(ABRIR_CHAT, abrirYa)
  }, [])

  /* Escape se escucha en la ventana: al tocar un texto del chat el foco se va al <body>. */
  useEffect(() => {
    if (!abierto) return
    titulo.current?.focus({ preventScroll: true })
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setAbierto(false)
      window.setTimeout(() => boton.current?.focus({ preventScroll: true }), 0)
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [abierto])

  /* La pregunta recién hecha queda arriba, con su respuesta a la vista. */
  useEffect(() => {
    const nodo = ultima.current
    const zona = nodo?.parentElement
    if (nodo && zona) zona.scrollTop = nodo.offsetTop - 12
  }, [charla, escribiendo])

  const festejar = () => {
    setFesteja(true)
    luego(() => setFesteja(false), 850)
  }

  const abrir = () => {
    if (abriendo.current) return
    if (sinMovimiento()) {
      setAbierto(true)
      return
    }
    abriendo.current = true
    festejar()
    luego(() => {
      abriendo.current = false
      setAbierto(true)
    }, 620)
  }

  const cerrar = (devolverFoco = true) => {
    setAbierto(false)
    if (devolverFoco) luego(() => boton.current?.focus({ preventScroll: true }), 0)
  }

  const preguntar = (p: Pregunta) => {
    if (escribiendo) return
    setCharla((c) => [...c, p])
    setVerTodas(false)
    /* El botón pulsado se va del DOM: el foco pasa al título para no perderse. */
    titulo.current?.focus({ preventScroll: true })
    if (sinMovimiento()) return
    setEscribiendo(true)
    luego(() => {
      setEscribiendo(false)
      festejar()
    }, 550)
  }

  const hechas = new Set(charla.map((p) => p.id))
  const pendientes = PREGUNTAS.filter((p) => !hechas.has(p.id))
  const opciones = verTodas ? PREGUNTAS : pendientes.slice(0, 3)

  if (!abierto) {
    return (
      <div
        ref={caja}
        className={`copa-flotante pointer-events-none fixed bottom-[calc(12px+env(safe-area-inset-bottom))] right-[12px] z-30 h-[74px] w-[62px] md:bottom-[24px] md:right-[24px] md:h-[86px] md:w-[72px] ${festeja ? 'copa-festeja' : ''}`}
      >
        <button
          ref={boton}
          type="button"
          onClick={abrir}
          aria-label="¿Dudas? Pregúntale a la Copa, disponible a toda hora"
          aria-haspopup="dialog"
          className={`group pointer-events-auto relative flex h-full w-full flex-col items-center justify-end p-0! transition-[transform,opacity] duration-200 bg-transparent! rounded-2xl ${BOTON_LIMPIO} ${FOCO} ${
            apartada && !festeja
              ? 'translate-x-[100px] opacity-0 focus-visible:translate-x-0 focus-visible:opacity-100'
              : ''
          }`}
        >
          <span
            className="absolute inset-x-[3px] bottom-[10px] h-[56px] md:h-[66px] bg-gradient-to-b from-green-300 to-green-600 [clip-path:polygon(50%_0,100%_25%,100%_75%,50%_100%,0_75%,0_25%)]"
            aria-hidden="true"
          />
          <span
            className="absolute inset-x-[5px] bottom-[12px] h-[52px] md:h-[62px] bg-[#00245c] [clip-path:polygon(50%_0,100%_25%,100%_75%,50%_100%,0_75%,0_25%)]"
            aria-hidden="true"
          />
          {CHISPAS.map((c, i) => (
            <span
              key={i}
              className={`copa-chispa absolute left-1/2 top-[34px] size-[8px] ${c.color}`}
              style={{ '--dx': c.dx, '--dy': c.dy } as CSSProperties}
              aria-hidden="true"
            />
          ))}
          <span className="copa-cuerpo relative mb-[-1px] block transition-transform duration-200 pointer-fine:group-hover:-translate-y-[4px]">
            <CopaMascota className="h-[50px] w-[47px] md:h-[60px] md:w-[56px]" />
          </span>
          <PuntoDisponible className="right-0 top-[7px] size-[13px] md:top-[8px] md:size-[15px]" />
          <span
            className="relative rounded-md bg-green-700 px-[6px] py-[4px] text-[12px] font-extrabold md:px-[8px] md:text-[13px] leading-none text-white shadow-[0_0_0_2px_#001433]"
            aria-hidden="true"
          >
            ¿Dudas?
          </span>
        </button>
      </div>
    )
  }

  return (
    <div
      role="dialog"
      aria-labelledby="chat-copa-titulo"
      className="copa-flotante copa-entra fixed bottom-[calc(12px+env(safe-area-inset-bottom))] left-[12px] right-[12px] z-30 flex h-[min(560px,calc(100dvh-6.5rem))] flex-col overflow-hidden rounded-2xl border-2 border-lqc-500 bg-[#00102b] text-left shadow-[0_18px_60px_rgba(0,0,0,0.7)] sm:left-auto sm:w-[390px] md:bottom-[24px] md:right-[24px]"
    >
      <div className="flex items-center gap-[12px] border-b-2 border-lqc-accent bg-gradient-to-r from-lqc-600 to-lqc-800 py-[10px] pl-[14px] pr-[8px]">
        <span className={`relative block shrink-0 [--salto:-7px] ${festeja ? 'copa-festeja' : ''}`} aria-hidden="true">
          <span className="copa-cuerpo block">
            <CopaMascota className="h-[50px] w-[47px]" />
          </span>
          <PuntoDisponible className="bottom-[2px] right-[-1px] size-[13px]" />
        </span>
        <div className="min-w-0 flex-1">
          <p
            ref={titulo}
            id="chat-copa-titulo"
            tabIndex={-1}
            className="font-heading text-[18px] font-extrabold leading-[1.2] text-white outline-hidden"
          >
            La Copa
          </p>
          <p className="mt-[2px] text-[14px] font-bold leading-[1.3] text-green-300">Disponible a toda hora</p>
        </div>
        <button
          type="button"
          onClick={() => cerrar()}
          aria-label="Cerrar el chat"
          className={`grid size-[44px] shrink-0 place-items-center rounded-lg bg-transparent! p-0! text-white hover:bg-white/15! ${BOTON_LIMPIO} ${FOCO}`}
        >
          <X className="size-[24px]" aria-hidden="true" />
        </button>
      </div>

      <div className="relative flex-1 overflow-y-auto overscroll-contain px-[14px] py-[14px]" role="log" aria-label="Conversación">
        <p className="mr-[24px] rounded-2xl rounded-tl-sm bg-lqc-800 px-[14px] py-[11px] text-[16px] leading-[1.5] text-white">
          ¡Hola, invocador! Soy la Copa. <strong className="font-bold text-lqc-accent">Elige tu duda</strong> y te la
          resuelvo.
        </p>

        {charla.map((p, i) => {
          const esUltima = i === charla.length - 1
          return (
            <div key={i} ref={esUltima ? ultima : undefined} className="mt-[14px]">
              <p className="ml-auto w-fit max-w-[88%] rounded-2xl rounded-br-sm bg-lqc-500 px-[14px] py-[10px] text-[16px] font-semibold leading-[1.4] text-white">
                {p.pregunta}
              </p>
              {esUltima && escribiendo ? (
                <p className="mt-[10px] flex w-fit gap-[6px] rounded-2xl rounded-tl-sm bg-lqc-800 px-[16px] py-[16px]">
                  <span className="sr-only">La Copa está escribiendo</span>
                  {[0, 150, 300].map((d) => (
                    <span
                      key={d}
                      className="copa-punto size-[8px] rounded-full bg-lqc-accent"
                      style={{ animationDelay: `${d}ms` }}
                      aria-hidden="true"
                    />
                  ))}
                </p>
              ) : (
                <div
                  className={`copa-entra mt-[10px] mr-[24px] rounded-2xl rounded-tl-sm border-l-4 bg-lqc-800 px-[14px] py-[12px] ${TONOS[p.tono].borde}`}
                >
                  <p className="text-[16px] leading-[1.55] text-white">
                    <TextoConClaves
                      texto={p.respuesta}
                      claves={p.claves}
                      clase={`font-bold ${TONOS[p.tono].texto}`}
                    />
                  </p>
                  <div className="mt-[10px] flex flex-wrap gap-[8px]">
                    {p.enlaces.map((e) => (
                      <BotonEnlace key={e.texto} enlace={e} alNavegar={() => cerrar(false)} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )
        })}

        {!escribiendo && (
          <ul className="mt-[14px] space-y-[8px]" aria-label="Preguntas">
            {opciones.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => preguntar(p)}
                  className={`flex min-h-[48px] w-full items-center gap-[12px] rounded-xl border border-lqc-500/70 bg-lqc-900! px-[12px]! py-[8px]! text-left text-[16px]! font-semibold leading-[1.3] text-white hover:border-lqc-accent hover:bg-lqc-800! ${BOTON_LIMPIO} ${FOCO}`}
                >
                  <p.icono className={`size-[22px] shrink-0 ${TONOS[p.tono].texto}`} aria-hidden="true" />
                  {p.pregunta}
                </button>
              </li>
            ))}
            {!verTodas && (
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setVerTodas(true)
                    titulo.current?.focus({ preventScroll: true })
                  }}
                  className={`flex min-h-[44px] w-full items-center justify-center gap-[8px] rounded-xl bg-transparent! p-0! text-[15px]! font-bold text-lqc-accent hover:text-white ${BOTON_LIMPIO} ${FOCO}`}
                >
                  <List className="size-[20px]" aria-hidden="true" />
                  Ver todas las preguntas
                </button>
              </li>
            )}
          </ul>
        )}
      </div>

      <div className="flex items-center justify-between gap-[8px] border-t border-lqc-500/60 bg-lqc-900 py-[8px] pl-[14px] pr-[8px]">
        <p className="text-[14px] font-semibold leading-[1.3] text-white">¿Otra duda? Escríbenos</p>
        <div className="flex gap-[6px]">
          <a
            href={DISCORD_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Discord de la LQC (abre en pestaña nueva)"
            className={`after:hidden grid size-[44px] place-items-center rounded-lg bg-green-700 text-white hover:bg-green-600 ${FOCO}`}
          >
            <IconoDiscord className="size-[22px]" />
          </a>
          <a
            href={`mailto:${CORREO}`}
            aria-label={`Correo: ${CORREO}`}
            className={`after:hidden grid size-[44px] place-items-center rounded-lg bg-green-700 text-white hover:bg-green-600 ${FOCO}`}
          >
            <Mail className="size-[22px]" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  )
}
