import type { CuerpoArticulo } from '../tipos'

/* Verificado el 2026-12-30 contra las biografías oficiales (es_MX) y Data Dragon 16.24.1. */
const cuerpo: CuerpoArticulo = {
  bloques: [
    {
      tipo: 'parrafo',
      texto:
        'Una rompe puertas a puñetazos para detener el crimen. La otra lo comete con un lanzacohetes que tiene cara de tiburón. Vi y Jinx salieron de Zaun, la ciudad de abajo, y casi todo lo que hace una parece una respuesta a la otra.',
      claves: ['Vi y Jinx', 'Zaun']
    },
    {
      tipo: 'datos',
      datos: [
        { valor: '2012', nombre: 'Llega Vi' },
        { valor: '2013', nombre: 'Llega Jinx' },
        { valor: '2021', nombre: 'Estrena Arcane' }
      ]
    },
    { tipo: 'titulo', texto: 'La que pega primero' },
    {
      tipo: 'imagen',
      imagen: { campeon: 'Vi', alt: 'Vi, la Vigilante de Piltóver, con sus guanteletes' },
      pie: 'Vi llegó al juego el 19 de diciembre de 2012.'
    },
    {
      tipo: 'parrafo',
      texto:
        'Vi creció sin padres y sin muchos recuerdos de su infancia. Aprendió a sobrevivir entre pandillas, armó la suya y encontró un maestro en el dueño de un bar, que le enseñó a pelear con cabeza y a ponerse límites.',
      claves: ['sin muchos recuerdos']
    },
    {
      tipo: 'parrafo',
      texto:
        'Su historia cambia en un robo a una mina. Una pandilla aliada mata al dueño y deja atrapados a los trabajadores. Vi pudo irse con el dinero. En lugar de eso se puso unos guanteletes de demolición que le lastimaban los brazos y abrió la salida a golpes. Los que usa hoy son otros, hechos con tecnología hextech.',
      claves: ['abrió la salida a golpes']
    },
    {
      tipo: 'parrafo',
      texto:
        'Después desapareció de Zaun. Cuando volvió a saberse de ella, trabajaba con Caitlyn, la sheriff de Piltóver: la pandillera ahora llevaba placa.',
      claves: ['Caitlyn']
    },
    { tipo: 'titulo', texto: 'La que no quiere parar' },
    {
      tipo: 'parrafo',
      texto:
        'De Jinx se cuenta que fue una niña inventora que nunca encajó. Nadie explica bien qué la rompió. Lo que sí se sabe es lo que hizo al llegar a Piltóver: soltó animales exóticos en plena fiesta, llenó los puentes de explosivos y cambió de lugar los letreros de toda la ciudad.',
      claves: ['niña inventora', 'nunca encajó']
    },
    {
      tipo: 'parrafo',
      texto:
        'Y cuando le echaron la culpa a otros, se ofendió. Empezó a firmar sus desastres con grafiti y a dejarle burlas a una persona en particular: Vi. Su golpe más famoso fue anunciar que iba a robar una de las tesorerías más seguras de la ciudad, entrar escondida en una caja de monedas y salir sin que nadie la atrapara.',
      claves: ['firmar sus desastres', 'Vi']
    },
    { tipo: 'titulo', texto: 'Las pistas' },
    {
      tipo: 'parrafo',
      texto:
        'Durante años los jugadores sospecharon que eran hermanas. La biografía de Vi deja una pista escondida: dicen que la encontraron de bebé en una cuna con lugar para dos. La de Jinx habla de una obsesión con Vi que nadie sabe explicar.',
      claves: ['una cuna con lugar para dos']
    },
    {
      tipo: 'parrafo',
      texto:
        'Arcane contestó la pregunta. La serie se estrenó en Netflix el 6 de noviembre de 2021 y las presenta como lo que son: Violet y Powder, dos hermanas huérfanas de Zaun. En octubre de 2023 Riot confirmó que la serie es parte de la historia oficial del juego.',
      claves: ['Violet y Powder', 'parte de la historia oficial']
    },
    { tipo: 'titulo', texto: 'Su historia también se juega' },
    {
      tipo: 'lista',
      puntos: [
        {
          titulo: 'Los guanteletes de Vi',
          texto: 'Rompebóvedas se carga como un golpe de demolición, y Golpes Abollantes le abre la armadura al rival.'
        },
        {
          titulo: 'Los inventos de Jinx',
          texto:
            'Sus armas tienen nombre: Pum-Pum es la ametralladora, Carapescado el lanzacohetes y Chispita la pistola de rayos.'
        },
        {
          titulo: 'La emoción del desastre',
          texto:
            'Cuando Jinx ayuda a eliminar a un campeón o a tirar una torre, corre y dispara más rápido. Se emociona, literal.'
        }
      ]
    },
    {
      tipo: 'parrafo',
      texto: '¿Y tú, de qué lado estás? Cuéntanos en el Discord de la liga a cuál de las dos juegas.',
      claves: [['de qué lado estás', 'verde']]
    }
  ],
  fuentes: [
    { nombre: 'Biografía oficial de Vi (Riot Games)', href: 'https://universe.leagueoflegends.com/es_MX/story/champion/vi/' },
    { nombre: 'Biografía oficial de Jinx (Riot Games)', href: 'https://universe.leagueoflegends.com/es_MX/story/champion/jinx/' },
    { nombre: 'Arcane (Wikipedia)', href: 'https://en.wikipedia.org/wiki/Arcane_(TV_series)' },
    {
      nombre: 'Arcane ya es canon de LoL (GamesRadar+)',
      href: 'https://www.gamesradar.com/arcane-netflix-officially-part-of-league-of-legends-canon'
    }
  ]
}

export default cuerpo
