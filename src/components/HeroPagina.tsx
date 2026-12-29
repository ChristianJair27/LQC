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
  /* La frase de abajo. Acepta nodos para poder marcar palabras con <Resalte>. */
  descripcion?: ReactNode
  /* La frase en ficha HUD (chaflán, filetes laterales, Inter semibold blanca) y no en el
     párrafo simple de siempre. Opcional: ver «FICHA DE LA DESCRIPCIÓN» más abajo. */
  descripcionFicha?: boolean
  /* La primera parte de la frase, en grande: activa el hero «Marcador» (ver abajo) y
     `descripcion` pasa a ser lo que la sigue. */
  entrada?: ReactNode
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

/* Palabra clave de la descripción, en el acento con un brillo suave (`text-shadow`: los tokens
   `--shadow-lqc*` son de caja). Para cambiar la frase no se toca el diseño: se envuelve la
   palabra y listo. Es un <span>: el lector lee la frase de corrido. */
export function Resalte({ children }: { children: ReactNode }) {
  return <span className="text-lqc-accent [text-shadow:0_0_14px_rgba(0,212,255,0.4)]">{children}</span>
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
   volver a medir.
   FICHA DE LA DESCRIPCIÓN (`descripcionFicha`, 2026-12-18; hoy solo Torneos). La frase en una
   caja `.hud-chaflan-medio` (index.css) con anillo cian → azul, relleno oscuro y un filete de
   3 px a cada lado; Inter semibold BLANCA de 16 px (18 desde md) y las palabras clave en el
   acento con <Resalte>. Es OPCIONAL y no el default porque se probó en las siete páginas
   (capturas a 320–1440) y solo funciona con una frase corta que nombra cosas: en Acerca,
   Contacto, Reglamento y Registro la descripción es una oración de 2 a 5 renglones sin
   palabras que resaltar, y en blanco semibold dentro de la caja se volvía un bloque que le
   peleaba al título (Acerca, 5 renglones a 375; +41 px de hero); en Carta y Registro, que
   son `compacto` para no empujar la herramienta, la caja sumaba ~42 px a 375.
   `text-balance` reparte los renglones (a 768 dejaba «de ATAK.GG.» solo). La frase de Torneos
   entra en tres renglones a 320 y en dos desde 340, contados letra por letra con
   `Range.getClientRects` (alto ÷ line-height engaña: suma el padding).
   HERO «MARCADOR» (`entrada`, 2026-12-28; Acerca y Contacto). Título más grande, `entrada` en
   Orbitron 800 con las palabras clave en <Resalte>, y `descripcion` debajo en texto normal. Las dos
   van en UN <p>: es una sola oración. Sin `entrada` el componente queda como siempre.
   El título mide `clamp(40px, 13vw, 112px)`. «Contacto» ocupa 6,7 em, así que entra a 320 (41,6 px,
   278 útiles) y a 375 (48,75 px, 333 útiles); una palabra más ancha pide volver a medir. El
   kicker va en 12 px fijos (con la raíz de 14 px, `text-xs` da 10,5) y aprieta el tracking bajo
   360 para seguir en un renglón. No pensado para usarse junto con `largo` ni `descripcionFicha`. */
export default function HeroPagina({
  kicker,
  titulo,
  subtitulo,
  descripcion,
  descripcionFicha = false,
  entrada,
  logos,
  largo,
  compacto,
  children,
}: PropsHeroPagina) {
  const marcador = entrada !== undefined
  const relleno = marcador
    ? 'pt-[44px] pb-[14px] md:pt-24 md:pb-10'
    : compacto
      ? 'pt-12 pb-8 md:pt-16 md:pb-12'
      : 'pt-20 pb-12 md:py-28'
  const tamanoTitulo = marcador
    ? 'text-[length:clamp(40px,13vw,112px)] tracking-[0.03em]'
    : `tracking-[0.06em] ${largo ? 'text-4xl sm:text-7xl lg:text-8xl' : 'text-5xl sm:text-7xl md:text-8xl'}`
  const rayaKicker = marcador
    ? 'h-[2px] w-[14px] shrink-0 bg-lqc-accent min-[360px]:w-[18px] sm:w-12'
    : 'h-px w-5 shrink-0 from-transparent to-lqc-accent/70 sm:w-12'

  return (
    <section className={relleno}>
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
            <span
              className={`flex items-center font-mono font-medium uppercase text-lqc-accent sm:gap-4 sm:text-sm sm:tracking-[0.4em] ${
                marcador
                  ? 'gap-[8px] whitespace-nowrap text-[12px] tracking-[0.06em] min-[360px]:tracking-[0.14em]'
                  : 'gap-2.5 text-xs tracking-[0.2em]'
              }`}
            >
              <span className={`${rayaKicker} ${marcador ? '' : 'bg-gradient-to-r'}`} aria-hidden="true" />
              <span
                className={`sm:-mr-[0.4em] ${marcador ? '-mr-[0.06em] min-[360px]:-mr-[0.14em]' : '-mr-[0.2em]'}`}
              >
                {kicker}
              </span>
              <span className={`${rayaKicker} ${marcador ? '' : 'bg-gradient-to-l'}`} aria-hidden="true" />
            </span>{' '}
            {/* Eco en contorno azul, corrido abajo a la derecha: es una copia, va `aria-hidden`. */}
            <span
              className={`relative mt-3 block font-heading font-black uppercase leading-[0.95] sm:mt-4 ${tamanoTitulo}`}
            >
              <span
                className={`absolute inset-0 select-none text-transparent ${
                  marcador
                    ? 'translate-x-[3px] translate-y-[3px] [-webkit-text-stroke:2px_#0066ff] md:translate-x-[4px] md:translate-y-[4px]'
                    : 'translate-x-[0.045em] translate-y-[0.045em] [-webkit-text-stroke:2px_rgba(0,102,255,0.6)]'
                }`}
                aria-hidden="true"
              >
                {titulo}
              </span>
              <span
                className={`relative block bg-gradient-to-b from-white via-blue-100 to-[#8be9ff] bg-clip-text text-transparent ${
                  marcador
                    ? '-mr-[0.03em] [filter:drop-shadow(0_0_22px_rgba(0,212,255,0.55))]'
                    : '-mr-[0.06em] [filter:drop-shadow(0_0_24px_rgba(0,212,255,0.4))]'
                }`}
              >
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

          {marcador && (
            <p className="text-balance">
              <span className="mx-auto block max-w-3xl font-heading text-[20px] font-extrabold leading-[1.32] text-white md:text-[30px]">
                {entrada}
              </span>{' '}
              {descripcion && (
                <span className="mx-auto mt-[12px] block max-w-2xl text-[15px] leading-[1.55] text-lqc-50 md:mt-4 md:text-[18px]">
                  {descripcion}
                </span>
              )}
            </p>
          )}

          {!marcador &&
            descripcion &&
            (descripcionFicha ? (
              <div className="hud-chaflan hud-chaflan-medio relative max-w-2xl">
                <span
                  className="hud-chaflan-borde bg-gradient-to-r from-lqc-accent/60 via-lqc-accent/20 to-lqc-500/60"
                  aria-hidden="true"
                />
                <span
                  className="hud-chaflan-relleno bg-gradient-to-b from-lqc-500/[0.16] to-black/50"
                  aria-hidden="true"
                />
                <span
                  className="absolute inset-y-[12px] left-0 w-[3px] bg-gradient-to-b from-lqc-accent to-lqc-500"
                  aria-hidden="true"
                />
                <span
                  className="absolute inset-y-[12px] right-0 w-[3px] bg-gradient-to-b from-lqc-500 to-lqc-accent"
                  aria-hidden="true"
                />
                <p className="relative px-[20px] py-[11px] text-balance text-[16px] font-semibold leading-snug text-white md:px-[26px] md:py-[13px] md:text-[18px]">
                  {descripcion}
                </p>
              </div>
            ) : (
              <p className="max-w-2xl text-base leading-relaxed text-lqc-100 md:text-lg">{descripcion}</p>
            ))}

          {children}
        </div>
      </div>
    </section>
  )
}
