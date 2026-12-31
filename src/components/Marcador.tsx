import { Fragment, type ComponentType, type ReactNode } from 'react'
import { TONOS, type Tono } from './tonos'

/* Las piezas con JSX del estilo «Marcador» (páginas interiores). Las clases sueltas, en
   clasesMarcador.ts. */

/* Icono en hexágono con borde en degradado, en el color de su `tono` (ver tonos.ts). Decorativo: el texto va al lado. El
   borde es la capa de afuera asomando 2 px por detrás del relleno, con el mismo recorte. */
const HEXAGONO = '[clip-path:polygon(50%_0,100%_25%,100%_75%,50%_100%,0_75%,0_25%)]'

export function IconoHexagonal({
  icono: Icono,
  tono = 'cian',
  relieve = false
}: {
  icono: ComponentType<{ className?: string }>
  tono?: Tono
  /* Más grande y con sombra, para ir sobre una placa (placa.css). */
  relieve?: boolean
}) {
  const hexagono = (
    <span
      aria-hidden="true"
      className={`grid h-[58px] w-[52px] shrink-0 place-items-center bg-gradient-to-b ${TONOS[tono].hexagono} ${HEXAGONO}`}
    >
      <span className={`grid h-[54px] w-[48px] place-items-center bg-[#04204a] ${HEXAGONO}`}>
        <Icono className={`size-[24px] ${TONOS[tono].suave}`} />
      </span>
    </span>
  )
  if (!relieve) return hexagono
  return (
    <span className="shrink-0 [filter:drop-shadow(0_5px_0_#001026)_drop-shadow(0_12px_10px_rgba(0,0,0,0.5))] md:m-[10px] md:scale-[1.35]">
      {hexagono}
    </span>
  )
}

/* El icono enorme y apenas visible que llena el fondo de una `.placa`. */
export function IconoFondo({ icono: Icono, tono = 'cian' }: { icono: ComponentType<{ className?: string }>; tono?: Tono }) {
  return (
    <span className="placa-recorte" aria-hidden="true">
      <Icono
        className={`absolute -right-[14px] top-1/2 size-[130px] -translate-y-1/2 -rotate-12 opacity-[0.11] md:right-[4px] md:size-[170px] ${TONOS[tono].texto}`}
      />
    </span>
  )
}

/* Una idea por renglón, hundida en su placa: el icono dice de qué va y el filo, su color. Es un <span>:
   cabe dentro de un <p> y varios seguidos se leen como el mismo texto corrido. */
export function Renglon({
  icono: Icono,
  tono = 'cian',
  children,
  className = ''
}: {
  icono: ComponentType<{ className?: string }>
  tono?: Tono
  children: ReactNode
  className?: string
}) {
  return (
    <span className={`hueco flex items-center gap-[12px] border-l-4 p-[12px] md:gap-[16px] md:p-[16px] ${TONOS[tono].borde} ${className}`}>
      <span className="shrink-0" aria-hidden="true">
        <Icono className={`size-[24px] md:size-[28px] ${TONOS[tono].texto}`} />
      </span>
      <span className="min-w-0 text-[15px] font-medium leading-[1.5] text-white md:text-[16px]">{children} </span>
    </span>
  )
}

/* Letrerito inclinado de una o más piezas de color, en vez de un renglón suelto: «Hora de Querétaro |
   Puede variar». Es un <span>, así que cabe a media oración. Los colores, con contraste de 4.5:1 o más. */
export function Letrero({
  piezas,
  className = ''
}: {
  piezas: readonly { texto: ReactNode; color: string; icono?: ComponentType<{ className?: string }>; colorIcono?: string }[]
  className?: string
}) {
  return (
    <span
      className={`inline-flex h-[34px] w-fit -skew-x-12 text-[12px] font-extrabold leading-none text-white shadow-[0_5px_14px_rgba(0,8,30,0.5)] min-[360px]:text-[14px] md:h-[38px] md:text-[15px] ${className}`}
    >
      {piezas.map(({ texto, color, icono: Icono, colorIcono = '' }, i) => (
        <span key={i} className={color}>
          <span className="flex h-full skew-x-12 items-center gap-[7px] whitespace-nowrap px-[10px] md:px-[14px]">
            {Icono && <Icono className={`size-[18px] shrink-0 [stroke-width:2.6] ${colorIcono}`} aria-hidden="true" />}
            {texto}
          </span>{' '}
        </span>
      ))}
    </span>
  )
}

/* Un texto con sus palabras clave marcadas. El texto sigue siendo UNA cadena (se edita sin tocar
   JSX) y `claves` dice qué tramos van resaltados, escritos tal cual aparecen; una clave que ya no
   está en el texto no hace nada. Marca TODAS las apariciones. Una clave puede llevar su color:
   `['$500 MXN', 'ambar']`; sin él va con `clase`. */
export type Clave = string | readonly [string, Tono]

export function TextoConClaves({
  texto,
  claves,
  clase
}: {
  texto: string
  claves: readonly Clave[]
  clase: string
}) {
  if (claves.length === 0) return texto
  const pares = claves.map((c) => (typeof c === 'string' ? ([c, null] as const) : c))
  const patron = pares.map(([c]) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
  const claseDe = (tramo: string) => {
    const tono = pares.find(([c]) => c === tramo)?.[1]
    return tono ? `font-bold ${TONOS[tono].texto}` : clase
  }
  /* Con un grupo de captura, `split` deja las claves en las posiciones impares. */
  return texto.split(new RegExp(`(${patron})`)).map((tramo, i) =>
    i % 2 === 1 ? (
      <strong key={i} className={claseDe(tramo)}>
        {/* Un correo que no cabe se parte después de la arroba. */}
        {tramo.split(/(?<=@)/).map((parte, j) => (
          <Fragment key={j}>
            {j > 0 && <wbr />}
            {parte}
          </Fragment>
        ))}
      </strong>
    ) : (
      tramo
    )
  )
}
