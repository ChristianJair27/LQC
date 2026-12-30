import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { imagenDe, paginaDe, ROBOTS, tipoDe, urlDe } from '../lib/seo'

/* Cambia el título de la pestaña y la cabeza al navegar dentro del sitio. En la primera carga ya
   vienen en el HTML (ver lib/seo.ts), y acá no cambia nada. Una ruta que no existe queda con
   `noindex`: nginx la responde con 200 y sin esto Google podría indexar la página de error. */
export default function MetaRuta() {
  const { pathname } = useLocation()

  useEffect(() => {
    const p = paginaDe(pathname)
    const meta = (selector: string, valor: string) =>
      document.head.querySelector(selector)?.setAttribute('content', valor)

    document.title = p.titulo
    meta('meta[name="description"]', p.descripcion)
    meta('meta[name="robots"]', ROBOTS(p))
    meta('meta[property="og:url"]', urlDe(p))
    meta('meta[property="og:type"]', tipoDe(p))
    const imagen = imagenDe(p)
    meta('meta[property="og:image:width"]', String(imagen.ancho))
    meta('meta[property="og:image:height"]', String(imagen.alto))
    for (const red of ['meta[property="og:', 'meta[name="twitter:']) {
      meta(`${red}title"]`, p.titulo)
      meta(`${red}description"]`, p.descripcion)
      meta(`${red}image"]`, imagen.url)
      meta(`${red}image:alt"]`, imagen.alt)
    }

    let canonica = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (p.indexar === false) {
      canonica?.remove()
      return
    }
    if (!canonica) {
      canonica = document.createElement('link')
      canonica.rel = 'canonical'
      document.head.append(canonica)
    }
    canonica.href = urlDe(p)
  }, [pathname])

  return null
}
