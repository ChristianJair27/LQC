---
name: emojis-pie
description: Emojis delante de enlaces del pie (2026-12-16) — aria-hidden, caja w-5, rombo solo en hover/foco, `pointer-fine:` de Tailwind 4.1, contraste de emoji no aplica
metadata:
  type: project
---

El dueño pidió un emoji por enlace en «Navegación» y «Recursos» del pie (A2, 2026-12-16).
Elegidos: casa, trofeo, cuadro (U+1F5BC+FE0F), foco, sobre (U+2709+FE0F), pergamino, hoja con
lápiz, comodín. Escritos como escapes `\u{…}` en el código.

**Decisión de diseño:** el rombo gris fijo + el emoji eran dos marcas por renglón y la columna
se veía recargada (comparado con capturas A/B). El rombo pasó a aparecer SOLO en hover/foco,
`absolute -left-3.5` y en cian: conserva el hover cian, no ocupa sitio ni corre el texto.

**Why:** pidieron conservar el hover cian del rombo, pero no tener dos marcas por renglón. Con
`absolute` el alto del pie y el árbol accesible quedaron idénticos (medido).

**How to apply:**
- Emoji decorativo junto a un texto: `aria-hidden`, caja de ancho fijo `w-5 text-center
  shrink-0`, tamaño en `em`, `[font-family:'Segoe_UI_Emoji','Apple_Color_Emoji','Noto_Color_Emoji',sans-serif]`
  sin cargar fuentes. El aspecto cambia según el sistema; solo se revisó Chrome/Windows.
- El revisor pidió aplicarlo también al enlace: `CLASE_ENLACE` usa `pointer-fine:hover:` (texto y
  desplazamiento), `transition-transform` en vez de `transition-all` y el anillo de foco del sitio. Un
  `hover:` a secas también se aplica a táctiles que declaran `hover: hover`.
- Tailwind 4.1.18 trae `pointer-fine:`. `pointer-fine:group-hover:` compila a
  `@media (pointer:fine){@media (hover:hover){…}}`: es la forma de cumplir la regla
  hover + pointer fine sin escribir CSS.
- El arnés de contraste mide el emoji con el color DECLARADO del texto, así que esa cifra no
  significa nada: es decoración `aria-hidden` y queda fuera del 1.4.3.
- JSX: `<X /> {/* comentario */}` en la misma línea mete un " " como nodo de texto. El
  comentario va en su propia línea.
- A 0,9em el comodín se distingue poco en Segoe (~11 px en móvil).

Ver [[tira-hud-detalles]], [[contraste-y-reglas-base]].
