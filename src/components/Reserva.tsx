import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import type { ReactNode } from 'react'

/* EL LUGAR DE ALGO QUE LLEGA TARDE, guardado desde el primer pintado (2026-12-22).

   Para qué. En /torneos el cuadro de playoffs y el campeón de la tarjeta del split, y en la
   portada el bloque del campeón, salen del bracket de ATAK, que es otra petición y puede llegar
   segundos después que la clasificación. Van ARRIBA de ella: si se insertan tarde, toda la
   tabla baja con el lector encima (CLS medido de hasta 1,0). Con esto la página pinta en su
   lugar un esqueleto del MISMO alto que el contenido final (los altos medidos viven en
   index.css, «ALTOS RESERVADOS»), y cuando el contenido llega lo reemplaza sin mover nada.

   Mientras `cargando` sea true se pinta `esqueleto`. Cuando pasa a false:
   · `llego` (llegó justo lo que se reservó, del mismo alto): se cambia por `children`.
   · si no (API caída, sin campeón, sin cuadro): la reserva SOBRA y hay que soltarla, que es lo
     único que puede mover la página. Se suelta enseguida si nada de lo que se ve se mueve: con
     su borde de arriba por debajo de la pantalla (lo que baja no se ve) o por encima (se
     corrige el scroll para que lo de abajo quede quieto: ver `liberar`). Si su borde de arriba
     está A LA VISTA, decide `POLITICA` (ver abajo).

   El cambio se hace en un callback (un `setTimeout` desde el efecto, y el cambio en sí en su
   propio fotograma: ver `enSuFotograma`) y no en el render, porque hay que medir ANTES y
   DESPUÉS del cambio para corregir el scroll: por eso el `flushSync`.
   Si el esqueleto queda montado más de la cuenta, el lector de pantalla no lo oye: con la
   reserva sobrando, el envoltorio lleva `aria-hidden`.

   El envoltorio es un <div> sin clases de layout: no cambia el layout (los márgenes de adentro se
   colapsan a través de él igual que sin él). `cargando` en false desde el montaje (la página
   no espera nada, p. ej. otro split) = sin reserva: `children` directo, sin un fotograma de
   esqueleto. */

/* QUÉ HACER SI LA RESERVA SOBRA Y SE VE. No hay forma de quitar un bloque a la vista sin mover
   lo que tiene abajo, ni de dejarlo sin que quede un hueco:
   · 'esperar': 0 CLS. La reserva queda hasta que su borde de arriba sale de la pantalla (con el
     scroll del usuario) y recién ahí se suelta. Mientras tanto, se ve el esqueleto sin datos.
   · 'fundir': 0 huecos. La reserva se funde (opacidad, FUNDIDO_MS) y se quita: lo de abajo sube
     de un salto, que cuenta como CLS.
   DECIDIDO POR EL DUEÑO (2026-12-22): 'fundir'. Acepta CLS solo en los casos de fallo (API
   caída, sin campeón o sin cuadro) con la reserva a la vista; con datos, 0 CLS. */
const POLITICA: 'esperar' | 'fundir' = 'fundir'
const FUNDIDO_MS = 200

/* DE A UNA RESERVA POR FOTOGRAMA, Y EN UN FOTOGRAMA QUIETO. La corrección de scroll de
   `liberar` no cuenta como salto solo si en ese fotograma la reserva cambia de alto y nada más
   cambia de lugar. Dos casos medidos en que no era así:
   · En /torneos el campeón y el cuadro dependen del mismo bracket y se sueltan juntos: en el
     mismo fotograma, el del campeón corre al del cuadro en el documento y la corrección del
     cuadro mueve su borde en la pantalla (0,43 a 375, con el cuadro sin playoffs).
   · En la portada, la transmisión pasa de «cargando» a su estado y cambia de alto en el mismo
     fotograma en que se suelta el campeón: la corrección la trae a la vista ya corrida (0,26 a
     320). Desde que el chat se pinta solo en 'online' (2026-12-22) eso queda para el canal en
     vivo y para las pantallas de 350 px o menos, donde el badge de estado baja de renglón.
   Por eso cada liberación espera su turno en una cola y, en su turno, un fotograma en el que su
   propio borde de arriba no se haya movido en el documento desde el anterior (a lo sumo 11
   fotogramas: no puede quedar esperando para siempre). Si el elemento ya se desmontó (cambio de
   ruta), sigue de largo sin esperar: su acción no hace nada (ver `vigente`). */
let turno: Promise<void> = Promise.resolve()
function enSuFotograma(el: HTMLElement, accion: () => void) {
  turno = turno.then(
    () =>
      new Promise<void>((listo) => {
        let previo = Number.NaN
        let intentos = 0
        const paso = () => {
          const arriba = el.getBoundingClientRect().top + window.scrollY
          if (!el.isConnected || Math.abs(arriba - previo) < 0.5 || intentos >= 10) {
            try {
              accion()
            } finally {
              listo()
            }
            return
          }
          previo = arriba
          intentos++
          requestAnimationFrame(paso)
        }
        requestAnimationFrame(paso)
      })
  )
}

export default function Reserva({
  cargando,
  llego,
  esqueleto,
  children
}: {
  cargando: boolean
  llego: boolean
  esqueleto: ReactNode
  children?: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [liberada, setLiberada] = useState(() => !cargando)
  const [fundiendo, setFundiendo] = useState(false)

  useEffect(() => {
    if (cargando || liberada) return
    const el = ref.current
    if (!el) return
    let reloj: ReturnType<typeof setTimeout> | undefined
    let escuchando = false
    let vigente = true

    /* Suelta la reserva. Si su borde de arriba estaba por encima de la pantalla, lo que está
       debajo de ella es lo que se está leyendo: se corrige el scroll en lo que cambió su borde
       de abajo, antes de pintar, y no se mueve nada a la vista. Si el anclaje de scroll del
       navegador ya lo corrigió al forzar el layout, la diferencia da 0 y no se toca. */
    const liberar = () =>
      enSuFotograma(el, () => {
        if (!vigente) return
        const antes = el.getBoundingClientRect()
        flushSync(() => setLiberada(true))
        if (antes.top < 0) {
          const corrimiento = el.getBoundingClientRect().bottom - antes.bottom
          if (Math.abs(corrimiento) >= 0.5) window.scrollBy(0, corrimiento)
        }
      })
    /* «A la vista» = su borde de arriba está en la pantalla, o está debajo pero dentro de una
       <section> que se ve: el campeón de /torneos vive en la tarjeta del split, y el decorado de
       la tarjeta (halos y franjas en `absolute`) se mueve con su alto aunque el panel quede
       debajo del borde (medido: 0,047 a 320). Las demás reservas no tienen <section> encima. */
    const aLaVista = () => {
      const r = el.getBoundingClientRect()
      const caja = (el.closest('section') ?? el).getBoundingClientRect()
      return r.top >= 0 && caja.top < window.innerHeight
    }
    const dejarDeEscuchar = () => {
      if (!escuchando) return
      escuchando = false
      window.removeEventListener('scroll', intentar)
      window.removeEventListener('resize', intentar)
    }
    function intentar() {
      reloj = undefined
      if (llego || !aLaVista()) {
        dejarDeEscuchar()
        liberar()
        return
      }
      if (POLITICA === 'esperar') {
        if (escuchando) return
        escuchando = true
        window.addEventListener('scroll', intentar, { passive: true })
        window.addEventListener('resize', intentar)
        return
      }
      setFundiendo(true)
      const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      reloj = setTimeout(liberar, reducido ? 0 : FUNDIDO_MS)
    }

    reloj = setTimeout(intentar, 0)
    return () => {
      vigente = false
      if (reloj !== undefined) clearTimeout(reloj)
      dejarDeEscuchar()
    }
  }, [cargando, llego, liberada])

  const sobra = !cargando && !llego && !liberada
  return (
    <div
      ref={ref}
      aria-hidden={sobra ? true : undefined}
      className={
        fundiendo && !liberada
          ? 'opacity-0 transition-opacity duration-200 ease-out motion-reduce:transition-none'
          : undefined
      }
    >
      {liberada ? children : esqueleto}
    </div>
  )
}
