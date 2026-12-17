import { useCallback, useEffect, useRef, useState } from 'react'
import { useSondeoVisible } from './useSondeoVisible'

/* EL MOTOR DEL BOTÓN DE FELICITACIONES (2026-12-17). Lo usa `BotonFelicitar`; el transporte
   es `src/lib/aplausos.ts`, que se carga DIFERIDO (ver allá por qué).

   EL BOTÓN SE PUEDE SPAMEAR, y por eso nada de esto hace un `setState` por clic:
   · `aplaudir()` solo toca contadores en un ref y pide UN repintado con
     `requestAnimationFrame`. Diez clics en el mismo frame son un solo render, y el render es
     el del botón: quien lo usa (`BloqueCampeon`, `LineaCampeon`) no se entera.
   · Tope blando de `MAX_POR_SEGUNDO` clics en una ventana corrida de 1 s; el exceso se ignora
     (`aplaudir` devuelve `false` y el botón no muestra nada).
   · LOTES: los clics se acumulan en `pendientes` y salen como UNA llamada a
     `sumar_aplausos(clave, n)` cada `CADA_MS`, con `n ≤ MAX_POR_LOTE`. Si quedan más de un
     lote, el siguiente sale apenas vuelve el anterior: nunca dos en paralelo. `pendientes`
     tiene tope (`MAX_PENDIENTES`); pasado el tope, el clic se ignora como el del exceso.
   · FALLOS (error, red caída, tiempo agotado, `null`): lo enviado vuelve a `pendientes` y se
     reintenta a los 5, 10 y después cada 30 s, solo con la pestaña visible. Sin cartel de
     error: el número sigue subiendo con cada clic igual. Es entrega «al menos una vez»: si un
     envío se cortó a los 8 s pero el servidor ya había sumado, el reintento suma de nuevo.
     Aceptado: son felicitaciones, no dinero.
   · Al OCULTARSE la pestaña, un último intento en el acto (lo pendiente; lo que haya en vuelo
     ya salió). Al desmontar, lo mismo. Al cerrar la pestaña se pierden a lo sumo los clics de
     los últimos `CADA_MS`: aceptado en el pedido.

   EL NÚMERO NUNCA BAJA. `mostrado` es el número en pantalla en el modo global:
   · cada clic aceptado lo sube en 1 en el acto;
   · cada total que llega del servidor (lectura o respuesta de la RPC) sube la `base` —con
     `max`, porque el total del servidor solo crece y una lectura vieja puede volver tarde— y
     `mostrado` pasa a `max(mostrado, base + pendientes + enVuelo)`.
   Si el servidor topó (el tope global de 20 000 por minuto) devuelve menos de lo que se le
   mandó: la base queda por debajo y `mostrado` no se mueve hasta que el total real lo
   alcance. Se eligió «cada clic suma 1» antes que la fórmula pelada
   `max(mostrado, base + pendientes + enVuelo)`: con la pelada, después de un tope los clics
   dejarían de mover el número, y el botón parecería roto.

   MODOS:
   · 'cargando': todavía no volvió la primera lectura. Si se aprieta, se ven los clics propios.
   · 'global': hay un total del servidor. Es el modo normal.
   · 'local': la lectura falló o la clave no tiene fila. El botón sigue andando y muestra
     solo los clics de esta visita («tus felicitaciones: N»). Los envíos se siguen intentando
     con la espera creciente, y el día que una lectura o una respuesta traiga un total, pasa
     a 'global' solo.

   LECTURA: una al montar y una cada `REFRESCO_MS` con la pestaña visible, con el mismo
   `useSondeoVisible` de los otros sondeos (regla del sitio: intervalos ≥ 60 s). Sin Realtime
   ni websockets: el número de los demás se pone al día por minuto y con cada respuesta. */

const MAX_POR_SEGUNDO = 15
const CADA_MS = 2_000
const MAX_POR_LOTE = 100
const MAX_PENDIENTES = 500
const ESPERAS_MS = [5_000, 10_000, 30_000]
const REFRESCO_MS = 60_000

type Transporte = typeof import('../lib/aplausos')

/* Una sola carga del módulo para toda la página. Si el `import()` falla (red caída al pedir
   el chunk), se olvida la promesa para que el siguiente intento lo vuelva a pedir. */
let carga: Promise<Transporte> | null = null
function cargarTransporte(): Promise<Transporte> {
  if (!carga) {
    carga = import('../lib/aplausos').catch((e: unknown) => {
      carga = null
      throw e
    })
  }
  return carga
}

export type ModoAplausos = 'cargando' | 'global' | 'local'

export type EstadoAplausos = {
  modo: ModoAplausos
  /* El número del modo global (`mostrado`). */
  total: number
  /* Los clics aceptados en esta visita: es el número de los modos 'cargando' y 'local'. */
  propios: number
}

type Motor = {
  modo: ModoAplausos
  base: number | null
  mostrado: number
  propios: number
  pendientes: number
  enVuelo: number
  fallos: number
  /* Los instantes (performance.now) de los últimos clics aceptados, para el tope por segundo. */
  marcas: number[]
  reloj: ReturnType<typeof setTimeout> | null
  cuadro: number | null
  vivo: boolean
}

export function useAplausos(clave: string): { estado: EstadoAplausos; aplaudir: () => boolean } {
  const [estado, setEstado] = useState<EstadoAplausos>({ modo: 'cargando', total: 0, propios: 0 })
  const motor = useRef<Motor>({
    modo: 'cargando',
    base: null,
    mostrado: 0,
    propios: 0,
    pendientes: 0,
    enVuelo: 0,
    fallos: 0,
    marcas: [],
    reloj: null,
    cuadro: null,
    vivo: true
  })

  /* A lo sumo un render por frame. Con la pestaña oculta el frame no llega: se pinta al volver. */
  const pintar = useCallback(() => {
    const m = motor.current
    if (m.cuadro !== null || !m.vivo) return
    m.cuadro = requestAnimationFrame(() => {
      m.cuadro = null
      if (m.vivo) setEstado({ modo: m.modo, total: m.mostrado, propios: m.propios })
    })
  }, [])

  /* Llegó un total del servidor: sube la base, pasa a global y empuja `mostrado`.
     `contarEnVuelo` es `false` cuando el total viene de una LECTURA hecha con un lote en vuelo:
     la lectura puede llegar a la base después de que la RPC hizo commit y volver antes que su
     respuesta, y entonces ese total YA incluye el lote. Sumarlo otra vez inflaba el número
     hasta en `n`, y como no baja, la respuesta de la RPC ya no lo corregía (lo encontró el
     revisor y se reprodujo en Chrome). Sin contarlo, si la lectura es la vieja, el número se
     queda donde estaba hasta que vuelve la RPC: no baja y no se nota. */
  const recibirTotal = useCallback(
    (total: number, contarEnVuelo = true) => {
      const m = motor.current
      m.base = Math.max(m.base ?? 0, total)
      m.modo = 'global'
      const enVuelo = contarEnVuelo ? m.enVuelo : 0
      m.mostrado = Math.min(Number.MAX_SAFE_INTEGER, Math.max(m.mostrado, m.base + m.pendientes + enVuelo))
      pintar()
    },
    [pintar]
  )

  /* El envío y su reloj se llaman entre sí; van en un ref para no armar dependencias circulares
     entre callbacks. `clave` se lee al enviar.
     Con la pestaña OCULTA no se programa nada: el último intento ya salió al ocultarse, y una
     espera de 30 s corriendo en segundo plano sería un reintento por visitante cada medio
     minuto mientras la pestaña viva (con una clave sin fila, para siempre). Al volver a la
     vista se reprograma (ver el efecto de visibilidad). */
  const enviarRef = useRef<() => Promise<void>>(async () => {})
  const programar = useCallback((ms: number) => {
    const m = motor.current
    if (m.reloj !== null || m.enVuelo > 0 || !m.vivo || document.visibilityState === 'hidden') return
    m.reloj = setTimeout(() => {
      m.reloj = null
      void enviarRef.current()
    }, ms)
  }, [])

  useEffect(() => {
    enviarRef.current = async () => {
      const m = motor.current
      if (m.enVuelo > 0 || m.pendientes === 0) return
      const n = Math.min(MAX_POR_LOTE, m.pendientes)
      m.pendientes -= n
      m.enVuelo = n
      let total: number | null = null
      try {
        total = await (await cargarTransporte()).sumarAplausos(clave, n)
      } catch {
        total = null
      }
      m.enVuelo = 0
      /* Desmontado (se cambió de ruta con un lote en vuelo): ya no se pinta nada, pero si este
         lote salió bien y quedan pendientes, se mandan encadenados —el último intento del
         desmontaje no pudo, porque había uno en vuelo—. Acotado: son a lo sumo
         `MAX_PENDIENTES / MAX_POR_LOTE` llamadas. Si falló, se pierde. */
      if (!m.vivo) {
        if (total !== null && m.pendientes > 0) void enviarRef.current()
        return
      }
      if (total === null) {
        m.pendientes = Math.min(MAX_PENDIENTES, m.pendientes + n)
        m.fallos += 1
        programar(ESPERAS_MS[Math.min(m.fallos, ESPERAS_MS.length) - 1])
        return
      }
      m.fallos = 0
      recibirTotal(total)
      if (m.pendientes >= MAX_POR_LOTE) void enviarRef.current()
      else if (m.pendientes > 0) programar(CADA_MS)
    }
  }, [clave, programar, recibirTotal])

  /* Pestaña oculta y desmontaje: el último intento. Corta el reloj (el de 2 s o el de una
     espera) y manda lo pendiente ya. */
  useEffect(() => {
    const m = motor.current
    m.vivo = true
    const ultimoIntento = () => {
      if (m.reloj !== null) {
        clearTimeout(m.reloj)
        m.reloj = null
      }
      void enviarRef.current()
    }
    const alCambiarVisibilidad = () => {
      if (document.visibilityState === 'hidden') ultimoIntento()
      else if (m.pendientes > 0) programar(m.fallos > 0 ? ESPERAS_MS[Math.min(m.fallos, ESPERAS_MS.length) - 1] : CADA_MS)
    }
    document.addEventListener('visibilitychange', alCambiarVisibilidad)
    return () => {
      document.removeEventListener('visibilitychange', alCambiarVisibilidad)
      ultimoIntento()
      m.vivo = false
      if (m.cuadro !== null) {
        cancelAnimationFrame(m.cuadro)
        m.cuadro = null
      }
    }
  }, [programar])

  /* Lectura al montar y cada minuto con la pestaña visible. Un fallo no baja de 'global' a
     'local': si ya hubo un total, se conserva. */
  useSondeoVisible(async (senal) => {
    let total: number | null = null
    try {
      total = await (await cargarTransporte()).obtenerTotalAplausos(clave, senal)
    } catch {
      total = null
    }
    if (senal.aborted) return
    const m = motor.current
    if (total !== null) recibirTotal(total, m.enVuelo === 0)
    else if (m.modo === 'cargando') {
      m.modo = 'local'
      pintar()
    }
  }, REFRESCO_MS)

  const aplaudir = useCallback((): boolean => {
    const m = motor.current
    const ahora = performance.now()
    while (m.marcas.length > 0 && ahora - m.marcas[0] >= 1_000) m.marcas.shift()
    if (m.marcas.length >= MAX_POR_SEGUNDO || m.pendientes >= MAX_PENDIENTES) return false
    m.marcas.push(ahora)
    m.propios += 1
    m.pendientes += 1
    if (m.base !== null) {
      m.mostrado = Math.min(Number.MAX_SAFE_INTEGER, Math.max(m.mostrado + 1, m.base + m.pendientes + m.enVuelo))
    }
    programar(CADA_MS)
    pintar()
    return true
  }, [pintar, programar])

  return { estado, aplaudir }
}
