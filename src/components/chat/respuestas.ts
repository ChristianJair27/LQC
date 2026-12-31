import {
  CalendarClock,
  CircleDollarSign,
  ClipboardPen,
  Gavel,
  IdCard,
  MapPin,
  Swords,
  Timer,
  Trophy,
  Tv,
  Users
} from 'lucide-react'
import type { ComponentType } from 'react'
import type { Clave } from '../Marcador'
import type { Tono } from '../tonos'
import { INSCRIPCIONES_ABIERTAS } from '../../lib/inscripciones'
import { HORARIO_TRANSMISIONES, NOMBRE_DIA, SPLIT_TERMINADO, textoHora12 } from '../../lib/horarioTransmisiones'
import { DISCORD_URL, TWITCH_TEXTO, TWITCH_URL } from '../../lib/enlaces'
import { RUTA_COMO_JUGAR } from '../../lib/comoJugar'

/* LAS RESPUESTAS DEL CHAT DE LA COPA (2026-12-29). Son FIJAS a pedido del dueño: sin IA, sin
   servidor y sin llaves. Todo sale del sitio (Contacto, Torneos) o del reglamento 2026; lo que el
   reglamento deja «por definir», como la premiación, no se contesta acá.
   ⚠ Los textos son versiones cortas de lo que dicen Contacto y el PDF: si cambia el costo, los
   requisitos o el reglamento, cambiar también este archivo. Inscripciones y horario no hace falta:
   salen de INSCRIPCIONES_ABIERTAS y de horarioTransmisiones.ts. */

export type Enlace = { texto: string } & ({ ruta: string } | { href: string })

export type Pregunta = {
  id: string
  icono: ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' }>
  tono: Tono
  pregunta: string
  respuesta: string
  claves: readonly Clave[]
  enlaces: readonly Enlace[]
}

/* Evento de `window` que abre el chat desde cualquier página (lo usa Contacto). */
export const ABRIR_CHAT = 'lqc:abrir-chat'

export const CORREO = 'contactolqc@revolution505.com'

const DIAS = [...new Set(HORARIO_TRANSMISIONES.map((t) => NOMBRE_DIA[t.dia]))].join(' o ')
const HORA = HORARIO_TRANSMISIONES.length > 0 ? textoHora12(HORARIO_TRANSMISIONES[0].inicio) : ''

const REGLAMENTO: Enlace = { texto: 'Ver reglamento', ruta: '/reglamento' }
const DISCORD: Enlace = { texto: 'Ir al Discord', href: DISCORD_URL }

export const PREGUNTAS: readonly Pregunta[] = [
  {
    id: 'inscripcion',
    icono: ClipboardPen,
    tono: INSCRIPCIONES_ABIERTAS ? 'verde' : 'rojo',
    pregunta: '¿Cómo me inscribo?',
    ...(INSCRIPCIONES_ABIERTAS
      ? {
          respuesta:
            'Las inscripciones están abiertas. Cada jugador se registra por su cuenta: busca tu equipo en la lista o escribe el nombre si eres el primero.',
          claves: [['abiertas', 'verde'], ['por su cuenta', 'verde']] as const,
          enlaces: [{ texto: 'Ir a Registro', ruta: '/registro' }]
        }
      : {
          respuesta:
            'Ahora mismo las inscripciones están cerradas. Si tu equipo ya se registró, su lugar sigue en pie. El siguiente split se anuncia en Discord.',
          claves: [['cerradas', 'rojo'], ['su lugar sigue en pie', 'verde']] as const,
          enlaces: [DISCORD]
        })
  },
  {
    id: 'costo',
    icono: CircleDollarSign,
    tono: 'ambar',
    pregunta: '¿Cuánto cuesta?',
    /* Los datos de la cuenta solo están en Registro con la convocatoria abierta. */
    ...(INSCRIPCIONES_ABIERTAS
      ? {
          respuesta: '$500 MXN por equipo, no por jugador. Es un solo pago y lo hace el capitán por transferencia.',
          claves: ['$500 MXN por equipo', 'el capitán'],
          enlaces: [{ texto: 'Ver datos de pago', ruta: '/registro' }]
        }
      : {
          respuesta:
            '$500 MXN por equipo, no por jugador. Es un solo pago y lo hace el capitán por transferencia. Las inscripciones están cerradas: los datos para pagar se publican cuando se reabran.',
          claves: ['$500 MXN por equipo', 'el capitán', ['cerradas', 'rojo']] as const,
          enlaces: [DISCORD]
        })
  },
  {
    id: 'requisitos',
    icono: Users,
    tono: 'azul',
    pregunta: '¿Qué necesito para jugar?',
    respuesta:
      'Tener 16 años cumplidos y un equipo de 5 a 7 jugadores: 5 titulares y hasta 2 suplentes. Todos con cuenta de la región LAN.',
    claves: ['16 años cumplidos', '5 a 7 jugadores', 'región LAN'],
    enlaces: [{ texto: 'Cómo jugar', ruta: RUTA_COMO_JUGAR }, REGLAMENTO]
  },
  {
    id: 'foraneos',
    icono: MapPin,
    tono: 'azul',
    pregunta: '¿Puedo jugar si no soy de Querétaro?',
    respuesta:
      'Sí, como foráneo: cada equipo puede llevar hasta 2 foráneos que residan en México. Quien vivió en Querétaro al menos 6 meses en los últimos 3 a 5 años cuenta como local.',
    claves: ['hasta 2 foráneos', 'cuenta como local'],
    enlaces: [REGLAMENTO]
  },
  {
    id: 'formato',
    icono: Swords,
    tono: 'cian',
    pregunta: '¿Cómo se juega el torneo?',
    respuesta:
      'Primero pareo suizo, con series al mejor de 3 y fearless draft. Luego vienen los Play Offs y la gran final. Todo es online; la final puede ser presencial según la edición.',
    claves: ['pareo suizo', 'mejor de 3', 'Play Offs', ['gran final', 'ambar']],
    enlaces: [{ texto: 'Ver Torneos', ruta: '/torneos' }]
  },
  ...(HORARIO_TRANSMISIONES.length > 0
    ? [
        {
          id: 'horario',
          icono: CalendarClock,
          tono: 'cian',
          pregunta: '¿Qué días se juega?',
          respuesta: SPLIT_TERMINADO
            ? `El ${SPLIT_TERMINADO} ya terminó. Se jugó ${DIAS}, desde las ${HORA}. Las fechas del siguiente se anuncian en Discord.`
            : `Se juega ${DIAS}, desde las ${HORA}, hora de Querétaro.`,
          claves: [DIAS, HORA],
          enlaces: [DISCORD]
        } satisfies Pregunta
      ]
    : []),
  {
    id: 'transmision',
    icono: Tv,
    tono: 'cian',
    pregunta: '¿Dónde veo los partidos?',
    respuesta: `En vivo por Twitch, en ${TWITCH_TEXTO}.`,
    claves: [TWITCH_TEXTO],
    enlaces: [{ texto: 'Abrir Twitch', href: TWITCH_URL }]
  },
  {
    /* Un hecho cerrado, con el split en el texto: no caduca. Al cerrar otro split, actualizarlo. */
    id: 'campeon',
    icono: Trophy,
    tono: 'ambar',
    pregunta: '¿Quién es el campeón?',
    respuesta: '2 DOPE ganó el Split Otoño 2026: venció 3-1 a Nephyx Esports en la gran final.',
    claves: ['2 DOPE', '3-1'],
    enlaces: [{ texto: 'Ver resultados', ruta: '/torneos' }]
  },
  {
    id: 'retraso',
    icono: Timer,
    tono: 'rojo',
    pregunta: '¿Qué pasa si llegamos tarde?',
    respuesta:
      'Hay 15 minutos de tolerancia. Después pierden un bloqueo por cada 5 minutos extra, y pasando los 30 minutos pierden el mapa.',
    claves: [['15 minutos de tolerancia', 'verde'], 'pierden un bloqueo', 'pierden el mapa'],
    enlaces: [REGLAMENTO]
  },
  {
    id: 'sanciones',
    icono: Gavel,
    tono: 'rojo',
    pregunta: '¿Cómo son las sanciones?',
    respuesta:
      'Se suman por la misma falta: con 2 advertencias pierdes la partida, con 3 la serie y con 4 quedas fuera del split. Una falta grave puede ser expulsión directa.',
    claves: ['2 advertencias', 'fuera del split', 'expulsión directa'],
    enlaces: [REGLAMENTO]
  },
  {
    id: 'carta',
    icono: IdCard,
    tono: 'cian',
    pregunta: '¿Cómo hago mi carta de jugador?',
    respuesta: 'Escribe tu nick, elige tu campeón y descárgala como imagen. No necesitas cuenta.',
    claves: ['tu nick', 'tu campeón', 'descárgala'],
    enlaces: [{ texto: 'Crear mi carta', ruta: '/carta' }]
  }
]
