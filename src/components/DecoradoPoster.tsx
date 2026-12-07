/* El decorado de las «tarjetas de póster» del sitio: franjas diagonales, un halo de luz, el
   filo cian de arriba y, si se pide, las cuatro esquinas de HUD. Nació en la portada (bloque
   del campeón y sección de la carta) y se extrajo acá en el pase de /torneos (2026-12-06);
   desde el 2026-12-07 los cuatro sitios lo usan, ninguno lo lleva escrito en línea. La carta
   tenía el halo al 0.18 y se igualó al 0.16 de acá: la diferencia no se ve.

   Cómo se usa: la tarjeta lleva `relative overflow-hidden` y su contenido va en un hijo
   `relative`, para pintarse POR ENCIMA de este decorado (los dos son posicionados y el
   contenido viene después en el árbol).

   Todo `aria-hidden`: es fondo, no contenido. Sin animación. */

const ESQUINA = 'pointer-events-none absolute h-5 w-5 border-lqc-accent/70'

/* Clases ENTERAS por posición: Tailwind solo genera las que encuentra escritas. */
const HALO = {
  arriba: 'left-1/2 -top-1/2 h-[130%] w-[110%] -translate-x-1/2',
  izquierda: '-left-1/4 top-1/2 h-[160%] w-[90%] -translate-y-1/2',
  derecha: '-right-1/4 top-1/2 h-[170%] w-[80%] -translate-y-1/2'
} as const

export default function DecoradoPoster({
  halo = 'arriba',
  esquinas = true
}: {
  halo?: keyof typeof HALO
  esquinas?: boolean
}) {
  return (
    <div aria-hidden="true">
      <div className="absolute inset-0 bg-[repeating-linear-gradient(115deg,transparent_0px,transparent_28px,rgba(0,102,255,0.08)_28px,rgba(0,102,255,0.08)_30px)]" />
      <div
        className={`absolute bg-[radial-gradient(ellipse_at_center,rgba(0,212,255,0.16),transparent_62%)] ${HALO[halo]}`}
      />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-lqc-accent/70 to-transparent" />
      {esquinas && (
        <>
          <span className={`${ESQUINA} left-3 top-3 border-l-2 border-t-2`} />
          <span className={`${ESQUINA} right-3 top-3 border-r-2 border-t-2`} />
          <span className={`${ESQUINA} bottom-3 left-3 border-b-2 border-l-2`} />
          <span className={`${ESQUINA} bottom-3 right-3 border-b-2 border-r-2`} />
        </>
      )}
    </div>
  )
}
