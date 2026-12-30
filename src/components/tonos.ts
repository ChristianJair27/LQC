/* COLOR CON SIGNIFICADO (2026-12-29, pedido del dueño) en Acerca, Contacto y Registro: cada color
   dice UNA cosa, para que la página se entienda sin leerla toda. El fondo y los títulos no cambian.
     cian  → información y enlaces; es el color de la marca y el default
     azul  → competencia, la liga misma
     verde → adelante: abierto, te respondemos, comunidad
     ambar → lo que está en juego: dinero, campeón, gran final
     rojo  → alto: inscripciones cerradas, sanciones
   El rojo es `red-*`, no el `rose-*` de los errores de formulario. El color nunca va solo: siempre
   acompaña a un texto o un icono que dice lo mismo. Nada de morado.
   Clases ENTERAS: Tailwind solo genera las que encuentra escritas. */
export type Tono = 'cian' | 'azul' | 'verde' | 'ambar' | 'rojo'

export const TONOS: Record<
  Tono,
  {
    /* Palabras clave, números y acciones. */
    texto: string
    /* Más claro, para texto chico e iconos sobre fondo oscuro. */
    suave: string
    /* Resplandor de <Resalte>. */
    halo: string
    borde: string
    /* Línea entre filas. */
    linea: string
    /* Marco de <IconoHexagonal>. */
    hexagono: string
    /* Relleno de un bloque con icono blanco encima. */
    bloque: string
    /* Fondo que se apaga hacia la derecha. */
    fondo: string
  }
> = {
  cian: {
    texto: 'text-lqc-accent',
    suave: 'text-[#8be9ff]',
    halo: '[text-shadow:0_0_14px_rgba(0,212,255,0.4)]',
    borde: 'border-lqc-accent',
    linea: 'border-lqc-accent/30',
    hexagono: 'from-lqc-accent to-lqc-500',
    bloque: 'from-lqc-accent to-lqc-500',
    fondo: 'from-lqc-500/30'
  },
  azul: {
    texto: 'text-lqc-300',
    suave: 'text-lqc-200',
    halo: '[text-shadow:0_0_14px_rgba(51,133,255,0.5)]',
    borde: 'border-lqc-400',
    linea: 'border-lqc-400/40',
    hexagono: 'from-lqc-400 to-lqc-600',
    bloque: 'from-lqc-400 to-lqc-600',
    fondo: 'from-lqc-500/30'
  },
  verde: {
    texto: 'text-green-400',
    suave: 'text-green-300',
    halo: '[text-shadow:0_0_14px_rgba(74,222,128,0.35)]',
    borde: 'border-green-400',
    linea: 'border-green-400/30',
    hexagono: 'from-green-400 to-green-700',
    bloque: 'from-green-600 to-green-800',
    fondo: 'from-green-500/25'
  },
  ambar: {
    texto: 'text-amber-300',
    suave: 'text-amber-200',
    halo: '[text-shadow:0_0_14px_rgba(252,211,77,0.35)]',
    borde: 'border-amber-300',
    linea: 'border-amber-300/30',
    hexagono: 'from-amber-300 to-amber-600',
    bloque: 'from-amber-600 to-amber-800',
    fondo: 'from-amber-500/25'
  },
  rojo: {
    texto: 'text-red-400',
    suave: 'text-red-300',
    halo: '[text-shadow:0_0_14px_rgba(248,113,113,0.4)]',
    borde: 'border-red-400',
    linea: 'border-red-400/35',
    hexagono: 'from-red-400 to-red-700',
    bloque: 'from-red-600 to-red-800',
    fondo: 'from-red-600/30'
  }
}
