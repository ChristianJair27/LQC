/* Copia `texto` al portapapeles y dice si lo logró. `navigator.clipboard` solo existe en HTTPS o
   localhost, y dentro de algunas apps (el navegador de Facebook o Instagram) existe pero falla: por eso
   el plan B, que copia desde un campo fuera de la vista. */
export async function copiar(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto)
    return true
  } catch {
    const foco = document.activeElement
    const campo = document.createElement('textarea')
    campo.value = texto
    campo.readOnly = true
    /* 16 px: con menos, iOS hace zoom al enfocar. */
    campo.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px'
    document.body.appendChild(campo)
    campo.select()
    campo.setSelectionRange(0, texto.length)
    let listo = false
    try {
      listo = document.execCommand('copy')
    } catch {
      listo = false
    }
    campo.remove()
    if (foco instanceof HTMLElement) foco.focus({ preventScroll: true })
    return listo
  }
}
