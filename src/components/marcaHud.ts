/* La marca «//» de `.titulo-seccion` (index.css), en un <span> para poder ponerla a los dos
   lados de un texto, como «Otoño 2026» en los hero. Mismo dibujo —un paralelogramo recortado
   cian → hueco → azul— y medidas en `em`, así escala con el texto de al lado. La de la derecha
   va en espejo, igual que la variante `titulo-centrado`. Decorado: siempre con `aria-hidden`.
   Vivían en Home.tsx; desde el 2026-12-11 viven acá porque también las usa <HeroPagina>. */
export const MARCA_HUD =
  'h-[1em] w-[0.62em] shrink-0 ' +
  'bg-[linear-gradient(90deg,#00d4ff_0_42%,transparent_42%_58%,#0066ff_58%_100%)] ' +
  '[clip-path:polygon(45%_0,100%_0,55%_100%,0_100%)]'
export const MARCA_HUD_ESPEJO =
  'h-[1em] w-[0.62em] shrink-0 ' +
  'bg-[linear-gradient(90deg,#0066ff_0_42%,transparent_42%_58%,#00d4ff_58%_100%)] ' +
  '[clip-path:polygon(0_0,55%_0,100%_100%,45%_100%)]'
