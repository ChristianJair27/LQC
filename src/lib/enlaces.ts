/* Enlaces externos de la LQC que aparecen en más de un lugar del sitio.

   DISCORD: la invitación actual es temporal. Cuando exista la invitación permanente se
   cambia SOLO aquí (pie, Contacto, Registro y Acerca la leen de esta constante).
   Única excepción: `index.html` la repite en el JSON-LD (`sameAs`), que es HTML estático y
   no puede importar nada; ahí hay que cambiarla a mano. */
export const DISCORD_URL = 'https://discord.gg/eS6zkvfkp'

/* La misma invitación, como se lee en pantalla (sin `https://`). */
export const DISCORD_TEXTO = DISCORD_URL.replace(/^https:\/\//, '')

/* TWITCH: el canal oficial de la liga. Si cambia, en el sitio se cambia solo aquí, en
   TWITCH_CANAL; las otras dos constantes se derivan de él. Quién lee cada una:
   - TWITCH_CANAL: Home (el chat, y se lo pasa por props al visor y al botón de
     components/transmision/, que arman sus propias URLs con el canal) y Acerca (el texto visible del enlace y su aria-label).
   - TWITCH_URL: el pie, Acerca (el href del enlace) y Contacto (la tarjeta).
   - TWITCH_TEXTO: Contacto (la tarjeta y la respuesta de la FAQ) y, en Home, el pie del visor
     (VisorTransmision) y el subtítulo del botón al canal (BotonTwitch).
   Dos excepciones, fuera de esta constante:
   - `index.html` lo repite en el JSON-LD (`sameAs`), que es HTML estático y no puede importar
     nada; ahí hay que cambiarlo a mano.
   - La Edge Function `twitch-status` (Supabase, fuera de este repo) consulta el canal por su
     cuenta (Home no se lo pasa): hay que actualizarla y redesplegarla también, o el estado en
     vivo, que decide si se ven el reproductor y el chat, seguirá siendo el del canal viejo. */
export const TWITCH_CANAL = 'lqroc'

export const TWITCH_URL = `https://twitch.tv/${TWITCH_CANAL}`

/* El mismo canal, como se lee en pantalla (sin `https://`). */
export const TWITCH_TEXTO = TWITCH_URL.replace(/^https:\/\//, '')
