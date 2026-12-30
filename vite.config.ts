// vite.config.ts
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'   // ← importante
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import type { Plugin } from 'vite'
import { cabezaDe, INICIO, NO_ENCONTRADA, paginaDe, PAGINAS, sinJsDe, sitemap } from './src/lib/seo'

/* Un HTML por ruta, con su título y su descripción ya escritos, y el sitemap (ver src/lib/seo.ts).
   index.html es el de Inicio y también el que nginx sirve para una ruta que no existe; ahí
   MetaRuta.tsx pone el `noindex`. */
function seoPorRuta(): Plugin {
  const llenar = (html: string, p = INICIO) =>
    html.replace('<!--seo-->', () => cabezaDe(p)).replace('<!--sin-js-->', () => sinJsDe(p))
  let salida = 'dist'
  return {
    name: 'lqc-seo',
    configResolved(config) {
      salida = resolve(config.root, config.build.outDir)
    },
    /* En desarrollo no hay archivos por ruta: se llena según la URL pedida. */
    transformIndexHtml(html, ctx) {
      if (!ctx.server) return html
      const p = paginaDe((ctx.originalUrl ?? '/').split(/[?#]/)[0])
      return llenar(html, p === NO_ENCONTRADA ? INICIO : p)
    },
    closeBundle() {
      const molde = readFileSync(resolve(salida, 'index.html'), 'utf8')
      for (const hueco of ['<!--seo-->', '<!--sin-js-->']) {
        if (!molde.includes(hueco)) throw new Error(`[LQC] index.html perdió el hueco ${hueco}`)
      }
      for (const p of PAGINAS) {
        const archivo = resolve(salida, p.ruta === '/' ? 'index.html' : `.${p.ruta}.html`)
        mkdirSync(dirname(archivo), { recursive: true })
        writeFileSync(archivo, llenar(molde, p))
      }
      writeFileSync(resolve(salida, 'sitemap.xml'), sitemap())
    }
  }
}

/* Variables que el formulario de /registro necesita para poder enviar datos. */
const VARIABLES_SUPABASE = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY']

/* Config en forma de función para recibir `mode` y poder leer el .env con
   `loadEnv`. Vite las inyecta en el bundle en tiempo de build: si faltan acá,
   el bundle sale sin credenciales y ya no hay forma de arreglarlo en runtime.

   Es un aviso y NO un fallo a propósito: `npm run build` es la verificación
   obligatoria antes de cada commit y hoy nadie tiene un `.env` local, así que
   cortar el build rompería el flujo de trabajo entero. El cliente
   (`src/lib/supabase.ts`) degrada solo: devuelve `null` y el formulario muestra
   su mensaje genérico de error, sin tumbar la página.

   Este archivo está fuera de `src/`, así que el `console.warn` no rompe el
   invariante de cero `console.*` del código de la app. */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const faltantes = VARIABLES_SUPABASE.filter((nombre) => !env[nombre])

  if (faltantes.length > 0) {
    console.warn(
      `\n[LQC] Aviso: faltan variables de entorno (${faltantes.join(', ')}).\n` +
        '      El formulario de /registro no va a poder guardar inscripciones\n' +
        '      con este build. Copia .env.example como .env y completa la URL\n' +
        '      del proyecto y la clave anon/publishable de Supabase.\n'
    )
  }

  return {
    plugins: [
      react(),
      tailwindcss(),           // ← este plugin hace la magia
      seoPorRuta(),
    ],
  }
})
