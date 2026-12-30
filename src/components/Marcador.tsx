import type { ComponentType } from 'react'

/* Las piezas con JSX del estilo «Marcador» (páginas interiores). Las clases sueltas, en
   clasesMarcador.ts. */

/* Icono en hexágono con borde en degradado cian → azul. Decorativo: el texto va al lado. El
   borde es la capa de afuera asomando 2 px por detrás del relleno, con el mismo recorte. */
const HEXAGONO = '[clip-path:polygon(50%_0,100%_25%,100%_75%,50%_100%,0_75%,0_25%)]'

export function IconoHexagonal({
  icono: Icono,
  verde = false
}: {
  icono: ComponentType<{ className?: string }>
  /* Solo Registro: el color de su paso «Enviar». */
  verde?: boolean
}) {
  return (
    <span
      aria-hidden="true"
      className={`grid h-[58px] w-[52px] shrink-0 place-items-center bg-gradient-to-b ${
        verde ? 'from-green-400 to-green-700' : 'from-lqc-accent to-lqc-500'
      } ${HEXAGONO}`}
    >
      <span className={`grid h-[54px] w-[48px] place-items-center bg-[#04204a] ${HEXAGONO}`}>
        <Icono className={`size-[24px] ${verde ? 'text-green-300' : 'text-[#8be9ff]'}`} />
      </span>
    </span>
  )
}

/* Un texto con sus palabras clave marcadas. El texto sigue siendo UNA cadena (se edita sin tocar
   JSX) y `claves` dice qué tramos van resaltados, escritos tal cual aparecen; una clave que ya no
   está en el texto no hace nada. Marca TODAS las apariciones. */
export function TextoConClaves({
  texto,
  claves,
  clase
}: {
  texto: string
  claves: readonly string[]
  clase: string
}) {
  if (claves.length === 0) return texto
  const patron = claves.map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
  /* Con un grupo de captura, `split` deja las claves en las posiciones impares. */
  return texto.split(new RegExp(`(${patron})`)).map((tramo, i) =>
    i % 2 === 1 ? (
      <strong key={i} className={clase}>
        {tramo}
      </strong>
    ) : (
      tramo
    )
  )
}
