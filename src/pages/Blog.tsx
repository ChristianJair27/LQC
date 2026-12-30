import { Newspaper } from 'lucide-react'
import HeroPagina, { Resalte } from '../components/HeroPagina'
import { IconoFondo } from '../components/Marcador'
import { MARCADOR_FRASE, MARCADOR_TEXTO } from '../components/clasesMarcador'
import { AvisoRiot, TarjetaArticulo } from '../components/blog/PiezasBlog'
import { ARTICULOS } from '../blog/indice'

/* El índice del blog. Los artículos salen de src/blog/indice.ts, que explica cómo agregar uno. */
export default function Blog() {
  const [nuevo, ...anteriores] = ARTICULOS

  return (
    <div className="min-h-screen text-white">
      <div className="relative z-10">
        <HeroPagina
          kicker="League Querétaro Championship"
          titulo="Blog"
          entrada={
            <>
              Historias de <Resalte>campeones</Resalte>, esports y comunidad
            </>
          }
          descripcion="Lecturas cortas de League of Legends, hechas por la liga de Querétaro."
        />

        <section className="py-[26px] md:py-12">
          <div className="container mx-auto grid max-w-6xl gap-[34px] px-6 md:gap-14">
            {nuevo ? (
              <TarjetaArticulo articulo={nuevo} destacada nivel="h2" />
            ) : (
              <div data-tono="cian" className="placa p-[24px] text-center md:p-12">
                <IconoFondo icono={Newspaper} />
                <h2 className={MARCADOR_FRASE}>Estamos preparando el primer artículo</h2>
                <p className={`mt-[10px] ${MARCADOR_TEXTO}`}>Vuelve pronto: habrá historias de campeones y de la liga.</p>
              </div>
            )}

            {anteriores.length > 0 && (
              <div>
                <h2 className="titulo-marcador">Más para leer</h2>
                <div className="mt-[22px] grid gap-[20px] md:mt-8 md:grid-cols-2 md:gap-7">
                  {anteriores.map((a) => (
                    <TarjetaArticulo key={a.slug} articulo={a} />
                  ))}
                </div>
              </div>
            )}

            <AvisoRiot />
          </div>
        </section>
      </div>
    </div>
  )
}
