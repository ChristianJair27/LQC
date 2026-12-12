/* Enlaces externos de la LQC que aparecen en más de un lugar del sitio.

   DISCORD: la invitación actual es temporal. Cuando exista la invitación permanente se
   cambia SOLO aquí (pie, Contacto, Registro y Acerca la leen de esta constante).
   Única excepción: `index.html` la repite en el JSON-LD (`sameAs`), que es HTML estático y
   no puede importar nada; ahí hay que cambiarla a mano. */
export const DISCORD_URL = 'https://discord.gg/eS6zkvfkp'

/* La misma invitación, como se lee en pantalla (sin `https://`). */
export const DISCORD_TEXTO = DISCORD_URL.replace(/^https:\/\//, '')

/* TWITCH: el canal oficial de la liga. Si cambia, se cambia SOLO aquí, en TWITCH_CANAL; las
   otras dos constantes se derivan de él. Quién lee cada una:
   - TWITCH_CANAL: Home (reproductor, chat y botón «Ir al canal de Twitch», que arman sus propias
     URLs con el canal) y Acerca (el texto visible del enlace y su aria-label).
   - TWITCH_URL: el pie, Acerca (el href del enlace) y Contacto (la tarjeta).
   - TWITCH_TEXTO: Contacto (la tarjeta y la respuesta de la FAQ).
   Única excepción: `index.html` lo repite en el JSON-LD (`sameAs`), que es HTML estático y
   no puede importar nada; ahí hay que cambiarlo a mano. */
export const TWITCH_CANAL = 'lqroc'

export const TWITCH_URL = `https://twitch.tv/${TWITCH_CANAL}`

/* El mismo canal, como se lee en pantalla (sin `https://`). */
export const TWITCH_TEXTO = TWITCH_URL.replace(/^https:\/\//, '')
