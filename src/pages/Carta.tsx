import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { AlertCircle, Download, Loader2, RectangleHorizontal, RectangleVertical, Search } from 'lucide-react'
import { obtenerCampeones, obtenerVersion, splashUrl, squareUrl, VERSION_FALLBACK } from '../lib/datadragon'
import type { Campeon } from '../lib/datadragon'
import { urlImagen } from '../blog/indice'
import HeroPagina, { Resalte } from '../components/HeroPagina'
import {
  MARCADOR_BOTON_PLACA,
  MARCADOR_LEVANTA,
  MARCADOR_BUSCADOR,
  MARCADOR_BUSCADOR_ICONO,
  MARCADOR_BUSCADOR_OK,
  MARCADOR_CAMPO,
  MARCADOR_CAMPO_OK,
  MARCADOR_ETIQUETA,
  MARCADOR_PANEL,
  MARCADOR_ROTULO
} from '../components/clasesMarcador'

type Modo = 'vertical' | 'horizontal'

/* Medidas de EXPORTACIÓN. El canvas siempre tiene este tamaño real; la vista previa lo
   encoge por CSS. */
const MEDIDAS: Record<Modo, { ancho: number; alto: number }> = {
  vertical: { ancho: 1080, alto: 1920 },
  horizontal: { ancho: 1280, alto: 720 }
}

const FONDO = '#0a1420'
const FONDO_RGB = '10, 20, 32'
const AZUL_BORDE = '#00d4ff'
const AZUL_TEXTO = '#00d4ff'
const CLARO_TEXTO = '#cce0ff'
const GROSOR_BORDE = 8

/* TRAMPA: el canvas no espera a las @font-face. `cargarFuente` pide la Orbitron ANTES de dibujar; si no
   llega, quedan las del sistema. */
const FUENTE_TITULO = "Orbitron, 'Arial Black', sans-serif"
const cargarFuente = () => document.fonts.load('900 100px Orbitron').catch(() => [])
const FUENTE_TEXTO = "'Segoe UI', Arial, sans-serif"

const URL_LOGO = '/assets/lqc-logo-recorte.webp'

const MAX_NICK = 16
const MAX_FRASE = 24

const AVISO_CATALOGO = 'No se pudo cargar el catálogo de campeones. Recarga la página.'
const AVISO_EXPORT = 'No se pudo generar la imagen. Inténtalo de nuevo.'

/* Descargo de Riot Games. Es un REQUISITO legal por usar su arte y sus marcas, no un
   adorno: no se saca, no se resume y no se traduce de nuevo. El texto es literal.
   Va en una constante y no suelto en el JSX para que se pueda comparar carácter por
   carácter contra el original sin pelear con cómo JSX colapsa los saltos de línea. */
const AVISO_RIOT =
  'LQC no está avalado por Riot Games y no refleja los puntos de vista u opiniones de ' +
  'Riot Games o de cualquier persona involucrada oficialmente en la producción o gestión ' +
  'de las propiedades de Riot Games. Riot Games y todas las propiedades asociadas son ' +
  'marcas comerciales o marcas registradas de Riot Games, Inc.'

/* Clases a nivel de módulo: adentro del componente se recrearían en cada render, los
   inputs se remontarían y el foco se perdería al escribir (ver Registro.tsx). */
const CLASE_INPUT = `${MARCADOR_CAMPO} ${MARCADOR_CAMPO_OK} px-4`
const CLASE_INPUT_BUSCADOR = `${MARCADOR_BUSCADOR} ${MARCADOR_BUSCADOR_OK} pr-4`

/* Las dos variantes se escriben COMPLETAS en vez de apilar la activa sobre la base: dos
   utilidades del mismo grupo no se pisan por orden de escritura. */
const BTN_MODO_BASE = `flex flex-col items-center gap-[8px] rounded-none border-0 bg-none !px-[8px] !pt-[14px] !pb-[12px] !text-[16px] font-heading !font-extrabold leading-none tracking-normal text-white transition-colors duration-200 hover:[transform:none] hover:shadow-none focus-visible:!outline-offset-[-6px] ${MARCADOR_PANEL}`
const BTN_MODO_ACTIVO = `${BTN_MODO_BASE} bg-lqc-500 border-b-lqc-accent`
const BTN_MODO_INACTIVO = `${BTN_MODO_BASE} bg-[#04204a] border-b-lqc-500 hover:bg-lqc-700`

/* Retrato grande con el nombre debajo, como la selección de campeón del juego. Los `!` del padding:
   la regla `button` del `@media (max-width: 768px)` de index.css está fuera de capas y les gana. */
const BTN_CAMPEON_BASE =
  'flex flex-col items-center justify-start gap-[6px] rounded-lg border-2 !px-[4px] !py-[8px] text-center text-[13px] leading-tight font-sans font-semibold tracking-normal transition-colors duration-150 hover:[transform:none] hover:shadow-none focus-visible:!outline-offset-[-3px]'
const BTN_CAMPEON = `${BTN_CAMPEON_BASE} bg-none bg-transparent border-transparent text-lqc-50 hover:bg-lqc-500/30 hover:text-white`
const BTN_CAMPEON_ELEGIDO = `${BTN_CAMPEON_BASE} bg-none bg-lqc-500 border-lqc-accent text-white`

/* ------------------------------------------------------------------ */
/*  Utilidades puras                                                   */
/* ------------------------------------------------------------------ */

/* NFD separa cada letra de su tilde y el rango U+0300–U+036F borra las tildes ya sueltas,
   para que «Séraphine» se encuentre escribiendo «seraphine». El rango va con escapes y no
   con los caracteres literales: son marcas combinantes, o sea invisibles en el editor. */
const normalizar = (texto: string) =>
  texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

function nombreArchivo(nick: string): string {
  const limpio = normalizar(nick).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  return limpio || 'jugador'
}

/* Recorta con «…» si no entra. El maxLength de los inputs no alcanza: 16 caracteres
   anchos miden mucho más que 16 angostos, así que hay que medir de verdad. */
function textoAjustado(ctx: CanvasRenderingContext2D, texto: string, anchoMax: number): string {
  if (ctx.measureText(texto).width <= anchoMax) return texto
  let recorte = texto
  while (recorte.length > 1 && ctx.measureText(`${recorte}…`).width > anchoMax) {
    recorte = recorte.slice(0, -1)
  }
  return `${recorte}…`
}

/* El nick más grande que entra completo, hasta un mínimo; recién ahí se recorta con «…». */
function dibujarNick(ctx: CanvasRenderingContext2D, d: DatosCarta, x: number, y: number, anchoMax: number, tamano: number) {
  const minimo = tamano * 0.4
  const fuente = () => (ctx.font = `900 ${tamano}px ${FUENTE_TITULO}`)
  for (fuente(); tamano > minimo && ctx.measureText(d.nick).width > anchoMax; fuente()) tamano -= 2
  ctx.fillStyle = '#ffffff'
  ctx.fillText(textoAjustado(ctx, d.nick, anchoMax), x, y)
}

/* TRAMPA CORS: `crossOrigin` tiene que fijarse ANTES de `.src`. Después ya es tarde —el
   navegador arrancó la carga sin modo CORS, el canvas queda «tainted» y `toBlob()` lanza
   SecurityError: la carta se ve en pantalla pero no se puede descargar.
   Nunca rechaza: el arte que no carga resuelve a null y la carta se dibuja sin él. */
function cargarImagen(src: string, anonimo: boolean): Promise<HTMLImageElement | null> {
  return new Promise(resolve => {
    const img = new Image()
    if (anonimo) img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

/* Caché de una sola entrada, que es lo que hace falta: se dibuja un campeón por vez y
   cada tecla del nick redibuja. Sin esto, escribir el nick redecodifica el splash entero
   en cada pulsación. Guarda la promesa y no la imagen para que dos redibujos seguidos no
   disparen dos cargas. */
let artePendiente: { url: string; promesa: Promise<HTMLImageElement | null> } | null = null
function obtenerArte(url: string): Promise<HTMLImageElement | null> {
  if (artePendiente?.url !== url) artePendiente = { url, promesa: cargarImagen(url, true) }
  return artePendiente.promesa
}

let logoPendiente: Promise<HTMLImageElement | null> | null = null
function obtenerLogo(): Promise<HTMLImageElement | null> {
  /* Mismo origen: no necesita crossOrigin y no contamina el canvas. */
  if (!logoPendiente) logoPendiente = cargarImagen(URL_LOGO, false)
  return logoPendiente
}

/* ------------------------------------------------------------------ */
/*  Dibujo                                                             */
/* ------------------------------------------------------------------ */

type DatosCarta = {
  ancho: number
  alto: number
  arte: HTMLImageElement | null
  logo: HTMLImageElement | null
  nick: string
  campeon: string
  frase: string
}

/* `object-fit: cover` a mano: escala para llenar sin deformar y centra el recorte. Si
   algún campeón queda mal encuadrado en vertical, el ajuste es el 0.5 del eje X. */
function dibujarCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  ancho: number,
  alto: number
) {
  const escala = Math.max(ancho / img.width, alto / img.height)
  const w = img.width * escala
  const h = img.height * escala
  ctx.drawImage(img, x + (ancho - w) * 0.5, y + (alto - h) * 0.5, w, h)
}

function dibujarLogo(ctx: CanvasRenderingContext2D, logo: HTMLImageElement, x: number, y: number, alto: number) {
  ctx.drawImage(logo, x, y, (logo.width / logo.height) * alto, alto)
}

/* La misma barrita azul que encabeza las secciones del sitio. */
function barraAcento(ctx: CanvasRenderingContext2D, x: number, y: number, ancho: number, alto: number) {
  const grad = ctx.createLinearGradient(x, y + alto, x, y)
  grad.addColorStop(0, '#155dfc')
  grad.addColorStop(1, '#51a2ff')
  ctx.fillStyle = grad
  ctx.fillRect(x, y, ancho, alto)
}

function dibujarHorizontal(ctx: CanvasRenderingContext2D, d: DatosCarta) {
  if (d.arte) dibujarCover(ctx, d.arte, 0, 0, d.ancho, d.alto)

  /* Fundido hacia la izquierda: el arte queda a la derecha y el texto sobre fondo plano. */
  const velo = ctx.createLinearGradient(0, 0, d.ancho, 0)
  velo.addColorStop(0, `rgba(${FONDO_RGB}, 1)`)
  velo.addColorStop(0.42, `rgba(${FONDO_RGB}, 0.94)`)
  velo.addColorStop(1, `rgba(${FONDO_RGB}, 0)`)
  ctx.fillStyle = velo
  ctx.fillRect(0, 0, d.ancho, d.alto)

  if (d.logo) dibujarLogo(ctx, d.logo, 76, 62, 56)
  barraAcento(ctx, 76, 302, 8, 250)

  const x = 108
  const anchoMax = 600

  dibujarNick(ctx, d, x, 400, anchoMax, 92)

  if (d.campeon) {
    ctx.font = `bold 42px ${FUENTE_TEXTO}`
    ctx.fillStyle = AZUL_TEXTO
    ctx.fillText(textoAjustado(ctx, d.campeon, anchoMax), x, 462)
  }

  if (d.frase) {
    ctx.font = `30px ${FUENTE_TEXTO}`
    ctx.fillStyle = CLARO_TEXTO
    ctx.fillText(textoAjustado(ctx, d.frase, anchoMax), x, 516)
  }
}

function dibujarVertical(ctx: CanvasRenderingContext2D, d: DatosCarta) {
  const altoArte = 1300

  if (d.arte) dibujarCover(ctx, d.arte, 0, 0, d.ancho, altoArte)

  /* Fundido hacia abajo + banda sólida: el texto nunca cae sobre el arte. */
  const inicioVelo = altoArte * 0.55
  const velo = ctx.createLinearGradient(0, inicioVelo, 0, altoArte)
  velo.addColorStop(0, `rgba(${FONDO_RGB}, 0)`)
  velo.addColorStop(1, `rgba(${FONDO_RGB}, 1)`)
  ctx.fillStyle = velo
  ctx.fillRect(0, inicioVelo, d.ancho, altoArte - inicioVelo)

  ctx.fillStyle = FONDO
  ctx.fillRect(0, altoArte, d.ancho, d.alto - altoArte)

  if (d.logo) dibujarLogo(ctx, d.logo, 88, 1372, 92)
  barraAcento(ctx, 88, 1514, 20, d.frase ? 278 : 214)

  const x = 146
  const anchoMax = 846

  dibujarNick(ctx, d, x, 1632, anchoMax, 140)

  if (d.campeon) {
    ctx.font = `bold 66px ${FUENTE_TEXTO}`
    ctx.fillStyle = AZUL_TEXTO
    ctx.fillText(textoAjustado(ctx, d.campeon, anchoMax), x, 1718)
  }

  if (d.frase) {
    ctx.font = `44px ${FUENTE_TEXTO}`
    ctx.fillStyle = CLARO_TEXTO
    ctx.fillText(textoAjustado(ctx, d.frase, anchoMax), x, 1782)
  }
}

function dibujarCarta(ctx: CanvasRenderingContext2D, modo: Modo, d: DatosCarta) {
  ctx.fillStyle = FONDO
  ctx.fillRect(0, 0, d.ancho, d.alto)
  ctx.textBaseline = 'alphabetic'

  if (modo === 'horizontal') dibujarHorizontal(ctx, d)
  else dibujarVertical(ctx, d)

  ctx.strokeStyle = AZUL_BORDE
  ctx.lineWidth = GROSOR_BORDE
  ctx.strokeRect(GROSOR_BORDE / 2, GROSOR_BORDE / 2, d.ancho - GROSOR_BORDE, d.alto - GROSOR_BORDE)
}

/* ------------------------------------------------------------------ */

/* Lo que ya se eligió en la portada (PruebaCarta.tsx). El `state` del historial puede traer cualquier
   cosa, así que se valida. */
function leerPrevio(estado: unknown): { nick: string; campeon: Campeon | null } {
  const { nick, campeon } = (estado ?? {}) as { nick?: unknown; campeon?: { id?: unknown; name?: unknown } }
  return {
    nick: typeof nick === 'string' ? nick.slice(0, MAX_NICK) : '',
    campeon:
      typeof campeon?.id === 'string' && typeof campeon.name === 'string' ? { id: campeon.id, name: campeon.name } : null
  }
}

export default function Carta() {
  const { state } = useLocation()
  const [previo] = useState(() => leerPrevio(state))
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const [version, setVersion] = useState(VERSION_FALLBACK)
  const [campeones, setCampeones] = useState<Campeon[]>([])
  const [cargando, setCargando] = useState(true)

  const [nick, setNick] = useState(previo.nick)
  const [frase, setFrase] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [elegido, setElegido] = useState<Campeon | null>(previo.campeon)
  const [modo, setModo] = useState<Modo>('vertical')
  const [aviso, setAviso] = useState<string | null>(null)

  useEffect(() => {
    let vigente = true

    const cargar = async () => {
      const v = await obtenerVersion()
      if (!vigente) return
      setVersion(v)

      const lista = await obtenerCampeones(v)
      if (!vigente) return
      setCampeones(lista)
      setCargando(false)
    }

    void cargar()
    return () => { vigente = false }
  }, [])

  /* Redibuja ante cualquier cambio. Las imágenes se cargan ANTES de tocar el canvas: si se
     redimensionara primero, el lienzo quedaría en blanco mientras llega el arte. */
  useEffect(() => {
    let vigente = true

    const pintar = async () => {
      const [logo, arte] = await Promise.all([
        obtenerLogo(),
        /* En vertical, el arte con el campeón al centro; en horizontal, el completo. */
        elegido
          ? obtenerArte(modo === 'vertical' ? urlImagen({ campeon: elegido.id, alt: '' }) : splashUrl(elegido.id))
          : Promise.resolve(null),
        cargarFuente()
      ])
      if (!vigente) return

      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      const { ancho, alto } = MEDIDAS[modo]
      canvas.width = ancho
      canvas.height = alto

      dibujarCarta(ctx, modo, {
        ancho,
        alto,
        arte,
        logo,
        nick: nick.trim() || 'TU NICK',
        campeon: elegido?.name ?? '',
        frase: frase.trim()
      })
    }

    void pintar()
    return () => { vigente = false }
  }, [modo, elegido, nick, frase])

  const filtrados = useMemo(() => {
    const termino = normalizar(busqueda.trim())
    if (!termino) return campeones
    return campeones.filter(c => normalizar(c.name).includes(termino))
  }, [campeones, busqueda])

  const descargar = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    setAviso(null)

    try {
      canvas.toBlob(blob => {
        if (!blob) {
          setAviso(AVISO_EXPORT)
          return
        }
        const url = URL.createObjectURL(blob)
        const enlace = document.createElement('a')
        enlace.href = url
        enlace.download = `carta-lqc-${nombreArchivo(nick)}.png`
        enlace.click()
        /* Revocar en el mismo tick corta la descarga en algunos navegadores. */
        setTimeout(() => URL.revokeObjectURL(url), 0)
      }, 'image/png')
    } catch {
      /* `toBlob` lanza SecurityError si el canvas quedó contaminado. Sin console: el
         invariante de cero salida por consola vale para todo src/. */
      setAviso(AVISO_EXPORT)
    }
  }

  return (
    <div className="min-h-screen text-white">
      <div className="relative z-10">
        <HeroPagina
          kicker="League Querétaro Championship"
          titulo="Carta"
          subtitulo="de jugador"
          entrada={
            <>
              Arma tu carta con tu <Resalte>nick</Resalte> y tu <Resalte>campeón</Resalte>,
            </>
          }
          descripcion="y descárgala para compartirla."
        />

        <section className="pt-[30px] pb-20 md:pt-14">
          <div className="container mx-auto px-6 max-w-6xl">
            <div className="grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-10">
              {/* Controles */}
              <div className="flex flex-col">
                <h2 className="titulo-marcador mb-[22px] md:mb-8">Tu carta</h2>

                <div data-tono="cian" className="placa flex-1 space-y-6 p-[18px] md:p-8">
                  <div>
                    <label htmlFor="nick" className={MARCADOR_ETIQUETA}>Nick</label>
                    <input
                      id="nick"
                      type="text"
                      value={nick}
                      onChange={e => setNick(e.target.value)}
                      maxLength={MAX_NICK}
                      placeholder="Tu nick"
                      className={CLASE_INPUT}
                    />
                  </div>

                  <div>
                    <label htmlFor="frase" className={MARCADOR_ETIQUETA}>
                      Equipo o frase <span className="font-medium text-lqc-200">(opcional)</span>
                    </label>
                    <input
                      id="frase"
                      type="text"
                      value={frase}
                      onChange={e => setFrase(e.target.value)}
                      maxLength={MAX_FRASE}
                      placeholder="Tu equipo o frase"
                      className={CLASE_INPUT}
                    />
                  </div>

                  <div>
                    <label htmlFor="campeon" className={MARCADOR_ETIQUETA}>
                      Campeón{elegido ? <span className="font-bold text-lqc-accent"> — {elegido.name}</span> : null}
                    </label>

                    {cargando ? (
                      <div className="flex items-center gap-3 rounded-xl border-2 border-lqc-500/55 bg-[#031a3d] px-4 py-3.5 text-[16px] font-semibold text-lqc-50">
                        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                        Cargando campeones…
                      </div>
                    ) : campeones.length === 0 ? (
                      <div className="flex items-start gap-3 border-l-4 border-rose-400 bg-rose-950/60 px-4 py-3.5 text-[15px] font-medium text-rose-100">
                        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                        <span>{AVISO_CATALOGO}</span>
                      </div>
                    ) : (
                      <>
                        <div className="relative">
                          <span className={`${MARCADOR_BUSCADOR_ICONO} bg-lqc-500`} aria-hidden="true">
                            <Search className="size-[24px]" strokeWidth={2.75} />
                          </span>
                          <input
                            id="campeon"
                            type="text"
                            value={busqueda}
                            onChange={e => setBusqueda(e.target.value)}
                            placeholder="Buscar campeón"
                            autoComplete="off"
                            className={CLASE_INPUT_BUSCADOR}
                          />
                        </div>

                        <p className={`mt-4 ${MARCADOR_ROTULO}`}>
                          {filtrados.length} {filtrados.length === 1 ? 'campeón' : 'campeones'}
                        </p>
                        <div className="mt-2 hueco max-h-[304px] overflow-y-auto p-[8px]">
                          {filtrados.length === 0 ? (
                            <p className="px-3 py-4 text-[15px] text-lqc-50">Ningún campeón con ese nombre.</p>
                          ) : (
                            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-4 xl:grid-cols-5">
                              {filtrados.map(campeon => (
                                <button
                                  key={campeon.id}
                                  type="button"
                                  onClick={() => setElegido(campeon)}
                                  aria-pressed={elegido?.id === campeon.id}
                                  className={elegido?.id === campeon.id ? BTN_CAMPEON_ELEGIDO : BTN_CAMPEON}
                                >
                                  <img
                                    src={squareUrl(campeon.id, version)}
                                    alt=""
                                    aria-hidden="true"
                                    loading="lazy"
                                    className="aspect-square w-[68px] max-w-full rounded-md border-2 border-lqc-accent/50"
                                  />
                                  <span className="w-full break-words">{campeon.name}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </>
                    )}
                  </div>

                  <div>
                    <span className={MARCADOR_ETIQUETA}>Formato</span>
                    <div className="canto-panel grid grid-cols-2">
                      <button
                        type="button"
                        onClick={() => setModo('vertical')}
                        aria-pressed={modo === 'vertical'}
                        className={modo === 'vertical' ? BTN_MODO_ACTIVO : BTN_MODO_INACTIVO}
                      >
                        <RectangleVertical className={`size-[30px] ${modo === 'vertical' ? 'text-white' : 'text-lqc-accent'}`} strokeWidth={2.5} aria-hidden="true" />
                        Vertical
                      </button>
                      <button
                        type="button"
                        onClick={() => setModo('horizontal')}
                        aria-pressed={modo === 'horizontal'}
                        className={modo === 'horizontal' ? BTN_MODO_ACTIVO : BTN_MODO_INACTIVO}
                      >
                        <RectangleHorizontal className={`size-[30px] ${modo === 'horizontal' ? 'text-white' : 'text-lqc-accent'}`} strokeWidth={2.5} aria-hidden="true" />
                        Horizontal
                      </button>
                    </div>
                  </div>

                  <div className="pt-2">
                    <div data-tono="cian" className={`placa placa-solida ${MARCADOR_LEVANTA}`}>
                      <button type="button" onClick={descargar} className={MARCADOR_BOTON_PLACA}>
                        <Download className="size-[22px] shrink-0" aria-hidden="true" />
                        Descargar PNG
                      </button>
                    </div>

                    {aviso ? (
                      <div
                        role="status"
                        className="mt-4 flex items-start gap-3 border-l-4 border-rose-400 bg-rose-950/60 px-4 py-3 text-[15px] font-medium text-rose-100"
                      >
                        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                        <span>{aviso}</span>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Vista previa. La placa mide lo que la de controles y la carta queda al centro. */}
              <div className="flex flex-col">
                <h2 className="titulo-marcador mb-[22px] md:mb-8">Vista previa</h2>

                <div data-tono="azul" className="placa flex flex-1 flex-col items-center justify-center px-[18px] py-[28px] md:p-8">
                <span
                  className="absolute inset-x-[2px] top-1/2 -z-1 h-[80%] -translate-y-1/2 bg-[radial-gradient(closest-side,rgba(0,212,255,0.38),transparent)]"
                  aria-hidden="true"
                />
                <div className={modo === 'vertical' ? 'w-full max-w-[340px]' : 'w-full max-w-[560px]'}>
                  <canvas
                    ref={canvasRef}
                    aria-label="Vista previa de tu carta de jugador"
                    className="h-auto w-full border-2 border-lqc-accent/70 shadow-[0_8px_0_#001026,0_26px_30px_rgba(0,0,0,0.65)]"
                  />
                </div>

                <p className={`mt-[26px] text-center ${MARCADOR_ROTULO}`}>
                  {MEDIDAS[modo].ancho} × {MEDIDAS[modo].alto} px
                </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Descargo de Riot. Letra chica pero clara (13 px, `lqc-50`), y separado por un filo: tiene que
            leerse como pie legal de la página y no como una línea más del generador.
            No compite con la feature, pero tampoco se esconde — es un requisito. */}
        <section className="border-t-2 border-lqc-500/40 py-10">
          <div className="container mx-auto px-6 max-w-3xl">
            <p className="text-center text-[13px] leading-[1.6] text-lqc-50 md:text-[14px]">
              {AVISO_RIOT}
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}
