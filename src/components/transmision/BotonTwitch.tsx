import { ChevronRight, Twitch } from 'lucide-react'
import { INSCRIPCIONES_ABIERTAS } from '../../lib/inscripciones'
import { MARCADOR_ENLACE_PLACA, MARCADOR_LEVANTA } from '../clasesMarcador'
import '../placa.css'
import type { EstadoStream } from './EscenarioTransmision'

/* BOTÓN AL CANAL de «Transmisión en vivo» (placa sólida desde el 2026-12-30).
   · Al aire es ROJO y dice «Ver en Twitch»; si no, azul e «Ir al canal de Twitch». Ante la duda no
     se promete un en vivo.
   · Con inscripciones ABIERTAS baja a placa oscura, para no competirle a «Registrarme»; al aire, no.
   · El `aria-label` empieza por el texto visible (WCAG 2.5.3). */
export default function BotonTwitch({ estado, canal }: { estado: EstadoStream; canal: string }) {
  const enVivo = estado === 'online'

  return (
    <div
      data-boton-twitch=""
      data-tono={enVivo ? 'rojo' : 'cian'}
      className={`placa ${enVivo || !INSCRIPCIONES_ABIERTAS ? 'placa-solida' : 'placa-chica'} shrink-0 ${MARCADOR_LEVANTA}`}
    >
      <a
        href={`https://www.twitch.tv/${canal}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={
          enVivo
            ? 'Ver en Twitch el canal de LQC, en vivo ahora (abre en pestaña nueva)'
            : 'Ir al canal de Twitch de LQC (abre en pestaña nueva)'
        }
        className={`${MARCADOR_ENLACE_PLACA} min-h-[62px]! px-[14px]! text-[16px]! min-[360px]:text-[18px]!`}
      >
        <Twitch className="size-[24px] shrink-0" strokeWidth={2.5} aria-hidden="true" />
        {enVivo ? 'Ver en Twitch' : 'Ir al canal de Twitch'}
        <ChevronRight className={`size-[22px] ${enVivo ? 'hidden md:block' : ''} shrink-0`} strokeWidth={3} aria-hidden="true" />
      </a>
    </div>
  )
}
