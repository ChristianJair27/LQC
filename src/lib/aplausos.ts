/* CONTADOR DE FELICITACIONES AL CAMPEÓN: el transporte (2026-12-17). Sin React: el estado,
   los lotes y los reintentos viven en `useAplausos` (src/hooks/useAplausos.ts).

   SIN EL CLIENTE DE SUPABASE (desde el 2026-12-18). Son dos `fetch` directos al REST de la
   base (PostgREST), con la MISMA URL y la MISMA llave pública que lee `obtenerSupabase`
   (`VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`, ver lib/supabase.ts). Antes este módulo
   importaba el cliente, un chunk de ~56 kB gzip, y como siempre hay campeón lo bajaba cada
   visitante de la portada y de /torneos solo para leer un número. NO volver a importar
   `./supabase` acá: el chunk vuelve a la portada. `useAplausos` sigue pidiendo este módulo
   con `import()` al montar el botón; ahora pesa menos de 1 kB.
   La llave es la pública (anon), la misma que ya va en el bundle: RLS es quien la contiene.
   Va SIEMPRE la anon, nunca la sesión de /admin aunque haya una abierta en el navegador: un
   clic no lleva identidad.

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
   cosa que no sea un total válido: build sin credenciales o con una URL inválida, clave sin
   fila (la lectura recibe `[]`, la suma `null`), respuesta que no sea 2xx (4xx/5xx de
   PostgREST), red caída, tiempo agotado, abortada, o un cuerpo raro. Quien llama no
   distingue los casos: para el botón todos son «no sé el total».

   SIN REINTENTOS AUTOMÁTICOS: `fetch` no reintenta. Los reintentos son del motor
   (`useAplausos`, con su espera de 5, 10 y 30 s) y de la lectura de cada minuto. (Con el
   cliente había que apagar los de postgrest-js con `.retry(false)`.) */

/* El REST de la base, o `null` si el build salió sin credenciales o con una URL que no es
   http(s) válida: lo mismo que hace que `obtenerSupabase` devuelva `null` (un host pegado sin
   `https://`, una URL con espacios, una cadena en blanco). Se calcula una vez. */
const REST: { base: string; llave: string } | null = (() => {
  const url = import.meta.env.VITE_SUPABASE_URL
  const llave = import.meta.env.VITE_SUPABASE_ANON_KEY
  if (!url || !llave || !llave.trim()) return null
  try {
    const u = new URL(url.trim())
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null
    return { base: u.origin + u.pathname.replace(/\/+$/, '') + '/rest/v1', llave: llave.trim() }
  } catch {
    return null
  }
})()

/* Las cabeceras que PostgREST pide detrás del gateway de Supabase: `apikey` y el Bearer con
   la misma llave pública. */
function cabeceras(llave: string, extra: Record<string, string>): Record<string, string> {
  return { apikey: llave, Authorization: `Bearer ${llave}`, ...extra }
}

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
   la consulta, sale `null` y el sondeo no escribe nada.
   Pide un arreglo (`Accept: application/json`) y vale solo si trae EXACTAMENTE una fila
   `[{ total }]`. La clave sin fila llega como `200 []` y da `null`: así no queda un 406 en
   la consola del navegador una vez por minuto por visitante, que es lo que pasaba pidiendo
   UNA fila como objeto (`application/vnd.pgrst.object+json`). Un objeto suelto, más de una
   fila o cualquier otra forma también dan `null`. */
export async function obtenerTotalAplausos(clave: string, senal?: AbortSignal): Promise<number | null> {
  if (!REST) return null
  const { senal: limite, soltar } = senalConLimite(senal)
  try {
    const res = await fetch(`${REST.base}/aplausos_campeon?select=total&clave=eq.${encodeURIComponent(clave)}`, {
      method: 'GET',
      headers: cabeceras(REST.llave, { Accept: 'application/json' }),
      signal: limite
    })
    if (!res.ok || res.status === 204) return null
    const data: unknown = await res.json()
    if (!Array.isArray(data) || data.length !== 1) return null
    const fila: unknown = data[0]
    if (fila === null || typeof fila !== 'object' || Array.isArray(fila)) return null
    return leerTotal((fila as { total?: unknown }).total)
  } catch {
    /* Sin console.*: el invariante de cero salida por consola vale para todo src/. */
    return null
  } finally {
    soltar()
  }
}

/* Suma `n` felicitaciones (1–100) a la fila `clave` y devuelve el total que quedó. Que el
   servidor haya topado no se nota acá: devuelve el total de todos modos, más chico de lo
   esperado, y `useAplausos` se encarga de que el número en pantalla no baje. Con la clave sin
   fila la función devuelve `null` en JSON, que `leerTotal` rechaza. */
export async function sumarAplausos(clave: string, n: number): Promise<number | null> {
  if (!REST) return null
  const { senal, soltar } = senalConLimite()
  try {
    const res = await fetch(`${REST.base}/rpc/sumar_aplausos`, {
      method: 'POST',
      headers: cabeceras(REST.llave, { 'Content-Type': 'application/json', Accept: 'application/json' }),
      body: JSON.stringify({ p_clave: clave, p_n: n }),
      signal: senal
    })
    if (!res.ok || res.status === 204) return null
    return leerTotal(await res.json())
  } catch {
    return null
  } finally {
    soltar()
  }
}
