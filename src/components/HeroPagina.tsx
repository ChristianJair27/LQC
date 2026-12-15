import type { ReactNode } from 'react'
import LogoBrillo from './LogoBrillo'
import { MARCA_HUD, MARCA_HUD_ESPEJO } from './marcaHud'

type PropsHeroPagina = {
  /* Línea chica de arriba, en mono con rayas a los lados. Se escribe en caja normal: el
     `uppercase` lo pone el CSS y un lector de pantalla no deletrea. */
  kicker: string
  /* La palabra protagonista. También en caja normal («Torneos»), por la misma razón. */
  titulo: string
  /* Piso de abajo, entre las dos marcas «//» (p. ej. «Otoño 2026»). */
  subtitulo?: string
  descripcion?: string
  /* Logo + copa con el glow de <LogoBrillo>, el mismo par que la portada. Decorativos (`alt=""`):
     la marca ya la dice el kicker. */
  logos?: boolean
  /* Palabra central que no entra en la escala normal. Hoy solo «Reglamento»; ver medidas abajo. */
  largo?: boolean
  /* Menos aire arriba y abajo, para páginas cuyo contenido es una herramienta o un formulario
     que no conviene empujar fuera del primer pantallazo (pensado para Carta y Registro). */
  compacto?: boolean
  /* Lo que vaya debajo: CTA, avisos. */
  children?: ReactNode
}

/* HERO DE PÁGINA INTERIOR (desde el 2026-12-11). La misma gramática que la portada de Home
   —kicker mono, palabra central en Orbitron 900 con eco en contorno, piso entre «//»— en
   escala menor: la portada es Home y se queda con su <section> propio, no usa este componente.
   El <h1> desarma las trampas de la base de index.css (las documenta el hero de Home):
   · `bg-none` + `[text-shadow:none]`: la base `h1` hereda degradado, `color: transparent` y
     sombra a los <span>; cada piso pinta su color.
   · Tamaño en cada <span>, nunca en el <h1>: el `h1 { font-size }` del `@media (max-width:
     768px)` está fuera de capas y le gana a cualquier `text-*` del <h1>.
   · Tracking por piso, con margen derecho negativo igual al tracking para que el espacio que
     queda tras la última letra no descentre el texto.
   · `{' '}` entre pisos: sin ellos el nombre accesible sale pegado («ChampionshipTorneos»).
   TAMAÑO DE LA PALABRA CENTRAL, medido en Chrome a 360 px (318 px útiles, root de 14 px) con
   Orbitron 900 ya cargada. Escala normal `text-5xl sm:text-7xl md:text-8xl` (42 px a 360):
   Carta 184 · Acerca 221 · Galería 231 · Torneos 255 · Registro 267 · Contacto 293 (el más
   ajustado que entra) · Reglamento 368, que NO entra.
   `largo` es para «Reglamento» (8,75 em de ancho con el tracking): `text-4xl sm:text-7xl
   lg:text-8xl`. Baja el móvil a 31,5 px (274 px: entra incluso a 320, con 278 útiles) y
   también el escalón md: a `md:text-8xl` mide 730 px en 768 (726 útiles, root aún de 14 px) y
   834 desde 769 (96 px), que no entra hasta unos 882 de viewport; con `largo` se queda en
   `sm:text-7xl` (547 de 598 a 640, 626 de 752 a 800) y desde lg vuelve a `text-8xl` (834 de 976).
   Una palabra más ancha que «Contacto» sin `largo`, o más que «Reglamento» con él, pide
   volver a medir. */
export default function HeroPagina({
  kicker,
  titulo,
  subtitulo,
  descripcion,
  logos,
  largo,
  compacto,
  children,
}: PropsHeroPagina) {
  return (
    <section className={compacto ? 'pt-12 pb-8 md:pt-16 md:pb-12' : 'pt-20 pb-12 md:py-28'}>
      <div className="container mx-auto max-w-5xl px-6 text-center">
        <div className="flex flex-col items-center gap-6">
          {logos && (
            <div className="flex flex-wrap items-center justify-center gap-5">
              <LogoBrillo
                src="/assets/2 LQC.png"
                alt=""
                className="h-16 w-auto object-contain md:h-24"
              />
              <LogoBrillo
                src="/assets/logo-copa.webp"
                alt=""
                className="h-14 w-auto object-contain md:h-20"
              />
            </div>
          )}

          <h1 className="flex flex-col items-center bg-none [text-shadow:none]">
            <span className="flex items-center gap-2.5 font-mono text-xs font-medium uppercase tracking-[0.2em] text-lqc-accent sm:gap-4 sm:text-sm sm:tracking-[0.4em]">
              <span className="h-px w-5 shrink-0 bg-gradient-to-r from-transparent to-lqc-accent/70 sm:w-12" aria-hidden="true" />
              <span className="-mr-[0.2em] sm:-mr-[0.4em]">{kicker}</span>
              <span className="h-px w-5 shrink-0 bg-gradient-to-l from-transparent to-lqc-accent/70 sm:w-12" aria-hidden="true" />
            </span>{' '}
            {/* Eco en contorno azul, corrido abajo a la derecha: es una copia, va `aria-hidden`. */}
            <span
              className={`relative mt-3 block font-heading font-black uppercase leading-[0.95] tracking-[0.06em] sm:mt-4 ${
                largo ? 'text-4xl sm:text-7xl lg:text-8xl' : 'text-5xl sm:text-7xl md:text-8xl'
              }`}
            >
              <span
                className="absolute inset-0 translate-x-[0.045em] translate-y-[0.045em] select-none text-transparent [-webkit-text-stroke:2px_rgba(0,102,255,0.6)]"
                aria-hidden="true"
              >
                {titulo}
              </span>
              <span className="relative -mr-[0.06em] block bg-gradient-to-b from-white via-blue-100 to-[#8be9ff] bg-clip-text text-transparent [filter:drop-shadow(0_0_24px_rgba(0,212,255,0.4))]">
                {titulo}
              </span>
            </span>
            {subtitulo && (
              <>
                {' '}
                <span className="mt-4 flex items-center gap-3 font-heading text-lg font-black uppercase leading-none tracking-[0.3em] sm:mt-5 sm:gap-4 sm:text-2xl md:text-3xl">
                  <span className="hidden h-px w-8 shrink-0 bg-gradient-to-r from-transparent to-lqc-accent/60 min-[360px]:block sm:w-16" aria-hidden="true" />
                  <span className={MARCA_HUD} aria-hidden="true" />
                  <span className="-mr-[0.3em] whitespace-nowrap bg-gradient-to-b from-white via-blue-100 to-[#8be9ff] bg-clip-text text-transparent [filter:drop-shadow(0_0_14px_rgba(0,212,255,0.3))]">
                    {subtitulo}
                  </span>
                  <span className={MARCA_HUD_ESPEJO} aria-hidden="true" />
                  <span className="hidden h-px w-8 shrink-0 bg-gradient-to-l from-transparent to-lqc-accent/60 min-[360px]:block sm:w-16" aria-hidden="true" />
                </span>
              </>
            )}
          </h1>

          {descripcion && (
            <p className="max-w-2xl text-base leading-relaxed text-gray-300 md:text-lg">{descripcion}</p>
          )}

          {children}
        </div>
      </div>
    </section>
  )
}
