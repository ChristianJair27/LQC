import { useCallback, useState } from 'react'
import { obtenerTorneo, SLUG_TORNEO } from '../lib/atak'
import type { TorneoAtak } from '../lib/atak'
import { useSondeoVisible } from './useSondeoVisible'

/* Sondeo del torneo en curso contra la API pública de ATAK.GG.

   VIVE EN SU PROPIO ARCHIVO, y no junto a `Clasificacion.tsx`, por una razón de
   herramienta y no de gusto: `react-refresh/only-export-components` —que el eslint
   del repo trata como ERROR— prohíbe que un archivo exporte a la vez un componente y
   algo que no lo es. Con el hook y el componente juntos, Fast Refresh deja de
   funcionar en toda la página durante el desarrollo. Es la primera carpeta `hooks/`
   del proyecto; si aparece un segundo hook, va acá al lado.

   Tampoco va en `src/lib/`: esa carpeta es de módulos SIN React —transporte,
   constantes, catálogos— y meter un hook adentro borra esa frontera. */

/* 30 s. Del lado del servidor hay 15 s de caché, así que sondear más seguido no
   traería nada nuevo, solo más peticiones. */
const REFRESCO_MS = 30_000

/* El fetch vive en un hook y no dentro de <Clasificacion> porque en Torneos hay DOS
   consumidores del mismo torneo: la tabla y el conteo de equipos del bloque
   destacado. Con el fetch adentro del componente, esa página pediría lo mismo dos
   veces cada 30 s. Así la página lo pide una vez y reparte por props.

   El reloj —intervalo, pausa con la pestaña oculta, consulta al volver, abort de la
   consulta reemplazada y cleanup— es `useSondeoVisible`, la misma mecánica que el estado
   del stream en Home.tsx. Acá queda solo qué se hace con cada respuesta, con una
   diferencia respecto de Home que importa y está explicada abajo: el fallo NO escribe
   estado. */
export function useTorneoAtak(): { torneo: TorneoAtak | null; cargando: boolean } {
  const [torneo, setTorneo] = useState<TorneoAtak | null>(null)
  const [cargando, setCargando] = useState(true)

  const consultar = useCallback(async (senal: AbortSignal) => {
    /* `obtenerTorneo` nunca lanza: devuelve null ante cualquier fallo. */
    const datos = await obtenerTorneo(SLUG_TORNEO, senal)
    /* Abortada = la reemplazó otra consulta más nueva, o alguien se fue de la página
       (el unmount aborta la que quede, ver `useSondeoVisible`). No escribe nada. */
    if (senal.aborted) return

    /* UN SONDEO FALLIDO NO BORRA LO QUE YA ESTÁ EN PANTALLA. Es la diferencia con
       Galeria.tsx, que carga una sola vez y puede permitirse un enum con estado
       'error': acá, en día de partida, un 502 de tres segundos haría parpadear la
       clasificación a vacío y volver. `torneo` se queda en null solo si NUNCA llegó
       nada, y ese es el caso en que la sección no se pinta. */
    if (datos !== null) setTorneo(datos)

    /* Fuera del `if`: un primer intento fallido también termina la carga. Si no, el
       esqueleto giraría para siempre en vez de desaparecer en silencio. */
    setCargando(false)
  }, [])

  useSondeoVisible(consultar, REFRESCO_MS)

  return { torneo, cargando }
}
