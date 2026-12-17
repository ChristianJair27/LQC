import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

/* <section> que DETIENE sus animaciones mientras no está en pantalla (desde el 2026-12-15).
   La usa «Transmisión en Vivo» en Home, que tiene una decena de animaciones infinitas —radar,
   onda, escaneo, chispa del filo, anillo del badge, halo, cursor, latidos— que no tienen por
   qué correr mientras alguien lee la clasificación tres pantallas más abajo. Desde el
   2026-12-16 la usa también el cuadro de playoffs de /torneos (`BracketPlayoffs`): el borde de
   energía y el halo de la final.

   No las desmonta ni les cambia la clase: solo marca la sección con `data-fuera-de-pantalla`,
   y una regla de index.css pone `animation-play-state: paused` a todo lo de adentro. Al volver
   a entrar siguen desde donde quedaron, sin saltos.
   Arranca SIN la marca (animaciones corriendo) y el observador la pone si hace falta: sin
   IntersectionObserver, o si falla, lo peor que pasa es que animen de más, nunca que se queden
   congeladas a la vista. Es el mismo criterio de degradación que <Reveal>.
   El margen de 200 px las despierta un poco antes de que la sección asome. */
export default function SeccionConPausa({
  children,
  className
}: {
  children: ReactNode
  className?: string
}) {
  const ref = useRef<HTMLElement>(null)
  const [fuera, setFuera] = useState(false)

  useEffect(() => {
    const elemento = ref.current
    if (!elemento || typeof IntersectionObserver !== 'function') return

    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (entrada) setFuera(!entrada.isIntersecting)
      },
      { rootMargin: '200px 0px' }
    )
    observador.observe(elemento)
    return () => observador.disconnect()
  }, [])

  return (
    <section ref={ref} className={className} data-fuera-de-pantalla={fuera ? '' : undefined}>
      {children}
    </section>
  )
}
