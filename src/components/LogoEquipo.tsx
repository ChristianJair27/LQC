import { useState } from 'react'
import { datosDeEquipo, iniciales } from '../lib/equipos'

/* LOGO DE EQUIPO, en una PLACA cuadrada de esquinas redondeadas, igual para todos.

   El dato sale de `datosDeEquipo(nombre)` (lib/equipos.ts): el nombre tal como lo escribe
   ATAK → la ruta del WebP autoalojado (`/equipos/<slug>.webp`, 128 px) y si trae fondo propio.

   LA PLACA es lo que hace que convivan los dos tipos de logo:
     · `fondoOpaco` (Mythical Dragons, False Promise, Tlacuaches): la imagen va A SANGRE
       (`object-cover`, sin relleno), y la placa la recorta en el mismo cuadrado redondeado;
     · transparente: `object-contain` con relleno, sobre un azul profundo con una luz suave al
       centro, para que los logos oscuros (Heralds, Requiem) no se pierdan.
   El anillo fino va en una capa ENCIMA de la imagen: un `ring` en la placa misma es una
   sombra interior, y una imagen a sangre la taparía.

   SIN LOGO (no hay archivo, o el nombre no está en la tabla) → el MONOGRAMA (`iniciales`).
   Si la imagen FALLA, también: el fallo se recuerda por URL, como en `EmblemaEquipo`, así que
   no hay bucle —el monograma no es una imagen que pueda volver a fallar— y otra URL se vuelve a
   intentar sola. Mientras carga no se muestra el monograma debajo, a propósito: verlo y que
   lo tape el logo sería un parpadeo en cada fila.

   `size` en px (el lado de la placa); `width`/`height` del <img> van explícitos, así que
   no hay salto de layout. Por defecto es decorativo (`alt=""`, todo `aria-hidden`), porque
   casi siempre el nombre va escrito al lado; con `soloLogo` se anuncia con el nombre. */
export default function LogoEquipo({
  nombre,
  size = 28,
  soloLogo = false,
  className = ''
}: {
  nombre: string
  size?: number
  /* El nombre NO está escrito al lado: el logo lo tiene que decir. */
  soloLogo?: boolean
  className?: string
}) {
  const { logo, fondoOpaco = false } = datosDeEquipo(nombre)
  const [urlRota, setUrlRota] = useState<string | null>(null)
  const mostrarLogo = logo !== undefined && urlRota !== logo

  const aSangre = mostrarLogo && fondoOpaco
  const radio = Math.max(4, Math.round(size * 0.2))
  const relleno = aSangre ? 0 : Math.max(2, Math.round(size * 0.1))
  const lado = size - 2 * relleno

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br from-lqc-800 via-lqc-900 to-black ${className}`}
      style={{ width: size, height: size, borderRadius: radio, padding: relleno }}
      aria-hidden={soloLogo ? undefined : true}
    >
      {!aSangre && (
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle,rgba(204,224,255,0.16),transparent_70%)]"
        />
      )}
      {mostrarLogo ? (
        <img
          src={logo}
          alt={soloLogo ? nombre : ''}
          width={lado}
          height={lado}
          loading="lazy"
          decoding="async"
          className={`relative block h-full w-full ${aSangre ? 'object-cover' : 'object-contain'}`}
          onError={() => setUrlRota(logo)}
        />
      ) : (
        <span
          className="relative font-heading font-black leading-none tracking-tight text-white"
          style={{ fontSize: Math.max(8, Math.round(size * 0.32)) }}
          {...(soloLogo ? { role: 'img', 'aria-label': nombre } : {})}
        >
          {iniciales(nombre)}
        </span>
      )}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-lqc-200/25"
      />
    </span>
  )
}
