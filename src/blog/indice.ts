import type { Categoria, FichaArticulo, ImagenArticulo } from './tipos'
import type { Tono } from '../components/tonos'

/* EL BLOG (2026-12-30). El más nuevo va primero. Para agregar un artículo:
     1. su ficha acá, con `borrador: true`;
     2. su cuerpo en ./articulos/<slug>.ts, con las fuentes de cada dato;
     3. leerlo en desarrollo (`npm run dev`), donde los borradores sí se ven;
     4. para publicarlo, quitar `borrador`, poner la fecha del día, y build y deploy.
   Un borrador no sale en el sitio ni en Google, pero su texto sí viaja en los archivos del build: no
   escribir acá nada secreto.
   La ruta, el sitemap, la cabeza de Google y la tarjeta al compartir salen solos de la ficha.
   Este archivo lo lee también vite.config.ts en Node: nada de JSX ni de imports del navegador. */
export const INDICE: readonly FichaArticulo[] = [
  {
    slug: 'yasuo-y-yone-la-historia-de-los-hermanos',
    titulo: 'Yasuo y Yone: el hermano que volvió de la muerte',
    tituloSeo: 'La historia de Yasuo y Yone, hermanos de Jonia | LQC',
    descripcion:
      'Yasuo mató a su hermano y siete años después Yone volvió con la máscara de un demonio. Te contamos qué los separó y cómo se nota en sus habilidades.',
    categoria: 'Campeones',
    fecha: '2026-12-31',
    imagen: { campeon: 'Yone', alt: 'Yone, el Imborrable, con su máscara y sus dos espadas' }
  },
  {
    slug: 'vi-y-jinx-la-historia-de-las-hermanas',
    titulo: 'Vi y Jinx: las hermanas que quedaron en lados opuestos',
    tituloSeo: 'La historia de Vi y Jinx, las hermanas de Zaun | LQC',
    descripcion:
      'Una pelea con guanteletes, la otra con un lanzacohetes. Te contamos de dónde salen Vi y Jinx, qué las separó y qué pistas dejó Riot antes de Arcane.',
    categoria: 'Campeones',
    fecha: '2026-12-30',
    imagen: { campeon: 'Jinx', alt: 'Jinx, la Bala Perdida, en su ilustración oficial de League of Legends' }
  },
  {
    slug: 'el-primer-mundial-de-league-of-legends',
    titulo: 'El primer Mundial de LoL cabía en una feria de Suecia',
    tituloSeo: 'Así fue el primer Mundial de League of Legends | LQC',
    descripcion:
      'Ocho equipos, tres días y cada quien con su computadora. Así se jugó en 2011 el primer Mundial de League of Legends, y así lo ganó Fnatic.',
    categoria: 'Esports',
    fecha: '2026-12-30',
    imagen: { campeon: 'Ashe', alt: 'Ashe, una de las campeonas más antiguas del juego, en su ilustración oficial' }
  },
  {
    slug: 'que-es-el-pareo-suizo',
    titulo: 'Qué es el pareo suizo y por qué perder no te elimina',
    tituloSeo: 'Pareo suizo en LoL: qué es y cómo funciona | LQC',
    descripcion:
      'El formato del Mundial de LoL y de la LQC, explicado fácil: contra quién te toca, por qué una derrota no te saca y cómo 2 DOPE perdió tres series y fue campeón.',
    categoria: 'Comunidad',
    fecha: '2026-12-30',
    imagen: { campeon: 'TwistedFate', alt: 'Twisted Fate, el Maestro de las Cartas, en su ilustración oficial' }
  }
]

/* En Node (vite.config.ts) `import.meta.env` no existe: ahí los borradores quedan fuera. */
const EN_DESARROLLO = (import.meta as { env?: { DEV?: boolean } }).env?.DEV === true
export const ARTICULOS = INDICE.filter((a) => !a.borrador || EN_DESARROLLO)

export const rutaDe = (a: FichaArticulo) => `/blog/${a.slug}`

/* Arte oficial con el campeón al centro, siempre a 1280 × 720. Es el mismo CDN que usa /carta
   (lib/datadragon.ts). */
export const urlImagen = ({ campeon }: ImagenArticulo) =>
  `https://ddragon.leagueoflegends.com/cdn/img/champion/centered/${campeon}_0.jpg`

export const TONO_CATEGORIA: Record<Categoria, Tono> = {
  Campeones: 'cian',
  Esports: 'azul',
  Comunidad: 'verde'
}

/* UTC: con la zona del visitante, «2026-12-30» se mostraría como 29 en México. */
export const fechaLarga = (fecha: string) =>
  new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${fecha}T00:00:00Z`)
  )
