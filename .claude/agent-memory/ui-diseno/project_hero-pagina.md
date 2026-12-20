---
name: hero-pagina
description: HeroPagina (2026-12-11) es el hero de las 7 páginas interiores; props por página, por qué `largo` baja también md, `compacto`, logos con alt="" y Home como deuda
metadata:
  type: project
---

`<HeroPagina>` (src/components/HeroPagina.tsx) es el hero de TODAS las páginas públicas
interiores desde el 2026-12-11. Quedan aparte Home (su `<section>` de portada) y la 404
(en App.tsx). Las marcas «//» (`MARCA_HUD`, `MARCA_HUD_ESPEJO`) viven en
`components/marcaHud.ts`, compartidas con Home.

**Why:** antes cada página tenía su copia del `<h1>` viejo (degradado + glow + línea
divisoria); el componente fija la gramática de la portada en escala menor para que ninguna
página vuelva a inventarse un hero.

**How to apply:** página nueva → `<HeroPagina>`, nunca copiar el `<h1>` de Home ni el canon
viejo. Kicker siempre «League Querétaro Championship», en caja normal (el `uppercase` lo pone
el CSS).

Las siete migradas y sus props (además de `kicker` + `titulo`):
- Torneos, Acerca: `descripcion` + `logos`.
- Galería, Contacto: solo `descripcion`.
- Reglamento: `descripcion` + `largo`.
- Carta: `subtitulo="de jugador"` + `descripcion` + `compacto`.
- Registro: `subtitulo="Otoño 2026"` + `compacto`; `descripcion` solo con inscripciones
  abiertas, y cerradas pasa el aviso de cierre como `children` (`w-full text-left`, porque
  el hero centra todo). Torneos NO lleva subtítulo: repetía «LQC Split Otoño 2026» de la
  tarjeta de abajo.

`largo` (solo «Reglamento», que mide 8,75 em con el tracking): `text-4xl sm:text-7xl
lg:text-8xl` en vez de `text-5xl sm:text-7xl md:text-8xl`. Baja el móvil (31,5 px → 274 px,
entra incluso a 320) y TAMBIÉN el escalón md, por dos trampas que se suman:
- El root sigue en 14 px hasta 768 inclusive (`@media (max-width: 768px)`), pero `md:` ya
  aplica a 768 → 84 px.
- `max-w-5xl` le gana al `container`, así que el ancho útil es viewport − `px-6` (726 a 768),
  no el max-width del container.
A `md:text-8xl` «Reglamento» mide 730 de 726 a 768, y desde 769 (root 16 → 96 px) 834, que no
entra hasta ~882. Con `largo` se queda en `sm:text-7xl` hasta lg (834 de 976). Una palabra
más ancha que «Contacto» (293 px a 360 en escala normal) sin `largo`, o más que «Reglamento»
con él, pide volver a medir en Chrome real.

`descripcionFicha` (2026-12-18): la descripción en ficha HUD con `<Resalte>`; opcional y solo
en Torneos, ver [[cabecera-torneos]]. `descripcion` es `ReactNode` desde entonces.

`compacto`: `pt-12 pb-8 md:pt-16 md:pb-12` (normal: `pt-20 pb-12 md:py-28`), para no empujar
la herramienta (Carta) o el formulario/aviso (Registro) fuera del primer pantallazo.

Logos (`logos`): `alt=""`, son decorativos y la marca ya la dice el kicker dentro del `<h1>`.

**Deuda:** Home sigue con su `<h1>` propio (la lógica del hero en dos copias) y sus logos aún
llevan `alt` («LQC Querétaro Logo», «Copa LQC»). Migrar Home al componente (o a una variante)
es pendiente; al hacerlo, pasar esos logos a `alt=""` y comparar con diff de píxeles del
`<section>`.

Ver [[pase-visual-home]], [[medir-con-navegador-real]].
