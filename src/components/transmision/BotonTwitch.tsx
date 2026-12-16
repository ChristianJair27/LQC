import { ChevronRight, Twitch } from 'lucide-react'
import { CLASE_CTA_PRIMARIO, CLASE_CTA_SECUNDARIO } from '../clasesCta'
import { INSCRIPCIONES_ABIERTAS } from '../../lib/inscripciones'
import type { EstadoStream } from './VisorTransmision'

/* BOTÓN «IR AL CANAL» de «Transmisión en Vivo» (desde el 2026-12-15 en su archivo).

   JERARQUÍA según la convocatoria, la misma bandera que gobierna los otros CTA de Home:
   · ABIERTA: secundario. La acción principal de la portada es «Registrarme» y este botón no
     puede competirle (era primario y la acción más destacada del sitio mandaba a Twitch).
   · CERRADA: primario, a pedido del dueño. Ojo: con la convocatoria cerrada «Crear mi carta»
     también es primario (más abajo en Home), así que la portada tiene DOS primarios, cada uno
     en su sección.

   TEXTO según el estado del canal: «Ver en vivo ahora» con un puntito que late (solo opacidad)
   cuando `twitch-status` dijo `online`; «Ir al canal de Twitch» en 'offline' y 'cargando'
   —ante la duda no se promete un en vivo—. El `aria-label` es el de siempre en los dos casos.

   BARRIDO de luz en hover y foco (`.boton-barrido`, index.css): una franja que cruza con
   `transform`, solo en aparatos con hover. Más grande que antes: `min-h-16` y `text-lg`, que
   no chocan con el `py-4` ni con nada de la clase compartida. */
export default function BotonTwitch({ estado, canal }: { estado: EstadoStream; canal: string }) {
  const enVivo = estado === 'online'
  const clase = INSCRIPCIONES_ABIERTAS ? CLASE_CTA_SECUNDARIO : CLASE_CTA_PRIMARIO

  return (
    <a
      href={`https://www.twitch.tv/${canal}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Ir al canal de Twitch de LQC (abre en pestaña nueva)"
      className={`${clase} boton-barrido min-h-16 w-full text-lg`}
    >
      <span className="boton-barrido-luz" aria-hidden="true" />
      {enVivo ? (
        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-white animate-pulse-slow" aria-hidden="true" />
      ) : (
        <Twitch className="h-5 w-5 shrink-0" aria-hidden="true" />
      )}
      {enVivo ? 'Ver en vivo ahora' : 'Ir al canal de Twitch'}
      <ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" />
    </a>
  )
}
