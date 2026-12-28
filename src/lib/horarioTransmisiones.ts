/* HORARIO DE TRANSMISIONES de la portada (desde el 2026-12-15).

   ⚠ SI EL HORARIO DEJA DE ESTAR VIGENTE hay dos salidas, y ninguna promete una «próxima
   transmisión» que no va a ocurrir:
   · TERMINÓ EL SPLIT: poner su nombre en `SPLIT_TERMINADO` (abajo) y dejar el arreglo como está.
     El panel lo dice con un chip y muestra los días como referencia («desde 8:30 p.m.», hora
     variable), sin «HOY» ni cuenta regresiva; el visor dice «Nos vemos en el próximo split».
   · PAUSA O DÍAS SIN DEFINIR: vaciar el arreglo, `HORARIO_TRANSMISIONES = []`. El panel queda en
     un estado neutro y el visor dice solo «Nos vemos en la próxima fecha».
   AL ARRANCAR UN SPLIT: `SPLIT_TERMINADO = null` y revisar días y horas del arreglo.

   Datos y cálculo, sin React (por eso vive en `src/lib/`). La hora de Querétaro la da
   `leerHoraQro` (src/lib/horaQro.ts), con `Intl` y la zona America/Mexico_City: acá no hay
   ningún offset escrito a mano. Lo leen el visor «Fuera de línea» y el panel de horario de
   Home, que antes tenía estos mismos datos como texto suelto («20:30 - 22:00») dentro de la
   página.

   Campos: `dia` con la convención de `Date.getDay()` (0 = domingo, 2 = martes, 4 = jueves);
   `inicio` y `fin` en 'HH:MM', 24 h, hora de Querétaro; `tipo`, la etiqueta que se muestra.
   ⚠ `fin` va DESPUÉS de `inicio` y el mismo día: una franja NO puede cruzar la medianoche
   (23:00–00:30 daría una duración negativa y nunca estaría «en curso»). Para terminar a la
   medianoche, `fin: '24:00'`; si alguna vez cruza, partirla en dos filas. */
export type Transmision = {
  dia: number
  inicio: string
  fin: string
  tipo: string
}

/* El split que ya terminó, como se lee en el chip («{nombre} terminado»), o `null` con uno en
   juego. Manda sobre el reloj: con un nombre acá, `proximaTransmision` no devuelve nada. */
export const SPLIT_TERMINADO: string | null = 'Split Otoño 2026'

/* ⚠ HASTA DOS FILAS. Con una tercera, desde 1280 px el botón de Twitch de la portada deja de
   quedar en línea con el visor (baja ~60 px; no se rompe nada): ver «EL MARGEN» en el
   comentario de la grilla de «Transmisión en Vivo», en src/pages/Home.tsx. */
export const HORARIO_TRANSMISIONES: readonly Transmision[] = [
  { dia: 2, inicio: '20:30', fin: '22:00', tipo: 'Grupos' },
  { dia: 4, inicio: '20:30', fin: '22:00', tipo: 'Grupos' },
]

/* Nombres en minúscula: van dentro de frases («Próxima transmisión: martes 20:30»). Para un
   rótulo en caja alta lo pone el CSS. */
export const NOMBRE_DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

/* 'HH:MM' → minutos desde la medianoche. */
export function aMinutos(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

/* '20:30' → «8:30 p.m.», con espacio duro para que la hora no se parta en dos renglones. */
export function textoHora12(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number)
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')}\u00a0${h % 24 < 12 ? 'a.m.' : 'p.m.'}`
}

/* «1 h 30 min», «1 h», «45 min». */
export function textoDuracion(t: Transmision): string {
  return textoMinutos(aMinutos(t.fin) - aMinutos(t.inicio))
}

function textoMinutos(total: number): string {
  const h = Math.floor(total / 60)
  const m = total % 60
  if (h === 0) return `${m} min`
  return m === 0 ? `${h} h` : `${h} h ${m} min`
}

/* «en 2 d 3 h», «en 3 h 10 min», «en 25 min». Con días se omiten los minutos: a esa distancia
   no aportan y la línea se alarga. */
export function textoFalta(minutos: number): string {
  if (minutos < 1) return 'en menos de 1 min'
  const d = Math.floor(minutos / 1440)
  const resto = minutos % 1440
  if (d === 0) return `en ${textoMinutos(resto)}`
  const h = Math.floor(resto / 60)
  return h === 0 ? `en ${d} d` : `en ${d} d ${h} h`
}

export type Proxima = {
  transmision: Transmision
  /* Minutos hasta el inicio; 0 si ya empezó. */
  faltan: number
  /* El reloj está DENTRO del bloque [inicio, fin). No dice que el canal esté al aire —eso solo
     lo sabe `twitch-status`—, dice que el horario lo marca ahora. */
  enCurso: boolean
}

/* La transmisión que toca: la que está en curso según el horario o, si no, la que empieza
   antes. `null` con el split terminado, con el arreglo vacío o si el reloj no se pudo leer.

   La cuenta va en minutos de RELOJ DE PARED de Querétaro (día de la semana + minuto del día),
   no en instantes. Es exacta porque México no tiene horario de verano desde 2022: la diferencia
   de reloj es la diferencia real. Si algún día vuelve el cambio de hora, la cuenta regresiva
   podría ir una hora corrida solo en la semana del cambio; el día y la hora mostrados seguirían
   bien porque salen del propio arreglo. */
export function proximaTransmision(
  ahora: { dia: number | null; hora: string } | null,
  horario: readonly Transmision[] = HORARIO_TRANSMISIONES
): Proxima | null {
  if (SPLIT_TERMINADO !== null || ahora === null || ahora.dia === null || horario.length === 0) return null
  const minutoActual = aMinutos(ahora.hora)

  let mejor: Proxima | null = null
  for (const t of horario) {
    const dias = (t.dia - ahora.dia + 7) % 7
    const inicio = dias * 1440 + aMinutos(t.inicio) - minutoActual
    const fin = dias * 1440 + aMinutos(t.fin) - minutoActual
    const enCurso = dias === 0 && inicio <= 0 && fin > 0
    /* Hoy y ya terminó (o ya empezó y terminó): la siguiente es la de la semana que viene. */
    const faltan = enCurso ? 0 : inicio > 0 ? inicio : inicio + 7 * 1440
    if (mejor === null || faltan < mejor.faltan) mejor = { transmision: t, faltan, enCurso }
  }
  return mejor
}
