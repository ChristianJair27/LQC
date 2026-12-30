import type { CuerpoArticulo } from '../tipos'

/* Verificado el 2026-12-30. El recorrido de 2 DOPE sale del cuadro del Split Otoño 2026 en ATAK y las
   reglas de la LQC, del reglamento 2026. */
const cuerpo: CuerpoArticulo = {
  bloques: [
    {
      tipo: 'parrafo',
      texto:
        'En un torneo de eliminación directa pierdes una vez y te vas a tu casa. En el pareo suizo no: sigues jugando, y cada ronda te toca alguien que va igual que tú.',
      claves: ['pareo suizo', 'alguien que va igual que tú']
    },
    { tipo: 'titulo', texto: 'Cómo funciona' },
    {
      tipo: 'lista',
      numerada: true,
      puntos: [
        { titulo: 'Primera ronda', texto: 'Se arman los cruces. Todos empiezan en cero.' },
        { titulo: 'Se juntan los iguales', texto: 'Los que ganaron juegan contra los que ganaron, y los que perdieron contra los que perdieron.' },
        { titulo: 'Se repite', texto: 'En cada ronda te toca alguien con tu mismo récord, o el más parecido que haya.' },
        { titulo: 'Se corta la tabla', texto: 'Al terminar las rondas, los de arriba pasan a los playoffs.' }
      ]
    },
    {
      tipo: 'parrafo',
      texto:
        'Si vas ganando, cada rival es más difícil. Si vas perdiendo, te tocan series más parejas. Por eso la tabla final suele decir la verdad, aunque nadie haya jugado contra todos.',
      claves: ['cada rival es más difícil', 'series más parejas']
    },
    { tipo: 'titulo', texto: '¿Por qué suizo?' },
    {
      tipo: 'parrafo',
      texto:
        'Por el ajedrez. El sistema se usó por primera vez en un torneo en Zúrich, Suiza, en 1895, y se le atribuye a Julius Müller. Hoy lo usan el ajedrez, el go y los esports.',
      claves: ['Zúrich, Suiza, en 1895']
    },
    {
      tipo: 'parrafo',
      texto:
        'El Mundial de League of Legends lo adoptó en 2023, en lugar de los grupos de siempre. Ahí son 16 equipos: con tres victorias avanzas y con tres derrotas quedas fuera.',
      claves: ['2023', ['tres victorias avanzas', 'verde'], ['tres derrotas quedas fuera', 'rojo']]
    },
    { tipo: 'titulo', texto: 'Así lo vivió 2\u00a0DOPE' },
    {
      tipo: 'imagen',
      imagen: { campeon: 'Tryndamere', alt: 'Tryndamere, el Rey Bárbaro, gritando con su casco de cuernos' },
      pie: 'Como la definitiva de Tryndamere: te pegan, y sigues de pie.'
    },
    {
      tipo: 'parrafo',
      texto:
        'En la LQC el suizo se juega al mejor de tres y no elimina a nadie a media fase. En el Split Otoño 2026 fueron 19 equipos y nueve rondas, y el campeón es el mejor ejemplo de por qué conviene no rendirse.',
      claves: ['al mejor de tres', '19 equipos y nueve rondas']
    },
    {
      tipo: 'datos',
      datos: [
        { valor: '6', nombre: 'Series ganadas' },
        { valor: '3', nombre: 'Series perdidas' },
        { valor: '1', nombre: 'Campeonato' }
      ]
    },
    {
      tipo: 'parrafo',
      texto:
        '2 DOPE ganó sus primeras tres series y luego perdió tres de las siguientes cuatro, contra Mythical Dragons, Hive y Galaxy Gaming. Cerró con dos victorias y se metió a los playoffs.',
      claves: [['2 DOPE', 'ambar']]
    },
    {
      tipo: 'parrafo',
      texto:
        'Ahí se cobró las cuentas: eliminó a Galaxy Gaming 2 a 1, a Mythical Dragons 2 a 0, y le ganó la final a Nephyx Esports 3 a 1. Dos de los tres equipos que le habían ganado cayeron contra él cuando más importaba.',
      claves: [['le ganó la final a Nephyx Esports 3 a 1', 'ambar']]
    },
    { tipo: 'titulo', texto: 'Qué significa para tu equipo' },
    {
      tipo: 'lista',
      puntos: [
        { titulo: 'Juegas toda la fase', texto: 'No te vas a tu casa con la primera derrota.' },
        { titulo: 'Un mal día no te saca', texto: 'Todavía puedes remontar en las rondas que quedan.' },
        { titulo: 'Cada serie cuenta', texto: 'Tu récord decide contra quién te toca y en qué lugar terminas.' }
      ]
    }
  ],
  fuentes: [
    { nombre: 'Clasificación y playoffs del Split Otoño 2026 (LQC)', href: '/torneos' },
    { nombre: 'Reglamento LQC 2026', href: '/reglamento' },
    { nombre: 'Sistema suizo (Wikipedia)', href: 'https://en.wikipedia.org/wiki/Swiss-system_tournament' },
    {
      nombre: 'Mundial 2023 (Wikipedia)',
      href: 'https://en.wikipedia.org/wiki/2023_League_of_Legends_World_Championship'
    },
    {
      nombre: 'Formato del Mundial 2025 (Hotspawn)',
      href: 'https://www.hotspawn.com/league-of-legends/news/worlds-2025-format'
    }
  ]
}

export default cuerpo
