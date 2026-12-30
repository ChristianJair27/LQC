import type { CuerpoArticulo } from '../tipos'

/* Verificado el 2026-12-30. La sede y los marcadores, contra Wikipedia; el público, contra ESPN. Los
   de 2 DOPE, contra el cuadro del Split Otoño 2026 en ATAK. */
const cuerpo: CuerpoArticulo = {
  bloques: [
    {
      tipo: 'parrafo',
      texto:
        'Hoy el Mundial de League of Legends llena arenas. El primero se jugó en junio de 2011 en Jönköping, una ciudad de Suecia, dentro de un festival de videojuegos llamado DreamHack. Los jugadores llevaron sus propias computadoras.',
      claves: ['junio de 2011', 'sus propias computadoras']
    },
    {
      tipo: 'datos',
      datos: [
        { valor: '8', nombre: 'Equipos' },
        { valor: '3', nombre: 'Días' },
        { valor: '210 mil', nombre: 'Viéndolo a la vez' }
      ]
    },
    { tipo: 'titulo', texto: 'Sillas vacías, internet lleno' },
    {
      tipo: 'parrafo',
      texto:
        'En vivo había poca gente. En la historia oral que publicó ESPN, quienes lo organizaron bromean con que pusieron unas cien sillas plegables y casi todas quedaron vacías.',
      claves: ['cien sillas plegables']
    },
    {
      tipo: 'parrafo',
      texto:
        'En línea pasó lo contrario: el torneo juntó más de 1.6 millones de espectadores y llegó a tener 210 mil al mismo tiempo. Al año siguiente el Mundial ya se jugaba en Los Ángeles.',
      claves: ['más de 1.6 millones de espectadores']
    },
    { tipo: 'titulo', texto: 'El campeón empezó perdiendo' },
    {
      tipo: 'imagen',
      imagen: { campeon: 'Annie', alt: 'Annie, la Hija de la Oscuridad, rodeada de fuego' },
      pie: 'Annie, igual que Ashe, está en el juego desde 2009: las dos ya se podían elegir en aquel Mundial.'
    },
    {
      tipo: 'parrafo',
      texto:
        'Llegaron tres equipos de Europa, tres de Norteamérica, uno de Singapur y uno de Filipinas. Fnatic, el que terminaría ganando, tuvo una fase de grupos para olvidar: una victoria y dos derrotas.',
      claves: ['Fnatic', 'una victoria y dos derrotas']
    },
    {
      tipo: 'lista',
      numerada: true,
      puntos: [
        { titulo: 'Se salvó en el repechaje', texto: 'Le ganó a Counter Logic Gaming 2 a 1 y entró a la fase final.' },
        { titulo: 'Tiró a un invicto', texto: 'En semifinales venció 2 a 0 a Epik Gaming, que había ganado todo en su grupo.' },
        {
          titulo: 'Ganó la final',
          texto: 'Derrotó 2 a 1 a Against All Authority, que había quedado arriba de ellos en el grupo.'
        }
      ]
    },
    {
      tipo: 'parrafo',
      texto:
        'La bolsa fue de 100 mil dólares y Fnatic se llevó 50 mil. El jugador más valioso fue Maciej «Shushei» Ratuszniak.',
      claves: [['50 mil', 'ambar'], '«Shushei»']
    },
    { tipo: 'titulo', texto: 'De Suecia a México' },
    {
      tipo: 'parrafo',
      texto:
        'Once años después el Mundial pasó por aquí: la primera fase de la edición 2022 se jugó en la Ciudad de México. Y la final de 2023, en Seúl, fue en un estadio para más de 16 mil personas.',
      claves: ['Ciudad de México']
    },
    {
      tipo: 'parrafo',
      texto:
        'Nos gusta esta historia porque se parece a la nuestra. En el Split Otoño 2026 de la LQC, 2 DOPE también perdió tres series antes de los playoffs y también terminó campeón. Un mal arranque no define un torneo.',
      claves: [['2 DOPE', 'ambar'], ['terminó campeón', 'ambar']]
    }
  ],
  fuentes: [
    {
      nombre: 'Season 1 World Championship (Wikipedia)',
      href: 'https://en.wikipedia.org/wiki/League_of_Legends:_Season_1_World_Championship'
    },
    {
      nombre: 'Historia oral de diez años de Mundiales (ESPN)',
      href: 'https://www.espn.com/esports/story/_/id/29954672/ten-years-worlds-league-legends-world-championship-oral-history'
    },
    {
      nombre: 'Mundial 2022 (Wikipedia)',
      href: 'https://en.wikipedia.org/wiki/2022_League_of_Legends_World_Championship'
    },
    {
      nombre: 'Mundial 2023 (Wikipedia)',
      href: 'https://en.wikipedia.org/wiki/2023_League_of_Legends_World_Championship'
    }
  ]
}

export default cuerpo
