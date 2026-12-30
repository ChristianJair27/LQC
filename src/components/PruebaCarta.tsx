import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { squareUrl, VERSION_FALLBACK } from '../lib/datadragon'
import type { Campeon } from '../lib/datadragon'
import { urlImagen } from '../blog/indice'
import { INSCRIPCIONES_ABIERTAS } from '../lib/inscripciones'
import { AvisoRiot } from './blog/PiezasBlog'
import { MARCADOR_CAMPO, MARCADOR_CAMPO_OK, MARCADOR_ENLACE_PLACA, MARCADOR_LEVANTA } from './clasesMarcador'
import './placa.css'

/* «ARMA TU CARTA» DE LA PORTADA (2026-12-30): la carta se prueba ahí mismo. Se escribe el nick, se toca
   un campeón y la muestra cambia; «Terminar mi carta» abre /carta con las dos cosas ya puestas (van en
   el `state` de la ruta, no en la dirección). La muestra copia la composición del PNG vertical de
   Carta.tsx: arte arriba, fundido, logo, barra, nick y campeón. Si cambia allá, cambia acá.
   Arte oficial de Riot, del mismo CDN que /carta y el Blog: por eso lleva <AvisoRiot>, no quitarlo. */

const CAMPEONES: Campeon[] = [
  { id: 'Ashe', name: 'Ashe' },
  { id: 'Yasuo', name: 'Yasuo' },
  { id: 'Ezreal', name: 'Ezreal' },
  { id: 'Garen', name: 'Garen' },
  { id: 'Thresh', name: 'Thresh' },
  { id: 'Leona', name: 'Leona' }
]

/* El mismo tope que /carta. */
const MAX_NICK = 16

const ETIQUETA = 'block font-heading text-[19px] font-extrabold leading-[1.25] tracking-normal text-white md:text-[22px]'

/* Una imagen que no carga se esconde: queda el fondo azul, sin icono roto. */
const esconder = (e: React.SyntheticEvent<HTMLImageElement>) => {
  e.currentTarget.style.visibility = 'hidden'
}

export default function PruebaCarta() {
  const [nick, setNick] = useState('')
  const [campeon, setCampeon] = useState(CAMPEONES[0])
  const navegar = useNavigate()

  const visible = nick.trim() || 'Tu nick'
  const arte = urlImagen({ campeon: campeon.id, alt: '' })
  const estado = { nick: nick.trim(), campeon }

  return (
    <>
      <div data-tono="cian" className="placa [filter:none]! [--corte:22px]!">
        {/* El arte elegido, desenfocado, tiñe toda la placa. */}
        <div className="placa-recorte" aria-hidden="true">
          <img
            key={campeon.id}
            src={arte}
            alt=""
            loading="lazy"
            onError={esconder}
            className="prueba-entra absolute inset-0 size-full scale-110 object-cover blur-[14px]"
          />
          <span className="absolute inset-0 bg-gradient-to-t from-[#010d22] from-60% to-[#010d22]/25 md:bg-gradient-to-r md:from-50%" />
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-[24px] px-[16px] pt-[22px] pb-[18px] min-[360px]:px-[20px] md:grid-cols-[minmax(0,1fr)_auto] md:gap-[36px] md:p-[36px] lg:gap-[64px] lg:px-[52px] lg:py-[44px]">
          {/* LA CARTA. Repite lo que se elige al lado: para el lector de pantalla sobra. */}
          <div className="mx-auto md:order-last lg:pr-[24px]" aria-hidden="true">
            <div className="@container relative aspect-[9/16] w-[204px] md:w-[236px] overflow-hidden border-2 border-lqc-accent bg-[linear-gradient(170deg,#0066ff,#0a1420_70%)] shadow-[0_9px_0_#00395c,0_26px_40px_rgba(0,0,0,0.75)] lg:w-[290px] lg:rotate-[2.5deg]">
              <img
                key={campeon.id}
                src={arte}
                alt=""
                loading="lazy"
                onError={esconder}
                className="prueba-entra absolute inset-x-0 top-0 h-[70%] w-full object-cover"
              />
              <span className="absolute inset-x-0 top-[38%] h-[33%] bg-gradient-to-t from-[#0a1420] to-transparent" />
              <span className="absolute inset-x-0 bottom-0 top-[70%] bg-[#0a1420]" />
              <span className="carta-brillo absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/20 to-transparent" />

              <img
                src="/assets/lqc-logo-recorte.webp"
                alt=""
                loading="lazy"
                className="absolute left-[8%] top-[72%] h-[5%] w-auto"
              />
              <div className="absolute inset-x-[8%] bottom-[6%] flex min-h-[14%] items-stretch gap-[10px]">
                <span className="w-[5px] shrink-0 bg-gradient-to-t from-lqc-500 to-lqc-accent" />
                <div className="flex min-w-0 flex-1 flex-col justify-center">
                  <p
                    className="truncate font-heading font-black leading-[1.2] text-white"
                    style={{ fontSize: `min(14cqw, ${(84 / Math.max(visible.length, 6)).toFixed(2)}cqw)` }}
                  >
                    {visible}
                  </p>
                  <p className="mt-[2px] text-[15px] md:text-[17px] font-bold leading-[1.2] text-lqc-accent lg:text-[20px]">{campeon.name}</p>
                </div>
              </div>
            </div>
          </div>

          <form
            className="relative min-w-0"
            onSubmit={(e) => {
              e.preventDefault()
              navegar('/carta', { state: estado })
            }}
          >
            <label htmlFor="prueba-nick" className={ETIQUETA}>
              Escribe tu nick
            </label>
            <input
              id="prueba-nick"
              type="text"
              value={nick}
              onChange={(e) => setNick(e.target.value)}
              maxLength={MAX_NICK}
              placeholder="Tu nick"
              autoComplete="off"
              spellCheck={false}
              className={`${MARCADOR_CAMPO} ${MARCADOR_CAMPO_OK} mt-[10px] px-[16px]`}
            />

            <p id="prueba-campeon" className={`${ETIQUETA} mt-[20px]`}>
              Elige tu campeón
            </p>
            <div role="group" aria-labelledby="prueba-campeon" className="mt-[10px] grid grid-cols-3 gap-[10px] lg:grid-cols-6">
              {CAMPEONES.map((c) => {
                const elegido = c.id === campeon.id
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={elegido}
                    onClick={() => setCampeon(c)}
                    className={`relative flex flex-col overflow-hidden rounded-[10px] border-[3px] bg-none p-0! text-center font-sans text-[14px]! font-bold! leading-none tracking-normal text-white transition-[border-color,background-color] duration-200 hover:[transform:none] hover:shadow-none focus-visible:outline-hidden focus-visible:ring-4 focus-visible:ring-white ${
                      elegido ? 'border-lqc-accent bg-lqc-500' : 'border-lqc-500/60 bg-[#04204a] hover:border-lqc-300'
                    }`}
                  >
                    <img
                      src={squareUrl(c.id, VERSION_FALLBACK)}
                      alt=""
                      width={120}
                      height={120}
                      loading="lazy"
                      onError={esconder}
                      className="aspect-[4/3] w-full object-cover md:aspect-square"
                    />
                    <span className="w-full py-[8px]">{c.name}</span>
                  </button>
                )
              })}
            </div>

            <div
              data-tono="cian"
              className={`placa ${INSCRIPCIONES_ABIERTAS ? 'placa-chica' : 'placa-solida'} mt-[20px] ${MARCADOR_LEVANTA}`}
            >
              <Link
                to="/carta"
                state={estado}
                className={`${MARCADOR_ENLACE_PLACA} min-h-[60px]! px-[12px]! text-[17px]! min-[360px]:text-[19px]!`}
              >
                Terminar mi carta
                <ChevronRight className="size-[24px] shrink-0" strokeWidth={3} aria-hidden="true" />
              </Link>
            </div>
            <p className="mt-[14px] text-pretty text-[15px] font-medium leading-[1.5] text-white md:text-[16px]">
              Ahí están todos los campeones y la descarga para tus redes.
            </p>
          </form>
        </div>
      </div>

      <div className="mt-[20px]">
        <AvisoRiot obra="La carta de la LQC fue creada" />
      </div>
    </>
  )
}
