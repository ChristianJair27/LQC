import type { ComponentType } from 'react'
import { Link } from 'react-router-dom'
import {
  Cake,
  ChevronRight,
  CircleDollarSign,
  Lock,
  LockOpen,
  MapPin,
  MonitorPlay,
  ScrollText,
  Shuffle,
  Swords,
  Trophy,
  UserPlus,
  Users
} from 'lucide-react'
import HeroPagina from '../components/HeroPagina'
import IconoDiscord from '../components/IconoDiscord'
import { IconoFondo, IconoHexagonal, Letrero, TextoConClaves } from '../components/Marcador'
import { MARCADOR_ENLACE_PLACA, MARCADOR_LEVANTA } from '../components/clasesMarcador'
import { TONOS, type Tono } from '../components/tonos'
import { ESTADO_INSCRIPCION, FASES, MIENTRAS_TANTO, MODOS_ATAK, REQUISITOS, URL_TORNEOS_ATAK } from '../lib/comoJugar'
import { INSCRIPCIONES_ABIERTAS } from '../lib/inscripciones'

/* PÁGINA DE LLEGADA DESDE GOOGLE (2026-12-31): «torneo de LoL en Querétaro». No está en el menú (con 7
   ítems no cabe otro, ver AGENTS.md): se entra desde Google, Inicio, el pie y el chat de la copa. Los
   textos, en lib/comoJugar.ts. Ningún texto va suelto sobre el fondo: todo vive en una placa. */
const ICONOS_REQUISITOS = [Users, Cake, MapPin, CircleDollarSign]
const ICONOS_FASES = [Shuffle, Swords, Trophy]

/* La explicación de cada placa, hundida y con sus palabras clave en el color de la placa. */
function Explicacion({ texto, claves, tono }: { texto: string; claves: readonly string[]; tono: Tono }) {
  return (
    <p className={`hueco flex-1 border-l-4 p-[12px] text-[15px] font-medium leading-[1.5] text-white md:p-[16px] md:text-[17px] ${TONOS[tono].borde}`}>
      <TextoConClaves texto={texto} claves={claves} clase={`font-bold ${TONOS[tono].texto}`} />
    </p>
  )
}

/* Placa que es un enlace a otra página del sitio. */
function PlacaEnlace({
  a,
  icono: Icono,
  tono,
  titulo,
  detalle
}: {
  a: string
  icono: ComponentType<{ className?: string }>
  tono: Tono
  titulo: string
  detalle: string
}) {
  return (
    <div data-tono={tono} className={`placa placa-chica group ${MARCADOR_LEVANTA}`}>
      <Link
        to={a}
        className="flex h-full items-center gap-[14px] p-[14px] text-white after:hidden hover:text-white focus-visible:outline-hidden focus-visible:inset-ring-2 focus-visible:inset-ring-white md:p-[18px]"
      >
        <span data-tono="azul" className="placa placa-solida grid size-[46px] shrink-0 place-items-center" aria-hidden="true">
          <Icono className="size-[24px] text-white" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-heading text-[17px] font-extrabold leading-[1.25] md:text-[19px]">{titulo}</span>{' '}
          <span className={`mt-[3px] block text-[14px] font-semibold leading-[1.4] md:text-[15px] ${TONOS[tono].suave}`}>{detalle}</span>
        </span>
        <ChevronRight className={`size-[22px] shrink-0 ${TONOS[tono].texto}`} aria-hidden="true" />
      </Link>
    </div>
  )
}

/* Estado de la convocatoria y la acción de la página: Registro con ella abierta, Discord cerrada. */
function Convocatoria() {
  const tono: Tono = INSCRIPCIONES_ABIERTAS ? 'verde' : 'rojo'
  const Icono = INSCRIPCIONES_ABIERTAS ? LockOpen : Lock
  return (
    <div data-tono={tono} className="placa w-full max-w-[560px] p-[16px] text-left md:p-[24px]">
      <IconoFondo icono={Icono} tono={tono} />
      <div className="flex items-center gap-[14px] md:gap-[18px]">
        <IconoHexagonal icono={Icono} tono={tono} relieve />
        <div className="min-w-0">
          <h2 className="font-heading text-[19px] font-black uppercase leading-[1.2] tracking-normal text-white md:text-[25px]">
            {ESTADO_INSCRIPCION.estado}
          </h2>
          <p className={`mt-[4px] text-[15px] font-semibold leading-[1.45] md:text-[17px] ${TONOS[tono].suave}`}>
            <TextoConClaves texto={ESTADO_INSCRIPCION.texto} claves={['Discord', 'con su equipo']} clase="font-extrabold text-green-300" />
          </p>
        </div>
      </div>
      <div data-tono="verde" className={`placa placa-solida mt-[16px] md:mt-[20px] ${MARCADOR_LEVANTA}`}>
        {INSCRIPCIONES_ABIERTAS ? (
          <Link to={ESTADO_INSCRIPCION.href} className={MARCADOR_ENLACE_PLACA}>
            <UserPlus className="size-[20px] shrink-0" aria-hidden="true" />
            {ESTADO_INSCRIPCION.accion}
          </Link>
        ) : (
          <a href={ESTADO_INSCRIPCION.href} target="_blank" rel="noopener noreferrer" className={MARCADOR_ENLACE_PLACA}>
            <IconoDiscord className="size-[22px] shrink-0" />
            {ESTADO_INSCRIPCION.accion}
            <span className="sr-only"> (abre en pestaña nueva)</span>
          </a>
        )}
      </div>
    </div>
  )
}

export default function ComoJugar() {
  return (
    <div className="min-h-screen text-white">
      <div className="relative z-10">
        <HeroPagina
          kicker="Torneo de LoL en Querétaro"
          titulo="Compite"
          entrada={
            <>
              <span className="block [text-shadow:0_2px_0_#0057db,0_8px_12px_rgba(0,0,0,0.7)]">Arma tu equipo y juega la liga de</span>{' '}
              <span
                data-tono="cian"
                className="placa placa-solida mt-[12px] inline-block px-[14px] py-[12px] text-[length:clamp(17px,5.4vw,28px)] font-black uppercase leading-[1.15] text-white md:mt-[16px] md:px-[34px] md:py-[16px]"
              >
                League of Legends de Querétaro
              </span>
            </>
          }
          descripcion={
            <span className="flex flex-wrap items-center justify-center gap-x-[14px] gap-y-[10px] pt-[4px]">
              <Letrero piezas={[{ icono: Swords, colorIcono: 'text-lqc-accent', color: 'bg-lqc-600', texto: '5 contra 5' }]} />{' '}
              <Letrero piezas={[{ icono: MonitorPlay, colorIcono: 'text-green-300', color: 'bg-green-800', texto: 'En línea' }]} />{' '}
              <Letrero piezas={[{ icono: Trophy, color: 'bg-amber-400 text-[#001433]', texto: 'Gran final en vivo' }]} />
            </span>
          }
        >
          <Convocatoria />
        </HeroPagina>

        <section className="py-[30px] md:py-14">
          <div className="container mx-auto max-w-6xl px-6">
            <h2 className="titulo-marcador">Qué necesitas</h2>
            <ul className="mt-[22px] grid grid-cols-[minmax(0,1fr)] gap-[18px] md:mt-8 md:grid-cols-2 md:gap-7">
              {REQUISITOS.map(({ tono, titulo, cifra, nombre, texto, claves }, i) => (
                <li key={titulo} data-tono={tono} className="placa flex flex-col gap-[14px] p-[16px] md:gap-[20px] md:p-[24px]">
                  <IconoFondo icono={ICONOS_REQUISITOS[i]} tono={tono} />
                  <div className="flex items-center gap-[14px] md:gap-[18px]">
                    <IconoHexagonal icono={ICONOS_REQUISITOS[i]} tono={tono} relieve />
                    <h3 className="min-w-0 tracking-normal">
                      <span className={`block font-heading text-[34px] font-black leading-none md:text-[46px] ${TONOS[tono].texto} ${TONOS[tono].halo}`}>
                        {cifra}
                      </span>{' '}
                      <span className="mt-[5px] block font-heading text-[15px] font-extrabold uppercase leading-[1.2] text-white md:text-[18px]">
                        {nombre}
                      </span>
                    </h3>
                  </div>
                  <Explicacion texto={texto} claves={claves} tono={tono} />
                </li>
              ))}
            </ul>
            <div className="mt-[18px] md:mt-7">
              <PlacaEnlace
                a="/reglamento"
                icono={ScrollText}
                tono="cian"
                titulo="Reglamento oficial"
                detalle="Todas las reglas, antes de armar tu equipo"
              />
            </div>
          </div>
        </section>

        <section className="py-[30px] md:py-14">
          <div className="container mx-auto max-w-6xl px-6">
            <h2 className="titulo-marcador">Cómo se juega</h2>
            <ol className="mt-[22px] grid grid-cols-[minmax(0,1fr)] gap-[18px] md:mt-8 md:gap-7 lg:grid-cols-3">
              {FASES.map(({ tono, titulo, texto, claves }, i) => {
                const Icono = ICONOS_FASES[i]
                return (
                  <li key={titulo} data-tono={tono} className="placa flex flex-col gap-[14px] p-[16px] md:gap-[20px] md:p-[24px]">
                    <span className="placa-recorte" aria-hidden="true">
                      <span
                        className={`absolute -top-[16px] right-[10px] select-none font-heading text-[104px] font-black leading-none opacity-[0.18] md:text-[130px] ${TONOS[tono].texto}`}
                      >
                        {i + 1}
                      </span>
                    </span>
                    <div className="flex items-center gap-[14px] md:gap-[20px]">
                      <IconoHexagonal icono={Icono} tono={tono} relieve />
                      <h3 className="min-w-0 font-heading text-[20px] font-black uppercase leading-[1.15] tracking-normal text-white md:text-[22px]">
                        {titulo}
                      </h3>
                    </div>
                    <Explicacion texto={texto} claves={claves} tono={tono} />
                  </li>
                )
              })}
            </ol>
            <div className="mt-[18px] grid grid-cols-[minmax(0,1fr)] gap-[14px] md:mt-7 md:grid-cols-2 md:gap-7">
              <PlacaEnlace
                a="/blog/que-es-el-pareo-suizo"
                icono={Shuffle}
                tono="cian"
                titulo="¿Qué es el pareo suizo?"
                detalle="Te lo explicamos fácil en el blog"
              />
              <PlacaEnlace
                a="/torneos"
                icono={Trophy}
                tono="ambar"
                titulo="Así quedó el Split Otoño 2026"
                detalle="Resultados, clasificación y campeón"
              />
            </div>
          </div>
        </section>

        {/* Rojo por la identidad de ATAK.GG, como su botón del menú; no es el rojo de «alto» de tonos.ts. */}
        <section className="pb-[50px] pt-[30px] md:pb-20 md:pt-14">
          <div className="container mx-auto max-w-6xl px-6">
            <h2 className="titulo-marcador">Juega esta semana</h2>
            <div data-tono="rojo" className="placa mt-[22px] p-[16px] md:mt-8 md:p-[28px]">
              <div className="flex items-center gap-[14px] md:gap-[20px]">
                <span className="hueco grid size-[62px] shrink-0 place-items-center md:size-[84px]" aria-hidden="true">
                  <img
                    src="/assets/logo-atak-recorte.webp"
                    alt=""
                    width={128}
                    height={128}
                    loading="lazy"
                    className="size-[46px] object-contain md:size-[62px]"
                  />
                </span>
                <h3 className="min-w-0 font-heading text-[21px] font-black uppercase leading-[1.15] tracking-normal text-white md:text-[30px]">
                  Copas gratis en <span className="text-[#ff6b75]">ATAK.GG</span>
                </h3>
              </div>
              <ul className="mt-[16px] grid grid-cols-4 gap-[8px] md:mt-[22px] md:gap-[14px]" aria-label="Modos de juego">
                {MODOS_ATAK.map((modo) => (
                  <li
                    key={modo}
                    className="hueco py-[12px] text-center font-heading text-[15px] font-black leading-none text-white max-[359px]:text-[13px] md:py-[18px] md:text-[24px]"
                  >
                    {modo}
                  </li>
                ))}
              </ul>
              <div className="mt-[14px] md:mt-[18px]">
                <Explicacion texto={MIENTRAS_TANTO} claves={['cada semana', 'La inscripción es gratis']} tono="rojo" />
              </div>
              <div data-tono="rojo" className={`placa placa-solida mt-[16px] md:mt-[20px] md:max-w-[380px] ${MARCADOR_LEVANTA}`}>
                <a href={URL_TORNEOS_ATAK} target="_blank" rel="noopener" className={MARCADOR_ENLACE_PLACA}>
                  Ver las copas
                  <ChevronRight className="size-[20px] shrink-0" aria-hidden="true" />
                  <span className="sr-only"> en ATAK.GG (abre en pestaña nueva)</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
