import type { Tono } from '../components/tonos'

/* La ficha de un artículo: lo que usan el índice, Google (lib/seo.ts) y las tarjetas al compartir.
   Está separada del cuerpo porque viaja en el bundle principal: el texto se baja al abrirlo. */
export type FichaArticulo = {
  /* La dirección: /blog/<slug>. También es el nombre del archivo en ./articulos. No cambiarla después
     de publicar: los enlaces de Google y los compartidos dejarían de funcionar. */
  slug: string
  titulo: string
  /* Título para Google, hasta 60 caracteres con « | LQC». */
  tituloSeo: string
  /* Hasta 160 caracteres. Se ve en la tarjeta, en Google y al compartir. */
  descripcion: string
  categoria: Categoria
  /* AAAA-MM-DD. */
  fecha: string
  imagen: ImagenArticulo
  /* true: solo se ve en desarrollo. En producción no tiene página, ni índice, ni sitemap. */
  borrador?: boolean
}

export type Categoria = 'Campeones' | 'Esports' | 'Comunidad'

/* Arte oficial de Data Dragon (Riot). `campeon` es el id del CDN: Wukong es «MonkeyKing». */
export type ImagenArticulo = { campeon: string; alt: string }

/* La misma forma que `Clave` de Marcador.tsx: este archivo lo compila también Node, sin JSX. */
type Clave = string | readonly [string, Tono]

/* El cuerpo es DATOS y no JSX, para que un artículo nuevo sea un archivo de texto sin diseño.
   `claves` son los tramos que van resaltados, escritos tal cual aparecen. */
export type Bloque =
  | { tipo: 'parrafo'; texto: string; claves?: readonly Clave[] }
  | { tipo: 'titulo'; texto: string }
  | { tipo: 'imagen'; imagen: ImagenArticulo; pie: string }
  | { tipo: 'datos'; datos: readonly { valor: string; nombre: string }[] }
  | { tipo: 'lista'; puntos: readonly { titulo: string; texto: string }[]; numerada?: boolean }

export type CuerpoArticulo = {
  bloques: readonly Bloque[]
  /* De dónde salió cada dato. Sin fuente no se publica. */
  fuentes: readonly { nombre: string; href: string }[]
}
