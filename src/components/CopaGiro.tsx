import { useState } from 'react'
import type { AnimationEvent, CSSProperties, MouseEvent } from 'react'
import LogoBrillo from './LogoBrillo'

/* LA COPA DEL HERO QUE GIRA AL TOCARLA (2026-12-30, pedido del dueño: que se sienta orgánico y no se pueda
   spamear). La usan Home y <HeroPagina> con `copa`.
   · Gira hacia donde la empujas: tocar el lado derecho la manda a un lado; el izquierdo, al otro. Toma
     impulso, sube, da dos vueltas que se frenan solas y se asienta (copa-giro en index.css).
   · UN GIRO A LA VEZ: mientras gira, los clics no hacen nada, ni reinician ni se acumulan.
   · GROSOR: detrás de la imagen hay láminas con su misma silueta, para que de canto no se vea como papel.
     Solo existen durante el giro. */
const COPA = '/assets/logo-copa-recorte.webp'
const LAMINAS = Array.from({ length: 14 }, (_, i) => i + 1)

export default function CopaGiro({ className, etiqueta }: { className: string; etiqueta: string }) {
  const [giro, setGiro] = useState<1 | -1 | null>(null)

  const girar = (e: MouseEvent<HTMLButtonElement>) => {
    if (giro !== null || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const caja = e.currentTarget.getBoundingClientRect()
    /* Con teclado `clientX` es 0: gira a la derecha. */
    setGiro(e.detail > 0 && e.clientX < caja.left + caja.width / 2 ? -1 : 1)
  }

  const alTerminar = (e: AnimationEvent) => {
    if (e.animationName === 'copa-giro') setGiro(null)
  }

  return (
    <button
      type="button"
      aria-label={etiqueta}
      onClick={girar}
      className="copa-giro"
      data-girando={giro === null ? undefined : ''}
      style={{ '--copa-img': `url("${COPA}")`, '--giro': giro ?? 1 } as CSSProperties}
    >
      <span className="copa-giro-salto">
        <span className="copa-giro-eje" onAnimationEnd={alTerminar}>
          {giro !== null &&
            LAMINAS.map((n) => (
              <span
                key={n}
                className={`copa-giro-lamina ${n === LAMINAS.length ? 'bg-white' : 'bg-[#0a5fd6]'}`}
                style={{ transform: `translateZ(${-n}px)` }}
              />
            ))}
          <LogoBrillo
            src={COPA}
            alt=""
            width={422}
            height={448}
            fetchPriority="high"
            decoding="async"
            draggable={false}
            className={className}
          />
        </span>
      </span>
    </button>
  )
}
