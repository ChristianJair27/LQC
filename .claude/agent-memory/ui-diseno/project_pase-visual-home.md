---
name: pase-visual-home
description: Lenguaje visual "póster esports" de Home (2026-12-06), Torneos (2026-12-07) y HeroPagina (2026-12-11): títulos HUD, tarjetas de póster, series en franjas, animaciones seguras — reusar en las demás páginas
metadata:
  type: project
---

El 2026-12-06 el dueño pidió Home "más atrevida, más de juegos, más de League of Legends".
Intocables entonces: hero, TiraHud y «Transmisión en Vivo» (el 2026-12-07 pidió cambiar hero y Transmisión). Torneos se hace en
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
  overflow-hidden` y el contenido en un hijo `relative`. Desde eab72f3 (2026-12-07) TODAS
  las tarjetas de póster lo usan (campeón `halo="izquierda"`, carta `halo="derecha"
  esquinas={false}`); no volver a escribirlo en línea. Extras propios (monograma del
  campeón) van como hermanos `aria-hidden` después del componente. Variaciones
  imperceptibles (halo 0.18 vs 0.16) se igualaron al componente en vez de abrir props.
- Capturas a 375: la raíz de 14px deja offsets fraccionarios y aparecen saltos de 1px
  (esquinas HUD, texto del bracket) que NO se repiten entre corridas; ante la duda,
  correr dos veces y quedarse con lo que persiste.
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

Pase del 2026-12-07 (hero, Transmisión, campeón, pie), validado por el dueño como pedido:
- El hero y «Transmisión» YA NO son intocables: el dueño pidió cambiarlos. Hero = portada en
  tres pisos (kicker mono con el nombre oficial, «LQC» gigante con eco en contorno, «Otoño
  2026» entre marcas «//»). Nunca «League of Legends» como titular: el pie dice que no hay
  afiliación con Riot.
- Base `h1` hereda degradado/`color: transparent`/`text-shadow` a los hijos y el
  `@media (max-width:768px) h1 {font-size}` le gana a `text-*` en el h1: tamaño en cada span.
- Manta de reduced-motion NO deja el último fotograma: deja el estilo sin animar. Animación
  cuyo reposo depende del keyframe → declarar ese reposo en la clase.
- Color por equipo: hex por `style` (8 dígitos para alfa), nunca clases; medir el kicker
  contra el fondo real de la tarjeta (~#02325d), no solo contra #0a0a0f.
- Decorado vacío estático dentro de un flex con gap se come un gap: `absolute inset-0`.
- Scripts de captura con rutas tipo `/torneos` como argumento: Git Bash las convierte a
  rutas de Windows; usar `MSYS_NO_PATHCONV=1`.

Hero de páginas interiores (2026-12-11, `HeroPagina`): misma gramática que la portada en
escala menor; migrado solo /torneos, Galería/Acerca/Registro quedan para otra tanda y Home
NO usa el componente. `MARCA_HUD*` viven en `components/marcaHud.ts`.
- Escalones medidos en Chrome real: palabra central `text-5xl sm:text-7xl md:text-8xl`. A 360
  (útil 318 px) miden Torneos 255, Galería 231, Registro 267, Contacto 293 px: cabe sin bajar
  escalón. A 768 la raíz sigue en 14px y md ya aplica (84px): Contacto 585/726.
- Padding `pt-20 pb-12 md:py-28`; logos achicados (`h-16 md:h-24` / `h-14 md:h-20`).
- El `textContent` del h1 duplica la palabra (eco); lo que vale es el nombre accesible
  (`ariaSnapshot`): «League Querétaro Championship Torneos Otoño 2026».
- Comparar Home antes/después con diff de píxeles del `<section>`: dio 0 px distintos.

Ver [[contraste-y-reglas-base]], [[registro-espanol-tuteo]], [[medir-con-navegador-real]].
