/* Las temporadas ya cerradas de la LQC: el archivo de /torneos (selector, cifras, podio e
   historial) y la línea de tiempo de /acerca. Vivía dentro del componente de Torneos.tsx y
   se sacó acá el 2026-12-10, con los datos sin tocar, para que las dos páginas lean la misma
   fuente y no dos copias que un día dicen cosas distintas.

   El split EN CURSO no va acá: sus datos salen en vivo de ATAK (lib/atak.ts). Al cerrar un
   split, su ficha se suma a este arreglo a mano.

   `verificado` ES OBLIGATORIO (lo exige el tipo): lo que nadie respaldó no se publica, pero
   tampoco se borra. Las tres temporadas 2025 llevan `false` desde el 2026-12-10: vienen de
   la plantilla del commit inicial (3566743, 2026-02-01) y no tienen respaldo — la página y
   ATAK.GG arrancaron en 2026. Sus datos (fechas, equipos, premios, campeones, cifras) siguen
   acá sin tocar; restaurar una es cambiar su booleano a `true`, nada más.
   Las páginas NO leen `tournaments`: leen `temporadasVerificadas`, que es el único lugar
   donde vive el filtro. */
export type Temporada = {
  id: number
  name: string
  season: string
  date: string
  participants: number
  prizePool: string
  champion: string
  finalist: string
  status: string
  stats: {
    matches: number
    viewers: string
    duration: string
  }
  verificado: boolean
}

export const tournaments: Temporada[] = [
  {
    id: 1,
    name: "LQC Otoño 2025",
    season: "Otoño 2025",
    date: "Octubre - Diciembre 2025",
    participants: 24,
    prizePool: "$45,000 MXN",
    champion: "Galaxy Gaming",
    finalist: "CROW GAMING",
    status: "Finalizado",
    stats: {
      matches: 156,
      viewers: "12.5K",
      duration: "8 semanas"
    },
    verificado: false
  },
  {
    id: 2,
    name: "LQC Verano 2025",
    season: "Verano 2025",
    date: "Julio - Septiembre 2025",
    participants: 20,
    prizePool: "$40,000 MXN",
    champion: "CROW GAMING",
    finalist: "Galaxy Gaming",
    status: "Finalizado",
    stats: {
      matches: 132,
      viewers: "10.2K",
      duration: "7 semanas"
    },
    verificado: false
  },
  {
    id: 3,
    name: "LQC Primavera 2025",
    season: "Primavera 2025",
    date: "Marzo - Junio 2025",
    participants: 18,
    prizePool: "$35,000 MXN",
    champion: "Querétaro Warriors",
    finalist: "CROW GAMING",
    status: "Finalizado",
    stats: {
      matches: 120,
      viewers: "8.7K",
      duration: "6 semanas"
    },
    verificado: false
  }
]

/* Lo que sí se publica, de la más nueva a la más vieja (el orden del arreglo). Si queda
   vacío, cada página esconde su bloque entero, encabezado incluido. */
export const temporadasVerificadas = tournaments.filter((t) => t.verificado)
