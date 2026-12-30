import { Suspense, use } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink, MessageCircle, Trophy } from 'lucide-react'
import { TextoConClaves } from '../components/Marcador'
import {
  MARCADOR_ENLACE_PLACA,
  MARCADOR_FRASE,
  MARCADOR_LEVANTA,
  MARCADOR_ROTULO,
  MARCADOR_SUBTITULO
} from '../components/clasesMarcador'
import { AvisoRiot, DatosArticulo, ImagenPlaca, TarjetaArticulo } from '../components/blog/PiezasBlog'
import { ARTICULOS, TONO_CATEGORIA } from '../blog/indice'
import type { Bloque, CuerpoArticulo, FichaArticulo } from '../blog/tipos'
import { DISCORD_URL } from '../lib/enlaces'
import '../components/placa.css'

/* Un archivo por artículo, que se baja al abrirlo. */
const CUERPOS = import.meta.glob<{ default: CuerpoArticulo }>('../blog/articulos/*.ts')

/* `use` necesita la MISMA promesa en cada render. */
const pedidos = new Map<string, Promise<CuerpoArticulo>>()
function cuerpoDe(slug: string): Promise<CuerpoArticulo> {
  let pedido = pedidos.get(slug)
  if (!pedido) {
    pedido = CUERPOS[`../blog/articulos/${slug}.ts`]().then((m) => m.default)
    pedidos.set(slug, pedido)
  }
  return pedido
}

const palabrasDe = (b: Bloque) =>
  (b.tipo === 'parrafo' || b.tipo === 'titulo'
    ? b.texto
    : b.tipo === 'lista'
      ? b.puntos.map((p) => `${p.titulo} ${p.texto}`).join(' ')
      : ''
  ).split(/\s+/).length

/* 200 palabras por minuto. */
const minutosDe = (c: CuerpoArticulo) => Math.max(1, Math.round(c.bloques.reduce((n, b) => n + palabrasDe(b), 0) / 200))

const TEXTO = 'text-[17px] leading-[1.7] text-lqc-50 md:text-[19px]'
const CLAVE = 'font-bold text-lqc-accent'

function BloqueArticulo({ bloque, primero }: { bloque: Bloque; primero: boolean }) {
  switch (bloque.tipo) {
    case 'titulo':
      return <h2 className="titulo-marcador mt-[20px] md:mt-8">{bloque.texto}</h2>
    case 'parrafo':
      return (
        <p className={primero ? `${MARCADOR_FRASE} text-[20px]! leading-[1.42]! md:text-[26px]!` : TEXTO}>
          <TextoConClaves texto={bloque.texto} claves={bloque.claves ?? []} clase={CLAVE} />
        </p>
      )
    case 'imagen':
      return (
        <figure>
          <div data-tono="azul" className="placa flow-root">
            <ImagenPlaca
              imagen={bloque.imagen}
              clase="aspect-[16/9] [clip-path:polygon(15px_0,100%_0,100%_calc(100%_-_15px),calc(100%_-_15px)_100%,0_100%,0_15px)]"
            />
          </div>
          <figcaption className="mt-[14px] text-[14px] leading-normal text-lqc-100 md:text-[15px]">{bloque.pie}</figcaption>
        </figure>
      )
    case 'datos':
      return (
        <dl data-tono="cian" className="placa flex justify-around gap-[10px] px-[12px] py-[20px] md:py-8">
          {bloque.datos.map((d) => (
            <div key={d.nombre} className="flex flex-col-reverse items-center justify-end gap-[8px] text-center">
              <dt className={`${MARCADOR_ROTULO} max-w-[112px] text-[12px]! tracking-[0.04em]! md:max-w-none`}>{d.nombre}</dt>
              <dd className="whitespace-nowrap font-heading text-[28px] font-black leading-none text-white [text-shadow:0_2px_0_#0057db,0_0_18px_rgba(0,212,255,0.55)] max-[359px]:text-[24px] md:text-[46px]">
                {d.valor}
              </dd>
            </div>
          ))}
        </dl>
      )
    case 'lista': {
      const Lista = bloque.numerada ? 'ol' : 'ul'
      return (
        <Lista className="grid gap-[14px]">
          {bloque.puntos.map((p, i) => (
            <li key={p.titulo} data-tono="azul" className="placa placa-chica flex items-start gap-[14px] p-[16px] md:gap-5 md:p-5">
              {bloque.numerada && (
                <span
                  aria-hidden="true"
                  data-tono="azul"
                  className="placa placa-solida grid size-[42px] shrink-0 place-items-center font-heading text-[20px] font-black text-white"
                >
                  {i + 1}
                </span>
              )}
              <div className="min-w-0">
                <h3 className={bloque.numerada ? 'font-heading text-[18px]! font-extrabold leading-[1.25] tracking-normal text-white md:text-[20px]!' : `${MARCADOR_SUBTITULO} text-[17px]! normal-case! tracking-normal! md:text-[20px]!`}>
                  {p.titulo}
                </h3>
                <p className="mt-[6px] text-[16px] leading-[1.6] text-lqc-50 md:text-[17px]">{p.texto}</p>
              </div>
            </li>
          ))}
        </Lista>
      )
    }
  }
}

function Fuentes({ fuentes }: { fuentes: CuerpoArticulo['fuentes'] }) {
  const clase =
    'font-semibold text-[#8be9ff] underline decoration-lqc-accent/60 underline-offset-4 after:hidden hover:text-white'
  return (
    <section aria-labelledby="fuentes">
      <h2 id="fuentes" className={MARCADOR_SUBTITULO}>
        Fuentes
      </h2>
      <ul className="mt-[14px] grid gap-[10px] text-[15px] leading-[1.5]">
        {fuentes.map((f) => (
          <li key={f.href}>
            {f.href.startsWith('/') ? (
              <Link to={f.href} className={clase}>
                {f.nombre}
              </Link>
            ) : (
              <a href={f.href} target="_blank" rel="noopener noreferrer" className={clase}>
                {f.nombre}
                <ExternalLink className="ml-[6px] inline size-[15px]" aria-hidden="true" />
                <span className="sr-only"> (abre en pestaña nueva)</span>
              </a>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

function Cuerpo({ articulo }: { articulo: FichaArticulo }) {
  const cuerpo = use(cuerpoDe(articulo.slug))
  return (
    <>
      <DatosArticulo articulo={articulo} minutos={minutosDe(cuerpo)} />
      <div data-tono={TONO_CATEGORIA[articulo.categoria]} className="placa flow-root">
        <ImagenPlaca
          imagen={articulo.imagen}
          primera
          clase="aspect-[16/9] [clip-path:polygon(15px_0,100%_0,100%_calc(100%_-_15px),calc(100%_-_15px)_100%,0_100%,0_15px)]"
        />
      </div>
      <div className="mx-auto grid w-full max-w-[720px] gap-[22px] md:gap-7">
        {cuerpo.bloques.map((b, i) => (
          <BloqueArticulo key={i} bloque={b} primero={i === 0} />
        ))}

        <div className="mt-[10px] grid gap-[16px] sm:grid-cols-2">
          <div data-tono="verde" className={`placa placa-solida ${MARCADOR_LEVANTA}`}>
            <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" className={MARCADOR_ENLACE_PLACA}>
              <MessageCircle className="size-[20px] shrink-0" aria-hidden="true" />
              Coméntalo en Discord
              <span className="sr-only"> (abre en pestaña nueva)</span>
            </a>
          </div>
          <div data-tono="azul" className={`placa placa-solida ${MARCADOR_LEVANTA}`}>
            <Link to="/torneos" className={MARCADOR_ENLACE_PLACA}>
              <Trophy className="size-[20px] shrink-0" aria-hidden="true" />
              Ver el torneo
            </Link>
          </div>
        </div>

        <Fuentes fuentes={cuerpo.fuentes} />
        <AvisoRiot />
      </div>
    </>
  )
}

const VOLVER =
  'inline-flex w-fit items-center gap-[8px] py-[8px] text-[15px] font-semibold text-[#8be9ff] after:hidden hover:text-white focus-visible:outline-2 focus-visible:outline-lqc-accent'

/* El tamaño del <h1> va en el <span>: la base y la regla de teléfono de index.css le ganan. */
function TituloPagina({ children }: { children: string }) {
  return (
    <h1 className="bg-none [text-shadow:none]">
      <span className="block text-balance font-heading text-[length:clamp(27px,8vw,52px)] font-black leading-[1.12] tracking-normal text-white [text-shadow:0_2px_0_#0057db,0_10px_16px_rgba(0,0,0,0.7)]">
        {children}
      </span>
    </h1>
  )
}

export default function Articulo() {
  const { slug } = useParams()
  const articulo = ARTICULOS.find((a) => a.slug === slug)
  const otros = ARTICULOS.filter((a) => a.slug !== slug).slice(0, 2)

  return (
    <div className="min-h-screen text-white">
      <div className="relative z-10">
        <article className="container mx-auto grid max-w-[1008px] gap-[18px] px-6 pb-[34px] pt-[30px] md:gap-7 md:pb-16 md:pt-14">
          <Link to="/blog" className={VOLVER}>
            <ArrowLeft className="size-[18px]" aria-hidden="true" />
            Todo el blog
          </Link>
          <TituloPagina>{articulo ? articulo.titulo : 'Ese artículo no existe'}</TituloPagina>
          {articulo ? (
            <Suspense fallback={<div className="min-h-[120vh]" aria-hidden="true" />}>
              <Cuerpo articulo={articulo} />
            </Suspense>
          ) : (
            <p className={TEXTO}>Puede que el enlace esté incompleto o que lo hayamos quitado.</p>
          )}
        </article>

        {otros.length > 0 && (
          <section className="pb-[44px] md:pb-20">
            <div className="container mx-auto max-w-6xl px-6">
              <h2 className="titulo-marcador">Sigue leyendo</h2>
              <div className="mt-[22px] grid gap-[20px] md:mt-8 md:grid-cols-2 md:gap-7">
                {otros.map((a) => (
                  <TarjetaArticulo key={a.slug} articulo={a} />
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
