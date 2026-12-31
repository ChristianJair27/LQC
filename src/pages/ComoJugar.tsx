import { Link } from 'react-router-dom'
import { Cake, ChevronRight, CircleDollarSign, Lock, LockOpen, MapPin, Shuffle, Swords, Trophy, UserPlus, Users } from 'lucide-react'
import HeroPagina, { Resalte } from '../components/HeroPagina'
import IconoDiscord from '../components/IconoDiscord'
import { IconoFondo, IconoHexagonal, Letrero } from '../components/Marcador'
import {
  MARCADOR_ENLACE_PLACA,
  MARCADOR_FILA_TEXTO,
  MARCADOR_FILA_TITULO,
  MARCADOR_LEVANTA,
  MARCADOR_TEXTO
} from '../components/clasesMarcador'
import { ESTADO_INSCRIPCION, FASES, MIENTRAS_TANTO, REQUISITOS, URL_TORNEOS_ATAK } from '../lib/comoJugar'
import { INSCRIPCIONES_ABIERTAS } from '../lib/inscripciones'

/* PÁGINA DE LLEGADA DESDE GOOGLE (2026-12-31): «torneo de LoL en Querétaro». No está en el menú (con 7
   ítems no cabe otro, ver AGENTS.md): se entra desde Google, Inicio, el pie y el chat de la copa. Los
   textos, en lib/comoJugar.ts. */
const ICONOS_REQUISITOS = [Users, Cake, MapPin, CircleDollarSign]
const ICONOS_FASES = [Shuffle, Swords, Trophy]

const ENLACE_TEXTO =
  'font-semibold text-[#8be9ff] underline decoration-lqc-accent/60 underline-offset-4 after:hidden hover:text-white'

/* La acción de la página: Registro con la convocatoria abierta, Discord con ella cerrada. */
function BotonJugar() {
  const contenido = (
    <>
      {INSCRIPCIONES_ABIERTAS ? (
        <UserPlus className="size-[20px] shrink-0" aria-hidden="true" />
      ) : (
        <IconoDiscord className="size-[20px] shrink-0" />
      )}
      {ESTADO_INSCRIPCION.accion}
    </>
  )
  return (
    <div data-tono="verde" className={`placa placa-solida w-full max-w-[340px] ${MARCADOR_LEVANTA}`}>
      {INSCRIPCIONES_ABIERTAS ? (
        <Link to={ESTADO_INSCRIPCION.href} className={MARCADOR_ENLACE_PLACA}>
          {contenido}
        </Link>
      ) : (
        <a href={ESTADO_INSCRIPCION.href} target="_blank" rel="noopener noreferrer" className={MARCADOR_ENLACE_PLACA}>
          {contenido}
          <span className="sr-only"> (abre en pestaña nueva)</span>
        </a>
      )}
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
              Arma tu equipo y juega la liga de <Resalte>League of Legends</Resalte> de Querétaro
            </>
          }
          descripcion="La League Querétaro Championship (LQC) es un torneo 5 contra 5, en línea, con clasificación, playoffs y gran final."
        >
          <Letrero
            piezas={[
              {
                icono: INSCRIPCIONES_ABIERTAS ? LockOpen : Lock,
                color: INSCRIPCIONES_ABIERTAS ? 'bg-green-800' : 'bg-red-800',
                texto: ESTADO_INSCRIPCION.estado
              }
            ]}
          />
          <p className={`max-w-xl ${MARCADOR_TEXTO}`}>{ESTADO_INSCRIPCION.texto}</p>
          <BotonJugar />
        </HeroPagina>

        <section className="py-[30px] md:py-14">
          <div className="container mx-auto max-w-6xl px-6">
            <h2 className="titulo-marcador">Qué necesitas</h2>
            <ul className="mt-[22px] grid grid-cols-[minmax(0,1fr)] gap-[18px] md:mt-8 md:grid-cols-2 md:gap-7">
              {REQUISITOS.map(({ tono, titulo, texto }, i) => (
                <li key={titulo} data-tono={tono} className="placa flex items-center gap-[16px] p-[16px] md:p-[24px]">
                  <IconoFondo icono={ICONOS_REQUISITOS[i]} tono={tono} />
                  <IconoHexagonal icono={ICONOS_REQUISITOS[i]} tono={tono} relieve />
                  <div className="min-w-0">
                    <h3 className={MARCADOR_FILA_TITULO}>{titulo}</h3>
                    <p className={MARCADOR_FILA_TEXTO}>{texto}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p className={`mt-[22px] ${MARCADOR_TEXTO}`}>
              Las reglas completas están en el{' '}
              <Link to="/reglamento" className={ENLACE_TEXTO}>
                reglamento oficial
              </Link>
              .
            </p>
          </div>
        </section>

        <section className="py-[30px] md:py-14">
          <div className="container mx-auto max-w-6xl px-6">
            <h2 className="titulo-marcador">Cómo se juega</h2>
            <ol className="mt-[22px] grid grid-cols-[minmax(0,1fr)] gap-[18px] md:mt-8 md:grid-cols-3 md:gap-7">
              {FASES.map(({ tono, titulo, texto }, i) => (
                <li
                  key={titulo}
                  data-tono={tono}
                  className="placa flex items-center gap-[16px] p-[16px] md:flex-col md:items-start md:p-[24px]"
                >
                  <IconoFondo icono={ICONOS_FASES[i]} tono={tono} />
                  <IconoHexagonal icono={ICONOS_FASES[i]} tono={tono} relieve />
                  <div className="min-w-0">
                    <h3 className={MARCADOR_FILA_TITULO}>
                      {i + 1}. {titulo}
                    </h3>
                    <p className={MARCADOR_FILA_TEXTO}>{texto}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className={`mt-[22px] ${MARCADOR_TEXTO}`}>
              ¿Primera vez en este formato? Lee{' '}
              <Link to="/blog/que-es-el-pareo-suizo" className={ENLACE_TEXTO}>
                cómo funciona el pareo suizo
              </Link>{' '}
              o mira{' '}
              <Link to="/torneos" className={ENLACE_TEXTO}>
                los resultados del Split Otoño 2026
              </Link>
              .
            </p>
          </div>
        </section>

        <section className="pb-[50px] pt-[30px] md:pb-20 md:pt-14">
          <div className="container mx-auto max-w-6xl px-6">
            <h2 className="titulo-marcador">Juega esta semana</h2>
            <div data-tono="azul" className="placa mt-[22px] flex flex-col gap-[18px] p-[18px] md:mt-8 md:flex-row md:items-center md:gap-8 md:p-[30px]">
              <p className={`min-w-0 flex-1 ${MARCADOR_TEXTO}`}>{MIENTRAS_TANTO}</p>
              <div data-tono="azul" className={`placa placa-solida shrink-0 ${MARCADOR_LEVANTA}`}>
                <a href={URL_TORNEOS_ATAK} target="_blank" rel="noopener" className={MARCADOR_ENLACE_PLACA}>
                  Ver torneos en ATAK.GG
                  <ChevronRight className="size-[20px] shrink-0" aria-hidden="true" />
                  <span className="sr-only"> (abre en pestaña nueva)</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
