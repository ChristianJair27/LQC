import { Link, useLocation } from 'react-router-dom'
import {
  ChevronRight,
  ClipboardPen,
  House,
  Images,
  Mail,
  Menu,
  Newspaper,
  Shield,
  Trophy,
  X
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { INSCRIPCIONES_ABIERTAS } from '../../lib/inscripciones'
import './nav.css'

const navItems = [
  { to: '/', label: 'Inicio', icono: House },
  { to: '/torneos', label: 'Torneos', icono: Trophy },
  { to: '/blog', label: 'Blog', icono: Newspaper },
  { to: '/galeria', label: 'Galería', icono: Images },
  { to: '/acerca', label: 'Acerca', icono: Shield },
  { to: '/contacto', label: 'Contacto', icono: Mail },
  { to: '/registro', label: 'Registro', icono: ClipboardPen }
]

/* ATAK va a la izquierda: Revolution505 organiza la liga y siempre vivió pegado al borde derecho.
   Los logos se igualan por ALTO, no en una caja cuadrada: el de ATAK es apaisado (3:2). */
const MARCAS = [
  {
    nombre: 'ATAK.GG',
    href: 'https://atakgg.revolution505.com/tournaments',
    logo: '/assets/logo-atak-recorte.webp',
    ancho: 128,
    alto: 128,
    clase: 'nav-atak'
  },
  {
    nombre: 'Revolution505',
    href: 'https://revolution505.com',
    logo: '/images/revolution505-logo-160.webp',
    ancho: 152,
    alto: 160,
    clase: 'nav-revolution'
  }
]

/* ANCHOS, medidos en Chrome. Los siete enlaces y las dos marcas entran justos, así que van en tres
   escalones: en md y lg las marcas son solo su logo (el nombre lo lleva el aria-label) y los enlaces,
   solo texto; desde xl aparecen los nombres y los iconos. Un enlace más, o uno más largo, pide volver
   a medir a 768, 1024 y 1280.
   Tamaños en px: la raíz baja a 14 px hasta 768 y en rem el texto quedaría por debajo de los 12. */
export default function Header() {
  const [abierto, setAbierto] = useState(false)
  const { pathname } = useLocation()

  /* Un artículo (/blog/…) también enciende «Blog». */
  const esActual = (ruta: string) => pathname === ruta || (ruta !== '/' && pathname.startsWith(`${ruta}/`))
  const cerrar = () => setAbierto(false)

  useEffect(() => {
    if (!abierto) return
    const alTeclear = (e: KeyboardEvent) => e.key === 'Escape' && setAbierto(false)
    document.addEventListener('keydown', alTeclear)
    return () => document.removeEventListener('keydown', alTeclear)
  }, [abierto])

  return (
    <header className="sticky top-0 z-50">
      <div className="nav-barra relative z-10">
        <div className="mx-auto flex h-18 max-w-[1344px] items-center justify-between gap-3 px-[14px] md:h-20 lg:px-6 xl:px-8">
          <Link
            to="/"
            onClick={cerrar}
            className="flex shrink-0 items-center gap-[10px] rounded-lg transition-transform duration-300 after:hidden hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lqc-accent"
          >
            <span className="nav-pieza nav-placa grid size-[46px] shrink-0 place-items-center xl:size-[54px]">
              <img src="/assets/logo-copa.webp" alt="" className="size-[34px] object-contain xl:size-[42px]" />
            </span>
            <img
              src="/assets/lqc-logo-recorte.webp"
              width={600}
              height={208}
              alt="League Querétaro Championship"
              className="h-[27px] w-auto [filter:drop-shadow(0_3px_0_#0047c2)] md:h-[20px] lg:h-[27px] xl:h-[30px]"
            />
          </Link>

          <nav aria-label="Principal" className="nav-riel hidden items-center px-[5px] pb-[9px] pt-[5px] md:flex">
            {navItems.map(({ to, label, icono: Icono }) => (
              <Link
                key={to}
                to={to}
                aria-current={esActual(to) ? 'page' : undefined}
                className={`nav-pieza nav-tecla flex h-[42px] items-center gap-[7px] whitespace-nowrap px-[10px] text-[13px] font-semibold hover:text-white focus-visible:outline-hidden lg:px-[15px] lg:text-[16px] xl:h-[46px] xl:px-[12px] ${
                  esActual(to) ? 'nav-actual' : 'text-lqc-50'
                }`}
              >
                <Icono className="hidden size-[17px] text-lqc-accent xl:block" aria-hidden="true" />
                {label}
              </Link>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-[10px]">
            {MARCAS.map((m) => (
              <a
                key={m.nombre}
                href={m.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${m.nombre} (abre en pestaña nueva)`}
                className={`nav-pieza nav-placa ${m.clase} hidden h-[44px] items-center gap-[9px] px-[11px] text-[15px] font-semibold text-white hover:text-white focus-visible:outline-2 focus-visible:outline-offset-[6px] focus-visible:outline-lqc-accent sm:flex`}
              >
                <img src={m.logo} width={m.ancho} height={m.alto} alt="" className="h-[30px] w-auto object-contain" />
                <span className="md:hidden xl:inline">{m.nombre}</span>
              </a>
            ))}

            {/* Los `!`: la regla `button` de teléfono de index.css está fuera de capas. */}
            <button
              type="button"
              onClick={() => setAbierto(!abierto)}
              aria-expanded={abierto}
              aria-controls="menu-telefono"
              aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'}
              className="nav-pieza nav-placa nav-actual grid size-[48px] shrink-0 place-items-center rounded-none border-0 bg-none p-0! hover:shadow-none focus:outline-hidden focus-visible:outline-2 focus-visible:outline-offset-[6px] focus-visible:outline-lqc-accent md:hidden"
            >
              {abierto ? <X className="size-[28px]" /> : <Menu className="size-[28px]" />}
            </button>
          </div>
        </div>
      </div>

      {/* Menú del teléfono. */}
      <div
        id="menu-telefono"
        data-abierto={abierto}
        inert={!abierto}
        className="nav-panel absolute inset-x-0 top-full max-h-[calc(100dvh_-_4.5rem)] overflow-y-auto overscroll-contain px-[14px] pb-[26px] pt-[22px] md:hidden"
      >
        <nav aria-label="Menú" className="grid gap-[12px]">
          {navItems.map(({ to, label, icono: Icono }) => {
            const actual = esActual(to)
            return (
              <Link
                key={to}
                to={to}
                onClick={cerrar}
                aria-current={actual ? 'page' : undefined}
                className={`nav-pieza nav-placa flex h-[50px] items-center gap-[14px] px-[16px] font-heading text-[17px] font-extrabold text-white hover:text-white focus-visible:outline-2 focus-visible:outline-lqc-accent ${
                  actual ? 'nav-actual' : ''
                }`}
              >
                <Icono className="size-[22px] shrink-0 text-lqc-accent" aria-hidden="true" />
                {label}
                {to === '/registro' && (
                  <span
                    className={`rounded-[4px] px-[8px] py-[4px] font-mono text-[12px] font-medium uppercase leading-none tracking-[0.04em] text-white ${
                      INSCRIPCIONES_ABIERTAS ? 'bg-green-700' : 'bg-red-700'
                    }`}
                  >
                    {INSCRIPCIONES_ABIERTAS ? 'Abiertas' : 'Cerradas'}
                  </span>
                )}
                <ChevronRight className="ml-auto size-[22px] shrink-0 text-lqc-accent" aria-hidden="true" />
              </Link>
            )
          })}
        </nav>

        <div className="mt-[22px] grid grid-cols-2 gap-[12px] sm:hidden">
          {MARCAS.map((m) => (
            <a
              key={m.nombre}
              href={m.href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={cerrar}
              aria-label={`${m.nombre} (abre en pestaña nueva)`}
              className={`nav-pieza nav-placa ${m.clase} flex h-[54px] items-center justify-center gap-[7px] px-[6px] text-[14px] max-[359px]:text-[13px] font-semibold text-white hover:text-white focus-visible:outline-2 focus-visible:outline-lqc-accent`}
            >
              <img src={m.logo} width={m.ancho} height={m.alto} alt="" className="h-[26px] w-auto object-contain" />
              {m.nombre}
            </a>
          ))}
        </div>
      </div>

      {/* Tocar fuera cierra. */}
      {abierto && <div className="fixed inset-0 -z-10 bg-black/75 md:hidden" onClick={cerrar} />}
    </header>
  )
}
