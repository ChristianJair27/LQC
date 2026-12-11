---
name: voz-y-tono
description: Reglas de voz del copy del sitio LQC — tuteo mexicano, frases breves, sin exclamaciones, y cómo se escriben los nombres de marca
metadata:
  type: feedback
---

Voz del copy público de LQC: **tuteo mexicano** ("revisa", "escribe tu gamertag",
"debes tener"), frases breves, tono energético pero sobrio. **Sin signos de
exclamación** en FAQ ni en textos informativos (la única excepción viva es el
estado de éxito del formulario de registro, "¡Registro recibido!").

Marca, siempre así: **League Querétaro Championship** / **LQC** y
**Revolution505** (una sola palabra, R mayúscula, sin espacio).

**Why:** el sitio se lee como comunicación oficial de la liga; el registro
informal-pero-sobrio es el que ya usan todas las páginas y romperlo se nota
enseguida entre tarjetas vecinas. La documentación interna (AGENTS.md) usa voseo
rioplatense, pero **eso no aplica a la UI**: no arrastrar ese registro al copy.

**How to apply:**
- Antes de escribir, leé las entradas vecinas del mismo arreglo o sección y
  copiá su largo y su ritmo. En la FAQ de Contacto eso son **2-3 líneas
  (~130-200 caracteres)**: un párrafo más largo descuadra la tarjeta.
- Los dos puntos sirven para introducir la aclaración clave de una respuesta
  ("es por jugador: cada integrante llena sus propios datos") — patrón ya usado
  y aceptado.
- Ver [[no-prometer-enlaces-ni-plazos]] para lo que **no** debe entrar en el copy.
- **Voseo cero en la UI** (barrido del 2026-12-10: Home, Carta). Incluye mensajes de
  error en constantes, aria-label, title, alt y placeholders. Fórmulas fijas del sitio
  para errores: «Recarga la página.» e «Inténtalo de nuevo.» (no «Prueba de nuevo»).
  Imperativo con enclítico lleva tilde: «descárgala», «únete», «regístrate».
- Los **comentarios** de código siguen en voseo (como AGENTS.md): no son UI y no se
  tocan salvo pedido explícito.
- Barrido de voseo que funciona sin PCRE: buscar `[^r\W]á\b`, `[^r\W]é\b`, `\w+í\b`,
  `(ás|és|ís)\b` y `r[áé]\b` (para mirá/entrá; el resto son futuros) con -o, y aparte una
  lista de raíces + `[aei](te|la|nos…)` para los enclíticos sin tilde.
