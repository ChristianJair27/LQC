/* Las temporadas ya cerradas de la LQC: el archivo de /torneos (selector, cifras, podio e
   historial) y la línea de tiempo de /acerca. Vivía dentro del componente de Torneos.tsx y
   se sacó acá el 2026-12-10, con los datos sin tocar, para que las dos páginas lean la misma
   fuente y no dos copias que un día dicen cosas distintas.

   El split EN CURSO no va acá: sus datos salen en vivo de ATAK (lib/atak.ts). Al cerrar un
   split, su ficha se suma a este arreglo a mano. */
export const tournaments = [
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
    }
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
    }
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
    }
  }
]
