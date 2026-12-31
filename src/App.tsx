import { Routes, Route, Link } from 'react-router-dom'
import { Suspense, lazy } from 'react' // ← Para lazy loading (mejor performance)

// Import directo (no lazy): son estructura, no páginas. El boundary tiene que
// estar siempre disponible para atrapar los errores de render y los chunks lazy
// que fallan al cargar; el layout público envuelve las rutas del sitio.
import ErrorBoundary from './components/ErrorBoundary'
import LayoutPublico from './components/layout/LayoutPublico'
import ScrollToTop from './components/ScrollToTop'
import MetaRuta from './components/MetaRuta'
import { CLASE_CTA_PRIMARIO } from './components/clasesCta'

// Lazy loading de páginas (carga solo cuando se necesita)
const Home = lazy(() => import('./pages/Home'))
const Torneos = lazy(() => import('./pages/Torneos'))
const Galeria = lazy(() => import('./pages/Galeria'))
const Acerca = lazy(() => import('./pages/Acerca'))
const Contacto = lazy(() => import('./pages/Contacto'))
const Registro = lazy(() => import('./pages/Registro'))
const Reglamento = lazy(() => import('./pages/Reglamento'))
const ComoJugar = lazy(() => import('./pages/ComoJugar'))
const Carta = lazy(() => import('./pages/Carta'))
const Blog = lazy(() => import('./pages/Blog'))
const Articulo = lazy(() => import('./pages/Articulo'))

// Panel de administración (acceso solo por URL directa, fuera del nav público)
const Login = lazy(() => import('./pages/admin/Login'))
const Panel = lazy(() => import('./pages/admin/Panel'))
const RutaProtegida = lazy(() => import('./pages/admin/RutaProtegida'))

// Componente de carga (skeleton o spinner mientras carga la página)
const LoadingFallback = () => (
  <div className="min-h-[70vh] flex items-center justify-center">
    <div className="w-12 h-12 border-4 border-lqc-accent border-t-transparent rounded-full animate-spin" />
  </div>
)

export default function App() {
  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-black text-gray-100 antialiased">
        {/* Sube al tope en cada cambio de ruta. Va acá y no en main.tsx porque usa
            `useLocation`, que necesita estar DEBAJO del <BrowserRouter> — en main.tsx sería
            hermano del router y lanzaría. Al mismo nivel que <Routes> y no adentro: una sola
            instancia para todo el sitio, admin incluido, y sin depender de qué ruta matchee.
            No renderiza nada. */}
        <ScrollToTop />
        <MetaRuta />

        {/* Suspense global: cubre TODAS las rutas lazy, incluidas las de /admin
            (que quedan fuera de LayoutPublico). Si el Suspense viviera dentro del
            layout, las rutas admin se cargarían sin boundary y React lanzaría. */}
        <Suspense fallback={<LoadingFallback />}>
          <Routes>
            {/* Rutas públicas: comparten el chrome (Header/Footer) de LayoutPublico */}
            <Route element={<LayoutPublico />}>
              <Route path="/" element={<Home />} />
              <Route path="/torneos" element={<Torneos />} />
              <Route path="/galeria" element={<Galeria />} />
              <Route path="/acerca" element={<Acerca />} />
              <Route path="/contacto" element={<Contacto />} />
              <Route path="/registro" element={<Registro />} />
              <Route path="/blog" element={<Blog />} />
              <Route path="/blog/:slug" element={<Articulo />} />

              {/* Generador de carta de jugador. Todavía SIN acceso desde el navbar ni el
                  pie: se entra por URL directa hasta que se resuelva por dónde enlazarla. */}
              <Route path="/carta" element={<Carta />} />

              {/* Página de llegada desde Google. Fuera de `navItems` por lo mismo que /reglamento
                  (abajo): se entra desde Inicio, el pie y el chat. */}
              <Route path="/torneo-lol-queretaro" element={<ComoJugar />} />

              {/* /reglamento NO está en `navItems` de Header.tsx, a diferencia del resto de
                  las públicas. Se entra desde el pie (bloque "Recursos"). Es una excepción
                  DELIBERADA a la regla de AGENTS.md de mantener ruta y menú en sincronía, y
                  está anotada también allá para que no se lea como un olvido.
                  (No es el mismo caso que /admin: aquello está fuera de LayoutPublico y sin
                  ningún enlace en el sitio. Esta es pública y enlazada; lo que no es, es
                  navegación principal.)
                  El motivo de fondo es que sumarla no sale gratis: Header.tsx documenta que
                  con 7 ítems el menú entra justo en la franja md (768–1023px), y «Reglamento» es la etiqueta más larga de todas. O sea, una
                  línea en `navItems` MÁS una revisión del layout a 768px. Si se decide que
                  vale la pena, es eso lo que hay que hacer. */}
              <Route path="/reglamento" element={<Reglamento />} />

              {/* Ruta 404 básica (opcional pero recomendado). Va dentro del layout
                  público para conservar header/footer en la página no encontrada.
                  El `relative z-10` NO es decorativo: es el mismo wrapper que las 8 páginas
                  ponen en su raíz, y es lo que deja al lienzo de fondo (`.lqc-lienzo` en el
                  <main> de LayoutPublico, ver src/index.css) DEBAJO del contenido. Sin él este
                  bloque queda en flujo y sin posicionar, o sea que se pinta ANTES que los
                  pseudos del lienzo y termina con ellos encima. Hoy son tintes del 5 % al 6,5 %
                  y no rompen nada a la vista, pero la capa queda mal puesta — y el margen es
                  más fino de lo que parece: el día que se probó subir una de esas capas a
                  30 % de negro, el texto del pie —que está en el mismo caso— cayó por debajo
                  de AA. El wrapper es lo que separa «tinte inofensivo» de «texto atenuado». */}
              <Route path="*" element={
                <div className="relative z-10 min-h-[60vh] flex flex-col items-center justify-center text-center px-6">
                  {/* Desde el 2026-12-10, con el canon: el «404» con el tratamiento de los
                      títulos de portada a escala grande, y «Página no encontrada» como título de
                      sección. El TAMAÑO va en los <span> y no en el <h1>: la regla `h1` del
                      `@media (max-width: 768px)` de index.css está fuera de capas y le gana a
                      cualquier `text-*` puesto en el <h1> (la misma trampa que el hero de
                      Inicio). `bg-none` y `[text-shadow:none]` apagan el degradado y la sombra
                      que la base le pone a todo <h1>, que si no se pintarían detrás de los dos
                      <span>. El botón es un <Link>: con <a href> recargaba la SPA entera.
                      El margen derecho negativo del «404» vale lo mismo que su tracking: el
                      tracking agrega aire también después de la última letra, y sin
                      devolverlo el número queda corrido a la izquierda (como «LQC» en Inicio). */}
                  <h1 className="mb-10 flex flex-col items-center gap-5 bg-none [text-shadow:none]">
                    <span className="block bg-gradient-to-r from-blue-400 via-blue-300 to-lqc-accent bg-clip-text font-heading text-[6.5rem] font-black leading-none tracking-[0.04em] -mr-[0.04em] text-transparent [filter:drop-shadow(0_0_28px_rgba(0,212,255,0.4))] sm:text-[8rem] md:text-[10rem]">
                      404
                    </span>{' '}
                    <span className="titulo-seccion titulo-centrado">Página no encontrada</span>
                  </h1>
                  <Link to="/" className={CLASE_CTA_PRIMARIO}>
                    Volver al Inicio
                  </Link>
                </div>
              } />
            </Route>

            {/* Panel de administración — solo por URL directa, no va en navItems.
                Hermanas del layout público: sin Header/Footer del sitio.
                El login es público; /admin queda tras la ruta protegida. */}
            <Route path="/admin/login" element={<Login />} />
            <Route
              path="/admin"
              element={
                <RutaProtegida>
                  <Panel />
                </RutaProtegida>
              }
            />
          </Routes>
        </Suspense>
      </div>
    </ErrorBoundary>
  )
}
