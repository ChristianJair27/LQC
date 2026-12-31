import { DISCORD_URL } from './enlaces'
import { INSCRIPCIONES_ABIERTAS } from './inscripciones'
import type { Tono } from '../components/tonos'

/* LOS TEXTOS DE /torneo-lol-queretaro (2026-12-31): la página para quien busca en Google un torneo de
   LoL en Querétaro y todavía no conoce la liga. Aparte de la página porque también los lee el build
   (lib/seo.ts), que los deja escritos en el HTML para los buscadores que no corren JavaScript: nada de
   JSX ni de imports del navegador.
   ⚠ Costo, edad, plantilla y residencia son versiones cortas de Contacto y del reglamento 2026: si
   cambian ahí, cambiar también acá y en components/chat/respuestas.ts. La premiación no se menciona:
   el reglamento la deja «por definir». */
export const RUTA_COMO_JUGAR = '/torneo-lol-queretaro'

/* Torneos semanales gratis de ATAK.GG, la plataforma de Revolution505. Los organiza ATAK, no la LQC. */
export const URL_TORNEOS_ATAK = 'https://atakgg.revolution505.com/tournaments'

export const ESTADO_INSCRIPCION: { estado: string; texto: string; accion: string; href: string } =
  INSCRIPCIONES_ABIERTAS
    ? {
        estado: 'Inscripciones abiertas',
        texto: 'Cada jugador se registra con su equipo desde el sitio.',
        accion: 'Registrarme',
        href: '/registro'
      }
    : {
        estado: 'Inscripciones cerradas',
        texto: 'El siguiente split se anuncia en Discord.',
        accion: 'Entrar al Discord',
        href: DISCORD_URL
      }

/* `claves`: los tramos que van en color, escritos tal cual aparecen en el texto. */
type Dato = { tono: Tono; titulo: string; texto: string; claves: readonly string[] }

/* `cifra` y `nombre` son el `titulo` partido para pintarlo en grande. */
export const REQUISITOS: readonly (Dato & { cifra: string; nombre: string })[] = [
  {
    tono: 'azul',
    titulo: '5 a 7 jugadores',
    cifra: '5 a 7',
    nombre: 'jugadores',
    texto: 'Cinco titulares y hasta dos suplentes, todos con cuenta de la región LAN.',
    claves: ['Cinco titulares', 'dos suplentes', 'región LAN']
  },
  {
    tono: 'cian',
    titulo: '16 años cumplidos',
    cifra: '16',
    nombre: 'años cumplidos',
    texto: 'Es la edad mínima para jugar la liga.',
    claves: ['edad mínima']
  },
  {
    tono: 'verde',
    titulo: 'Equipo de Querétaro',
    cifra: 'QRO',
    nombre: 'equipo del estado',
    texto: 'Con residentes de Querétaro. Se permiten hasta dos foráneos que vivan en México.',
    claves: ['residentes de Querétaro', 'dos foráneos']
  },
  {
    tono: 'ambar',
    titulo: '$500 MXN por equipo',
    cifra: '$500',
    nombre: 'MXN por equipo',
    texto: 'No es por jugador. Lo paga el capitán en una sola transferencia.',
    claves: ['No es por jugador', 'el capitán']
  }
]

export const FASES: readonly Dato[] = [
  {
    tono: 'cian',
    titulo: 'Pareo suizo',
    texto: 'Series al mejor de 3 contra equipos con un récord parecido al tuyo. Una derrota no te elimina.',
    claves: ['mejor de 3', 'Una derrota no te elimina']
  },
  { tono: 'azul', titulo: 'Playoffs', texto: 'Los mejores del suizo pasan a eliminación directa.', claves: ['eliminación directa'] },
  {
    tono: 'ambar',
    titulo: 'Gran final',
    texto: 'En línea o presencial, según la edición. Se transmite en vivo por Twitch.',
    claves: ['En línea o presencial', 'en vivo por Twitch']
  }
]

export const MODOS_ATAK = ['5v5', '2v2', '1v1', 'Arena'] as const
export const MIENTRAS_TANTO =
  'ATAK.GG, la plataforma con la que se lleva la liga, abre torneos en línea cada semana. La inscripción es gratis.'
