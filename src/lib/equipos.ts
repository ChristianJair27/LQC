/* DATOS VISUALES DE CADA EQUIPO: logo autoalojado y color de acento.

   `datosDeEquipo(nombre)` recibe el nombre TAL COMO LO ESCRIBE ATAK (clasificación, bracket)
   y devuelve `{ logo?, acento, fondoOpaco? }`. Un nombre que no está en la tabla —el split
   siguiente, o uno que ATAK escriba distinto— devuelve solo el acento por defecto: sin logo
   (el monograma lo pone el componente) y en el cian de la casa.

   DE DÓNDE SALE ESTO. La API pública de ATAK trae `teams[].logoUrl` (una URL a atakgg) pero
   no colores, y el sitio no lee ese campo: para este split, ya cerrado, los logos se
   autoalojan. Se exportaron a mano de ATAK el 2026-12-09 (Kister): un PNG de 256 px por
   equipo y `colorFromLogo`, el tono dominante del logo CALCULADO ese día como punto de
   partida — NO es un color oficial del equipo, ni está guardado en ATAK. Los logos viven en
   `public/equipos/<slug>.webp`, a 128 px salvo `2-dope.webp`, a 256 por el emblema del
   campeón; NO se hotlinkea atakgg, porque el dominio puede cambiar. Desde el split siguiente,
   la idea es leer `teams[].logoUrl` (ver AGENTS.md). Faltan los de BreakersStorm, CT&S y
   Los Forjadores.

   LA CLAVE es el SLUG del nombre (`slugEquipo`), el mismo con el que se llama el archivo del
   logo: minúsculas, sin acentos, y cualquier tramo que no sea letra o dígito —espacios, «&»,
   puntos— pasa a un solo guion. Así «CT&S» → `ct-s` y «Nephyx  Esports» → `nephyx-esports`.
   Los 19 nombres reales del Split Otoño 2026 (los 18 de `/standings` más Game Over Qro, baja
   voluntaria, que solo sale en `/bracket` y en `teams`) se verificaron contra la API el
   2026-12-11 y empatan todos.

   EL ACENTO SE PINTA COMO TEXTO (el kicker del campeón, mono de 11–12 px), así que tiene que
   dar ≥ 4,5:1 contra el fondo real de la tarjeta. Hay dos clases de acento:
     · DERIVADO (`colorLogo`): el `colorFromLogo` de ATAK con la luminosidad HSL SUBIDA lo
       justo —mismo matiz y saturación— hasta pasar 4,5:1 contra `FONDO_ACENTO`. Si ya pasa,
       queda igual. Por eso los rojos oscuros salen claros: es el precio de ser legibles.
     · CURADO (`curado`): un token de la paleta del sitio, elegido a mano. Va así cuando el
       color del logo es morado (regla «sin morado», AGENTS.md: matiz HSL de 255° a 300°), o
       cuando no hay color —logo blanco sin `colorFromLogo`, o directamente sin logo—. El
       porqué de cada uno va al lado. De la paleta solo entran los que pasan 4,5:1:
       `lqc-accent`, `lqc-metal`, `lqc-50`, `lqc-100` y `lqc-200` (`lqc-300` da 4,2:1).
   Para sumar un equipo: su slug, `logo: true` si hay archivo, y `colorLogo` o `curado`.
   Un `colorLogo` morado no rompe nada: cae en el acento por defecto (ver `acentoDesdeLogo`).

   Va en hex y por estilo en línea, nunca como clase de Tailwind: `conAlfa` (Campeon.tsx) le
   pega el alfa al final. */

/* `lqc-accent`. Un equipo desconocido se ve exactamente como antes de que existiera la tabla. */
const ACENTO_POR_DEFECTO = '#00d4ff'

/* ¿Es el acento de respaldo? El hover del campeón no cambia ningún color con él: usar esto y no
   repetir el hex, así las dos cosas no se separan. */
export function esAcentoPorDefecto(hex: string): boolean {
  return hex.toLowerCase() === ACENTO_POR_DEFECTO
}

/* Tokens de la paleta (index.css) que pasan 4,5:1 contra `FONDO_ACENTO`. */
const LQC_ACCENT = '#00d4ff'
const LQC_METAL = '#e0f7ff'
const LQC_50 = '#e6f0ff'
const LQC_100 = '#cce0ff'
const LQC_200 = '#99c2ff'

/* EL FONDO CONTRA EL QUE SE MIDE EL ACENTO: el píxel MÁS CLARO detrás del kicker de
   `BloqueCampeon` (portada), que es el peor caso del sitio. Medido en Chrome el 2026-12-11 a
   375, 768 y 1440 px, con el texto transparente, la animación congelada y los dos halos de
   `.lqc-lienzo::before` forzados a su pico en toda la ventana —como son `fixed`, lo que
   queda detrás del kicker depende del scroll; así se cubre cualquier posición—. El peor fue
   375 px: #01416c (luminancia 0,0487), contando las franjas del decorado y el halo del
   equipo detrás del emblema. El kicker de `LineaCampeon` (/torneos) es más oscuro en los tres
   anchos (máx. #002d47). Si cambia el fondo de esas tarjetas o del lienzo, se vuelve a medir. */
const FONDO_ACENTO = '#01416c'
const CONTRASTE_MINIMO = 4.5

type Entrada = { logo?: true; fondoOpaco?: true } & ({ colorLogo: string } | { curado: string })

/* Clave: slug. Al lado, el nombre como lo escribe ATAK. */
const EQUIPOS: Record<string, Entrada> = {
  '2-dope': { logo: true, colorLogo: '#fc009b' }, //                2 DOPE
  axolotl: { logo: true, colorLogo: '#6991bc' }, //                 Axolotl
  breakersstorm: { curado: LQC_ACCENT }, //                         BreakersStorm — sin logo: relámpago, el cian de la casa
  'ct-s': { curado: LQC_200 }, //                                   CT&S — sin logo: acero frío
  dinoratas: { logo: true, colorLogo: '#af261e' }, //               DinoRatas
  'false-promise-gaming': {
    logo: true,
    fondoOpaco: true, //                                            cuadro negro
    curado: LQC_200 //                                              False Promise Gaming — logo morado (#463666, 260°): el azul lavanda más cercano al «PROMISE»
  },
  'galaxy-gaming': { logo: true, curado: LQC_100 }, //              Galaxy Gaming — logo blanco, sin color: luz de estrella
  'game-over-qro': { logo: true, colorLogo: '#d28029' }, //         Game Over Qro
  'heralds-of-cthulhu': { logo: true, curado: LQC_ACCENT }, //      Heralds Of Cthulhu — logo morado (#4c1c65, 280°): aguamarina, tira al verde de sus letras
  hive: { logo: true, colorLogo: '#2878e1' }, //                    Hive
  'los-forjadores': { curado: LQC_METAL }, //                       Los Forjadores — sin logo: metal de fragua
  'los-rokosos': { logo: true, curado: LQC_50 }, //                 Los Rokosos — logo blanco, sin color
  'mythical-dragons': { logo: true, fondoOpaco: true, colorLogo: '#bc4a28' }, // Mythical Dragons — cuadro blanco
  'nephyx-esports': { logo: true, colorLogo: '#ef0202' }, //        Nephyx Esports
  raku: { logo: true, curado: LQC_METAL }, //                       RAKU — logo blanco, sin color
  requiem: { logo: true, colorLogo: '#741010' }, //                 Requiem
  rev505: { logo: true, colorLogo: '#941a17' }, //                  REV505
  'the-town-boys': { logo: true, colorLogo: '#a2070a' }, //         The Town Boys
  tlacuaches: { logo: true, fondoOpaco: true, colorLogo: '#c93584' } // Tlacuaches — ilustración a sangre
}

/* NFD y fuera las marcas combinantes (acentos), minúsculas, y cada tramo que no sea letra
   ASCII o dígito pasa a un guion; sin guiones en las puntas. */
function slugEquipo(nombre: string): string {
  return nombre
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/* ¿Dos nombres son el MISMO equipo? (2026-12-20) Con el slug, que es la clave con la que ya se
   buscan logo y acento: da igual un espacio de más, una mayúscula o un acento («Nephyx  Esports»,
   «2 dope»). Lo usan la clasificación (el trofeo del campeón) y el cuadro de playoffs (el camino
   del campeón), que comparan el nombre de `/standings` o de cada serie con el de la final; antes
   comparaban con `===`. Un slug vacío (nombre sin letras ni dígitos) no empata con nada. */
export function mismoEquipo(a: string, b: string): boolean {
  const slug = slugEquipo(a)
  return slug !== '' && slug === slugEquipo(b)
}

/* ── Color: luminancia y contraste WCAG 2, y HSL ida y vuelta. ── */

type Rgb = [number, number, number]

function hexARgb(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function rgbAHex(rgb: Rgb): string {
  return '#' + rgb.map((c) => c.toString(16).padStart(2, '0')).join('')
}

function luminancia(rgb: Rgb): number {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contraste(a: Rgb, b: Rgb): number {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x)
  return (claro + 0.05) / (oscuro + 0.05)
}

/* Matiz en grados [0, 360), saturación y luminosidad en [0, 1]. */
function rgbAHsl([r, g, b]: Rgb): [number, number, number] {
  const [rr, gg, bb] = [r / 255, g / 255, b / 255]
  const max = Math.max(rr, gg, bb)
  const min = Math.min(rr, gg, bb)
  const l = (max + min) / 2
  const d = max - min
  if (d === 0) return [0, 0, l]
  const s = d / (1 - Math.abs(2 * l - 1))
  const h =
    max === rr ? ((gg - bb) / d + 6) % 6 : max === gg ? (bb - rr) / d + 2 : (rr - gg) / d + 4
  return [h * 60, s, l]
}

function hslARgb(h: number, s: number, l: number): Rgb {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = l - c / 2
  const [r, g, b] =
    h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]
  return [r, g, b].map((v) => Math.round((v + m) * 255)) as Rgb
}

/* La franja morada de la regla «sin morado», en matiz HSL. */
function esMorado(h: number): boolean {
  return h >= 255 && h <= 300
}

const FONDO_RGB = hexARgb(FONDO_ACENTO)

/* Sube la luminosidad HSL en pasos de medio punto, conservando matiz y saturación, hasta
   que el color YA REDONDEADO a hex dé el mínimo contra el fondo. Si ya lo da, sale igual.
   Un morado no se aclara: cae en el acento por defecto, porque aclararlo lo deja morado. */
function acentoDesdeLogo(hex: string): string {
  const rgb = hexARgb(hex)
  const [h, s, l] = rgbAHsl(rgb)
  if (esMorado(h)) return ACENTO_POR_DEFECTO
  for (let paso = 0; l + paso * 0.005 <= 1; paso++) {
    const candidato = paso === 0 ? rgb : hslARgb(h, s, Math.min(1, l + paso * 0.005))
    if (contraste(candidato, FONDO_RGB) >= CONTRASTE_MINIMO) return rgbAHex(candidato)
  }
  return '#ffffff'
}

/* El FONDO de la tarjeta con un velo del propio acento encima: `FONDO_ACENTO` mezclado hacia
   `acento` en la proporción `alfa`. Es el fondo real detrás del nombre en el hover del campeón,
   donde las franjas del acento (al 10 %) pasan por detrás de las letras y lo ACLARAN: medido
   a 375 px con 2 DOPE, el píxel más claro bajo el nombre fue (27,66,114), más claro que
   #01416c, y contra él el acento crudo daba 4,31:1. Con este fondo como referencia,
   `acentoLegible` deja margen (#01416c + 10 % de #ff7acc da (26,71,118), algo más claro que lo
   medido). El panel de /torneos (`LineaCampeon`, `bg-black/40`) es más oscuro que esa tarjeta
   —(25,52,84) medido junto a las letras con 2 DOPE—, así que la misma referencia lo deja del
   lado seguro. Un hex mal formado devuelve el fondo sin velo. */
export function fondoConVelo(acento: string, alfa: number): string {
  if (!/^#[0-9a-f]{6}$/i.test(acento)) return FONDO_ACENTO
  const f = hexARgb(FONDO_ACENTO)
  const a = hexARgb(acento)
  return rgbAHex(f.map((c, i) => Math.round(c + (a[i] - c) * alfa)) as Rgb)
}

/* EL ACENTO HECHO LEGIBLE COMO TEXTO GRANDE, mezclándolo hacia blanco (2026-12-16). Lo usa el
   hover del campeón (`BloqueCampeon` y `LineaCampeon`, vía `hoverDelCampeon` en Campeon.tsx), que pinta el nombre en un degradado
   blanco → acento y necesita que la punta de acento siga a ≥ 4,5:1 sobre la tarjeta.
   Corre EN RUNTIME sobre el `acento` que devuelve `datosDeEquipo`, no sobre una tabla
   precalculada: un acento curado no pasa por `acentoDesdeLogo`, y si alguien cambia un hex de
   la tabla, el resultado se recalcula solo.
   Distinto de `acentoDesdeLogo` a propósito: aquello sube la luminosidad HSL (conserva el
   matiz y satura hacia el pastel); esto MEZCLA en línea recta con blanco en sRGB, en pasos
   del 1 %, y se queda con la primera mezcla ya redondeada a hex que da el mínimo. Si el
   acento ya lo da, sale igual. Contra `FONDO_ACENTO` (el fondo por defecto) eso pasa con
   todos los de hoy, porque es el mínimo que ya garantiza `datosDeEquipo`; la cota en
   luminancia, L ≥ 0,394, vale solo para ese fondo. Contra el fondo velado que usa el campeón
   (`fondoConVelo`, abajo) 12 de los 19 acentos de hoy se mezclan un poco: 2 DOPE pasa de
   #ff7acc a #ff8dd3. Solo los cian, los azules curados y los metales salen igual.
   Un hex mal formado no lanza: sale blanco, que es legible siempre. */
export function acentoLegible(hex: string, fondo: string = FONDO_ACENTO, minimo: number = CONTRASTE_MINIMO): string {
  if (!/^#[0-9a-f]{6}$/i.test(hex) || !/^#[0-9a-f]{6}$/i.test(fondo)) return '#ffffff'
  const rgb = hexARgb(hex)
  const fondoRgb = hexARgb(fondo)
  for (let paso = 0; paso <= 100; paso++) {
    const t = paso / 100
    const mezcla = rgb.map((c) => Math.round(c + (255 - c) * t)) as Rgb
    if (contraste(mezcla, fondoRgb) >= minimo) return rgbAHex(mezcla)
  }
  return '#ffffff'
}

/* EL ACENTO COMO RELLENO DE UN BOTÓN CON TEXTO BLANCO (2026-12-17, el de felicitar al campeón,
   BotonFelicitar.tsx). Lo inverso de `acentoDesdeLogo`: BAJA la luminosidad HSL en pasos de
   medio punto, conservando matiz y saturación, hasta que el blanco dé `minimo` sobre el color
   ya redondeado a hex. Si ya lo da, sale igual.
   Por qué no sirve el acento tal cual: todos los de la tabla son CLAROS a propósito (≥ 4,5:1
   contra el fondo oscuro de la tarjeta, o sea luminancia ≥ 0,39), y sobre ellos el blanco no
   pasa de 2,4:1. Y por qué bajando la luminosidad HSL y no mezclando con negro: un acento
   aclarado hacia el pastel (el rosa de 2 DOPE, el metal) recupera su color vivo al bajar con la
   saturación entera; mezclado con negro quedaba gris sucio. Un acento sin saturación (un gris)
   sale gris: es su color. Un hex mal formado sale `lqc-700`, el azul del relleno de Twitch. */
export function rellenoDeAcento(hex: string, minimo: number): string {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return '#003d99'
  const blanco: Rgb = [255, 255, 255]
  const rgb = hexARgb(hex)
  const [h, s, l] = rgbAHsl(rgb)
  for (let paso = 0; l - paso * 0.005 >= 0; paso++) {
    const candidato = paso === 0 ? rgb : hslARgb(h, s, l - paso * 0.005)
    if (contraste(candidato, blanco) >= minimo) return rgbAHex(candidato)
  }
  return '#000000'
}

export type DatosEquipo = {
  /* Ruta pública del logo (`/equipos/<slug>.webp`). Ausente si el equipo no tiene. */
  logo?: string
  /* Hex de seis dígitos, ≥ 4,5:1 contra el fondo de la tarjeta del campeón. */
  acento: string
  /* El logo trae fondo propio (cuadro blanco, negro, ilustración a sangre) en vez de
     transparencia: el componente lo tiene que enmarcar, no apoyar sobre el fondo. */
  fondoOpaco?: boolean
}

export function datosDeEquipo(nombre: string): DatosEquipo {
  const slug = slugEquipo(nombre)
  const entrada = EQUIPOS[slug]
  if (entrada === undefined) return { acento: ACENTO_POR_DEFECTO }

  const datos: DatosEquipo = {
    acento: 'curado' in entrada ? entrada.curado : acentoDesdeLogo(entrada.colorLogo)
  }
  if (entrada.logo) datos.logo = `/equipos/${slug}.webp`
  if (entrada.fondoOpaco) datos.fondoOpaco = true
  return datos
}

/* Monograma del equipo: lo que se ve en lugar del logo cuando el equipo no tiene uno o la
   imagen falla (`LogoEquipo`), y el del emblema y la marca de agua del campeón (Campeon.tsx).
   Dos caracteres, letras o dígitos, nada más:
     · dos palabras o más → la inicial de las dos primeras: «2 DOPE» → «2D», «Nephyx
       Esports» → «NE»;
     · una sola palabra → sus dos primeros caracteres: «RAKU» → «RA», «CT&S» → «CT».
   `Array.from` y no `charAt`/`slice` sobre el string: cuenta por punto de código, así una
   letra fuera del plano básico no se parte en dos mitades ilegibles. Vacío si el nombre no
   trae ni una letra ni un dígito; el emblema pinta entonces un trofeo. */
export function iniciales(nombre: string): string {
  const palabras = nombre
    .split(/[\s._·-]+/)
    .map((p) => Array.from(p).filter((c) => /[\p{L}\p{N}]/u.test(c)))
    .filter((p) => p.length > 0)
  const [primera, segunda] = palabras
  if (primera === undefined) return ''
  const letras = segunda === undefined ? primera.slice(0, 2) : [primera[0], segunda[0]]
  return letras.join('').toLocaleUpperCase('es-MX')
}
