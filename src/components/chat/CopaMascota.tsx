import { useId } from 'react'

/* LA COPA: el personaje del chat. Dibujo original en SVG, con las alas y la gema del logo de la
   liga y cara de visor. Las partes que se mueven llevan clase (ver copa.css). Decorativa. */
export default function CopaMascota({ className = '' }: { className?: string }) {
  const id = useId()
  const metal = `${id}-metal`
  const ala = `${id}-ala`
  const base = `${id}-base`
  return (
    <svg viewBox="0 0 120 128" className={`copa overflow-visible ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={metal} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.5" stopColor="#a5ecff" />
          <stop offset="1" stopColor="#1f8bff" />
        </linearGradient>
        <linearGradient id={ala} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#00d4ff" />
          <stop offset="1" stopColor="#0066ff" />
        </linearGradient>
        <linearGradient id={base} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7fe3ff" />
          <stop offset="1" stopColor="#0066ff" />
        </linearGradient>
      </defs>
      <path className="copa-ala copa-ala-izq" d="M29 40 3 31l22 48 11-6-15-28 10 3z" fill={`url(#${ala})`} />
      <path className="copa-ala copa-ala-der" d="M91 40l26-9-22 48-11-6 15-28-10 3z" fill={`url(#${ala})`} />
      <path d="M53 88h14l3 16H50z" fill={`url(#${base})`} />
      <path d="M41 103h38l5 9H36z" fill="#d8f6ff" />
      <path d="M33 111h54l4 13H29z" fill={`url(#${base})`} />
      <path d="M26 32h68l-5 38c-2 13-14 21-29 21s-27-8-29-21z" fill={`url(#${metal})`} />
      <path d="M22 26h76v9H22z" fill="#ffffff" />
      <rect x="33" y="42" width="54" height="31" rx="13" fill="#001433" />
      <g className="copa-ojos" fill="#00d4ff">
        <rect x="43" y="49" width="8" height="12" rx="4" />
        <rect x="69" y="49" width="8" height="12" rx="4" />
      </g>
      <path d="M53 62q7 6 14 0" fill="none" stroke="#00d4ff" strokeWidth="3" strokeLinecap="round" />
      <path className="copa-gema" d="M60 1l9 11-9 11-9-11z" fill="#fcd34d" stroke="#fff7d6" strokeWidth="1.5" />
    </svg>
  )
}
