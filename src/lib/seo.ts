import { ARTICULOS, rutaDe, urlImagen } from '../blog/indice'
import type { CuerpoArticulo } from '../blog/tipos'
import { ESTADO_INSCRIPCION, FASES, MIENTRAS_TANTO, MODOS_ATAK, REQUISITOS, RUTA_COMO_JUGAR, URL_TORNEOS_ATAK } from './comoJugar'
import { DISCORD_URL, TWITCH_URL } from './enlaces'
import { INSCRIPCIONES_ABIERTAS } from './inscripciones'

/* LO QUE LEEN GOOGLE Y LAS TARJETAS AL COMPARTIR UN ENLACE (2026-12-29). Título, descripción y
   dirección canónica de cada página, en un solo lugar. Tiene dos consumidores:
     · vite.config.ts, en el build: escribe un HTML por ruta (dist/acerca.html, …) con su cabeza ya
       puesta, y sitemap.xml. Los robots de WhatsApp, Facebook o Discord no corren JavaScript: si la
       cabeza la pusiera React, todas las páginas compartirían la de Inicio.
     · components/MetaRuta.tsx, en el navegador: la cambia al navegar dentro del sitio.
   Al agregar una <Route> pública en App.tsx, sumarla acá. nginx.conf sirve `/acerca` desde
   acerca.html con `$uri.html`.
   Solo hechos que la página respalda: ni premios ni fechas sin fuente. Título de hasta 60
   caracteres y descripción de hasta 160, que es lo que Google muestra. */
export const ORIGEN = 'https://lqc.revolution505.com'

export type PaginaSeo = {
  ruta: string
  /* Nombre corto, para las migas de pan. */
  nombre: string
  titulo: string
  descripcion: string
  /* false: existe, pero no va en Google ni en el sitemap. */
  indexar?: boolean
  /* Solo los artículos del blog: su imagen es la de la tarjeta al compartir. */
  articulo?: { fecha: string; titulo: string }
  imagen?: ImagenSeo
}

export type ImagenSeo = { url: string; ancho: number; alto: number; alt: string }

/* La de todas las páginas menos los artículos: 1200 × 630, la proporción de las tarjetas. No usar un
   PNG transparente: WhatsApp y Facebook lo aplanan contra blanco y el logo desaparece. */
const IMAGEN: ImagenSeo = {
  url: `${ORIGEN}/assets/lqc-compartir.jpg`,
  ancho: 1200,
  alto: 630,
  alt: 'LQC, League Querétaro Championship: la liga de League of Legends de Querétaro'
}
export const imagenDe = (p: PaginaSeo) => p.imagen ?? IMAGEN
export const tipoDe = (p: PaginaSeo) => (p.articulo ? 'article' : 'website')

export const INICIO: PaginaSeo = {
  ruta: '/',
  nombre: 'Inicio',
  titulo: 'LQC | Liga de League of Legends en Querétaro',
  descripcion:
    'League Querétaro Championship: la liga de League of Legends de Querétaro. Transmisiones en vivo, clasificación, resultados y campeón del Split Otoño 2026.'
}

export const PAGINAS: PaginaSeo[] = [
  INICIO,
  {
    ruta: '/torneos',
    nombre: 'Torneos',
    titulo: 'Resultados y clasificación del Split Otoño 2026 | LQC',
    descripcion:
      'Clasificación, resultados por ronda, playoffs y campeón del Split Otoño 2026 de la League Querétaro Championship, con datos de ATAK.GG.'
  },
  {
    ruta: RUTA_COMO_JUGAR,
    nombre: 'Cómo jugar',
    titulo: 'Torneo de LoL en Querétaro: cómo jugar la LQC',
    descripcion:
      '¿Buscas un torneo de League of Legends en Querétaro? Requisitos, costo por equipo, formato y cómo entrar al siguiente split de la LQC.'
  },
  {
    ruta: '/galeria',
    nombre: 'Galería',
    titulo: 'Fotos de la liga de LoL de Querétaro | LQC',
    descripcion:
      'Fotos de los jugadores, los equipos y los eventos de la League Querétaro Championship, la liga de League of Legends de Querétaro.'
  },
  {
    ruta: '/acerca',
    nombre: 'Acerca',
    titulo: 'Qué es la LQC: historia, formato y misión de la liga',
    descripcion:
      'Conoce la League Querétaro Championship: cómo se juega, quién ganó el último split y qué busca la liga de League of Legends organizada por Revolution505.'
  },
  {
    ruta: '/contacto',
    nombre: 'Contacto',
    titulo: 'Contacto y preguntas frecuentes | LQC',
    descripcion:
      'Escríbenos por correo o Discord y resuelve tus dudas de la League Querétaro Championship: requisitos, costo de inscripción, transmisiones y formato.'
  },
  {
    ruta: '/registro',
    nombre: 'Registro',
    titulo: INSCRIPCIONES_ABIERTAS
      ? 'Inscripciones abiertas: registra a tu equipo | LQC'
      : 'Registro, reglamento y privacidad del Split Otoño 2026 | LQC',
    descripcion: INSCRIPCIONES_ABIERTAS
      ? 'Las inscripciones de la League Querétaro Championship están abiertas. Regístrate con tu equipo de League of Legends y consulta el pago y el reglamento.'
      : 'Las inscripciones del Split Otoño 2026 están cerradas. Consulta el reglamento y el aviso de privacidad de la League Querétaro Championship.'
  },
  {
    ruta: '/carta',
    nombre: 'Carta de jugador',
    titulo: 'Crea tu carta de jugador de League of Legends | LQC',
    descripcion:
      'Arma tu carta de jugador con tu nick y tu campeón de League of Legends, elige el formato y descárgala en PNG para compartirla.'
  },
  {
    ruta: '/reglamento',
    nombre: 'Reglamento',
    titulo: 'Reglamento oficial 2026 | LQC',
    descripcion:
      'Las reglas oficiales de la League Querétaro Championship: formato de competencia, requisitos de los equipos y conducta dentro y fuera del juego.'
  },
  {
    ruta: '/blog',
    nombre: 'Blog',
    titulo: 'Blog de League of Legends en español | LQC',
    descripcion:
      'Historias de campeones, momentos de los esports y guías fáciles de League of Legends, escritas por la liga de Querétaro.',
    /* Vacío no tiene nada que ofrecerle a Google. */
    indexar: ARTICULOS.some((a) => !a.borrador)
  },
  ...ARTICULOS.map(
    (a): PaginaSeo => ({
      ruta: rutaDe(a),
      nombre: a.titulo,
      titulo: a.tituloSeo,
      descripcion: a.descripcion,
      indexar: !a.borrador,
      articulo: { fecha: a.fecha, titulo: a.titulo },
      imagen: { url: urlImagen(a.imagen), ancho: 1280, alto: 720, alt: a.imagen.alt }
    })
  ),
  { ruta: '/admin', nombre: 'Administración', titulo: 'Administración | LQC', descripcion: 'Acceso de la organización.', indexar: false },
  { ruta: '/admin/login', nombre: 'Administración', titulo: 'Administración | LQC', descripcion: 'Acceso de la organización.', indexar: false }
]

export const NO_ENCONTRADA: PaginaSeo = {
  ruta: '',
  nombre: 'No encontrada',
  titulo: 'Página no encontrada | LQC',
  descripcion: 'Esta página no existe. Vuelve al inicio de la League Querétaro Championship.',
  indexar: false
}

/* Sin la barra final: `/acerca/` es la misma página que `/acerca`. */
export const paginaDe = (pathname: string): PaginaSeo => {
  const ruta = pathname.replace(/\/+$/, '') || '/'
  return PAGINAS.find((p) => p.ruta === ruta) ?? NO_ENCONTRADA
}

export const urlDe = (p: PaginaSeo) => ORIGEN + p.ruta
export const ROBOTS = (p: PaginaSeo) =>
  p.indexar === false ? 'noindex, follow' : 'index, follow, max-image-preview:large'

/* ------------------------------------------------------------------ */
/*  Solo en el build (vite.config.ts); no viaja al navegador            */
/* ------------------------------------------------------------------ */

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/* Datos estructurados. La liga y el sitio van en todas; las migas, en las páginas interiores.
   Sin `Event`: Google exige fecha y lugar, y el repo no tiene esas fechas. Sin «oficial» en la
   descripción: el pie aclara que la liga no está afiliada a Riot. */
function datosEstructurados(p: PaginaSeo) {
  const liga = { '@id': `${ORIGEN}/#liga` }
  const grafo: object[] = [
    {
      '@type': 'SportsOrganization',
      ...liga,
      name: 'League Querétaro Championship',
      alternateName: 'LQC',
      url: `${ORIGEN}/`,
      logo: `${ORIGEN}/icono-512.png`,
      image: `${ORIGEN}/assets/lqc-compartir.jpg`,
      description: 'Liga de esports de League of Legends en Querétaro, México.',
      sport: 'League of Legends',
      areaServed: { '@type': 'State', name: 'Querétaro, México' },
      email: 'contactolqc@revolution505.com',
      parentOrganization: { '@type': 'Organization', name: 'Revolution505', url: 'https://revolution505.com/' },
      sameAs: [TWITCH_URL, 'https://www.facebook.com/lolqrochampionship/', DISCORD_URL]
    },
    {
      '@type': 'WebSite',
      '@id': `${ORIGEN}/#sitio`,
      name: 'LQC',
      alternateName: 'League Querétaro Championship',
      url: `${ORIGEN}/`,
      inLanguage: 'es-MX',
      publisher: liga
    }
  ]
  if (p.ruta !== '/') {
    grafo.push({
      '@type': 'BreadcrumbList',
      itemListElement: [INICIO, ...PAGINAS.filter((x) => p.articulo && x.ruta === '/blog'), p].map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.nombre, item: urlDe(x) }))
    })
  }
  if (p.articulo) {
    grafo.push({
      '@type': 'BlogPosting',
      headline: p.articulo.titulo,
      description: p.descripcion,
      image: imagenDe(p).url,
      datePublished: p.articulo.fecha,
      inLanguage: 'es-MX',
      mainEntityOfPage: urlDe(p),
      author: { '@type': 'Organization', name: 'League Querétaro Championship', url: `${ORIGEN}/` },
      publisher: liga
    })
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': grafo }).replace(/</g, '\\u003c')
}

/* La cabeza de una página, para el hueco `<!--seo-->` de index.html. */
export function cabezaDe(p: PaginaSeo): string {
  const [t, d, u] = [esc(p.titulo), esc(p.descripcion), urlDe(p)]
  const imagen = imagenDe(p)
  const lineas = [
    `<title>${t}</title>`,
    `<meta name="description" content="${d}" />`,
    `<meta name="robots" content="${ROBOTS(p)}" />`,
    `<meta property="og:type" content="${tipoDe(p)}" />`,
    `<meta property="og:image" content="${imagen.url}" />`,
    `<meta property="og:image:type" content="image/jpeg" />`,
    `<meta property="og:image:width" content="${imagen.ancho}" />`,
    `<meta property="og:image:height" content="${imagen.alto}" />`,
    `<meta property="og:image:alt" content="${esc(imagen.alt)}" />`,
    `<meta name="twitter:image" content="${imagen.url}" />`,
    `<meta name="twitter:image:alt" content="${esc(imagen.alt)}" />`
  ]
  if (p.indexar !== false) {
    lineas.push(
      `<link rel="canonical" href="${u}" />`,
      `<meta property="og:url" content="${u}" />`,
      `<meta property="og:title" content="${t}" />`,
      `<meta property="og:description" content="${d}" />`,
      `<meta name="twitter:title" content="${t}" />`,
      `<meta name="twitter:description" content="${d}" />`,
      `<script type="application/ld+json">${datosEstructurados(p)}</script>`
    )
  }
  return lineas.join('\n    ')
}

/* Lo que se lee sin JavaScript, para el hueco `<!--sin-js-->`. Los artículos y «Cómo jugar» van con su
   texto completo (2026-12-31): Google corre JavaScript, pero varios buscadores y asistentes de IA no, y
   sin esto de un artículo solo leían el título. */
const seccion = (titulo: string, cuerpo: string) => `<h2>${esc(titulo)}</h2>${cuerpo}`
const lista = (puntos: readonly { titulo: string; texto: string }[], etiqueta = 'ul') =>
  `<${etiqueta}>${puntos.map((x) => `<li><strong>${esc(x.titulo)}</strong>: ${esc(x.texto)}</li>`).join('')}</${etiqueta}>`

const textoComoJugar = () =>
  `<p>${esc(`${ESTADO_INSCRIPCION.estado}. ${ESTADO_INSCRIPCION.texto}`)}</p>` +
  seccion('Qué necesitas', lista(REQUISITOS)) +
  seccion('Cómo se juega', lista(FASES, 'ol')) +
  seccion('Juega esta semana', `<p>${esc(`${MIENTRAS_TANTO} Modos: ${MODOS_ATAK.join(', ')}.`)} <a href="${URL_TORNEOS_ATAK}" style="color:#66a3ff">Ver torneos en ATAK.GG</a></p>`)

const textoArticulo = ({ bloques }: CuerpoArticulo) =>
  bloques
    .map((b) => {
      switch (b.tipo) {
        case 'titulo':
          return `<h2>${esc(b.texto)}</h2>`
        case 'parrafo':
          return `<p>${esc(b.texto)}</p>`
        case 'imagen':
          return `<p>${esc(b.pie)}</p>`
        case 'datos':
          return `<ul>${b.datos.map((d) => `<li>${esc(d.nombre)}: ${esc(d.valor)}</li>`).join('')}</ul>`
        case 'lista':
          return lista(b.puntos, b.numerada ? 'ol' : 'ul')
      }
    })
    .join('')

export function sinJsDe(p: PaginaSeo, cuerpo?: CuerpoArticulo): string {
  const texto = cuerpo ? textoArticulo(cuerpo) : p.ruta === RUTA_COMO_JUGAR ? textoComoJugar() : ''
  const enlaces = PAGINAS.filter((x) => x.indexar !== false && !x.articulo)
    .map((x) => `<a href="${x.ruta}" style="color:#66a3ff">${esc(x.nombre)}</a>`)
    .join(' · ')
  return `<h1 style="font-size:1.8rem;margin:0 0 1rem">${esc(p.articulo?.titulo ?? p.titulo)}</h1><p style="max-width:560px;margin:0 0 1.5rem;line-height:1.6">${esc(p.descripcion)}</p>${texto && `<div style="max-width:560px;margin:0 0 1.5rem;line-height:1.6;text-align:left">${texto}</div>`}<p style="max-width:560px;margin:0 0 1.5rem;line-height:1.6">Para ver el contenido completo, habilita JavaScript en tu navegador.</p><p style="line-height:2">${enlaces}</p>`
}

export function sitemap(): string {
  const urls = PAGINAS.filter((p) => p.indexar !== false)
    .map((p) => `  <url><loc>${urlDe(p)}</loc>${p.articulo ? `<lastmod>${p.articulo.fecha}</lastmod>` : ''}</url>`)
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}
