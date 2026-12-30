import { useEffect, useRef, useState } from 'react'
import type { AnimationEvent, CSSProperties } from 'react'
import { createPortal } from 'react-dom'

/* LA MINICOPA DE CADA CLIC en la portada (2026-12-30, pedido del dueño: orgánica, sin cansar ni sentirse
   como un puntero de Windows). Donde tocas sale una onda y brinca una copa chiquita que gira y se va.
   · Ninguna sale igual: cambian el lado, la inclinación y el tamaño.
   · NO SE SPAMEA: con clics seguidos sale la onda, y la copa solo cada ESPERA_COPA ms.
   · No estorba: no recibe toques, ignora el teclado y los campos de texto, y la copa grande ya tiene su
     propio giro. Con movimiento reducido no hay nada.
   Escucha `click` y no `pointerdown`: deslizar el dedo para bajar no debe soltar copas. */
const ESPERA_COPA = 450
const MAXIMO = 5

type Toque = { id: number; x: number; y: number; copa: boolean; lado: number; giro: number; escala: number }

export default function ToqueCopa() {
  const [toques, setToques] = useState<Toque[]>([])
  const cuenta = useRef(0)
  const ultima = useRef(-ESPERA_COPA)

  useEffect(() => {
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)')
    const alTocar = (e: MouseEvent) => {
      if (e.detail === 0 || quieto.matches) return
      if (e.target instanceof Element && e.target.closest('input, textarea, select, .copa-giro')) return
      const copa = e.timeStamp - ultima.current >= ESPERA_COPA
      if (copa) ultima.current = e.timeStamp
      const signo = Math.random() < 0.5 ? -1 : 1
      const toque = {
        id: ++cuenta.current,
        x: e.clientX,
        y: e.clientY,
        copa,
        lado: signo * (6 + Math.random() * 14),
        giro: signo * (8 + Math.random() * 12),
        escala: 0.85 + Math.random() * 0.3
      }
      setToques((previos) => [...previos.slice(1 - MAXIMO), toque])
    }
    document.addEventListener('click', alTocar)
    return () => document.removeEventListener('click', alTocar)
  }, [])

  const alTerminar = (e: AnimationEvent, t: Toque) => {
    if (e.animationName === (t.copa ? 'toque-copa' : 'toque-onda'))
      setToques((previos) => previos.filter((p) => p.id !== t.id))
  }

  return createPortal(
    toques.map((t) => (
      <span
        key={t.id}
        aria-hidden="true"
        className="toque"
        style={{ left: t.x, top: t.y, '--lado': `${t.lado}px`, '--giro': `${t.giro}deg`, '--escala': t.escala } as CSSProperties}
        onAnimationEnd={(e) => alTerminar(e, t)}
      >
        <span className="toque-onda" />
        {t.copa && (
          <span className="toque-copa">
            <img src="/assets/logo-copa-recorte.webp" alt="" width={422} height={448} className="toque-vuelta" />
          </span>
        )}
      </span>
    )),
    document.body
  )
}
