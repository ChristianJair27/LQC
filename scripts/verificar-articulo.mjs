/* Revisa un artículo del blog ANTES de publicarlo. Lo corre la publicación semanal automática:
   si algo falla, sale con código 1 y ese artículo no se publica.

     npm run blog:verificar -- <slug>

   No puede saber si un dato es cierto: eso lo revisa quien escribe, leyendo las fuentes. Sí ataja lo
   que una máquina puede ver: medidas para Google, claves que no aparecen en el texto, imágenes y fuentes
   caídas, frases copiadas, temas repetidos y archivos tocados de más. Pide Node 22.18 o más nuevo. */
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { INDICE, urlImagen } from '../src/blog/indice.ts'

const slug = process.argv[2]
const fallas = []
const avisos = []
const exige = (bien, mensaje) => bien || fallas.push(mensaje)

const ficha = INDICE.find((a) => a.slug === slug)
if (!ficha || !existsSync(`src/blog/articulos/${slug}.ts`)) {
  console.error(`No existe el artículo «${slug}»: falta su ficha o su archivo.`)
  process.exit(1)
}
const cuerpoDe = async (s) => (await import(`../src/blog/articulos/${s}.ts`)).default
const textoDe = ({ bloques }) =>
  bloques
    .flatMap((b) =>
      b.tipo === 'parrafo' || b.tipo === 'titulo'
        ? [b.texto]
        : b.tipo === 'lista'
          ? b.puntos.flatMap((p) => [p.titulo, p.texto])
          : b.tipo === 'imagen'
            ? [b.pie]
            : []
    )
    .join('\n')
const palabras = (t) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .match(/[a-z0-9]+/g) ?? []
/* Grupos de 9 palabras seguidas: si uno coincide con la fuente, la frase está copiada. */
const grupos = (t, n = 9) => {
  const p = palabras(t)
  return new Set(p.slice(0, Math.max(0, p.length - n + 1)).map((_, i) => p.slice(i, i + n).join(' ')))
}

const cuerpo = await cuerpoDe(slug)
const texto = textoDe(cuerpo)

// Ficha
exige(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug), 'El slug solo lleva minúsculas, números y guiones.')
exige(INDICE.filter((a) => a.slug === slug).length === 1, 'El slug está repetido.')
exige(INDICE[0].slug === slug, 'El artículo nuevo va primero en INDICE.')
exige(!ficha.borrador, 'Sigue marcado como borrador.')
exige(ficha.tituloSeo.length <= 60 && ficha.tituloSeo.endsWith(' | LQC'), `tituloSeo: ${ficha.tituloSeo.length} caracteres (máximo 60, con « | LQC»).`)
exige(ficha.descripcion.length >= 90 && ficha.descripcion.length <= 160, `descripcion: ${ficha.descripcion.length} caracteres (de 90 a 160).`)
const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date())
exige(ficha.fecha === hoy, `La fecha es ${ficha.fecha} y hoy en Querétaro es ${hoy}.`)
exige(INDICE[1]?.categoria !== ficha.categoria || INDICE[2]?.categoria !== ficha.categoria, 'Tercer artículo seguido de la misma categoría.')
exige(!INDICE.slice(1).some((a) => a.imagen.campeon === ficha.imagen.campeon), 'Otro artículo ya usa esa portada.')

// Cuerpo
const largo = palabras(texto).length
exige(largo >= 350 && largo <= 1000, `Tiene ${largo} palabras (de 350 a 1000).`)
exige(cuerpo.bloques[0]?.tipo === 'parrafo', 'El primer bloque tiene que ser un párrafo.')
exige(cuerpo.bloques.filter((b) => b.tipo === 'titulo').length >= 2, 'Faltan subtítulos (mínimo 2).')
for (const b of cuerpo.bloques) {
  if (b.tipo !== 'parrafo') continue
  for (const c of b.claves ?? []) {
    const clave = typeof c === 'string' ? c : c[0]
    exige(b.texto.includes(clave), `La clave «${clave}» no aparece en su párrafo.`)
  }
}
exige(!/[\u00c2\u00c3\ufffd]/.test(JSON.stringify([ficha, cuerpo])), 'Hay acentos rotos.')
exige(!/\bTODO\b|\b[Ll]orem ipsum\b|modelo de lenguaje/.test(texto), 'Quedó texto de relleno.')

// Contra los demás artículos
const mios = grupos(texto)
for (const otro of INDICE.filter((a) => a.slug !== slug)) {
  const repetidos = [...grupos(textoDe(await cuerpoDe(otro.slug)))].filter((g) => mios.has(g))
  exige(repetidos.length === 0, `Repite frases de «${otro.slug}»: ${repetidos[0]}`)
}

// Fuentes
exige(cuerpo.fuentes.length >= 2, 'Faltan fuentes (mínimo 2).')
const pedir = (url) => fetch(url, { signal: AbortSignal.timeout(25_000), headers: { 'user-agent': 'Mozilla/5.0' } })
/* Las páginas y los JSON de Riot traen letras como «\\u00e1». */
const limpiar = (html) =>
  html
    .replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
for (const { nombre, href } of cuerpo.fuentes) {
  if (href.startsWith('/')) continue
  exige(href.startsWith('https://'), `La fuente «${nombre}» no usa https.`)
  /* Universe arma la página en el navegador; el texto de la biografía está en su JSON. */
  const bio = href.match(/universe\.leagueoflegends\.com\/([a-z]{2}_[A-Z]{2})\/story\/champion\/([a-z]+)/)
  const url = bio ? `https://universe-meeps.leagueoflegends.com/v1/${bio[1].toLowerCase()}/champions/${bio[2]}/index.json` : href
  try {
    const r = await pedir(url)
    if (r.status === 404 || r.status === 410) fallas.push(`La fuente «${nombre}» no existe (${r.status}).`)
    else if (!r.ok) avisos.push(`No pude leer «${nombre}» (${r.status}): revisarla a mano.`)
    else {
      const copiadas = [...grupos(limpiar(await r.text()))].filter((g) => mios.has(g))
      exige(copiadas.length === 0, `Frase copiada de «${nombre}»: ${copiadas[0]}`)
    }
  } catch (e) {
    avisos.push(`No pude leer «${nombre}» (${e.cause?.code ?? e.name}): revisarla a mano.`)
  }
}

// Imágenes
for (const imagen of [ficha.imagen, ...cuerpo.bloques.filter((b) => b.tipo === 'imagen').map((b) => b.imagen)]) {
  exige(imagen.alt.length >= 15, `Falta describir la imagen de ${imagen.campeon}.`)
  const r = await pedir(urlImagen(imagen)).catch(() => null)
  exige(r?.ok && r.headers.get('content-type')?.startsWith('image/'), `No existe la imagen de «${imagen.campeon}».`)
}

/* La publicación automática solo agrega un artículo: nunca toca el resto del sitio. */
const cambios = execFileSync('git', ['status', '--porcelain', '--untracked-files=all'], { encoding: 'utf8' })
  .split('\n')
  .filter(Boolean)
  .map((l) => l.slice(3))
const permitidos = ['src/blog/indice.ts', `src/blog/articulos/${slug}.ts`]
const deMas = cambios.filter((c) => !permitidos.includes(c))
exige(deMas.length === 0, `Hay archivos cambiados que no son del artículo: ${deMas.join(', ')}`)
const quitadas = execFileSync('git', ['diff', 'HEAD', '--numstat', '--', 'src/blog/indice.ts'], { encoding: 'utf8' }).split('\t')[1]
exige(!quitadas || quitadas === '0', 'indice.ts perdió líneas: solo se agrega la ficha nueva.')

for (const a of avisos) console.log(`AVISO  ${a}`)
for (const f of fallas) console.log(`FALLA  ${f}`)
console.log(fallas.length ? `\nNO PUBLICAR «${slug}»: ${fallas.length} falla(s).` : `\nOK «${slug}»: ${largo} palabras, ${cuerpo.fuentes.length} fuentes.`)
process.exit(fallas.length ? 1 : 0)
