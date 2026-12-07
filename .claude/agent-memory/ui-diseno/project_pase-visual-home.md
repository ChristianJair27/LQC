---
name: pase-visual-home
description: Lenguaje visual "póster esports" de Home (2026-12-06) y Torneos (2026-12-07): títulos HUD, tarjetas de póster, series en franjas, animaciones seguras — reusar en las demás páginas
metadata:
  type: project
---

El 2026-12-06 el dueño pidió Home "más atrevida, más de juegos, más de League of Legends".
Intocables por pedido suyo: hero, TiraHud y «Transmisión en Vivo». Torneos se hace en
otra pasada y debe reusar estas piezas, no inventar otras.

**Why:** sin un vocabulario fijo cada página nueva inventa su propio "gamer"; el dueño
validó este lenguaje para la portada y la próxima pasada (Torneos) tiene que verse de la
misma familia.

**How to apply:**
- Títulos de sección: `<h2 className="titulo-seccion mb-12">` (variante `titulo-centrado`).
  Vive FUERA de capas en index.css: `text-*`/`tracking-*` en el mismo h2 no hacen nada.
- "Tarjeta de póster" (campeón, carta): `rounded-3xl border-lqc-accent/25
  bg-gradient-to-br from-lqc-800/50 via-lqc-900/70 to-black/80 shadow-lqc-xl`, más capas
  `aria-hidden`: franjas a 115° (`rgba(0,102,255,0.08)` cada 30px), halo radial cian, filo
  superior `via-lqc-accent/70`, esquinas HUD en «L».
- Kicker: `font-mono text-xs uppercase tracking-[0.3em] text-lqc-accent`.
- Enlace secundario tipo pastilla sobre tarjeta: `border-lqc-accent/30 bg-black/40
  text-gray-200` + `after:hidden` + anillo de foco + flecha que se corre con `group/x`.
- Animaciones nuevas: solo ciclos cerrados (0%=100%) o que arrancan y terminan FUERA de su
  caja (brillos) — así la manta de reduced-motion las deja en reposo sin regla propia.
  Un `skew` en un elemento animado va DENTRO del keyframe (la utilidad pisa `transform`).
  Centrado con `-translate-*` de Tailwind 4 usa la propiedad `translate` y convive con un
  `transform: rotate` animado.
- Sin logos de equipos: `EmblemaEquipo` (Campeon.tsx) pinta monograma; acepta `logoUrl`.
- Trampa: `sed -i` de Git Bash pasa index.css/Footer.tsx (CRLF) a LF entero; editar con
  Edit o Python con `newline=''`, y verificar con `file`.

Pase de /torneos (2026-12-07), mismas piezas más:
- `DecoradoPoster` (src/components) es el decorado extraído; la tarjeta lleva `relative
  overflow-hidden` y el contenido en un hijo `relative`. Home sigue con su copia en línea.
- Series (TarjetaSerie, Emparejamientos): equipo en franja, ganador con
  `shadow-[inset_3px_0_0_0_#00d4ff]` + `bg-lqc-accent/[0.07]`, marcador en caja.
- **Números chicos en Inter, no Orbitron**: el 0 de Orbitron lleva barra y a 14px se lee «Ø».
  Orbitron sí para cifras grandes (stats, 27 pts, 3-1).
- Panel con esquinas HUD: padding ≥ p-6 o las «L» tocan el contenido.
- Cuadro de 4 rondas no entra en 4xl (~180px por tarjeta): en lg el panel se sale de la
  columna con margen negativo y el título queda alineado.
- Conectores del bracket: solo decorado de columna; la API no dice qué serie alimenta a cuál.
- `npm run capturas` falla con EBUSY si la sesión tiene `capturas/` como cwd: correr una
  copia del script desde el scratchpad con SALIDA en `path.resolve(...)` (si no, 403).

Ver [[contraste-y-reglas-base]], [[registro-espanol-tuteo]], [[medir-con-navegador-real]].
