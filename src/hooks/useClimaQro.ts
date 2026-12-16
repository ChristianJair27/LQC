import { useCallback, useState } from 'react'
import { obtenerTemperatura } from '../lib/clima'
import { useSondeoVisible } from './useSondeoVisible'

/* Sondeo de la temperatura de Querétaro contra Open-Meteo.

   Mismo molde que `useTorneoAtak` —el reloj de `useSondeoVisible` (quieto con la pestaña
   oculta, consulta al volver, abort de la consulta reemplazada, cleanup completo), y un
   sondeo fallido que NO borra lo que ya está en pantalla—. El porqué de cada una está
   explicado allá y no se repite acá. Con la pestaña oculta no se consulta: al volver se
   pregunta en el acto, así que tras un rato en otra pestaña el dato no espera hasta 15 min.

   `cargando` existe solo para la PRIMERA carga: es lo que deja a la tira reservar el hueco
   de la temperatura mientras llega, en vez de re-centrar la línea cuando aparece. Después
   del primer intento queda en `false` para siempre — los sondeos siguientes reemplazan un
   valor por otro y no vuelven a mostrar el hueco. */

/* 15 minutos, y el número no es arbitrario: la propia respuesta de Open-Meteo trae
   `interval: 900`, o sea que el dato del lado del servidor se recalcula cada 900 s.
   Sondear más seguido no traería nada nuevo, solo más peticiones. Con una excepción
   aceptada: cada vuelta a la pestaña consulta en el acto (`useSondeoVisible`), aunque la
   última consulta tenga un minuto. Es lo que pidió el dueño y lo que hace el sondeo de
   Home; quien cambia de pestaña cada minuto pide la temperatura cada minuto. */
const REFRESCO_MS = 15 * 60 * 1000

export function useClimaQro(): { temperatura: number | null; cargando: boolean } {
  const [temperatura, setTemperatura] = useState<number | null>(null)
  const [cargando, setCargando] = useState(true)

  const consultar = useCallback(async (senal: AbortSignal) => {
    /* `obtenerTemperatura` nunca lanza: devuelve null ante cualquier fallo. */
    const grados = await obtenerTemperatura(senal)
    /* Abortada = reemplazada por otra más nueva o desmontada: no escribe nada. */
    if (senal.aborted) return

    /* Un sondeo fallido no borra el valor que ya está a la vista. Con un refresco de 15
       minutos esto importa más que en los sondeos de ATAK: un fallo pasajero dejaría el
       segmento vacío por un cuarto de hora. */
    if (grados !== null) setTemperatura(grados)

    /* Fuera del `if`: un primer intento fallido también termina la carga, o el hueco
       quedaría reservado para siempre en vez de cerrarse. */
    setCargando(false)
  }, [])

  useSondeoVisible(consultar, REFRESCO_MS)

  return { temperatura, cargando }
}
