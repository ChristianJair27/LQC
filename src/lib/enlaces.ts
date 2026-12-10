/* Enlaces externos de la LQC que aparecen en más de un lugar del sitio.

   DISCORD: la invitación actual es temporal. Cuando exista la invitación permanente se
   cambia SOLO aquí (pie, Contacto, Registro y Acerca la leen de esta constante).
   Única excepción: `index.html` la repite en el JSON-LD (`sameAs`), que es HTML estático y
   no puede importar nada; ahí hay que cambiarla a mano. */
export const DISCORD_URL = 'https://discord.gg/eS6zkvfkp'

/* La misma invitación, como se lee en pantalla (sin `https://`). */
export const DISCORD_TEXTO = DISCORD_URL.replace(/^https:\/\//, '')
