import { useEffect, useRef, useState } from 'react'
import { Check, ClipboardCopy, Copy, Pencil } from 'lucide-react'
import { MARCADOR_BOTON_PLACA, MARCADOR_LEVANTA, MARCADOR_ROTULO } from './clasesMarcador'
import { copiar } from '../lib/copiar'

/* LA CUENTA PARA EL PAGO (Registro). Cada dato se copia con un toque en cualquier parte de su renglón
   (2026-12-30, pedido del dueño), y se copia tal cual se ve: la CLABE, sus 18 dígitos sin espacios.
   El concepto NO se copia: «Nombre del Equipo» es la instrucción, no el dato, y copiado tal cual
   llegaría un pago que nadie sabe de quién es. */
const CLABE = { etiqueta: 'CLABE interbancaria', valor: '002680003802575132' }
const CONCEPTO = { etiqueta: 'Concepto', valor: 'Nombre del Equipo' }
const DATOS = [
  { etiqueta: 'Cuenta bancaria', valor: 'LQC' },
  { etiqueta: 'Titular', valor: 'ALBERTO ISITA' },
  { etiqueta: 'Banco', valor: 'CITIBANAMEX' }
]
const TODOS = 'todos'
/* Función y no constante: calculado al cargar el módulo, el bundle se quedaba con la CLABE aunque la
   convocatoria esté cerrada y esto no se pinte. */
const textoCompleto = () => [CLABE, ...DATOS, CONCEPTO].map((d) => `${d.etiqueta}: ${d.valor}`).join('\n')

/* «Copiar» y «¡Copiado!» ocupan la misma celda: el botón no cambia de ancho al tocarlo; bajo 360 px queda solo el icono. Su `after`
   cubre el renglón entero (`relative` en el padre); por eso `[transform:none]!` sin `hover:`: el salto que
   index.css le da a todo botón lo volvería el contenedor de su `after`, y en un teléfono el toque caería
   fuera (`hover:` de Tailwind no aplica en pantallas táctiles). Los demás `!`: la regla `button` de teléfono está fuera
   de capas. */
function BotonCopiar({ etiqueta, copiado, onClick }: { etiqueta: string; copiado: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Copiar ${etiqueta}`}
      className={`grid min-h-[40px] shrink-0 cursor-pointer place-items-center rounded-[8px] border-0 bg-none px-[12px]! py-[6px]! text-[14px]! font-extrabold leading-none tracking-normal transition-colors duration-200 after:absolute after:inset-0 after:rounded-[10px] after:content-[''] [transform:none]! hover:shadow-none focus:outline-hidden focus-visible:after:inset-ring-2 focus-visible:after:inset-ring-white ${
        copiado ? 'bg-green-700 text-white' : 'bg-amber-300 text-[#001433]'
      }`}
    >
      <span className={`col-start-1 row-start-1 flex items-center gap-[6px] ${copiado ? 'invisible' : ''}`}>
        <Copy className="size-[17px]" strokeWidth={2.6} aria-hidden="true" />
        <span className="max-[359px]:hidden">Copiar</span>
      </span>
      <span className={`col-start-1 row-start-1 flex items-center gap-[6px] ${copiado ? '' : 'invisible'}`}>
        <Check className="size-[17px]" strokeWidth={3} aria-hidden="true" />
        <span className="max-[359px]:hidden">¡Copiado!</span>
      </span>
    </button>
  )
}

export default function DatosBanco() {
  /* La etiqueta del último dato copiado. Se apaga sola. */
  const [copiado, setCopiado] = useState<string | null>(null)
  const [fallo, setFallo] = useState(false)
  const espera = useRef<number | undefined>(undefined)
  const raiz = useRef<HTMLDivElement>(null)
  useEffect(() => () => window.clearTimeout(espera.current), [])

  const tocar = async (clave: string, texto: string) => {
    const listo = await copiar(texto)
    window.clearTimeout(espera.current)
    setFallo(!listo)
    setCopiado(listo ? clave : null)
    if (listo) {
      espera.current = window.setTimeout(() => setCopiado(null), 2400)
      return
    }
    /* Ni con el plan B: el dato queda seleccionado para copiarlo a mano. */
    const nodo = raiz.current?.querySelector(clave === TODOS ? 'dl' : `[data-dato="${clave}"]`)
    if (nodo) window.getSelection()?.selectAllChildren(nodo)
  }

  const boton = ({ etiqueta, valor }: { etiqueta: string; valor: string }) => (
    <BotonCopiar etiqueta={etiqueta} copiado={copiado === etiqueta} onClick={() => void tocar(etiqueta, valor)} />
  )
  const encendido = (clave: string) => (copiado === clave ? 'inset-ring-2 inset-ring-green-400' : '')

  return (
    <div ref={raiz} data-tono="ambar" className="placa mt-[18px] p-[16px] md:mt-6 md:p-7">
      <dl className="grid grid-cols-[minmax(0,1fr)] gap-[10px] md:grid-cols-2 md:gap-4">
        {/* `cqi`: los 18 dígitos (10,8 em en mono) en un renglón. */}
        <div
          className={`hueco relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-[12px] py-[14px] pl-[14px] pr-[12px] md:col-span-2 md:py-5 md:pl-6 md:pr-5 ${encendido(CLABE.etiqueta)}`}
        >
          <dt className={`${MARCADOR_ROTULO} !text-white`}>{CLABE.etiqueta}</dt>
          <dd className="contents">
            <span className="@container col-span-2 row-start-2 mt-[8px] block">
              <span
                data-dato={CLABE.etiqueta}
                className="block break-all font-mono text-[length:min(9cqi,44px)] font-bold leading-[1.2] text-amber-300 [text-shadow:0_0_16px_rgba(252,211,77,0.45)]"
              >
                {CLABE.valor}
              </span>
            </span>
            <span className="col-start-2 row-start-1">{boton(CLABE)}</span>
          </dd>
        </div>

        {[...DATOS, CONCEPTO].map((dato) => (
          <div
            key={dato.etiqueta}
            className={`hueco relative grid min-h-[68px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-[12px] py-[11px] pl-[14px] pr-[12px] md:min-h-[76px] md:pl-6 md:pr-5 ${encendido(dato.etiqueta)}`}
          >
            <dt className={`self-end ${MARCADOR_ROTULO} !text-white`}>{dato.etiqueta}</dt>
            <dd className="contents">
              <span
                data-dato={dato.etiqueta}
                className="col-start-1 self-start break-words text-[18px] font-bold leading-[1.3] text-white md:text-[20px]"
              >
                {dato.valor}
              </span>
              <span className="col-start-2 row-span-2 row-start-1">
                {dato === CONCEPTO ? (
                  <Pencil className="mx-[10px] size-[24px] text-amber-300" strokeWidth={2.4} aria-hidden="true" />
                ) : (
                  boton(dato)
                )}
              </span>
            </dd>
          </div>
        ))}
      </dl>

      <div data-tono={copiado === TODOS ? 'verde' : 'ambar'} className={`placa placa-solida mt-[16px] md:mt-6 ${MARCADOR_LEVANTA}`}>
        <button
          type="button"
          onClick={() => void tocar(TODOS, textoCompleto())}
          className={`${MARCADOR_BOTON_PLACA} max-[359px]:text-[15px]! max-[359px]:px-[10px]! ${copiado === TODOS ? 'text-white' : 'text-[#001433]!'}`}
        >
          {copiado === TODOS ? (
            <Check className="size-[22px] shrink-0" strokeWidth={3} aria-hidden="true" />
          ) : (
            <ClipboardCopy className="size-[22px] shrink-0" strokeWidth={2.4} aria-hidden="true" />
          )}
          {copiado === TODOS ? '¡Datos copiados!' : 'Copiar todos los datos'}
        </button>
      </div>

      {fallo && (
        <p className="mt-[14px] text-[15px] font-semibold leading-[1.5] text-amber-200">
          Tu navegador no dejó copiar. El dato quedó seleccionado: cópialo desde el menú.
        </p>
      )}
      <p role="status" className="sr-only">
        {fallo ? 'No se pudo copiar' : copiado === TODOS ? 'Datos copiados' : copiado ? `${copiado}: copiado` : ''}
      </p>
    </div>
  )
}
