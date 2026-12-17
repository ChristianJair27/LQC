import { obtenerSupabase } from './supabase'

/* CONTADOR DE FELICITACIONES AL CAMPEÓN: el transporte (2026-12-17). Sin React: el estado,
   los lotes y los reintentos viven en `useAplausos` (src/hooks/useAplausos.ts).

   SE CARGA DIFERIDO. Este módulo importa el cliente de Supabase, que es un chunk propio
   (~56 kB gzip) que la portada no carga: hasta hoy solo lo usaban /registro, /galeria y
   /admin. `useAplausos` lo pide con `import()` cuando el botón se monta —o sea, solo cuando
   hay campeón—, así la carga inicial de la portada no crece. No importarlo estático desde
   nada que esté en la portada o en /torneos.

   LA BASE (creada a mano en producción, sin migración en el repo; ver AGENTS.md):
   · `public.aplausos_campeon (clave text pk, total bigint, actualizado_en)`, lectura pública
     por RLS. Una fila por split: `CLAVE_APLAUSOS` (lib/atak.ts) dice cuál.
   · `public.sumar_aplausos(p_clave text, p_n integer) returns bigint`: suma hasta 100 por
     llamada, con un tope global de 20 000 por minuto entre todos los visitantes. Pasado el
     tope NO suma, pero devuelve el total actual sin error. Con una clave sin fila devuelve
     NULL. No crea filas.
   NO SE MANDA NADA DEL VISITANTE: ni IP (eso lo ve el servidor igual, pero no se pide ni se
   guarda), ni un id, ni nada que permita contar quién apretó. Un clic no es un dato personal y
   así se queda.

   CONTRATO de las dos funciones: NUNCA lanzan. Devuelven el total, o `null` ante cualquier
   cosa que no sea un total válido: sin cliente (build sin credenciales), error de PostgREST,
   red caída, tiempo agotado, clave sin fila o un cuerpo raro. Quien llama no distingue los
   casos: para el botón todos son «no sé el total».

   TIPOS: el cliente es el `SupabaseClient` pelado (ver la DEUDA de Registro.tsx), así que
   `.rpc()` y `.from()` aceptan cualquier nombre y devuelven `any`. La única red es
   `leerTotal`, que valida a mano lo que llegó.

   SIN LOS REINTENTOS DE LA LIBRERÍA (`.retry(false)`). postgrest-js reintenta solo los GET
   ante una red caída o un 503/520, hasta tres veces (1, 2 y 4 s). Acá los reintentos son
   del motor (`useAplausos`, con su espera de 5, 10 y 30 s) y de la lectura de cada minuto:
   con los de la librería encima, una caída serían cuatro peticiones por consulta. */

/* Lo más que puede tardar una consulta. Sin esto, una llamada colgada dejaría al botón con
   un envío «en vuelo» para siempre, y como va UNO a la vez, no saldría ninguno más. */
const TIEMPO_LIMITE_MS = 8_000

/* Una señal que se aborta a los `TIEMPO_LIMITE_MS` o cuando se aborte `externa`, lo que pase
   antes. A mano y no con `AbortSignal.any`, que en Safari llegó recién en la 17.4. `soltar`
   limpia el reloj y el listener: va en el `finally` de quien la pide. */
function senalConLimite(externa?: AbortSignal): { senal: AbortSignal; soltar: () => void } {
  const control = new AbortController()
  const abortar = () => control.abort()
  const reloj = setTimeout(abortar, TIEMPO_LIMITE_MS)
  if (externa?.aborted) control.abort()
  else externa?.addEventListener('abort', abortar, { once: true })
  return {
    senal: control.signal,
    soltar: () => {
      clearTimeout(reloj)
      externa?.removeEventListener('abort', abortar)
    }
  }
}

/* Un `bigint` de Postgres llega por PostgREST como número JSON (y por si algún proxy lo
   pasara a texto, también se acepta una cadena de dígitos). Se acepta solo un entero ≥ 0;
   por encima de `Number.MAX_SAFE_INTEGER` se recorta a ese valor en vez de perder precisión
   en silencio: el contador nunca muestra NaN ni notación científica. */
function leerTotal(valor: unknown): number | null {
  let n: number
  if (typeof valor === 'number') n = valor
  else if (typeof valor === 'string' && /^\d+$/.test(valor)) n = Number(valor)
  else return null
  if (!Number.isFinite(n) || n < 0) return null
  return Math.min(Math.floor(n), Number.MAX_SAFE_INTEGER)
}

/* El total de la fila `clave`. `senal` es la del sondeo (`useSondeoVisible`): si se aborta
   la consulta, sale `null` y el sondeo no escribe nada. */
export async function obtenerTotalAplausos(clave: string, senal?: AbortSignal): Promise<number | null> {
  const supabase = obtenerSupabase()
  if (!supabase) return null
  const { senal: limite, soltar } = senalConLimite(senal)
  try {
    const { data, error } = await supabase
      .from('aplausos_campeon')
      .select('total')
      .eq('clave', clave)
      .abortSignal(limite)
      .retry(false)
      .maybeSingle()
    if (error || data === null || typeof data !== 'object') return null
    return leerTotal((data as { total?: unknown }).total)
  } catch {
    /* Sin console.*: el invariante de cero salida por consola vale para todo src/. */
    return null
  } finally {
    soltar()
  }
}

/* Suma `n` felicitaciones (1–100) a la fila `clave` y devuelve el total que quedó. Que el
   servidor haya topado no se nota acá: devuelve el total de todos modos, más chico de lo
   esperado, y `useAplausos` se encarga de que el número en pantalla no baje. */
export async function sumarAplausos(clave: string, n: number): Promise<number | null> {
  const supabase = obtenerSupabase()
  if (!supabase) return null
  const { senal, soltar } = senalConLimite()
  try {
    const { data, error } = await supabase.rpc('sumar_aplausos', { p_clave: clave, p_n: n }).abortSignal(senal).retry(false)
    if (error) return null
    return leerTotal(data)
  } catch {
    return null
  } finally {
    soltar()
  }
}
