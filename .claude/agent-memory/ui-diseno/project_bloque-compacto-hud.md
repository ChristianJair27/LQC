---
name: bloque-compacto-hud
description: Rediseño HUD del bloque compacto de clasificación (portada, 2026-12-16) — chaflán genérico .hud-chaflan/.boton-hud, caja «en la punta», escalones en caja, cómo medir contraste bien
metadata:
  type: project
---

Rediseño HUD de `BloqueCompacto` (Clasificacion.tsx), pedido del dueño el 2026-12-16 («nada de texto plano suelto, todo como interfaz HUD»).

- **Chaflán reutilizable**: en index.css, bloque «BOTÓN DE TWITCH», cada regla de `.boton-twitch*` lleva en la MISMA lista de selectores un nombre genérico: `.hud-chaflan` (variables) + `-borde`/`-relleno`/`-luz`, tamaños `.hud-chaflan-chico` (6px) / `-medio` (10px), y `.boton-hud` + `.boton-hud-flecha` para el comportamiento de botón. Nada de copias: para cajas HUD nuevas usar esto (componente `CajaChaflan` en Clasificacion.tsx).
- **Líder sin «1»**: con un solo puntero la caja dice «LÍDER» en Orbitron sin número (un «1» bajo «27 pts» se lee como puesto). Con N≥2: N grande + «equipos en la punta» en mono; rombos (pips) solo si N ≤ 8.
- **OJO (2026-12-21): las cajas de escalones, `cajasPorFila` y el riel `@container` YA NO ESTÁN en el código**; los reemplazó «Le siguen» con logos, ver [[logos-le-siguen]]. Los dos puntos de abajo quedan como patrón reutilizable, no como descripción del bloque actual.
- **Escalones**: caja chica con puntos en **Inter, no Orbitron**: el 0 de Orbitron lleva barra y en tamaño chico se lee «Ø». Barra proporcional con guarda `puntos > 0` y clamp [0,1]. `sr-only` con la frase completa y lo visual `aria-hidden`. «N equipos» en Inter minúscula `text-xs` sin cortar (en JetBrains Mono caja alta «10 EQUIPOS» mide 70 px).
- **Escalones en filas parejas (2026-12-16, segundo pase)**: la `grid-cols-4` del teléfono dejaba huérfanas (5 → 4+1) y cajas apretadas (texto a 6 px del borde a 360). Ni `auto-fit` ni `flex-grow` solos lo resuelven (4 en 3 cols = 3+1). Patrón: `cajasPorFila(n, max)` en React reparte en filas parejas, más llenas primero; `<ul>` flex-wrap y cada `<li>` con `--k-tel`/`--k-sm` por style y `basis-[calc((100%-(k-1)*hueco)/k-0.5px)]` + `grow` solo si hay varias filas (fila única = ancho de columna, no se estira). Máx 3 en teléfono, 5 desde sm. Reusable para cualquier lista corta de tarjetas que no deba dejar huérfanas.
- **Barra contra UNA columna, no contra su caja** (corrección del revisor, mismo día): con cajas que crecen, una barra al 55 % de una caja ancha medía más px que una al 66 % de una angosta (escalón más bajo, barra más larga). El riel mide `calc((100cqw - (--max - 1) * --hueco) / --max)` con el `<ul>` como `@container` y `--max` por style desde las mismas constantes del reparto; en las cajas estiradas el riel no llega al borde derecho, a propósito.
- **Caja «en la punta»**: hasta md dice solo «EN LA PUNTA» (el «equipos» en `hidden md:inline`) para no partirse en dos renglones a 10rem; el `sr-only` no cambia.
- **Límite de altura: +15 % contra el antes en TODOS los casos** (líder, 10 en la punta, escalón de 0…), no solo en el real. El primer pase lo cumplía solo en el caso real y hubo que rehacerlo. Lo que más alto ahorró: caja al lado del número en el teléfono (`flex-wrap`, `md:block`), escalones de 4 por fila, y `py-5/md:py-6` + pie `py-3`.
- **Objetivo táctil**: `min-h-[44px]` en px; `min-h-11` da 38,5 px con la raíz de 14 px.
- **Medir contraste**: Tailwind 4 da los grises en `oklch()`; parsear con regex da basura. Convertir con un canvas 1×1 (`fillStyle` → `getImageData`) y medir el fondo en los rects de `Range.getClientRects()` del nodo de texto (no del elemento: el rombo decorativo vecino arruina el máximo).

**Why:** el lenguaje HUD debe ser uno solo (Twitch, tira, clasificación); duplicar el clip-path del anillo haría divergir las correcciones.
**How to apply:** relacionado con [[boton-chaflan-hud]] y [[tira-hud-detalles]]. Antes de entregar un rediseño, medir la altura de cada caso del arnés contra el antes y reportar el %. Alturas finales (2026-12-16): entre −8 % y +6,3 %. Ojo: `sed -i` de Git Bash pasó un archivo CRLF entero a LF aunque reemplazaba una sola línea. En CRLF usar solo Edit o node.
