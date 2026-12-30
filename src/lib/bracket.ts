import type { PartidaBracket } from './atak'

/* Lectura del bracket de ATAK para el CIERRE del split: qué rondas son playoffs, en qué
   estado está cada serie y quién ganó la final. Sin React y sin red: recibe lo que ya
   devolvió `obtenerBracket` y deriva. Lo consumen <BloqueCampeon>, <LineaCampeon>,
   <BracketPlayoffs> y <HistorialSeries>; `Emparejamientos.tsx` tiene su propia lectura
   de tres estados, anterior a esta, y no se tocó.

   LA API NO DICE QUÉ ES PLAYOFF. No hay `stage` ni nada parecido en la partida
   (verificado el 2026-12-06 contra /bracket y /matches: 104 partidas, cero con `stage`),
   y `status` dice "complete" hasta en los BYE. Todo lo de acá se deduce de la FORMA de
   los datos, nunca de un campo que diga lo que promete. */

/* El literal que ATAK pone en un lado de la partida cuando a un equipo le toca descansar.
   NO es un equipo. En el suizo cae siempre en `team2` del partido 10; en los playoffs del
   2026 cayó en los partidos 1, 3, 5 y 7 de la primera ronda (los 4 mejores sembrados). */
export const BYE = 'BYE'

export function esBye(partida: PartidaBracket): boolean {
  return partida.team1 === BYE || partida.team2 === BYE
}

/* El equipo de verdad de una partida con BYE. Se miran los dos lados aunque hoy venga
   siempre en `team2`: el fallo sería visible —un «equipo» llamado BYE con su palomita—
   y la defensa cuesta una línea. */
export function equipoQueDescansa(partida: PartidaBracket): string {
  return partida.team1 === BYE ? partida.team2 : partida.team1
}

/* ------------------------------------------------------------------ */
/*  Estado de una serie: CUATRO, no tres                               */
/* ------------------------------------------------------------------ */

/* 'administrativo' es el estado nuevo del cierre del split. Al 2026-12-06 hay 6 series
   (r3m1, r4m6, r4m9, r8m6, r9m2, r9m6) con `winner` y un marcador 2-0 / 0-2 pero
   `gamesPlayed: 0` y sin `gameId`: el resultado existe y cuenta, pero no hay partidas
   registradas detrás. Lo más probable es una victoria por default (W.O.), pero eso NO
   está confirmado por la organización, así que el sitio no dice «W.O.»: dice lo único
   que los datos sostienen —«Resultado determinado sin partidas jugadas registradas»—.

   EL ORDEN DE LAS LÍNEAS ES EL PUNTO:
     1. BYE primero, porque un BYE también trae `winner` (y `gamesPlayed: 0`): sin esta
        línea arriba caería en 'administrativo' o en 'jugada'.
     2. Sin ganador → por jugar. Va antes del chequeo de `gamesPlayed` porque una serie
        pendiente también tiene 0 partidas jugadas.
     3. `gamesPlayed === 0` con ganador → administrativo. `=== 0` y no un falsy: un
        `null` (campo ausente) NO es evidencia de nada y cae en 'jugada', que es lo que el
        sitio hacía antes de leer este campo.
   Un `winner` que no es ninguno de los dos equipos (no pasa en los datos, pero el dato es
   ajeno) cae en 'jugada' ANTES del chequeo de administrativo: el ⓘ se pinta junto al
   marcador del ganador, y sin ganador reconocible quedaría una leyenda sobre un ícono que
   no aparece en ninguna tarjeta. */
export type EstadoSerie = 'descansa' | 'por-jugar' | 'administrativo' | 'jugada'

export function estadoSerie(partida: PartidaBracket): EstadoSerie {
  if (esBye(partida)) return 'descansa'
  if (partida.winner === null) return 'por-jugar'
  if (partida.winner !== partida.team1 && partida.winner !== partida.team2) return 'jugada'
  if (partida.gamesPlayed === 0) return 'administrativo'
  return 'jugada'
}

/* Resumen del split para las cifras de /acerca: cuántas SERIES se disputaron y cuántas
   PARTIDAS se jugaron. Pura: recibe el bracket ya validado y cuenta.

   · Serie disputada = estado 'jugada', y nada más:
       - 'descansa' (BYE) no: nadie jugó, aunque el BYE cuente como victoria en la tabla.
       - 'por-jugar' no: todavía no tiene ganador.
       - 'administrativo' TAMPOCO. Tiene ganador y marcador, pero `gamesPlayed: 0` y ningún
         `gameId`: los datos no muestran que se haya jugado nada. Contarla como «disputada»
         afirmaría justo lo que el sitio se cuida de no afirmar en el ⓘ (que puede ser un
         W.O. y nadie lo confirmó). Mejor quedarse corto que inventar series.
   · Partidas jugadas = suma de `gamesPlayed` donde es MAYOR QUE 0. Un `null` no es evidencia
     de nada y no suma (como en `estadoSerie`). Un negativo tampoco: `numeroFinito` en
     lib/atak.ts deja pasar cualquier número finito, y un -2 no restaría partidas jugadas de
     verdad sino que sería un dato roto, así que se ignora igual que un null (un 0 no cambia
     la suma, da lo mismo que entre o no). Los BYE se saltan aunque hoy traigan 0: un
     descanso no es una partida, y si algún día trajeran otro número no se colaría. Las
     series 'por-jugar' SÍ suman: una serie a medias ya tiene partidas jugadas de verdad.
   Al quedarse corto ante un dato faltante, una serie 'jugada' con `gamesPlayed: null`
   cuenta como serie pero no aporta partidas: la cifra puede quedar por debajo, nunca por
   encima. */
export function resumenDeSerie(partidas: PartidaBracket[]): { series: number; partidas: number } {
  let series = 0
  let jugadas = 0
  for (const p of partidas) {
    if (esBye(p)) continue
    if (estadoSerie(p) === 'jugada') series++
    if (p.gamesPlayed !== null && p.gamesPlayed > 0) jugadas += p.gamesPlayed
  }
  return { series, partidas: jugadas }
}

/* «2-0», del ganador al perdedor. `null` si no se jugó o si falta un marcador. */
export function marcadorDe(p: PartidaBracket): string | null {
  if (estadoSerie(p) !== 'jugada' || p.score1 === null || p.score2 === null) return null
  return `${Math.max(p.score1, p.score2)}-${Math.min(p.score1, p.score2)}`
}

/* Se fue hasta la última partida posible: 2-1 en un Bo3, 3-2 en un Bo5. */
export function alLimite(marcador: string): boolean {
  const [gana, pierde] = marcador.split('-').map(Number)
  return pierde > 0 && gana - pierde === 1
}

/* El texto del ⓘ de los resultados administrativos. Uno solo para el tooltip, el
   aria-label y la leyenda de las secciones, así no divergen. */
export const TEXTO_ADMINISTRATIVO = 'Resultado determinado sin partidas jugadas registradas'

/* ------------------------------------------------------------------ */
/*  Qué rondas son playoffs                                            */
/* ------------------------------------------------------------------ */

/* Las rondas de playoffs, en orden ASCENDENTE (de la primera a la final). Arreglo vacío
   si no se reconoce un cuadro.

   La regla es la forma de una eliminación directa: desde la ronda más alta hacia abajo,
   cada ronda tiene EXACTAMENTE el doble de partidas que la siguiente. La primera que
   rompe el patrón —y todas las anteriores— son suizo. Con los datos del 2026-12-06:
     ronda 13 → 1, 12 → 2, 11 → 4, 10 → 8   ← playoffs (los BYE cuentan como partida)
     ronda  9 → 9                            ← rompe (no es 16): suizo
   Las tres condiciones que se agregan a esa regla, y por qué:
     · La ronda más alta tiene que tener UNA partida (la final). Sin ese caso base, con el
       suizo en curso la ronda más alta (10 partidas) no tiene «siguiente» contra la cual
       compararse y saldría como un cuadro de una ronda.
     · Hacen falta al menos DOS rondas. Una sola partida en la ronda más alta no es un
       cuadro: podría ser una ronda del suizo de la que `leerPartidas` descartó filas.
     · Las rondas tienen que ser CONSECUTIVAS. Un hueco en la numeración corta la cadena.
   Lo que NO detecta, a sabiendas: un cuadro a medio publicar. Si ATAK publica los
   playoffs ronda por ronda, mientras se juegan los octavos la ronda más alta tiene 8
   partidas y no hay final todavía: no se reconoce cuadro y el sitio sigue mostrando la
   ronda en curso como hasta ahora. No se pudo verificar cómo publica ATAK el cuadro en
   curso: cuando se hizo esto el split ya había terminado. */
export function rondasDePlayoffs(partidas: PartidaBracket[]): number[] {
  const porRonda = new Map<number, number>()
  for (const p of partidas) porRonda.set(p.round, (porRonda.get(p.round) ?? 0) + 1)
  if (porRonda.size === 0) return []

  const masAlta = Math.max(...porRonda.keys())
  if (porRonda.get(masAlta) !== 1) return []

  const rondas = [masAlta]
  for (let r = masAlta - 1; ; r--) {
    const cuantas = porRonda.get(r)
    const siguiente = porRonda.get(r + 1)
    if (cuantas === undefined || siguiente === undefined || cuantas !== siguiente * 2) break
    rondas.unshift(r)
  }

  return rondas.length >= 2 ? rondas : []
}

/* Nombre de una ronda de playoffs según cuántas faltan para la final. Pasados los
   octavos no hay nombre corriente en español, así que se cae al número de ronda. */
export function nombreRondaPlayoffs(ronda: number, final: number): string {
  switch (final - ronda) {
    case 0:
      return 'Final'
    case 1:
      return 'Semifinales'
    case 2:
      return 'Cuartos de final'
    case 3:
      return 'Octavos de final'
    default:
      return `Ronda ${ronda}`
  }
}

/* «Bo3» / «Bo5» a partir de `seriesTo` (victorias para ganar). Solo si TODAS las series
   de la ronda dicen lo mismo: con valores mezclados o ausentes no se afirma un formato.
   Los BYE no cuentan: no son una serie, y un `seriesTo` raro en uno no debería borrarle
   el formato a la ronda. */
export function formatoDeSerie(partidas: PartidaBracket[]): string | null {
  const valores = new Set(partidas.filter((p) => !esBye(p)).map((p) => p.seriesTo))
  if (valores.size !== 1) return null
  const [aGanar] = valores
  return aGanar !== null && aGanar > 0 ? `Bo${aGanar * 2 - 1}` : null
}

/* ------------------------------------------------------------------ */
/*  Quién clasificó a los playoffs                                     */
/* ------------------------------------------------------------------ */

/* Los equipos de la PRIMERA ronda del cuadro, separados en dos: los que descansan (BYE: pasan
   directo a la ronda siguiente) y los que la juegan. Lo usa la clasificación para pintar sus
   zonas (Clasificacion.tsx): sale del cuadro y NO de la tabla porque la tabla y el cuadro no
   siempre coinciden —al cierre del 2026 juegan octavos dos equipos del puesto 13 y no los dos
   del 11— y quien clasificó es quien está en el cuadro.
   `rondaDirectos` es la ronda a la que llegan los del BYE (la segunda del cuadro) y `final` la
   última, para nombrarla con `nombreRondaPlayoffs` sin suponer que siempre son cuartos.
   `null` si no se reconoce un cuadro (`rondasDePlayoffs` vacío). Los nombres van tal como los
   escribe ATAK: compararlos con la tabla es trabajo de `mismoEquipo` (lib/equipos.ts). */
export type ClasificadosPlayoffs = {
  directos: string[]
  primeraRonda: string[]
  rondaDirectos: number
  final: number
}

export function clasificadosDePlayoffs(partidas: PartidaBracket[]): ClasificadosPlayoffs | null {
  const rondas = rondasDePlayoffs(partidas)
  if (rondas.length === 0) return null

  const primera = partidas.filter((p) => p.round === rondas[0])
  const directos = primera.filter(esBye).map(equipoQueDescansa)
  /* Sin el literal BYE: un BYE contra BYE no pasa, pero el dato es ajeno. */
  const primeraRonda = primera
    .filter((p) => !esBye(p))
    .flatMap((p) => [p.team1, p.team2])
    .filter((equipo) => equipo !== BYE)

  return {
    directos: directos.filter((equipo) => equipo !== BYE),
    primeraRonda,
    rondaDirectos: rondas[1],
    final: rondas[rondas.length - 1]
  }
}

/* ------------------------------------------------------------------ */
/*  Campeón                                                            */
/* ------------------------------------------------------------------ */

export type Campeonato = {
  campeon: string
  subcampeon: string
  final: PartidaBracket
}

/* El campeón sale de la FINAL —la única partida de la ronda más alta de un cuadro
   reconocido—, no de la clasificación. Importa: al cierre del split `standings` mezcla
   suizo y playoffs y el campeón aparece 4.º, empatado a 27 puntos con otros tres.

   `null` si no hay cuadro, si la final no tiene ganador todavía, si es un BYE (absurdo
   en una final, pero el dato es ajeno) o si el ganador no es ninguno de los dos equipos
   de la partida. No se lee `phase` del torneo: una final con ganador ES el cierre, y el
   campo vive en otro endpoint. */
export function campeonDe(partidas: PartidaBracket[]): Campeonato | null {
  const rondas = rondasDePlayoffs(partidas)
  if (rondas.length === 0) return null

  const ultima = rondas[rondas.length - 1]
  const final = partidas.find((p) => p.round === ultima)
  if (!final || esBye(final) || final.winner === null) return null

  if (final.winner === final.team1) return { campeon: final.team1, subcampeon: final.team2, final }
  if (final.winner === final.team2) return { campeon: final.team2, subcampeon: final.team1, final }
  return null
}

/* El marcador de la final contado desde el campeón: «3-1», no «1-3» si el campeón
   jugó de `team2`. `null` si falta algún número (no se inventa un marcador). */
export function marcadorDelCampeon(c: Campeonato): string | null {
  const { final } = c
  if (final.score1 === null || final.score2 === null) return null
  return c.campeon === final.team1
    ? `${final.score1}-${final.score2}`
    : `${final.score2}-${final.score1}`
}
