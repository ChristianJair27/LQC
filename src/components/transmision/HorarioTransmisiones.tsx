import { Calendar, CalendarOff, Clock } from 'lucide-react'
import { useHoraLocal } from '../../hooks/useHoraLocal'
import {
  HORARIO_TRANSMISIONES,
  NOMBRE_DIA,
  SPLIT_TERMINADO,
  proximaTransmision,
  textoDuracion,
  textoFalta,
  textoHora12
} from '../../lib/horarioTransmisiones'

/* Tira de la semana en el orden de México (lunes primero). `dia` es el de `Date.getDay()`. */
const SEMANA = [
  { dia: 1, letra: 'L' },
  { dia: 2, letra: 'M' },
  { dia: 3, letra: 'M' },
  { dia: 4, letra: 'J' },
  { dia: 5, letra: 'V' },
  { dia: 6, letra: 'S' },
  { dia: 0, letra: 'D' }
]

/* LA SEMANA: los días con transmisión encendidos en cian. Con un split en juego, hoy lleva un
   anillo y la micro-etiqueta «HOY» debajo (reserva su alto en todos los días, para que la tira no
   cambie de alto según el día). Con el split terminado se omite `hoy`: ni anillo, ni etiqueta, ni
   el alto que reserva. */
function Semana({ encendidos, hoy }: { encendidos: Set<number>; hoy?: number | null }) {
  return (
    <ol className="grid grid-cols-7 gap-1.5" aria-hidden="true">
      {SEMANA.map(({ dia, letra }) => {
        const esHoy = dia === hoy
        return (
          <li key={dia} className="flex flex-col items-center gap-1">
            <span
              className={`flex h-8 w-full max-w-9 items-center justify-center rounded-lg font-heading text-xs font-bold ${
                encendidos.has(dia)
                  ? 'border border-lqc-accent/50 bg-lqc-accent/15 text-lqc-accent'
                  : 'border border-lqc-500/20 bg-white/[0.02] text-lqc-300/80'
              } ${esHoy ? 'ring-2 ring-white/70 ring-offset-2 ring-offset-black' : ''}`}
            >
              {letra}
            </span>
            {hoy !== undefined && (
              <span
                className={`h-3 font-mono text-[9px] leading-3 tracking-[0.15em] ${
                  esHoy ? 'text-white' : 'invisible'
                }`}
              >
                HOY
              </span>
            )}
          </li>
        )
      })}
    </ol>
  )
}

/* CON EL SPLIT TERMINADO (2026-12-27): los días quedan como referencia de cuándo transmite la
   liga, no como agenda. Por eso no hay «HOY», rango, duración ni cuenta regresiva: solo «desde» y
   el aviso de que la hora varía.
   Desde `xl` las filas crecen (`grow`) para llenar la barra estirada; en el resto, alto natural.
   El horario completo va en el `sr-only`; el chip y el aviso son texto expuesto. */
function SplitTerminado({ nombre, encendidos }: { nombre: string; encendidos: Set<number> }) {
  return (
    <div className="relative flex grow flex-col gap-2.5">
      <p className="hud-chaflan hud-chaflan-chico relative flex min-h-[28px] w-fit max-w-full items-center gap-2 px-[10px] py-1 font-mono text-[12px] uppercase leading-[16px] tracking-[0.03em] text-lqc-50 min-[360px]:tracking-[0.12em]">
        <span aria-hidden="true" className="hud-chaflan-borde bg-lqc-accent/50" />
        <span aria-hidden="true" className="hud-chaflan-relleno bg-lqc-accent/10" />
        <span aria-hidden="true" className="relative size-[6px] shrink-0 rotate-45 bg-lqc-accent" />
        <span className="relative">{nombre} terminado</span>
      </p>
      <p className="sr-only">
        Días de transmisión:{' '}
        {HORARIO_TRANSMISIONES.map((t) => `${NOMBRE_DIA[t.dia]} desde las ${textoHora12(t.inicio)}`).join('; ')}{' '}
        Hora de Querétaro.
      </p>
      <Semana encendidos={encendidos} />
      <ul className="flex grow flex-col gap-2.5" aria-hidden="true">
        {HORARIO_TRANSMISIONES.map((t) => (
          <li
            key={`${t.dia}-${t.inicio}`}
            className="flex grow items-center justify-between gap-3 rounded-xl border border-lqc-accent/15 bg-black/40 px-3.5 py-3"
          >
            <span className="flex items-center gap-3 font-heading text-sm font-bold uppercase tracking-[0.12em] text-white">
              <span className="h-2 w-2 shrink-0 rotate-45 bg-lqc-accent" />
              {NOMBRE_DIA[t.dia]}
            </span>
            <span className="flex shrink-0 items-baseline gap-2.5">
              <span className="font-mono text-[12px] uppercase tracking-[0.2em] text-lqc-accent">Desde</span>
              <span className="text-base font-semibold tabular-nums text-white">{textoHora12(t.inicio)}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-3 border-l-[3px] border-lqc-accent bg-gradient-to-r from-lqc-accent/15 to-transparent px-3.5 py-2">
        <Clock className="h-4 w-4 shrink-0 text-lqc-accent" aria-hidden="true" />
        <p className="text-sm leading-snug text-white">
          <span className="block font-mono text-[12px] uppercase tracking-[0.2em] text-lqc-accent">Hora variable</span>{' '}
          Según equipos y casters
        </p>
      </div>
    </div>
  )
}

/* PANEL DE HORARIO de «Transmisión en Vivo» (desde el 2026-12-15; antes eran dos filas de texto
   suelto en Home.tsx). Todo sale de HORARIO_TRANSMISIONES y de la hora de Querétaro que da
   `useHoraLocal` —Intl con America/Mexico_City, una vez por minuto y quieto con la pestaña
   oculta—, así que «hoy», la fila resaltada y la cuenta regresiva se mueven solos.

   ACCESIBILIDAD: el horario completo va en texto plano en un párrafo `sr-only` dentro del
   panel —no en el `aria-label` de un grupo: los lectores de móvil suelen saltarse el nombre de
   un contenedor que no es interactivo—, y todo lo visual —la tira de la semana, las filas con sus cajitas— va `aria-hidden`: leído elemento por
   elemento sería «L, M, M, HOY…». Lo único que queda expuesto aparte es la línea de la próxima
   transmisión, que es información que cambia.
   Con el arreglo vacío no hay tira ni filas ni «próxima»: un estado neutro, sin promesas. Con
   `SPLIT_TERMINADO`, el panel es <SplitTerminado> (arriba) y nada depende del reloj, salvo el
   offset del encabezado.

   ALTO (2026-12-18): desde `xl` Home lo pone en una barra lateral estirada al alto del visor.
   La raíz y el panel llevan `grow` —solo `flex-grow`, con la base en `auto`; no `flex-1`, que
   también cambia la base y no hace falta— y lo que sobra se reparte ADENTRO del panel: la
   línea de la próxima transmisión se ancla abajo (`mt-auto`) y el estado vacío se centra.
   Debajo de `xl` (laptop chica, tableta y teléfono) no hay alto extra y todo mide lo natural.
   Los espacios verticales (`gap-5`, `p-5`, `mt-4`) son más chicos que antes porque la barra
   tiene que caber en el alto del visor: ver el comentario de la grilla en Home.tsx. */
export default function HorarioTransmisiones() {
  const ahora = useHoraLocal()
  const hoy = ahora?.dia ?? null
  const proxima = proximaTransmision(ahora)
  const horario = HORARIO_TRANSMISIONES
  const diasConTransmision = new Set(horario.map((t) => t.dia))

  const textoPlano =
    horario
      .map((t) => `${NOMBRE_DIA[t.dia]}${t.dia === hoy ? ' (hoy)' : ''} de ${t.inicio} a ${t.fin}, ${t.tipo}`)
      .join('; ') + '. Hora de Querétaro.'

  return (
    <div className="flex grow flex-col gap-5">
      <div className="flex items-start gap-4">
        <Calendar className="mt-0.5 h-6 w-6 shrink-0 text-lqc-accent" aria-hidden="true" />
        <div>
          <h3 className="text-xl font-medium">Horario de Transmisiones</h3>
          {/* El offset sale de Intl (`leerHoraQro`), no está escrito: si México vuelve a cambiar
              de horario, este texto cambia solo. Si el runtime no lo da, se omite. */}
          <p className="mt-1 font-mono text-xs uppercase tracking-[0.2em] text-lqc-accent">
            Hora de Querétaro{ahora?.offset ? ` (${ahora.offset})` : ''}
          </p>
        </div>
      </div>

      {/* Panel: franjas y filo de póster, como el resto de la sección. La hora en Inter con
          `tabular-nums`: el 0 de Orbitron lleva barra y a este tamaño se lee «Ø». */}
      <div
        className="relative flex grow flex-col overflow-hidden rounded-2xl border border-lqc-accent/15 bg-black/30 p-5 backdrop-blur-sm"
      >
        <div aria-hidden="true">
          <div className="absolute inset-0 bg-[repeating-linear-gradient(115deg,transparent_0px,transparent_22px,rgba(0,102,255,0.07)_22px,rgba(0,102,255,0.07)_24px)]" />
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-lqc-accent/50 to-transparent" />
        </div>

        {/* Vacío: centrado en las dos direcciones, para que en la barra estirada no quede
            una frase pegada arriba de un cajón vacío. El ícono es decorativo. */}
        {horario.length === 0 ? (
          <div className="relative flex grow flex-col items-center justify-center gap-3 py-2 text-center">
            <CalendarOff className="h-6 w-6 text-lqc-accent/60" aria-hidden="true" />
            <p className="text-sm text-gray-300">Sin transmisiones programadas por ahora.</p>
          </div>
        ) : SPLIT_TERMINADO !== null ? (
          <SplitTerminado nombre={SPLIT_TERMINADO} encendidos={diasConTransmision} />
        ) : (
          <div className="relative flex grow flex-col">
            <p className="sr-only">Horario de transmisiones: {textoPlano}</p>
            <Semana encendidos={diasConTransmision} hoy={hoy} />

            {/* LAS FILAS: día y tipo a la izquierda; rango y duración a la derecha. La de hoy,
                resaltada y con un puntito que late (`animate-pulse-slow`: solo opacidad). */}
            <ul className="mt-4 space-y-2.5" aria-hidden="true">
              {horario.map((t) => {
                const esHoy = t.dia === hoy
                return (
                  <li
                    key={`${t.dia}-${t.inicio}`}
                    className={`flex items-center justify-between gap-4 rounded-xl border px-3.5 py-3 ${
                      esHoy ? 'border-lqc-accent/40 bg-lqc-accent/[0.08]' : 'border-white/5 bg-black/20'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${
                          esHoy
                            ? 'bg-lqc-accent animate-pulse-slow'
                            : 'rotate-45 rounded-none bg-lqc-accent/60'
                        }`}
                      />
                      <div>
                        <div className="font-heading text-sm font-bold uppercase tracking-[0.12em] text-white">
                          {NOMBRE_DIA[t.dia]}
                          {esHoy && <span className="ml-2 font-mono text-[10px] tracking-[0.2em] text-lqc-accent">HOY</span>}
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.2em] text-gray-400">{t.tipo}</div>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-sm font-medium tabular-nums text-gray-100">
                        {t.inicio} – {t.fin}
                      </div>
                      <div className="mt-0.5 text-xs tabular-nums text-gray-400">{textoDuracion(t)}</div>
                    </div>
                  </li>
                )
              })}
            </ul>

            {/* La próxima, en una línea y con la cuenta regresiva. Se recalcula cada minuto.
                `mt-auto` la ancla al pie del panel cuando la barra lo estira; el `pt-4` del
                envoltorio es el mínimo entre las filas y la línea cuando no sobra nada. */}
            {proxima && (
              <div className="mt-auto pt-4">
                <p className="border-t border-white/10 pt-4 text-sm text-gray-300">
                  {proxima.enCurso ? (
                    <>
                      En horario ahora:{' '}
                      <span className="font-medium tabular-nums text-white">
                        {NOMBRE_DIA[proxima.transmision.dia]} hasta las {proxima.transmision.fin}
                      </span>
                    </>
                  ) : (
                    <>
                      Próxima transmisión:{' '}
                      <span className="font-medium tabular-nums text-white">
                        {NOMBRE_DIA[proxima.transmision.dia]} {proxima.transmision.inicio}
                      </span>{' '}
                      <span className="text-gray-500" aria-hidden="true">·</span>{' '}
                      <span className="whitespace-nowrap tabular-nums text-lqc-accent">{textoFalta(proxima.faltan)}</span>
                    </>
                  )}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
