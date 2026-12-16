import { useEffect, useEffectEvent } from 'react'

/* Sondeo que se queda QUIETO con la pestaña oculta (2026-12-16).

   Es la mecánica del sondeo de `twitch-status` en Home.tsx, sacada a un hook para los sondeos
   de los datos públicos (`useTorneoAtak`, `useBracketAtak`, `useClimaQro`):
   · la primera consulta va SIEMPRE al montar, aun con la pestaña cargada en segundo plano:
     sin ella el dato se quedaría en «cargando» hasta que alguien la mire;
   · el intervalo corre solo con `document.visibilityState === 'visible'`: al ocultarse se
     detiene, y nadie ve los datos de una pestaña de fondo;
   · al volver a la vista se consulta EN EL ACTO —lo que hay puede tener minutos— y se
     reprograma el intervalo desde ese momento;
   · la consulta en vuelo NO se aborta al ocultar: que llegue y escriba;
   · cada consulta nueva aborta a la anterior, así no se apilan ni se resuelven fuera de
     orden; y el unmount aborta la que quede, detiene el intervalo y suelta el listener.
   El sondeo de Home.tsx no usa este hook: su estado tiene una regla propia (ante la duda,
   'offline') que vive pegada a su fetch, y ya está probado tal como está.

   CONTRATO DE `consultar`: recibe la señal de SU consulta y, después de cada `await`, no
   escribe estado si `senal.aborted`. Abortada quiere decir «la reemplazó otra más nueva» o
   «se desmontó el componente»: en los dos casos no es un fallo del dato, y escribir un error
   ahí haría parpadear la pantalla hasta que responda la nueva. Tampoco puede lanzar: los
   transportes del sitio (`lib/atak.ts`, `lib/clima.ts`) ya colapsan todo fallo en `null`.
   NO hace falta que sea estable: va envuelta en `useEffectEvent`, así que el efecto no
   depende de ella. Si dependiera, una función nueva en cada render rearmaría el efecto
   —abort, consulta, setState, render— y el sondeo entraría en bucle. */
export function useSondeoVisible(consultar: (senal: AbortSignal) => Promise<void>, intervaloMs: number): void {
  const alConsultar = useEffectEvent(consultar)

  useEffect(() => {
    let enVuelo: AbortController | null = null

    const lanzar = () => {
      enVuelo?.abort()
      const propio = new AbortController()
      enVuelo = propio
      void alConsultar(propio.signal)
    }

    let intervalo: ReturnType<typeof setInterval> | null = null
    const programar = () => {
      if (intervalo === null) intervalo = setInterval(lanzar, intervaloMs)
    }
    const detener = () => {
      if (intervalo !== null) {
        clearInterval(intervalo)
        intervalo = null
      }
    }
    const alCambiarVisibilidad = () => {
      if (document.visibilityState === 'visible') {
        lanzar()
        programar()
      } else {
        detener()
      }
    }

    lanzar()
    if (document.visibilityState === 'visible') programar()
    document.addEventListener('visibilitychange', alCambiarVisibilidad)
    return () => {
      enVuelo?.abort()
      detener()
      document.removeEventListener('visibilitychange', alCambiarVisibilidad)
    }
  }, [intervaloMs])
}
