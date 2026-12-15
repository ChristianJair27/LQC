import type { CSSProperties, ImgHTMLAttributes } from 'react'

/* LOGO CON EL GLOW QUE RESPIRA del hero: el de Home y el de <HeroPagina> con `logos`. Envuelve
   la <img> en el <span class="brillo-hero"> y le pasa la MISMA imagen en `--brillo-img`, que es
   lo que pinta la capa `::before` del pico. Las dos cosas tienen que ir juntas —la clase sin la
   variable deja la capa vacía— y por eso viven en un solo lugar. El porqué de las dos capas
   (glow estático + capa que solo anima `opacity`) está en `.brillo-hero`, en index.css.
   `src` tiene que ser ruta absoluta (`/assets/…`): va dentro de un `url()` en una variable. */
type PropsLogoBrillo = ImgHTMLAttributes<HTMLImageElement> & { src: string; alt: string }

export default function LogoBrillo({ src, alt, ...img }: PropsLogoBrillo) {
  return (
    <span className="brillo-hero" style={{ '--brillo-img': `url("${src}")` } as CSSProperties}>
      <img src={src} alt={alt} {...img} />
    </span>
  )
}
