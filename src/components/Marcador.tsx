import type { ComponentType } from 'react'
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
        {tramo}
      </strong>
    ) : (
      tramo
    )
  )
}
