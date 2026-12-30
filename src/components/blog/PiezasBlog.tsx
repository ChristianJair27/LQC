import { Link } from 'react-router-dom'
import { ArrowRight, Info } from 'lucide-react'
import { fechaLarga, rutaDe, TONO_CATEGORIA, urlImagen } from '../../blog/indice'
import type { FichaArticulo, ImagenArticulo } from '../../blog/tipos'
import { MARCADOR_LEVANTA } from '../clasesMarcador'

/* Las piezas que comparten el índice (/blog) y cada artículo. */

const CORTE_CHIP = '[clip-path:polygon(7px_0,100%_0,100%_calc(100%_-_7px),calc(100%_-_7px)_100%,0_100%,0_7px)]'
const CHIP = `px-[11px] py-[7px] font-mono text-[12px] font-medium uppercase leading-none tracking-[0.08em] ${CORTE_CHIP}`
const COLOR_CATEGORIA = {
  Campeones: 'bg-lqc-accent text-lqc-900',
  Esports: 'bg-[#0057db] text-white',
  Comunidad: 'bg-green-700 text-white'
} as const

/* Categoría, fecha y, si lo es, el aviso de borrador (que solo existe en desarrollo). */
export function DatosArticulo({ articulo, minutos }: { articulo: FichaArticulo; minutos?: number }) {
  return (
    <div className="flex flex-wrap items-center gap-x-[12px] gap-y-[8px]">
      <span className={`${CHIP} ${COLOR_CATEGORIA[articulo.categoria]}`}>{articulo.categoria}</span>
      {articulo.borrador && <span className={`${CHIP} bg-amber-300 text-black`}>Borrador</span>}
      <span className="text-[14px] font-medium text-lqc-100">
        <time dateTime={articulo.fecha}>{fechaLarga(articulo.fecha)}</time>
        {minutos !== undefined && ` · ${minutos} min de lectura`}
      </span>
    </div>
  )
}

/* La imagen dentro de una `.placa`, con su misma esquina cortada. La placa tiene que ser flex o
   `flow-root`: si no, el margen se sale de ella y se come el borde de arriba. */
export function ImagenPlaca({
  imagen,
  clase = '',
  primera = false
}: {
  imagen: ImagenArticulo
  clase?: string
  /* La de arriba de la página: se pide ya. Las demás esperan a estar cerca. */
  primera?: boolean
}) {
  return (
    <div className={`relative m-[2px] overflow-hidden ${clase}`}>
      <img
        src={urlImagen(imagen)}
        alt={imagen.alt}
        width={1280}
        height={720}
        loading={primera ? 'eager' : 'lazy'}
        fetchPriority={primera ? 'high' : 'auto'}
        decoding="async"
        className="size-full object-cover object-[50%_25%] transition-transform duration-500 group-hover:scale-[1.04]"
      />
    </div>
  )
}

/* Una tarjeta del índice. `destacada`: el artículo más nuevo, con la imagen al lado desde md. El
   enlace es el título y su ::after cubre la placa, así que toda la pieza se puede tocar. */
export function TarjetaArticulo({
  articulo,
  destacada = false,
  nivel: Titulo = 'h3'
}: {
  articulo: FichaArticulo
  destacada?: boolean
  nivel?: 'h2' | 'h3'
}) {
  return (
    <article
      data-tono={TONO_CATEGORIA[articulo.categoria]}
      className={`placa group flex flex-col ${MARCADOR_LEVANTA} ${destacada ? 'md:grid md:grid-cols-[1.15fr_1fr]' : ''}`}
    >
      <ImagenPlaca
        imagen={articulo.imagen}
        primera={destacada}
        clase={`aspect-[16/9] ${
          destacada
            ? '[clip-path:polygon(15px_0,100%_0,100%_100%,0_100%,0_15px)] md:aspect-auto md:min-h-[380px] md:[clip-path:polygon(15px_0,100%_0,calc(100%_-_44px)_100%,0_100%,0_15px)]'
            : '[clip-path:polygon(15px_0,100%_0,100%_100%,0_100%,0_15px)]'
        }`}
      />
      <div className={`flex flex-1 flex-col p-[18px] ${destacada ? 'md:justify-center md:p-9 md:pl-6' : 'md:p-6'}`}>
        <DatosArticulo articulo={articulo} />
        <Titulo
          className={`mt-[14px] text-balance font-heading font-extrabold leading-[1.22] tracking-normal text-white ${
            destacada ? 'text-[22px]! md:text-[32px]!' : 'text-[20px]! md:text-[21px]!'
          }`}
        >
          <Link
            to={rutaDe(articulo)}
            className="font-extrabold text-white after:inset-0 after:size-full after:bg-none hover:text-white focus-visible:outline-hidden focus-visible:after:inset-ring-3 focus-visible:after:inset-ring-white [position:static]"
          >
            {articulo.titulo}
          </Link>
        </Titulo>
        <p className={`mt-[10px] text-[16px] leading-[1.55] text-lqc-50 ${destacada ? 'md:text-[18px]' : ''}`}>
          {articulo.descripcion}
        </p>
        <span
          aria-hidden="true"
          className={`mt-auto flex items-center gap-[8px] pt-[16px] font-heading text-[16px] font-extrabold text-lqc-accent ${
            destacada ? 'md:mt-0 md:pt-[24px] md:text-[18px]' : ''
          }`}
        >
          Leer
          <ArrowRight className="size-[20px] transition-transform duration-200 group-hover:translate-x-[5px]" />
        </span>
      </div>
    </article>
  )
}

/* El aviso que pide Riot para usar sus recursos en un proyecto de fans
   (riotgames.com/es-419/informacion-legal). Va en el índice, en cada artículo y en «Arma tu carta» de la portada: no quitarlo. */
export function AvisoRiot({ obra = 'El blog de la LQC fue creado' }: { obra?: string }) {
  return (
    <p className="flex items-start gap-[10px] text-[14px] leading-[1.55] text-lqc-100">
      <Info className="mt-[2px] size-[18px] shrink-0 text-lqc-accent" aria-hidden="true" />
      <span>
        {obra} según la política de la «Sección de parloteo legal» de Riot Games, utilizando los
        recursos de Riot Games. Riot Games no apoya ni patrocina este proyecto. Ilustraciones: © Riot Games.
      </span>
    </p>
  )
}
