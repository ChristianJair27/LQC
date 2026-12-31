import type { CuerpoArticulo } from '../tipos'

/* Verificado el 2026-12-31 contra las biografías oficiales (es_MX), «Campeón a fondo: Yone» de Riot, las
   notas de la versión 10.16 y Data Dragon 16.24.1. */
const cuerpo: CuerpoArticulo = {
  bloques: [
    {
      tipo: 'parrafo',
      texto:
        'Yasuo carga con una culpa que no se le quita: mató a su propio hermano. Yone carga con otra cosa, la máscara del demonio que quiso comérselo después de muerto. Esta es la historia de los dos espadachines de Jonia.',
      claves: ['mató a su propio hermano', 'la máscara del demonio']
    },
    {
      tipo: 'datos',
      datos: [
        { valor: '2013', nombre: 'Llega Yasuo' },
        { valor: '2020', nombre: 'Llega Yone' },
        { valor: '1', nombre: 'Duelo a muerte' }
      ]
    },
    { tipo: 'titulo', texto: 'Dos hermanos, una escuela' },
    {
      tipo: 'parrafo',
      texto:
        'Son medios hermanos: misma madre, distinto papá. Yone era el tranquilo, el que medía cada paso y sacaba la cara por el menor cuando los niños de la aldea lo molestaban. Yasuo era puro impulso, y aun así iba con él a todos lados.',
      claves: ['medios hermanos']
    },
    {
      tipo: 'parrafo',
      texto:
        'Yone entró a una escuela de espada y Yasuo se plantó afuera, bajo la lluvia, hasta que lo dejaron pasar. Resultó un talento de los que salen cada varias generaciones. El maestro Souma quiso enseñarle la técnica del viento y él, de orgulloso, dijo que no. Lo hizo cambiar de opinión un regalo de Yone: una semilla de arce, que en esa escuela significa humildad.',
      claves: ['la técnica del viento', 'una semilla de arce']
    },
    { tipo: 'titulo', texto: 'La noche que lo cambió todo' },
    {
      tipo: 'imagen',
      imagen: { campeon: 'Yasuo', alt: 'Yasuo, el Imperdonable, con su espada y el viento alrededor' },
      pie: 'Yasuo llegó al juego en diciembre de 2013.'
    },
    {
      tipo: 'parrafo',
      texto:
        'Cuando Noxus invadió Jonia, Yone se fue a pelear y a Yasuo le tocó cuidar a los maestros. No aguantó: una noche oyó los tambores enemigos y dejó su puesto. Al volver, Souma estaba muerto, y lo había matado la técnica del viento. Solo un alumno la dominaba, así que todos lo señalaron a él.',
      claves: ['dejó su puesto', 'Souma estaba muerto']
    },
    {
      tipo: 'parrafo',
      texto:
        'Huyó para buscar al verdadero culpable, con sus antiguos compañeros detrás. El último en alcanzarlo fue Yone. Pelearon, ganó el viento de Yasuo, y Yone murió sin perdonarlo.',
      claves: [['Yone murió sin perdonarlo', 'rojo']]
    },
    {
      tipo: 'parrafo',
      texto:
        'La respuesta llegó tarde. Riven, una guerrera que había dejado las filas de Noxus, quería destruir su espada, y por accidente eso le costó la vida al maestro. Yasuo no era el asesino. Pero sí abandonó a Souma, y sí mató a su hermano.',
      claves: ['Riven', 'por accidente']
    },
    { tipo: 'titulo', texto: 'Yone vuelve con máscara' },
    {
      tipo: 'parrafo',
      texto:
        'Durante casi siete años Yone fue solo eso, el muerto en la historia de otro. Riot cuenta que pensó en decir que nunca había muerto y descartó la idea, porque le quitaba peso a lo que vivieron los dos. Prefirió contar qué pasó después.',
      claves: ['el muerto en la historia de otro']
    },
    {
      tipo: 'parrafo',
      texto:
        'En el reino espiritual lo atacó un azakana, una especie de demonio menor que vive de las malas emociones de la gente. Yone le quitó la espada y lo atravesó con ella. Despertó entre los vivos con esa espada roja en la mano y la cara del demonio pegada a la suya. Desde entonces caza a otros azakana para averiguar el nombre del que trae encima.',
      claves: ['un azakana', 'espada roja']
    },
    {
      tipo: 'parrafo',
      texto:
        'Los hermanos se volvieron a ver en un festival, cuando otro azakana quiso devorar a Yasuo y un enmascarado se metió a salvarlo. Era Yone. No buscó venganza: lo dejó ir.',
      claves: [['lo dejó ir', 'verde']]
    },
    { tipo: 'titulo', texto: 'Su historia también se juega' },
    {
      tipo: 'lista',
      puntos: [
        {
          titulo: 'La misma escuela',
          texto:
            'Tempestad de Acero, de Yasuo, y Acero Letal, de Yone, funcionan parecido: pegas dos veces y la siguiente levanta al rival con viento.'
        },
        {
          titulo: 'Un alma que sale del cuerpo',
          texto: 'Con Alma Desatada, el espíritu de Yone se adelanta a pelear y luego regresa a donde dejó el cuerpo.'
        },
        {
          titulo: 'Hechos para jugar juntos',
          texto:
            'Último Aliento, la definitiva de Yasuo, necesita a alguien en el aire. Yone puede levantarlo por él.'
        }
      ]
    },
    {
      tipo: 'parrafo',
      texto:
        'Riot también tenía un motivo práctico: en 2020 decía que Yasuo era el campeón más elegido del juego, y quería darles otra opción a quienes lo jugaban. ¿Tú con cuál de los dos te quedas? Cuéntanos en el Discord de la liga.',
      claves: ['el campeón más elegido', ['con cuál de los dos te quedas', 'verde']]
    }
  ],
  fuentes: [
    { nombre: 'Biografía oficial de Yasuo (Riot Games)', href: 'https://universe.leagueoflegends.com/es_MX/story/champion/yasuo/' },
    { nombre: 'Biografía oficial de Yone (Riot Games)', href: 'https://universe.leagueoflegends.com/es_MX/story/champion/yone/' },
    { nombre: 'Biografía oficial de Riven (Riot Games)', href: 'https://universe.leagueoflegends.com/es_MX/story/champion/riven/' },
    { nombre: 'Campeón a fondo: Yone (Riot Games)', href: 'https://www.leagueoflegends.com/es-mx/news/dev/campeon-a-fondo-yone/' },
    {
      nombre: 'Notas de la versión 10.16 (Riot Games)',
      href: 'https://www.leagueoflegends.com/en-us/news/game-updates/patch-10-16-notes/'
    }
  ]
}

export default cuerpo
