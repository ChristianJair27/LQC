import { Link } from 'react-router-dom'
import { Trophy } from 'lucide-react'
import type { Campeonato } from '../lib/bracket'
import { marcadorDelCampeon } from '../lib/bracket'

/* El campeón del split, en dos formas. SOLO presentación: el campeonato lo deriva la
   página con `campeonDe(partidas)` (lib/bracket.ts) a partir de la FINAL del bracket, no
   de la clasificación — que al cierre del split mezcla suizo y playoffs y deja al
   campeón 4.º.

   El nombre del split («Split Otoño 2026») va escrito, igual que el <h2> de la tarjeta de
   /torneos y el pie de Clasificacion.tsx: la API lo trae en `name`, pero el tipo
   `TorneoAtak` no lo recoge y esto se alimenta del bracket, no del torneo. Al cambiar
   `SLUG_TORNEO` hay que cambiarlo acá también. */

/* Frase de la final contada desde el campeón. Sin marcador (algún score en null) no se
   inventa uno: queda «Ganó la final a …». */
function fraseFinal(c: Campeonato): string {
  const marcador = marcadorDelCampeon(c)
  return marcador ? `Ganó la final ${marcador} a ${c.subcampeon}` : `Ganó la final a ${c.subcampeon}`
}

/* PORTADA. Sección completa, con su <section> y su <h2> ADENTRO por la regla de siempre:
   sin campeón no queda un encabezado colgado. Sin esqueleto, a propósito: mientras carga
   no se sabe si hay campeón —el 99 % del año no lo hay— y un bloque gris en cada visita
   anunciaría algo que casi nunca llega. */
export function BloqueCampeon({ campeonato }: { campeonato: Campeonato | null }) {
  if (campeonato === null) return null

  return (
    <section className="py-20">
      <div className="container mx-auto px-6 max-w-4xl">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-1.5 h-12 bg-gradient-to-t from-blue-600 to-blue-400 rounded-full" />
          <h2 className="text-3xl font-light">Campeón del Split Otoño 2026</h2>
        </div>

        {/* La tarjeta de CTA oscura del canon (`from-blue-950/30 to-lqc-900/20`), la misma
            del bloque del split de /torneos. El nombre en Orbitron con el glow del título de
            hero: es la única cifra de la sección y tiene que pesar como un título. */}
        <div className="bg-gradient-to-br from-blue-950/30 to-lqc-900/20 backdrop-blur-md border border-blue-800/20 rounded-3xl p-8 md:p-12 shadow-2xl shadow-black/50 text-center">
          <Trophy className="mx-auto h-12 w-12 text-lqc-accent" aria-hidden="true" />
          <p className="mt-5 break-words font-heading text-3xl font-bold uppercase tracking-tight text-white [text-shadow:0_0_40px_rgba(0,212,255,0.35)] md:text-5xl">
            {campeonato.campeon}
          </p>
          <p className="mt-4 text-gray-300">{fraseFinal(campeonato)}</p>
          <Link to="/torneos" className="mt-8 inline-block text-sm">
            Ver el cuadro de playoffs <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  )
}

/* /TORNEOS. Una línea dentro de la tarjeta del split, debajo del <h2>. Recibe el
   campeonato ya confirmado: la condición la pone la página, igual que la del badge de
   inscripciones de esa misma tarjeta. */
export function LineaCampeon({ campeonato }: { campeonato: Campeonato }) {
  const marcador = marcadorDelCampeon(campeonato)

  return (
    <div className="mt-6 flex flex-col items-center gap-2">
      <div className="inline-flex max-w-full items-center gap-3 rounded-full border border-lqc-accent/30 bg-black/30 px-5 py-2">
        <Trophy className="h-5 w-5 shrink-0 text-lqc-accent" aria-hidden="true" />
        <span className="text-sm uppercase tracking-wide text-gray-400">Campeón</span>
        <span className="min-w-0 break-words text-lg font-medium text-white">
          {campeonato.campeon}
        </span>
      </div>
      <p className="text-sm text-gray-400">
        Subcampeón: {campeonato.subcampeon}
        {marcador && ` · Final ${marcador}`}
      </p>
    </div>
  )
}
