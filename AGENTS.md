# LQC — League Querétaro Championship

Sitio web público de la **League Querétaro Championship (LQC)**, la liga de esports
de **Revolution505** en Querétaro. Es un sitio **estático de presentación**: torneos,
galería, información de la liga y contacto. **No hay backend propio** y casi todo el
contenido **público** vive en los componentes.

**Hay dos excepciones, y leen de fuentes distintas.**

1. **La galería.** Desde el **2026-08-08**, `/galeria` lee la tabla
   `public.galeria_media` y arma las URLs contra el bucket `galeria` de Storage — ver
   [Galería dinámica](#galería-dinámica-galeria--panel).
2. **El split en vivo.** Desde el **2026-09-15**, `/` y `/torneos` pintan la **tabla de
   posiciones** real del torneo en curso, y `/torneos` además los **emparejamientos de la
   ronda**, leyendo la **API pública de ATAK.GG** —no una base nuestra— con
   `obtenerTorneo()` y `obtenerBracket()` de `src/lib/atak.ts` — ver
   [Clasificación en vivo](#clasificación-en-vivo-desde-el-2026-09-15). Desde el
   **2026-12-06**, con el split cerrado, el mismo bracket alimenta además el **campeón**
   (en `/` y en `/torneos`), el **cuadro de playoffs** y los **resultados por serie** — ver
   [Cierre del split](#cierre-del-split-desde-el-2026-12-06).

Ninguna otra página pública lee nada.

> **LEER ANTES DE TOCAR `/registro`: las inscripciones están CERRADAS desde el
> 2026-08-25.** El formulario existe y está entero, pero no se renderiza: lo apaga la
> bandera `INSCRIPCIONES_ABIERTAS` de `src/lib/inscripciones.ts`. Todo lo que describe la
> sección de abajo sigue siendo cierto del modelo, pero hoy **nada de eso se dispara desde
> el sitio**, y desde el 2026-09-18 **la base tampoco acepta registros**: las RPC consultan
> primero un candado propio. Reabrir pide las dos cosas. Ver
> [Inscripciones cerradas](#inscripciones-cerradas-desde-el-2026-08-25--inscripciones_abiertas)
> y [Candado de inscripciones](#candado-de-inscripciones-2026-09-18).

## Modelo de datos: el equipo es una entidad (migrado el 2026-07-29)

**La tabla `inscripciones` ya NO se usa.** Sigue existiendo en la base —no se borró—
pero ni el registro ni el panel la tocan. El modelo pasó de *una fila = un jugador*,
con el equipo como un **string repetido** en cada fila, a dos tablas.

> **Cómo se registra la gente cambió DOS veces, y las dos siguen dejando rastro.**
> Las tablas de abajo son las mismas desde el 2026-07-29; lo que cambió el
> **2026-07-30** es la superficie pública. Resumen, porque el orden importa para leer
> los comentarios viejos del repo:
>
> 1. **Registro individual sobre `inscripciones`** — una fila por jugador y el equipo
>    como texto libre repetido. Un typo partía el equipo en dos.
> 2. **Registro por equipo** (`registrar_equipo`) — el capitán cargaba el roster de 5
>    a 7 jugadores en un solo envío. Arregló el typo, pero puso a una persona a
>    tipear los datos personales de otras seis desde un teléfono.
> 3. **Registro individual sobre el esquema relacional** (vigente) — cada quien manda
>    lo suyo otra vez, pero el equipo se **elige de una lista** que sale de la base,
>    no se escribe de memoria. El typo se evita por reconocimiento.
>
> **`registrar_equipo` ya no la llama nadie desde el repo.** No se comprobó si sigue
> existiendo en la base: si vas a tocarla, verificá primero.

- **`public.equipos`** — `id` (uuid), `nombre`, `nombre_norm`,
  `capitan_nombre` (**⚠ lleva el Riot ID, no un nombre — ver la trampa de abajo**),
  `capitan_celular`, `pagado`, `pagado_en`, `notas`, `archivado_en`, `creado_en`.
- **`public.jugadores`** — `id`, `equipo_id`, `orden`, `gamertag`, `nombre`,
  `fecha_nacimiento`, `celular`, `correo`, `municipio`, `escolaridad`, `genero`,
  `rol` (`'titular'|'suplente'`), `creado_en`. **`localidad` ya no existe.**

Cuatro cosas tocan Supabase (la tercera, la galería, y la cuarta, el contador de
felicitaciones al campeón, están documentadas en su propia sección más abajo; ver
[Galería dinámica](#galería-dinámica-galeria--panel) y [Felicitaciones al
campeón](#felicitaciones-al-campeón-desde-el-2026-12-17)):

- El **formulario público de `/registro`** llama a **dos** RPC, y a nada más. El
  cliente anónimo **no lee las tablas**: no intentes un `.select()` sobre `equipos` ni
  `jugadores`, no va a devolver nada y no es un bug de RLS.

  - **`buscar_equipos(termino)`** — alimenta el combobox de equipo. Devuelve hasta 5
    filas `{ id, nombre, jugadores }` ordenadas por similitud, por coincidencia
    parcial **y difusa** (`pg_trgm` según quien la escribió; desde el repo no se puede
    comprobar), así que «los pandit» encuentra «Los Panditas».
    Es pública y **no devuelve datos personales**: solo el nombre del equipo y cuántos
    jugadores tiene. Ese conteo no es decorativo — es lo que deja reconocer al equipo
    correcto entre dos nombres parecidos y lo que marca a un equipo lleno (7).
  - **`registrar_jugador(datos jsonb)`** — el envío. `datos` lleva siempre los datos
    del jugador (`gamertag`, `nombre`, `fecha_nacimiento`, `celular`, `correo`,
    `municipio`, `escolaridad`, `genero`, `es_capitan`) **más una de estas dos, nunca
    las dos**: `equipo_id` si se eligió un equipo de las sugerencias, o `equipo` con
    un nombre nuevo, que la función crea. **`rol` y `orden` no se mandan**: los asigna
    la función —titular los 5 primeros, suplente del 6º— contando lo que ya hay.
    Devuelve `{ ok:true, equipo_id, orden }` o `{ ok:false, error }` con los códigos
    `falta_gamertag`, `falta_equipo`, `equipo_lleno`, `gamertag_duplicado` y
    `torneo_lleno` (ver el tope de 32 equipos más abajo).

  **La página lee `orden` como "cuántos jugadores tiene el equipo ahora"** para poder
  decir «tu equipo tiene 3 de 5 jugadores mínimos» en la pantalla de éxito. Eso exige
  que `orden` sea **1-based**, y lo es: **verificado el 2026-07-30**, la función hace
  `v_orden := v_total + 1`. (Estuvo un día documentado como suposición del cliente; ya
  no lo es.)

  **Hay un tope de 32 EQUIPOS en toda la liga**, el que fija el reglamento oficial
  («Esta liga estará limitada a un máximo de 32 equipos»). Lo hace cumplir la RPC, que
  rechaza con **`torneo_lleno`**. Lo importante de ese código, y lo que su mensaje en
  `/registro` explica: **el tope bloquea CREAR equipos nuevos, no unirse a uno ya
  inscrito.** Un `torneo_lleno` no significa que la persona no pueda participar —
  significa que tiene que elegir su equipo de las sugerencias en vez de escribir un
  nombre nuevo. Redactar ese mensaje como «el torneo está cerrado» hace que alguien
  que sí podía inscribirse se vaya.

  **TRAMPA: `capitan_nombre` NO lleva un nombre, lleva el RIOT ID del capitán**
  (formato `nombre#tag`), porque es lo que ATAK espera en ese campo. Confirmado por
  los organizadores el 2026-07-29. El nombre de la columna engaña y es de lo más fácil
  de malinterpretar leyendo solo el esquema. **No la renombres:** el nombre es el mismo
  contrato que espera ATAK, y cambiarlo obligaría a tocar funciones que viven en la
  base y no en el repo. El panel la etiqueta «Capitán (Riot ID)» y el CSV la exporta
  como «Riot ID del Capitán», justamente para que nadie la lea como un nombre mal
  escrito.

  Ojo con una consecuencia del modelo nuevo: **el formulario ya no manda
  `capitan_nombre` ni `capitan_celular`**. Manda un booleano `es_capitan` por jugador,
  y quién termina en esas columnas de `equipos` lo resuelve la base. Cómo lo resuelve
  exactamente **no está verificado desde acá** — si te importa, leelo en Supabase, no
  lo deduzcas del formulario. Lo que sí es decisión del cliente: la casilla **no es
  obligatoria y no se valida**. Esta página no puede saber si alguien más del equipo
  ya la marcó (no lee las tablas), así que advertir «nadie es capitán todavía» sería
  mentir; si nadie la marca, la organización toma al primero que se registró.
- El **panel de administración (`/admin`)**, detrás de login, lee las dos tablas con
  **un solo SELECT con join** (`equipos` con sus `jugadores` ordenados por `orden`) y
  **ya no agrupa nada en el cliente**. Tiene sesión de usuario; los admins se crean a
  mano en Supabase, no hay alta pública. Sobre `equipos` escribe con
  `UPDATE ... .eq('id', equipo.id)`: pago (`pagado`, `pagado_en`), notas (`notas`) y
  archivado (`archivado_en`).
  **De los jugadores edita SOLO el nombre y el correo, y NO por UPDATE**: el grant de
  UPDATE de `authenticated` sobre `jugadores` fue **revocado**, y la única vía es la RPC
  `editar_jugador(p_jugador_id uuid, p_cambios jsonb)`, que acepta únicamente esas dos
  claves, valida del lado de la base y sincroniza el correo con ATAK.GG. Todo lo demás del
  jugador —`gamertag`, `celular`, `fecha_nacimiento`, `municipio`, `escolaridad`, `genero`,
  `rol` y `orden`— sigue sin poder tocarse desde el panel. `rol` y `orden` en particular
  los asigna `registrar_jugador` contando los que ya estaban: cambiarlos a mano rompería la
  correspondencia entre posición en el roster y quién es titular.
  **La RPC devuelve `{ ok: false, error: <código> }` con HTTP 200 al rechazar**, así que
  `error` de supabase-js viene null: hay que mirar `data.ok`. Verificar solo el error de la
  librería daría por bueno un guardado que la base no hizo.
  **Nunca DELETE sobre `equipos` ni `jugadores`**: no hay política de DELETE para esas
  dos, así que un borrado fallaría en silencio —devolvería 0 filas *sin* error— y
  archivar es la alternativa (`archivado_en` null = activo, con fecha = archivado). El
  archivado depende además de que el SELECT siga devolviendo las filas archivadas.
  (`galeria_media` **sí** tiene DELETE, y es la única: ver "Galería dinámica".)

**Lo que desapareció con la migración, y no hay que reponer:** el estado `'parcial'`
del archivado y su detección de éxito parcial. Existían porque archivar eran *N*
updates que podían fallar a medias; con una fila por equipo el UPDATE es atómico y el
resultado es ok o error. (El `.select()` posterior al UPDATE de archivado **sí** se
conservó, pero con otro propósito: comprobar que alcanzó una fila visible, o sea
0 filas = error.)

**Registrar o archivar un equipo dispara efectos FUERA de este repo.** Hay PL/pgSQL en
Supabase que sincroniza con **ATAK.GG** vía `pg_net`, por **dos caminos y solo uno es
un trigger** (verificado en producción el 2026-07-29):

- **Alta: NO es un trigger, y sigue sin serlo** (verificado en producción el
  **2026-07-30**, con el modelo de registro individual ya desplegado).
  `registrar_jugador` termina su cuerpo con
  `perform public.atak_enviar('/register', <datos del jugador>)`. Lo verificado es
  **qué** hace la función, no por qué se eligió así: el argumento viejo —un
  `AFTER INSERT` sobre `equipos` mandaría el equipo antes de tener roster— ya no
  aplica, porque acá cada INSERT de `jugadores` sí trae la fila entera. O sea que hoy
  **sí podría** ser un trigger y no lo es; por qué, no está documentado.

  Ojo con dos diferencias respecto del modelo anterior, que la doc vieja no cubre:
  el endpoint es **`/register`** (jugador), no `/register-team` (roster entero), y se
  llama **una vez por jugador**, no una por equipo. Del lado de ATAK eso se resuelve
  solo: responde **`team_created`** con el primer jugador de un equipo y
  **`player_added`** con los siguientes. Confirmado con respuestas reales.

  (La RPC vieja `registrar_equipo` llamaba en cambio a
  `atak_enviar('/register-team', armar_roster_atak(id))`. Ya no la llama nadie desde
  el repo.)
- **Baja y alta por archivado: sí es trigger.** `trg_atak_equipo`, `AFTER UPDATE OF
  archivado_en ON public.equipos`, con `WHEN (old IS DISTINCT FROM new)` para que
  marcar pago o guardar notas no disparen nada. Archivar llama a `/unregister`;
  restaurar, a `/register-team`.

`/register-team` es **atómico e idempotente** del lado de ATAK (lock de fila, y el
roster enviado reemplaza al que hubiera), así que reenviarlo es la forma barata de
reparar una llamada perdida. Ojo: eso está comprobado de `/register-team`, que hoy usa
**solo el trigger de archivado**. De `/register` —el del alta— **no se comprobó si es
idempotente**, así que no des por hecho que reenviarlo sea inofensivo.

**De nada de esto hay una sola línea en el repo** —ni webhook, ni edge function, ni
carpeta `supabase/`—, así que grepear el código y no encontrar nada **no** prueba que
la integración no exista: ya llevó a un agente a concluir exactamente eso. (Ojo:
`src/lib/atak.ts` **sí** es código de ATAK, pero es otra cosa —la validación del Riot
ID contra la API pública— y no tiene nada que ver con esta sincronización.)
Antes de afirmar nada sobre ATAK.GG, leé
**[docs/INTEGRACION-ATAK.md](./docs/INTEGRACION-ATAK.md)**, que documenta los dos
caminos con su SQL, el riesgo vigente (las llamadas son **fire-and-forget**: `pg_net`
no devuelve el resultado a quien la hizo, así que si la llamada falla o ATAK la
rechaza, la escritura local sale bien igual y las dos bases divergen sin un solo
aviso) y cómo diagnosticarlo con `net._http_response`. Ese archivo conserva además,
en una sección marcada como histórica, los triggers viejos sobre `inscripciones`:
sirven para entender por qué las cosas son como son, pero **no corren para nada
nuevo**.

(El sitio además pide fuentes a Google Fonts desde `index.html`, pero eso no manda
datos de nadie.)

La RLS con el modelo nuevo:

- **`equipos` y `jugadores`**: el anónimo **no lee ni escribe** ninguna de las dos —su
  única superficie son las RPC `buscar_equipos` y `registrar_jugador`, que corren con
  permisos propios—. `buscar_equipos` es la excepción aparente y no lo es: devuelve
  nombre y conteo, nunca datos personales. El usuario **autenticado** tiene **SELECT en
  las dos** y **UPDATE solo en `equipos`**.
- **El UPDATE de `authenticated` sobre `jugadores` está REVOCADO.** El panel edita nombre y
  correo por la RPC **`editar_jugador(p_jugador_id uuid, p_cambios jsonb)`**, que corre con
  permisos propios y es la **única** vía de escritura sobre esa tabla desde el sitio.
  `p_cambios` acepta solo las claves `nombre` y `correo`; cualquier otra se rechaza con
  `campo_no_permitido`. Devuelve `{ ok: true, jugador_id, correo, nombre }` o
  `{ ok: false, error: <código> }` —`campo_no_permitido`, `correo_invalido`,
  `correo_vacio`, `nombre_vacio`, `sin_cambios`, `jugador_no_encontrado`— **siempre con
  HTTP 200**, así que el rechazo no llega como excepción y hay que leer `data.ok`.
- **`inscripciones`** (la tabla vieja, ya sin uso): INSERT anónimo y SELECT
  autenticado. Se verificó de punta a punta en producción el 2026-07-23, cuando era la
  tabla en uso.
- **`galeria_media` y `storage.objects`** (bucket `galeria`): son las únicas con DELETE.
  El detalle está en "Galería dinámica", acá abajo.

Nada de esto está en el repo. Si algún día una lectura o una escritura falla por
permisos, ese es el primer lugar donde mirar, no el código.

## Inscripciones CERRADAS desde el 2026-08-25 — `INSCRIPCIONES_ABIERTAS`

**El 2026-08-25 arrancó el pareo suizo y la organización cerró las inscripciones.** Lo que
ve el **sitio** vive en **`src/lib/inscripciones.ts`**, en una única constante (lo que
acepta la **base** vive, desde el 2026-09-18, en `public.configuracion`):

```ts
export const INSCRIPCIONES_ABIERTAS: boolean = false
```

**Para reabrir hacen falta DOS cosas, y la de la base es la que manda** (detalle y SQL en
[Candado de inscripciones (2026-09-18)](#candado-de-inscripciones-2026-09-18)):

1. **`public.configuracion.inscripciones_abiertas` en `true`.** Es lo que hace que la base
   acepte registros: sin esto no entra nadie, aunque el formulario se vea. Es un UPDATE,
   sin deploy; para meter a alguien tú, alcanza con esto.
2. **Esta constante en `true`, y rebuildear.** Solo hace visible el formulario, y pide build
   y deploy: hace falta solo si quieres que un capitán se registre solo. Es el único cambio
   de **código**: las metas salen de `src/lib/seo.ts`, que lee la bandera (ver abajo). Verificado el 2026-08-25 en las dos direcciones: con `true` el
   build también pasa con 0 errores y 0 warnings, y el chunk de `/registro` vuelve de 16 kB
   a 43 kB.

### Los seis consumidores

Todo lo que el flag gobierna, y qué hace cada uno cuando está en `false`:

| Archivo | Qué se apaga |
| --- | --- |
| `src/pages/Registro.tsx` | Los campos del formulario, la casilla obligatoria de privacidad y el bloque de errores + botón «Registrarme». Aparece en su lugar un aviso de cierre bajo el título del hero. |
| `src/pages/Home.tsx` | El CTA «Registrarme» del hero con su línea «Inscripciones abiertas», y la sección «¿Vas a competir?» entera, con su QR. |
| `src/pages/Torneos.tsx` | El CTA «Registrarme» del split, y el botón «Ver en ATAK.GG» pasa de variante oscura a protagonista carmesí. La insignia NO desaparece: desde el 2026-12-18 es una pieza HUD que pasa de esmeralda con un punto que late (solo `opacity`) a un rojo de ESTADO (`red-400`, contorno, desde el 2026-12-20; antes acero `slate`) con candado y el texto «Inscripciones cerradas». |
| `src/pages/Contacto.tsx` | La respuesta del FAQ «¿Cómo nos inscribimos?» — la primera, la que el acordeón abre por defecto — cambia por la de cierre. Las dos redacciones viven en `RESPUESTA_INSCRIPCION_ABIERTA` y `RESPUESTA_INSCRIPCION_CERRADA`, a nivel de módulo. |
| `src/components/layout/Footer.tsx` | La columna del QR «Regístrate». El enlace «Registro» del bloque Recursos **se queda**. |
| `src/components/BotonFelicitar.tsx` | Al revés que los demás: con `false` el botón de felicitar al campeón es PRIMARIO (relleno del equipo); con `true` pasa a secundario para no competirle al CTA de registro (ver [Felicitaciones al campeón](#felicitaciones-al-campeón-desde-el-2026-12-17)). |

**Bug del pie al reabrir: RESUELTO el 2026-12-20** (diagnosticado el 2026-12-19). La
columna del QR del pie tenía una pista fija de `7rem` (112 px, `Footer.tsx`, la grilla de
`lg:grid-cols-[1fr_1fr_1fr_1fr_7rem]`), y su encabezado «Regístrate» con `CLASE_ENCABEZADO`
(el reskin del 2026-12-06: bold, `tracking-[0.2em]` y barra `before:`) pide 148. Con
`true`, todas las páginas desbordaban en horizontal 14 px a 1024, 1280 y 1536 de ancho (baja
a 0 en los ~28 px siguientes a cada salto de `container`), el texto se cortaba («REGÍSTRAT»)
y la barra azul se aplasta a 0 (también 2 px a 1560). Con `false` la columna no existe y no
se ve. **Arreglo aplicado:** la grilla de `Footer.tsx` depende de la bandera; con `true`,
`lg:grid-cols-[1fr_1fr_1fr_1fr_9.5rem] lg:gap-x-4` (pista de 152 px, columnas de 194 contra
los 188 de la botonera de «Conectar», margen de 4 px al encabezado); con `false`, la cadena
EXACTA de antes (comprobado en el DOM y por píxeles: capturas de cerradas idénticas). 0 de
desborde en 67 anchos de 900 a 1560 en cinco páginas. Los márgenes son chicos: si cambian
`CLASE_ENCABEZADO`, el texto «Regístrate» o los íconos, mide con la bandera en `true`. Mide
con Google Fonts cargada: con la fuente de respaldo el texto mide distinto y engaña. Un
`overflow-x: clip` en `body` habría tapado el
síntoma y dejaría el texto cortado. **Cualquier cambio de estilo en los encabezados del
pie hay que verlo también con la bandera en `true`.**

Lo que **no** se tocó y no hay que "arreglar": la ruta `/registro` en `App.tsx`, los 6
ítems de `navItems` en `Header.tsx`, y los tres enlaces a
`atakgg.revolution505.com/tournaments` — el alta en ATAK la dispara la base, no un link
del sitio, y ver el torneo sigue siendo válido con la convocatoria cerrada.

### Cómo está implementado en `Registro.tsx`, y por qué así

El `<form>` **se sigue montando siempre**. Dentro, solo tres bloques están condicionados:
los campos, la casilla de privacidad y el bloque de envío. **Las tarjetas informativas
—Pago de Inscripción con la CLABE, Reglamento y el texto del Aviso de Privacidad— quedan
visibles siempre y en su posición original.** No se movió un solo nodo del árbol: están
anidadas dentro del `<form>` y sacarlas de ahí, en un archivo de 2531 líneas, era riesgo
sin beneficio.

`onSubmit` se quita cuando está cerrado (`INSCRIPCIONES_ABIERTAS ? handleSubmit :
undefined`). Sin campos ni botón no hay forma normal de disparar un submit, pero uno
programático sí lo haría y el handler llamaría a `registrar_jugador` con el formulario
vacío.

**El contenido envuelto NO está re-indentado, a propósito.** Son ~270 líneas: sangrarlas
convertiría un cambio de seis líneas en un diff de cuatrocientas. Si el diff parece raro,
es esto.

### ⚠ El flag NO cierra la RPC

Es una bandera del frontend y nada más: `registrar_jugador` sigue siendo ejecutable por
`anon` con la URL del proyecto y la anon key, las dos a la vista en el bundle por diseño. El
flag cierra **la puerta de entrada del sitio, no la base**. Hasta el 2026-09-18 eso
significaba que la RPC aceptaba envíos de cualquiera con la convocatoria cerrada; desde
entonces el cierre real está del lado de Supabase, en el candado de `public.configuracion`.
Ver [Candado de inscripciones (2026-09-18)](#candado-de-inscripciones-2026-09-18).

### Las metas de `index.html`

Hasta el 2026-12-29 eran HTML escrito a mano y el flag no las alcanzaba. Ahora salen de
`src/lib/seo.ts`, que sí lo lee. Se le quitó «Inscripciones abiertas» el
2026-08-25 y, de paso, **«premios en efectivo»**: el reglamento oficial dice «Premiación:
Por definir», así que era una promesa sin respaldo. No reponerla sin fuente.

**Ojo con un razonamiento que ya falló una vez.** El commit del cierre (`b05082d`) listaba
acá un segundo texto fuera de alcance: la respuesta del FAQ de `Contacto.tsx`, con el
argumento de que era «una cadena dentro de un arreglo, no un bloque de JSX». **Es falso**:
la bandera gobierna cualquier expresión de TypeScript, no solo JSX. La consecuencia no era
teórica — al reabrir, la primera respuesta del FAQ habría seguido diciendo «cerradas»
hasta que alguien la editara a mano. Se corrigió con un ternario y Contacto pasó a ser el
5.º consumidor. **Regla: si un texto vive en un `.ts` o `.tsx`, el flag LO ALCANZA.** La
única frontera real es lo que no pasa por el bundle.

### Verificar esto NO se hace grepeando `dist/`

Con el flag en `false`, Rollup propaga la constante entre módulos y **elimina del bundle**
el JSX que quedó detrás de los condicionales. Que `grep "Registrarme" dist/` dé 0 es lo
**esperado**, no una señal de que se borró código. El fuente está entero: verificar contra
`src/`.

### Deuda que esto saldó

Los comentarios de `Home.tsx` y `Torneos.tsx` que avisaban que «Inscripciones abiertas»
estaba escrito a mano en dos archivos y que **había que borrarlo a mano el día del cierre**
ya cumplieron su función y **se reemplazaron** por el flag. Si alguien los busca por el
texto viejo, no están; la nota que los sustituye apunta a `src/lib/inscripciones.ts`.

## Galería dinámica (`/galeria` + panel)

**Hecho el 2026-08-08, en producción.** `Galeria.tsx` **ya no lleva un array estático**:
lee `public.galeria_media` con un `select('*')` y arma la URL de cada imagen con
`supabase.storage.from('galeria').getPublicUrl(storage_path)`. Ese `getPublicUrl` es
**síncrono** —no pega a la red, arma la URL con la del proyecto— porque el bucket es
público, así que se resuelve una vez por fila al cargar y no en cada render.

### `public.galeria_media`

| Columna | Tipo |
| --- | --- |
| `id` | uuid, default `gen_random_uuid()` |
| `storage_path` | text, **UNIQUE**, not null — nombre del archivo en el bucket, **no** una URL |
| `titulo` | text, nullable |
| `tipo` | text, default `'foto'`, CHECK `foto`/`video` |
| `es_vertical` | bool, not null |
| `ancho` / `alto` | int, nullable |
| `orden` | int, default 0 |
| `subido_por` | uuid, nullable, ref `auth.users` |
| `creado_en` | timestamptz |

### Bucket `galeria`

Público para lectura, **límite de 10 MB por archivo** y MIME permitidos: `image/webp`,
`image/jpeg`, `image/png`.

### Policies

Todas con **condición real** — nunca `check = true`:

- **`galeria_media`** — SELECT público (`anon` + `authenticated`); INSERT y DELETE solo
  `authenticated`. **No hay policy de UPDATE**, y por eso la edición de título del panel
  falla en runtime. Ojo además: los GRANTS de `anon` y `authenticated` son bastante más
  anchos que estas policies (INSERT/UPDATE/DELETE/TRUNCATE completos), así que lo que
  contiene la escritura hoy es la RLS, no los privilegios. Las dos cosas, con el detalle
  y el orden en que hay que arreglarlas, en «Edición de título (GestionGaleria.tsx)».
- **`storage.objects`** (bucket `galeria`) — SELECT público; INSERT y DELETE solo
  `authenticated`.

Es la **primera y única** superficie del proyecto con DELETE habilitado.

### Componentes

- **`SubirGaleria.tsx`** — uploader múltiple, pestaña «Galería».
- **`GestionGaleria.tsx`** — borrado y edición de título, pestaña «Gestionar».
- **`Panel.tsx`** pasó del ternario binario a un mapa
  `Record<SeccionId, ComponentType>` con **3 pestañas**: Inscripciones / Galería /
  Gestionar. Con tres secciones el `else` del ternario era un cajón de sastre —cualquier
  id que no fuera el del `if` caía en el mismo componente—; el mapa tipado obliga a una
  entrada por cada id.

### Lightbox con navegación (Galeria.tsx)

**Hecho el 2026-08-10.** El modal de la galería pública (estado `seleccionado` = id de la
foto abierta) permite navegar entre fotos sin cerrarlo: teclado ←/→ (anterior/siguiente) y
Escape (cerrar), más flechas en pantalla (ChevronLeft/ChevronRight de lucide-react, estilo
lqc-accent). CRÍTICO: la navegación se mueve por la lista FILTRADA (`visibles`), no por
`items` — respeta el filtro activo. No envuelve en los extremos (primera/última foto
atenúan la flecha). El título de la foto se muestra en el overlay si existe y se actualiza
al navegar.

### Uploader (`SubirGaleria.tsx`)

Sube **varias fotos en un lote y EN SERIE**, nunca en paralelo: cada compresión decodifica
el original entero en memoria y veinte a la vez tumban la pestaña.

Por foto: comprime a **WebP con canvas** (lado mayor máx. **1920 px**, calidad **~0.85**),
mide las dimensiones **reales del resultado** para `es_vertical`, `ancho` y `alto`, sube al
bucket con nombre **`crypto.randomUUID()` + extensión** —nunca el nombre original, que
traería acentos, espacios y choques contra el UNIQUE de `storage_path`— e inserta la fila
con **`titulo: null`**.

**Atomicidad por archivo (`publicarUna`):** upload → insert → si el insert falla,
**rollback** con `storage.remove()` **verificando `data.length > 0`**. El `catch` **no**
hace rollback: ahí la excepción es ambigua —no se sabe si el archivo llegó a subirse— y
borrar a ciegas podría eliminar algo que sí quedó bien registrado.

**Fallo parcial:** un archivo que falla **no detiene el lote**, y lo ya publicado **nunca
se revierte**. La única excepción que corta todo es no tener cliente o no tener sesión, y
se corta **antes de subir nada**, así que tampoco deja huérfanos.

**Cerrojo `publicandoRef`** (un `useRef`, no estado) para cerrar la ventana de doble clic
— ver la trampa correspondiente en "Trampas conocidas".

v1 sube **solo fotos, no videos**, sin título por foto (se edita después) y no borra ni
reordena desde este componente.

### Borrado (`GestionGaleria.tsx`)

Borra **de a una**, con confirmación de dos pasos on-brand: el botón «Borrar» se reemplaza
**en su lugar** por «Confirmar / Cancelar». **Ni `window.confirm` ni modal**, que es la
regla del panel.

El borrado son **DOS PASOS, y el orden fila→archivo es a propósito**:

1. `.from('galeria_media').delete().eq('id', id).select('id')` → verificar
   `data.length > 0`. **El `.select('id')` es obligatorio:** sin él un DELETE de PostgREST
   **no devuelve filas nunca**, así que no hay forma de distinguir «borré» de «la RLS
   denegó» (0 filas *sin* error).
2. **Solo si el paso 1 confirmó el borrado:** `storage.remove([storage_path])`.

**La verificación del paso 1 es la que AUTORIZA el paso 2.** Nunca borrar el archivo con
la fila viva: dejaría un hueco roto **visible** en la galería pública.

Si el paso 2 falla después de un paso 1 correcto, el resultado es **éxito** —la foto ya no
está en la galería, que es lo que se pidió— con un **huérfano** en el bucket. Se le avisa
al admin con el `storage_path`, porque limpiarlo es manual y sin el nombre no hay dónde
buscarlo.

**Por qué el borrado NO puede ser una RPC.** Dos motivos independientes, y cualquiera de
los dos alcanza:

1. `storage.objects` trae de fábrica el guard **`storage.protect_delete`** (trigger
   `BEFORE DELETE`) que bloquea **todo DELETE por SQL directo**, salvo con la señal
   `storage.allow_delete_query = 'true'`.
2. Y aunque se pusiera esa señal, **borrar la fila de `storage.objects` por SQL no borra
   el archivo físico de MinIO**. Solo la API de Storage (`storage.remove`) borra el
   archivo y su registro juntos.

Por eso el borrado del archivo va **por frontend** y no por función SQL.

### Edición de título (GestionGaleria.tsx) — UI LISTA, FALTA POLICY EN PROD

**Hecho el 2026-08-10, PERO no funciona todavía.** La UI de edición de título está
completa (botón "Editar título" con Pencil, input que precarga el título actual, guardar/
cancelar, manejo de foco y estados por-item como el borrado). Guarda con
`.update({ titulo }).eq('id').select('id')`, verificando error Y data.length > 0 (patrón
"0 filas sin error"). Vacío se guarda como NULL, no ''.

**BLOQUEANTE:** `galeria_media` NO tiene policy de UPDATE (solo SELECT/INSERT/DELETE), así
que el guardado FALLA en runtime con el mensaje "La base no guardó nada... tu sesión no
tenga permiso". Esto es esperado: la UI maneja el fallo con gracia. Para que funcione hay
que crear la policy de UPDATE en prod (trabajo pendiente).

**Deuda asociada (verificado 2026-08-10):** los GRANTS de `galeria_media` son demasiado
anchos — `anon` y `authenticated` tienen INSERT/UPDATE/DELETE/TRUNCATE completos (grants
por defecto de Supabase nunca revocados). Hoy es seguro porque RLS los contiene (solo las
policies existentes pasan), pero al crear la policy de UPDATE conviene, en la MISMA sesión,
revocar de `anon` los privilegios de escritura que no debe tener (solo necesita SELECT).
Cambio de RLS → probar en local (Cabo B) antes de prod.

### Infra de Storage (Supabase self-hosted)

Hallazgos de reconocimiento sobre producción; nada de esto se puede verificar desde el
repo:

> **⚠ Por re-verificar (2026-12-14).** Esto se midió cuando Supabase corría como servicio de
> Coolify. Hoy está en Dokploy (ver «Despliegue del frontend»). La ruta
> `/data/coolify/services/…`, el uuid y los nombres de contenedor son de esa etapa.

- El Supabase de producción está montado como **servicio de Coolify**, no como una
  instalación a mano. Sus archivos viven en
  `/data/coolify/services/dd3pab1anj2tgzmw5xt6nvxd/` — ese uuid **es** el servicio
  Supabase.
- El backend de Storage es **MinIO local** (contenedor `supabase-minio`): interfaz S3,
  pero disco físico en el mismo `revolutionserv`.
  `STORAGE_S3_ENDPOINT=http://supabase-minio:9000`.
- Límite de subida global: `UPLOAD_FILE_SIZE_LIMIT` y `UPLOAD_FILE_SIZE_LIMIT_STANDARD`
  = **524288000** (500 MB), **hardcodeadas en el `docker-compose.yml`** del servicio. Para
  `galeria` el techo que de verdad manda es el del bucket (10 MB), muy por debajo.

## Clasificación en vivo (desde el 2026-09-15)

**Hecho el 2026-09-15.** `/` y `/torneos` pintan la tabla de posiciones **real** del split
en curso, leída de la **API pública de ATAK.GG**. Es la primera vez que una página pública
muestra datos de un servicio externo (la galería lee Supabase; esto no).

```
GET https://atakback.revolution505.com/api/public/v1/tournaments/<slug>
```

Pública, sin credenciales. Slug del split actual: `lqc-2026` (`SLUG_TORNEO`, exportada
desde `lib/atak.ts` junto a `BASE_ATAK` — es un dato de la API, no de React, y lo comparten
los dos sondeos y el botón «Ver en ATAK.GG» de `/torneos`). Según el backend
de ATAK hay **caché de 15 s del lado del servidor** — no es observable desde afuera: la
respuesta trae `ETag` pero ni `Cache-Control` ni `Age`. Responde `{ ok:true, data:{ standings:[{position, team, wins, losses,
points}], teamsRegistered, … } }` (`teamsMax` y el resto de los campos llegan, pero el
tipo no los recoge).

### Las tres piezas

| Archivo | Qué hace |
| --- | --- |
| `src/lib/atak.ts` | Transporte: `obtenerTorneo(slug, señal)` y `obtenerBracket(slug, señal)`, las dos sobre un `pedirJson()` privado que concentra el corte y la composición de la señal. Mismo CONTRATO que `validarRiotId` — **nunca lanza, nunca escribe en consola**, todo fallo colapsa en `null`. También exporta `SLUG_TORNEO` y `URL_TORNEO_ATAK` (la página del torneo en ATAK.GG: la usan el botón de la tarjeta y el enlace del subtítulo de `/torneos`; no la armes a mano en otro lado). |
| `src/hooks/useTorneoAtak.ts` | Sondeo cada **30 s** (con 15 s de caché del lado del servidor, más seguido no traería nada nuevo), quieto con la pestaña oculta (`useSondeoVisible`). |
| `src/components/Clasificacion.tsx` | **Solo presentación.** Variantes `completa` (tabla de los 19) y `compacta` (bloque de portada). |
| `src/hooks/useBracketAtak.ts` | Sondeo del **bracket**, 30 s, gemelo del anterior. |
| `src/components/Emparejamientos.tsx` | **Solo presentación.** La ronda en curso, en `/torneos`. Se oculta cuando hay playoffs. |
| `src/lib/bracket.ts` | Lectura del bracket para el cierre del split, sin React: `rondasDePlayoffs`, `estadoSerie` (4 estados), `campeonDe` y `resumenDeSerie` (series disputadas y partidas jugadas, para las cifras de `/acerca`). Ver [Cierre del split](#cierre-del-split-desde-el-2026-12-06). |
| `src/components/Campeon.tsx` | **Solo presentación.** `BloqueCampeon` (portada) y `LineaCampeon` (tarjeta del split de `/torneos`). |
| `src/components/BracketPlayoffs.tsx` | **Solo presentación.** El cuadro de playoffs, en `/torneos`, en el lugar de los emparejamientos. |
| `src/components/Reserva.tsx` | Guarda desde el primer pintado el alto de lo que llega tarde (esqueletos de `BracketPlayoffs`, `Campeon` y `Clasificacion`). Ver «Altos reservados y `SE_ESPERA_CUADRO`». |
| `src/components/HistorialSeries.tsx` | **Solo presentación.** Las rondas del suizo serie por serie, plegadas, en `/torneos`. |
| `src/components/TarjetaSerie.tsx` | La tarjeta de una serie que comparten los dos de arriba, con el ⓘ de los resultados administrativos. |

**Son DOS sondeos, no uno.** Van a endpoints distintos y cada uno falla por su cuenta: que
la clasificación no cargue no se lleva puestos los emparejamientos, ni al revés. Desde el
2026-12-06 la **portada** también corre los dos: el del bracket alimenta el bloque del
campeón. Pide `/bracket` cada 30 s todo el año para un bloque que solo existe después de la
final; es el precio de no tener un campo que diga «terminó» en ese endpoint.

**El hook lo llama la PÁGINA, no el componente.** En `/torneos` hay dos consumidores del
mismo torneo —la tabla y el conteo de equipos del bloque destacado—, y con el fetch dentro
del componente esa página pediría lo mismo dos veces cada 30 s. La página lo pide una vez y
lo reparte por props. Vive en `hooks/` y no junto al componente porque
`react-refresh/only-export-components` —que el eslint del repo trata como **error**—
prohíbe exportar un hook desde un archivo que también exporta un componente.

### La degradación es la regla, no un detalle

**Si la API falla, la sección DESAPARECE EN SILENCIO.** Nada de tarjeta roja tipo
`ErrorGaleria`, nada de «no se pudieron cargar los datos». Es un sitio público en día de
partida y un cartel de error sobre la clasificación es peor que no tener la sección.

- El `<section>` y el `<h2>` viven **dentro** del componente. Si vivieran en la página
  quedaría un encabezado colgado sobre un hueco.
- Lo único visible sin datos es el **esqueleto de la primera carga**.
- **Un sondeo fallido NO borra lo que ya está en pantalla.** Es la diferencia con
  `Galeria.tsx`, que carga una sola vez y puede permitirse un enum con estado `'error'`:
  acá un 502 de tres segundos haría parpadear la clasificación a vacío y volver.
- **También se oculta si no se jugó ninguna jornada**, y la condición es
  `standings.some(f => f.wins + f.losses > 0)`, no `standings.length > 0`. Un split recién
  sembrado puede devolver las 19 filas en `0-0 / 0 pts`: eso no es una clasificación, es la
  lista de inscritos con ceros, y pintada dejaría a los 19 equipos compartiendo el 1º puesto
  y a la portada diciendo «19 equipos en la punta — 0 pts». (Qué devuelve ATAK antes de la
  primera jornada **no está verificado** — el torneo ya estaba empezado cuando se hizo esto;
  la condición cubre las dos formas.)

### Empates: NO se publica un ranking que no existe

ATAK numera las filas **1…19 de corrido**, o sea que declara un orden entre equipos que
están empatados. Pintar eso tal cual publica un ranking que la liga no hizo. Dos reglas,
las dos en `marcarFilas()`:

1. **Se reordena.** Dentro de un mismo puntaje, ATAK no agrupa por récord: al 2026-09-15,
   RAKU (1-2) le quedaba en medio a ocho equipos de 1-1. Respetando ese orden, dos equipos
   con el **mismo récord** terminaban con números distintos —uno 7º y otro 13º—. Se ordena
   por **puntos desc, y a igual puntaje por derrotas asc**; `sort` es estable, así que
   dentro de un récord se conserva el orden de ATAK (su desempate, que no conocemos).
2. **El número se suprime en el empate, y el empate se mide por RÉCORD V-D, no por
   puntos.** En suizo a 3 puntos por victoria `points` es 3 × `wins`: no sabe nada de las
   derrotas, así que agrupar por puntos metería a un 2-1 en el mismo cajón que los 2-0.
   Solo la primera fila de cada récord lleva número; las demás llevan «=». El **tinte de
   fondo sí alterna por puntos**, que es la lectura gruesa.

En la portada el bloque compacto muestra **el grupo puntero completo**, no «el top 5»:
cortar en cinco partiría un empate al medio. Pasado un tope de **8** no nombra a nadie —
dice cuántos son y enlaza a `/torneos`.

**Presentación desde el 2026-12-06** (el dueño dijo que la tabla «ni siquiera la entiendo»;
la lógica de arriba no se tocó):

- **Compacta (portada):** un marcador grande a la izquierda —«Puntaje más alto», el número,
  «N equipos en la punta»— y a la derecha el grupo puntero con rótulos de columna
  (`Equipo` / `Victorias–derrotas` desde el 2026-12-21). Debajo, **«Le siguen»**: el resto
  por escalones de puntos, con los LOGOS de cada escalón desde el 2026-12-21 (antes, «18 pts ·
  4 equipos» sin nombrar a nadie). Pie con la leyenda de zonas y el enlace a la tabla completa
  como secundario. **Sin números de
  puesto en la portada**, a propósito: pondrían un «1» junto a otro equipo justo debajo del
  bloque del campeón.
  **Desde el 2026-12-16 en lenguaje HUD** (solo presentación; la lógica no se tocó):
  - **«En la punta»:** es una caja con chaflán, fondo tintado cian y tic de acento, con el N
    grande y la etiqueta corta en mono **«EN LA PUNTA» en todos los anchos**, en un renglón
    (`whitespace-nowrap`). Hasta el 2026-12-21 desde md decía «EQUIPOS EN LA PUNTA», que en la
    columna de 15rem se partía en dos renglones a 1024–1440; el «equipos» lo dice el número.
    Solo cambia lo visual: el `sr-only` sigue diciendo «N equipos en la punta». Con N ≤ 8 lleva un rombo por equipo; con `resumir`,
    ni rombos ni nombres. Con un solo equipo dice «LÍDER» **sin el «1»**, que se leería como
    puesto. En el teléfono va al lado del número y desde md, debajo.
  - **Escalones con logos (desde el 2026-12-21; reemplazan a las cajas «18 pts · 4 equipos»
    y a `cajasPorFila`, que ya no existen):** `LeSiguen` + `LogoEscalon`. Cada escalón es una
    ficha apilada con la cifra (16 px; 18 desde md y 20 desde lg) y «pts» (12 px), del alto de
    la placa, y a su lado los logos de ese puntaje: **44 px en el teléfono y 56 desde md**
    (tanda N1, 2026-12-21; antes 36 y 40). Se probó 64 desde lg y se descartó: con un solo
    líder «Le siguen» pasaba a tres renglones y el bloque crecía +36 % a 1440.
    **Placa clara igual para todos** (`PLACA_ESCALON` en `LogoEscalon`, no en `LogoEquipo`, que
    comparten la tabla, el cuadro y las series): radial pizarra azulado `#50617b → #2a3548` más
    la luz central de `LogoEquipo`, con borde `lqc-100/50` (contorno ≥ 4,99:1 contra el bloque);
    el monograma blanco queda en 4,89:1. Sobre la placa casi negra Heralds Of Cthulhu, Requiem
    y REV505 se perdían; una placa más clara apagaba a los logos blancos y al monograma.
    **La zona va DEBAJO del logo, no encima:** una barra de 4 px del color de la zona, del ancho
    del logo, con la ficha del ícono (16 px; 18 desde lg) centrada encima (`BarraZona` +
    `MarcaZona`). La ficha solo pisa el relleno de abajo de la placa (a ningún transparente le
    tapa dibujo; a los tres a sangre, un gajo de 3–4 px al centro) y no sale del ancho de su
    logo. El campeón suma su trofeo al lado de la ficha de zona, sobre la misma barra.
    En la lista de la punta la ficha va sobre la franja lateral de la fila, a la izquierda del
    logo (≥ 4,5 px de holgura), no sobre su esquina. `MarcaZona` lleva el aro en el color pleno
    de la zona (al 60 % daba 2,5:1); `FichaZona` (la de la tabla) no cambió.
    Bajo md el bloque usa 16 px de relleno lateral (antes 21): es lo que deja entrar un escalón
    de cuatro a 320 y dos de dos a 375 con logos de 44. Sin logo, el monograma
    de `LogoEquipo` (`iniciales`/`datosDeEquipo`); nada escrito a mano. Escalones y logos
    hacen `flex-wrap`: **nunca scroll horizontal** (probado con un escalón de 10). Desde md
    «Le siguen» es una banda a todo el ancho bajo las dos columnas. **Los logos van en el
    orden de `marcarFilas`, sin número**: entre récords idénticos ese orden es el desempate de
    ATAK, que no conocemos; no es un puesto, y se conserva igual que en `/torneos` para que
    las dos pantallas no difieran.
    **El nombre en táctil:** cada logo es un enlace a `/torneos`, donde el mismo logo aparece
    con su nombre; con mouse, `title`. No hay nombres cortos bajo los logos: ATAK no los da y
    abreviar sería inventar. Esos enlaces repiten el destino de «Ver clasificación completa»,
    así que van con `tabIndex={-1}` dentro de un grupo `aria-hidden`, y cada escalón lleva UNA
    frase `sr-only` («18 puntos: Galaxy Gaming (playoffs), …, y RAKU (playoffs)»; el campeón,
    «2 DOPE (directo a cuartos, campeón del split)»). En Tab el bloque sigue teniendo una sola
    parada.
  - **Leyenda (desde el 2026-12-21):** `LeyendaZonas` reemplaza a las etiquetas `V-D` / `PTS`:
    solo las zonas que se ven, con la misma seña que los logos (barra de 24 px con la ficha); sin cuadro empieza con «Por
    posición»; suma «Campeón del split» solo si el campeón cae en «Le siguen». La cabecera de
    la punta dice «Equipo / Victorias–derrotas» a 13 px y el chip V-D de cada fila va a 14 px.
  - **Botón:** «Ver clasificación completa» es un botón HUD (`.boton-hud`), secundario, de
    44 px de alto.
  - **Lectura:** es la misma de antes, también en el árbol de Chromium, que expone el
    `text-transform`: cada caja lleva su frase en `sr-only` y lo visual va `aria-hidden`.
  - **Altura:** el rediseño se midió contra el bloque de texto. Con seis casos (1 líder, 4 en
    la punta, 10, sin escalones, punta en 0 pts, escalón de 0 pts) a 375/768/1440 va de −8 % a
    +6 %. **Tope acordado: +15 % en todos los casos**, no solo en el real. Con 6 a 8
    escalones el máximo es +8,8 % (a 1440); en el teléfono, con 7 u 8, tres filas de
    escalones quedan en +1,4 %.
    **Con los logos (2026-12-21) ese tope ya no se cumple en todos los casos.** Contra el
    bloque de cajas: con los datos de hoy (4 en la punta) +9,3 % a 375 y +10,0 % a 320 (el
    pedido era ~10 % a 375); a 768 +15,7 % y a 1440 +11,2 %. **Con un solo líder, +25 % a
    375**: seis escalones con logos de 36 px no caben en menos renglones (lo crece el dato, no
    la maqueta). Lo único que lo bajaría es de diseño, para el dueño: meter nombre y V-D del
    líder en el panel «LÍDER» y quitar la lista de una fila (≈+9 %). Con todos empatados,
    −12 %.
    **Con logos de 44/56, placa clara y barra de zona (tanda N1, 2026-12-21), contra el bloque
    de logos de 36/40:** con los datos de hoy (con o sin cuadro) 320 +7,1 %, 375 +8,6 %
    (673 → 731), 768 +10,1 %, 1024–1440 +9,9 % (525 → 577). Todos empatados: igual en el
    teléfono y −2 a −3 % desde md (la caja «EN LA PUNTA» ya no parte). **Un solo líder:** 375
    +13 % (585 → 661: cinco renglones de logos), 1024–1440 +12,4 % y **768 +30 %** (409 → 532;
    tres renglones: con 56 px los escalones de 3 y 4 equipos no entran con el de 15 en 654 px).
    Es decisión del dueño: ahí chocan el mínimo de 44/56 px y el tope de alto. El botón «Ver
    clasificación completa» no se parte nunca (`shrink-0 whitespace-nowrap`): si no cabe, es la
    leyenda la que baja de renglón.
- **Completa (`/torneos`):** leyenda **arriba** de la tabla con el mismo dibujo que cada
  símbolo (`#`, `=` punteado, `V`, `D`, `Pts`), puesto en un bloque lleno y «=» en uno hueco, barra de puntos bajo cada nombre contra
  el puntaje más alto y, desde el 2026-12-21, la ZONA de cada fila (ver «Zonas de la
  clasificación»). Desde el 2026-12-30 cada fila es una barra con volumen (`.tabla-placas`,
  `placa.css`). Al pie, una nota en `.placa-chica`: «Mismo récord, mismo puesto: se marca con «=». El
  orden dentro del grupo no es una posición: desempata el pareo suizo.» Se lee tal cual; el
  `<caption>` `sr-only` dice solo «Clasificación del Split Otoño 2026.» para no repetirla. La
  portada no lleva nota: agrupa por puntos y no usa «=».
- **Ni corona, ni trofeo, ni «líder/campeón» en la tabla**: al cierre del split el campeón
  sale 4.º. (La cadena «Líder» del bloque compacto con un único equipo arriba es anterior y
  se conservó.)

**Ese bloque dice «N equipos en la punta», nunca «N equipos empatados».** El grupo puntero
se arma por PUNTOS, y por puntos hoy entran cinco 2-0 y un 2-1; llamarlos empatados diría
lo contrario de lo que `/torneos` declara a dos clics, donde ese 2-1 lleva su propio
número. Las dos pantallas se contradecirían y la que más se ve es la portada.

### Emparejamientos de la ronda (`/torneos`)

```
GET https://atakback.revolution505.com/api/public/v1/tournaments/<slug>/bracket
```

Devuelve **todas las partidas de todas las rondas**. Durante el suizo el sitio pinta **solo la
ronda en curso**, en una sección que va **entre la tarjeta del split y la clasificación** — el
emparejamiento es más presente que la tabla. Con playoffs esa sección se oculta y en su lugar
va el cuadro completo (ver [Cierre del split](#cierre-del-split-desde-el-2026-12-06)).

**Tres trampas de estos datos, y las tres publican mentiras si se ignoran:**

1. **`status` NO significa lo que su nombre promete, y el sitio NO lo lee.** Dice `"active"`
   en partidas que solo están **emparejadas y sin jugar** (sin `gameId`, sin marcador) y
   `"complete"` en un BYE que nadie jugó. Los tres estados se derivan de campos que no
   engañan, **y el orden importa porque un BYE también trae `winner`**:
   `team2 === 'BYE'` → descansa · `winner === null` → **«Por jugar»** · si no → jugada.
   Nada de «EN VIVO» ni de punto pulsante: **la API no expone ningún campo que marque una
   partida en juego**, así que ese estado no es que no se pinte, es que no se puede.
2. **El BYE cuenta como VICTORIA y suma 3 puntos.** Verificado cruzando los dos endpoints el
   2026-09-15: los tres equipos que descansaron aparecen en `standings` con exactamente una
   victoria más de las que tienen en el bracket. Por eso la tarjeta dice **«Sin rival ·
   cuenta como victoria»** y no solo «descansa»: sin esa línea, quien compare las dos
   secciones concluye que una miente.
3. **`score1`/`score2` son `null`** en las pendientes y en los BYE. Todo el render lo
   aguanta, y el marcador se comprueba con `!== null` y no con un truthy — **un 0 es un
   marcador válido**.

**Qué ronda se muestra: `max(round)`, siempre.** En suizo los emparejamientos de la ronda
N+1 solo se publican cuando la N terminó, así que la más alta es la que se juega. Se
descartó «la de mayor número con alguna partida sin ganador» porque **retrocede**: si a una
ronda vieja le faltara cargar un resultado, presentaría una ronda ya cerrada como la actual.
Con `max` el caso «el suizo terminó» se resuelve solo.

**No se pintan `gameId`, `gameRegion` ni `scheduledAt`** (no los muestra ninguna
pantalla). El bracket completo **sí**, desde el cierre del split: ver la sección siguiente.

### Cierre del split (desde el 2026-12-06)

**El Split Otoño 2026 terminó**: `phase: "complete"`, final `r13m1` **2 DOPE 3-1 Nephyx
Esports** (Bo5). Con eso, tres bloques nuevos que salen del **mismo** `obtenerBracket()` y
degradan igual que el resto —si la API falla, desaparecen sin encabezado colgado—:

- **Campeón**: en `/` (`BloqueCampeon`, entre Transmisión y la clasificación compacta, con
  su `<Reveal>`) y en `/torneos` (`LineaCampeon`, dentro de la tarjeta del split, bajo el
  `<h2>`). Sale de la **final**, no de la clasificación.
  Desde el 2026-12-06 `BloqueCampeon` es una tarjeta de póster: **`EmblemaEquipo`** (exportado
  del mismo archivo; hexágono con borde que gira) a la izquierda, nombre gigante con barrido de
  luz (`.texto-barrido`) y el marcador de la final como tablero. Desde el 2026-12-12 el
  emblema lleva adentro el **logo del equipo** (ver [Logos y color de cada
  equipo](#logos-y-color-de-cada-equipo-desde-el-2026-12-11)); sin logo, o si la imagen falla,
  muestra un **monograma** (`iniciales()`, en `lib/equipos.ts`: «2 DOPE» → «2D», «Nephyx
  Esports» → «NE», una sola palabra → sus dos primeros caracteres). Tiene `tamano` (`grande`
  en la portada, `chico` en `/torneos`), `conTrofeo` (la medalla, solo para un campeón) y
  `quieto` (sin giro, cuando hay varios en pantalla). `LineaCampeon` lo usa en chico desde el
  2026-12-06. Desde el 2026-12-07 también el archivo de `/torneos`: el podio (campeón en chico; subcampeón con `conTrofeo={false}` y `quieto`) y el historial de temporadas (los campeones `quieto`; hoy oculto, ver «Lo no verificado no se publica»). El logo entra por
  `logoUrl` y `fondoOpaco`, y **solo los pasan `BloqueCampeon` y `LineaCampeon`**: el archivo
  de `/torneos` y la línea de tiempo de `/acerca` siguen con monograma.
  **Color de acento por equipo:** sale de `datosDeEquipo` (misma subsección). Tiñe el borde,
  un filo vertical, el halo detrás del emblema, el monograma de fondo, el glow del nombre,
  una barra bajo el nombre y el kicker de `BloqueCampeon`; en `LineaCampeon`, en reposo, solo
  borde y kicker. En reposo, el emblema, el tablero y el decorado siguen en azul.
  **Hover de `BloqueCampeon` (2026-12-16):** con el mouse encima (solo `(hover: hover) and
  (pointer: fine)`) o con el foco adentro (cualquier foco, `:focus-within`), la paleta pasa al acento —franjas, halo
  del emblema, borde y un degradado blanco → acento en el nombre, con capas que cruzan
  `opacity`— y hace un vaivén lento acento ↔ cian; el nombre destella y, con ≤ 18 caracteres,
  hace una onda por letra; el emblema crece y la medalla rebota; el monograma se corre y
  suben rombos. En táctil, solo el emblema late en `:active`. **El reposo es el de antes,
  píxel a píxel**, y con el cian de respaldo no cambia ningún color. El acento del nombre pasa
  por `acentoLegible` (`lib/equipos.ts`), que lo mezcla con blanco EN RUNTIME hasta 4,5:1
  contra `FONDO_ACENTO` velado por las franjas del acento (`fondoConVelo`): en hover pasan
  detrás del nombre y aclaran el fondo. Todo el mecanismo —estado por variables, qué cruza con qué, por qué
  la onda va en una capa aparte— está comentado en `index.css`, «HOVER DEL CAMPEÓN», y en
  `NombreCampeon` (Campeon.tsx). `EmblemaEquipo` solo ganó dos clases gancho sin estilo
  (`emblema-halo`, `emblema-medalla`): fuera de `.campeon-tarjeta` (podio, historial,
  `/acerca`) se ve igual.
  **El mismo hover en `LineaCampeon` (/torneos, 2026-12-16)**, sin una regla de CSS más: las
  dos tarjetas comparten las piezas de Campeon.tsx (`hoverDelCampeon`, `CapaAcento`,
  `franjasAcento`, `EmblemaConHover`, `NombreCampeon` con `tamano` grande/chico, y `medio` desde el 2026-12-20). El panel no
  tiene monograma ni barra (el hover no agrega piezas que el reposo no tenga). Hasta el
  2026-12-17 no tenía nada enfocable y el estado llegaba solo por `:hover` (en táctil late el
  emblema en `:active`); desde ese día lleva el botón de felicitaciones, y con Tab se enciende
  como la portada (ver la subsección siguiente).
  Su glow sigue cian para que el reposo no cambie. Contraste medido en hover: 6,0:1 con 2 DOPE
  y 5,8:1 en el peor campeón simulado (el panel es más oscuro que la tarjeta de la portada, así
  que la referencia de `acentoLegible` lo deja del lado seguro). Un cambio en el CSS del hover
  se mira en las DOS pantallas. El podio de la temporada no lo lleva: hoy no se renderiza
  (`temporadasVerificadas` vacía); el mecanismo encajaría sin CSS nuevo si se publica una.
  ⚠ Ctrl+F: el panel suma una copia oculta del nombre (como la portada): buscar «2 DOPE» en
  /torneos pasó de 15 a 16 coincidencias. Deuda conocida (junto con «el hover queda tras
  Ctrl+clic», que acá no aplica: el panel no tiene enlaces), ahora en dos lugares. Salida
  posible: que el destello y el portador de los rombos tomen el texto de `content:
  attr(data-nombre)` en un pseudo, que la búsqueda de la página no encuentra.
- **Tarjeta del split de `/torneos` rediseñada (2026-12-20)**: en `LineaCampeon` el campeón
  usa los tamaños nuevos `medio` (emblema 105 px en teléfono, 120 desde 768; nombre con tope
  32 / 40 / 46 px) y el subcampeón tiene ficha HUD propia (`FichaSubcampeon`: emblema `mini`
  de 46 px con el logo de `datosDeEquipo` o el monograma, «Subcampeón», nombre y «Final 3-1»
  de `marcadorDelCampeon`; plateado, sin dorado ni acento; si `subcampeon` viene vacío no se
  pinta y la grilla se rebalancea). `grande` y `chico` no cambiaron: la portada es la misma.
  Disposición: bajo 640 una columna (emblema → nombre → felicitar → subcampeón; ese es el
  orden del DOM y de lectura en todos los anchos); de 640 a 1023 el emblema a la izquierda;
  desde 1024 tres columnas `[auto | 1fr | 16rem]` con el felicitar a la derecha, centrado con
  el emblema. Con cerradas, desde 1024, Fechas | Equipos | Ver en ATAK.GG van en UNA fila de
  alto parejo; con abiertas, 2×2 con «Registrarme» primero. Alto de la tarjeta a 1440: 675,9
  → 510,5 px; a 375: 700,8 → 748,2.
  **El nombre nunca se parte a mitad de palabra:** `estiloNombreMedio` pone `font-size:
  min(var(--nombre-tope), Ncqi)` con N = 100 ÷ ancho en em de su palabra más ancha (tabla
  aproximada de Orbitron 900 en `anchoPalabraEm`), contra la columna del nombre, que es
  `@container`. CSS puro: sin JS que mida ni CLS. «BreakersStorm» baja a 18–23 px.
  Trampas: el escalón de 46 px va en `min-[48.0625rem]:` y no en `min-[769px]:`, que Tailwind
  ordena ANTES de `md:` y perdía; y la fila de tres solo cabe porque las fichas se aprietan en
  lg (`FICHA_FILA_DE_TRES`): con el respaldo «Hasta 32» el botón llegó a salirse 21 px de la
  grilla sin que el desborde del documento lo notara (cae en el padding). Mide los bordes de
  cada pieza contra su grilla, no solo el scroll horizontal.
- **Cuadro de playoffs** (`BracketPlayoffs`): en `/torneos`, justo antes de
  `<Emparejamientos>`, que **se oculta en su lugar** (`!hayPlayoffs &&`) cuando hay cuadro.
  Sin eso mostraba la final como «Ronda 13 · 1 jugada».
  Presentación (2026-12-07): panel de póster (`DecoradoPoster`), cada ronda con su ficha
  de HUD y la final resaltada (borde cian, halo y trofeo en vez del ✓ del ganador). **Desde el
  2026-12-16 la final es una pieza de HUD** (`MarcoFinal`, TarjetaSerie.tsx): chaflán con un
  cometa que recorre el anillo (`final-giro`), dos «L» de esquina por fuera, halo que late por
  opacidad (`final-latido`) y el campeón con filo y trofeo en el acento de su equipo más una
  franja de luz de una sola vez (`final-barrido`; el IntersectionObserver solo se arma cuando ya
  hay campeón, para que no corra sin nadie mirando cuando lo trae el sondeo). La sección es
  `<SeccionConPausa>`. Alto, árbol accesible y costo de pintado medidos iguales a antes. Entre
  columnas, en `lg`, hay una línea con un chevron: **es decorado de columna, no una flecha
  entre dos series**. El orden de las partidas no garantiza qué serie alimenta a cuál, así
  que no se dibujan conectores tarjeta a tarjeta. En teléfono las rondas van apiladas.
  En `lg` el panel se sale de la columna de 4xl (`-mx-16`/`-mx-24`) y el título no: dentro
  de 4xl, cuatro rondas dejaban las tarjetas en ~180 px y los nombres en tres renglones.
  **Con vida desde el 2026-12-20** (index.css, bloques «TANDA I2» / «EL CUADRO DE PLAYOFFS
  CON VIDA»): ganador con el marcador LLENO de cian y nombre en seminegrita, perdedor con la
  caja vacía, gris y logo al 55 % (se distinguen sin color; también en `HistorialSeries`, que
  comparte `TarjetaSerie`, pero sin animación). Cada tarjeta entra (sube 14 px, 0,55 s) al
  asomar, escalonada por ronda desde `md`; luego crece el filo del ganador y salta la palomita;
  la luz cruza el **camino del campeón** (sus series, por `mismoEquipo`, no conectores) ronda a
  ronda; la final suma cometa doble, salto del trofeo y chispas (4 rombos de 4 px). El
  disparo es un listener `scroll` PASIVO + `useLayoutEffect` que pone `data-visto`: **con
  IntersectionObserver parpadeaba** (avisa después de pintar: la tarjeta se veía, desaparecía
  y volvía a entrar). Sin `data-visto` la tarjeta queda entera (el oculto vive solo en el
  `from` de los fotogramas). `.serie-entra`, `.serie-filo` y `.serie-palomita` están
  excluidas de la pausa de `[data-fuera-de-pantalla]` (son de una vuelta; pausadas quedarían
  ocultas). Reduced motion: `animation: none` explícito en todo lo que tiene retraso (la
  manta global no anula `backwards`) y sin chispas. Alto del cuadro igual (+0,5–0,8 % solo
  por textos que pasaron de 11 a 12 px).
- **Resultados por serie** (`HistorialSeries`): entre la clasificación y el selector de
  temporada. Solo las rondas que **no** son playoffs (las otras ya están en el cuadro), una
  `<details>` plegada por ronda, la más reciente primero. Desde el 2026-12-29 cada ronda es una
  placa que cerrada ya dice quién ganó (logos) y cómo: cian «2-0», ámbar serie al límite («2-1»),
  hueco ⓘ resultado sin partidas registradas. Adentro, `TarjetaSerie` recibe `placa` con ese tono;
  sin ese prop (el cuadro de playoffs) se ve igual que antes.

**La API NO dice qué es playoff.** No hay `stage` en ninguna partida (las 104, verificado
contra `/bracket` y `/matches`, que devuelven lo mismo: `/bracket` en `data.matches`,
`/matches` en `data` a secas). `rondasDePlayoffs` lo deduce de la forma: desde la ronda más
alta hacia abajo, cada ronda con **exactamente el doble** de partidas que la siguiente
(13 → 1, 12 → 2, 11 → 4, 10 → 8; la 9 tiene 9 y corta). Además exige que la más alta tenga
**una** partida, al menos **dos** rondas y numeración **consecutiva**. Consecuencia: un
cuadro **a medio publicar** (sin final todavía) no se reconoce, y el sitio sigue mostrando
la ronda en curso. Cómo publica ATAK un cuadro en curso **no está verificado**: el split ya
había terminado.

**Cuatro estados por serie, no tres** (`estadoSerie`, en este orden): BYE → *descansa*
(«Sin rival · cuenta como victoria» en el suizo, **«Pasa directo»** en playoffs, donde los
4 mejores sembrados descansaron en los partidos 1, 3, 5 y 7 de octavos) · `winner === null`
→ *por jugar* · `gamesPlayed === 0` con ganador → **administrativo** · si no → *jugada*.
Hay **6 administrativas** (`r3m1`, `r4m6`, `r4m9`, `r8m6`, `r9m2`, `r9m6`): ganador y
marcador 2-0 sin una sola partida registrada. Probablemente W.O., **pero no está
confirmado**, así que el sitio no dice «W.O.»: pinta un ⓘ junto al marcador del ganador con
«Resultado determinado sin partidas jugadas registradas», y la misma frase como leyenda
visible en la sección (el `title` no aparece en táctil). `gamesPlayed` en `null` **no** es
evidencia y cae en *jugada*.

**⚠ La clasificación mezcla suizo y playoffs al cierre.** Las 18 filas de `standings`
coinciden con suizo + series de playoffs, **sin** el BYE de playoffs (verificado fila por
fila). Resultado: los 4 primeros empatan a 27 pts y **el campeón sale 4.º**; la portada dice
«N equipos en la punta». No se tocó —es otro cambio—, pero por eso el campeón **nunca** se
deriva de `standings`. Son 18 filas y no 19 porque **Game Over Qro fue baja voluntaria** (no
aparece desde la ronda 9): no es un bug.

**El nombre «Split Otoño 2026» va escrito** en `Campeon.tsx`, como en el `<h2>` de la
tarjeta de `/torneos` y, desde el 2026-12-10, en `Acerca.tsx` (el rótulo de las cifras, el
párrafo «Cómo se juega» y la ficha del split en la línea de tiempo, cuyo chip dice «Último
split»). También va escrito, como «Otoño 2026» o «Split Otoño 2026», en: el hero de
`Home.tsx` (el piso entre las marcas «//»), el `subtitulo="Otoño 2026"` del `<HeroPagina>`
de `Registro.tsx`, el aviso de cierre y la «Finalidad» del Aviso de Privacidad de
`Registro.tsx`, la respuesta de inscripción cerrada de las FAQ de `Contacto.tsx` y el
`<caption>` de `Clasificacion.tsx` (sin contar comentarios; fuera de `src/`, las meta
descripciones de `index.html`). Al cambiar `SLUG_TORNEO` para el split siguiente, cambia
también en todos esos lugares, **y el contador de felicitaciones pide su fila nueva y su
`CLAVE_APLAUSOS`** (subsección siguiente). Lo demás se resuelve solo: sin final con ganador no hay
campeón ni cuadro, y `/torneos` vuelve a verse como durante el suizo. **Salvo los altos
reservados:** `SE_ESPERA_CUADRO` se apaga sola al cambiar `SLUG_TORNEO`, pero el esqueleto de la
clasificación reserva SIEMPRE el alto de la tabla de Otoño 2026 (19 equipos): con otro número de
equipos hay que volver a medirlo, y al cerrar el split hay que encender la constante y medir los
otros tres. Ver «Altos reservados y `SE_ESPERA_CUADRO`», abajo.

### Altos reservados y `SE_ESPERA_CUADRO` (desde el 2026-12-22)

**El problema que resuelve.** El bracket de ATAK es otra petición y puede llegar segundos
después que la clasificación. Lo que sale de él va ARRIBA de la tabla: el cuadro de playoffs y
la línea del campeón en la tarjeta del split (`/torneos`), y el bloque del campeón (portada).
Insertado tarde, la tabla entera bajaba con el lector encima: CLS medido de 0,93 a 1,40 en
`/torneos` y hasta 1,99 en la portada, con la página recargada a la altura de la tabla.

**Cómo.** `<Reserva>` (`src/components/Reserva.tsx`) pinta desde el primer fotograma un
esqueleto del MISMO alto que el contenido final y lo reemplaza cuando llega. Los altos son
medidas, no estimaciones, y viven en `src/index.css`, bloque «ALTOS RESERVADOS» (al final del
archivo), una clase por bloque con un `@media (min-width)` por cada escalón real:

| Clase | Qué guarda | ¿Depende de `SE_ESPERA_CUADRO`? |
|---|---|---|
| `.reserva-linea` | panel del campeón en la tarjeta del split (`/torneos`, `EsqueletoLineaCampeon`) | sí |
| `.reserva-playoffs` | cuadro de playoffs más su leyenda (`/torneos`, `EsqueletoPlayoffs`) | sí |
| `.reserva-campeon` | bloque del campeón (portada, `EsqueletoCampeon`) | sí |
| `.reserva-clasif-completa` / `-compacta` | tabla de `/torneos` / bloque de la portada (`EsqueletoTabla`, Clasificacion.tsx) | **no: siempre** |

Son 43 reglas (5 + 6 + 6 + 16 + 10). La clasificación tiene más porque en el teléfono los nombres
de equipo pasan a un renglón a medida que la pantalla se ensancha. 768 tiene su propia regla en
todas: ya es `md:` pero la raíz todavía es de 14 px.

**Si la reserva sobra** (API caída, bracket colgado, sin campeón o sin cuadro):
- si está fuera de la pantalla, se suelta corrigiendo el scroll y no se mueve nada;
- si está a la vista, rige `POLITICA` en `Reserva.tsx`. **Oscar eligió 'fundir' el
  2026-12-22**: se funde en 200 ms (instantáneo con movimiento reducido) y se pliega. No queda
  hueco, pero lo de abajo sube, y eso cuenta como CLS. La alternativa, 'esperar', daba 0 CLS
  pero dejaba a la vista un esqueleto vacío de +233 a +397 px en la tarjeta de `/torneos`.

CLS final con 'fundir' (Chrome; modo a = carga arriba; modo b = recarga con la vista en la
clasificación, emulada porque la SPA no restaura el scroll; 320, 375, 768 y 1440):

| Caso | Antes | Ahora |
|---|---|---|
| `/torneos` b, el cuadro llega a 0,3, 1,5 o 3 s | 0,93–1,40 | 0 |
| `/torneos` a, el cuadro llega | 0,02–0,20 | 0 (queda el ruido del hero y las fuentes, ≤ 0,014) |
| Portada b, el cuadro llega | hasta 1,99 | 0 de las reservas; a 768 y 1440 en esa medición quedaba el salto del chat de Twitch (0,01–0,29), resuelto después con el canal fuera de línea |
| `/torneos` a, API caída o sin cuadro (la reserva se pliega a la vista) | 0–0,01 | 0,02–0,19 |
| API caída con la clasificación a la vista (b) | 0, porque la tabla no aparecía | 0,65–0,93 en `/torneos`, 0,20–0,95 en la portada |

**`SE_ESPERA_CUADRO`** (`src/lib/atak.ts`) es `SLUG_TORNEO === SPLIT_CON_CUADRO`. Dice si hay
que guardar el lugar del cuadro y del campeón antes de que responda nada. No puede salir de los
datos: el `phase: "complete"` de `/torneo` llega por la misma red que el bracket y no hay caché.

**⚠ CHECKLIST DE CIERRE DE SPLIT (y de apertura del siguiente):**
1. **Al ABRIR un split** (cambias `SLUG_TORNEO`): no toques `SPLIT_CON_CUADRO`. Con el slug viejo,
   `SE_ESPERA_CUADRO` queda en `false` y no se reserva nada para el cuadro ni para el campeón,
   que durante el suizo no existen. **Sí vuelve a medir `.reserva-clasif-*`** en cuanto se sepa
   cuántos equipos juegan, y cada vez que eso cambie (altas, bajas, un nombre mucho más largo).
   La clasificación reserva siempre. Y en `src/lib/horarioTransmisiones.ts`,
   `SPLIT_TERMINADO = null` y los días y horas nuevos.
2. **Al CERRAR el split** (final con ganador publicada en ATAK): pon en `SPLIT_CON_CUADRO` el slug
   del split y vuelve a medir `.reserva-linea`, `.reserva-playoffs` y `.reserva-campeon` con los
   datos finales (otro campeón, otro marcador u otras rondas cambian los altos). Pon el nombre
   del split en `SPLIT_TERMINADO`. Build y deploy.
3. **Si se olvida o se adelanta:**
   - **`true` sin cuadro** (el slug puesto antes de jugar la final, o ATAK sin bracket): cada
     visita pinta los esqueletos y, al responder el bracket sin cuadro ni campeón, la reserva
     se funde y se pliega. CLS de 0,02 a 0,19 cargando arriba en `/torneos`, y la tarjeta
     «parpadea» un esqueleto. En la portada solo se nota si se recarga a media página.
   - **`false` con cuadro** (no se puso el slug al cerrar): vuelve el salto de antes. La tabla
     baja cuando llega el bracket (CLS de hasta 1,40 en `/torneos` y 1,99 en la portada).
   - **Altos viejos con datos nuevos:** un salto del tamaño del error. Si la reserva es corta,
     lo de abajo baja al llegar el contenido; si es larga, la diferencia queda como hueco hasta
     que se pliega.
4. **Cómo volver a medir.** El script de la tanda no está en el repo: depende de un arnés de
   Playwright con las respuestas de ATAK simuladas, fuera de él. El procedimiento:
   - `npm run build` y `npx vite preview`, con la API real (la lectura es pública) o simulada;
     con Google Fonts cargadas, porque sin ellas cambian los anchos de texto.
   - Abrir la página a 1440, esperar `document.fonts.ready` y los datos, y luego redimensionar
     el viewport de 320 a 1440 de 1 en 1 (sin recargar), midiendo en cada ancho, con
     `getBoundingClientRect().height`:
     - **línea:** el alto de `.campeon-tarjeta` dentro de la tarjeta «LQC Split…», sin su margen;
     - **playoffs:** desde el borde de arriba del elemento que sigue al encabezado de
       «Playoffs» hasta el final de su contenedor (panel más leyenda);
     - **campeón:** el alto del elemento que sigue al `<h2>` «Campeón del Split…»;
     - **clasificación:** desde el borde de abajo del `<h2>` «Clasificación» menos su
       `margin-bottom` hasta el final de su contenedor.
   - Agrupar en tramos donde el valor cambie más de 0,5 px. Cada tramo es una regla
     `@media (min-width: …)`, y 768 lleva la suya (`(min-width: 768px) and (max-width: 768px)`).
   - Comprobar: con el bracket demorado (bloqueándolo o retrasándolo en DevTools), el alto del
     esqueleto tiene que coincidir con el final a 320, 375, 768, 1024 y 1440. La tanda midió
     una diferencia máxima de 0,02 px de 320 a 1440.

**Deudas:**
- Las alturas están en px y medidas en Chrome: falta comprobar en un iPhone real que coinciden
  (otra rasterización de fuentes da un salto pequeño). Lo mismo para el `scrollBy` de `liberar`,
  porque iOS Safari no tiene anclaje de scroll.

**Badge de «Transmisión en Vivo» en pantallas angostas (resuelto el 2026-12-22):** hasta 357 px la
etiqueta («OFFLINE» o «EN VIVO») no entra junto al título y baja de renglón. En 'cargando' el badge
es solo un punto y sí entraba, así que al resolver el encabezado pasaba de 44 a 84 px (hasta 0,30
de CLS a 320 en offline). Ahora, con `max-[358px]:*` en `Home.tsx`, el badge nace en su
renglón y con su alto final: 0 de CLS en offline a 320 y 350. Desde 358 no cambia nada. El corte está medido en Chrome y
sin holgura: si cambia el título, el texto del badge, su padding o la tipografía, hay que volver a
medirlo. En vivo queda el desplazamiento del chat (ver «Alineación con el visor»). El comentario
de la cola en `Reserva.tsx` todavía menciona este salto: quedó desactualizado, la cola sigue
haciendo falta.

### Felicitaciones al campeón (desde el 2026-12-17)

Un botón **«Felicitar a {equipo}»** con un contador global, en las dos caras del campeón:
`BloqueCampeon` (portada, encima de «Ver el cuadro de playoffs») y `LineaCampeon` (`/torneos`,
bajo el subcampeón). Es **un solo componente**, `BotonFelicitar` (`src/components/`), y
aparece con la misma condición que ellos: solo con campeón confirmado.

**Composición de la portada (2026-12-17, segunda pasada):** desde `lg`, TRES ZONAS —emblema |
nombre y marcador | acciones—, con el botón de felicitar arriba y «Ver el cuadro de playoffs»
(botón HUD secundario, `.boton-hud`, 44 px) abajo, del mismo ancho. A `md` las acciones bajan
bajo el marcador y el emblema ocupa dos filas; en teléfono, todo apilado y centrado. Una sola
grilla, sin nodos duplicados (`md:row-span-2` en el emblema; `md:col-start-2 lg:col-start-3
lg:row-start-1` en las acciones). Se eligió con capturas contra (a) botón ancho con el enlace
al lado —seguía cargado a la izquierda— y (b) panel vertical a la derecha —el bloque de color
más grande de la portada, por encima de Twitch, y partía el marcador a 1024—. Alto del bloque:
463,8 → 277 px a 1024 y 1440; 408,8 → 425,1 a 768; 511,4 → 527,7 a 375; 520,1 → 538,2 a 320.
En `/torneos` solo se acotó el botón a `sm:max-w-80`: 247 → 268,2 px a 1440, 307,1 → 325,2 a 320.

**El botón es PRIMARIO:** relleno con degradado del color del campeón, chaflán HUD, hexágono
blanco, barrido de luz y giro del ícono en hover (solo mouse) y en foco de teclado. El relleno
sale de `rellenoDeAcento` (`lib/equipos.ts`): BAJA la luminosidad HSL del acento, conservando
matiz y saturación, hasta que el blanco dé el mínimo pedido: 5,5:1 en la punta clara del
degradado y 9:1 en la oscura (`CONTRASTE_RELLENO_CLARO/OSCURO`, BotonFelicitar.tsx). Hace falta porque todos los acentos de la
tabla son claros a propósito (se leen sobre la tarjeta oscura) y sobre ellos el blanco no pasa
de 2,4:1. Es general, no por equipo: 2 DOPE sale magenta; los cian, petróleo; los azules
curados, el azul de Twitch; los poco saturados (Axolotl), acero. Contraste: ≥ 5,5:1 por
construcción (peor de la tabla: Requiem, 5,50); el mínimo medido en píxeles con 10 equipos fue
5,75:1. Jerarquía: sin sombra de marca ni halo y nada se anima solo; mide como el de Twitch.
**Con `INSCRIPCIONES_ABIERTAS` en `true` pasa a SECUNDARIO**, como Twitch en ese estado: velo
oscuro del equipo fundido a negro, cifra e ícono en `acentoLegible`, leyenda gris (contraste
mínimo medido 7,38:1). Se verificó con una build temporal con el flag en `true`.

**Estados de la cifra (mismo alto en todos; medido):**

| Estado | Cifra | Leyenda | Nombre accesible |
|---|---|---|---|
| Total global en 0 | «SÉ EL PRIMERO» | «EN FELICITARLOS» | «Felicitar a {equipo}, sé el primero en felicitarlos» |
| Cargando sin clics | «—» | «felicitaciones» | «Felicitar a {equipo}» |
| Local sin clics | «—» | «tus felicitaciones» | «…, tus felicitaciones: 0» |
| Con número | el número | «felicitación(es)» / «tus felicitaciones» | «…, N felicitaciones» |

En modo local no se invita a «ser el primero»: no se sabe si alguien más felicitó.

**La base (creada a mano en producción; no hay migración en el repo, no la toques desde acá):**
- `public.aplausos_campeon (clave text pk, total bigint, actualizado_en)`, lectura pública por
  RLS. Una fila por split.
- `public.sumar_aplausos(p_clave text, p_n integer) returns bigint`: suma hasta 100 por
  llamada, con un **tope global de 20 000 por minuto** entre todos los visitantes. Pasado el
  tope **no suma, pero devuelve el total actual sin error**. Con una clave sin fila devuelve
  `NULL`. **No crea filas.**
- **No se manda nada del visitante**: ni id, ni IP, ni nada que permita contar quién apretó.
  Un clic no es un dato personal.

**⚠ AL CAMBIAR DE SPLIT, DOS PASOS:**
1. **Insertar la fila nueva en la base** (desde el editor SQL de Supabase, con permisos de
   administración; la RPC no la crea), por ejemplo
   `insert into public.aplausos_campeon (clave, total) values ('<clave-nueva>', 0);`
   (si `actualizado_en` no tuviera valor por defecto, se agrega a mano).
2. **Cambiar `CLAVE_APLAUSOS`** en `src/lib/atak.ts`, junto a `SLUG_TORNEO`. Build y deploy.
Sin el paso 1, el botón no se rompe: cae al contador local («tus felicitaciones: N») y los
envíos se reintentan en vano cada 30 s.

**Las tres piezas:**

| Archivo | Rol |
|---|---|
| `src/lib/aplausos.ts` | Transporte: `obtenerTotalAplausos(clave, señal)` y `sumarAplausos(clave, n)`. **Desde el 2026-12-18, dos `fetch` directos al REST** (PostgREST), **sin el cliente de Supabase**, con la misma URL y la misma llave pública del build (`VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`): `GET /rest/v1/aplausos_campeon?select=total&clave=eq.{clave}` con `Accept: application/json`, válida solo si trae exactamente una fila `[{total}]` (sin fila → `200 []` → `null`, sin 406 en la consola; objeto suelto o más de una fila → `null`; hasta el 2026-12-18 pedía `object+json` y la clave sin fila dejaba un 406 en la consola cada minuto) y `POST /rest/v1/rpc/sumar_aplausos` con `{p_clave, p_n}`; cabeceras `apikey` y `Authorization: Bearer` con la llave anon, siempre la anon (nunca la sesión de `/admin`). **Nunca lanzan**; todo fallo (sin credenciales o URL inválida, respuesta no 2xx, red, 8 s de tiempo agotado, clave sin fila, cuerpo raro) es `null`. `fetch` no reintenta solo. Valida a mano el `bigint` (número o cadena de dígitos, recortado a `Number.MAX_SAFE_INTEGER`). |
| `src/hooks/useAplausos.ts` | El motor. Los clics van a un ref y se pinta **a lo sumo una vez por frame** (`requestAnimationFrame`); tope de **15 clics/s** por visitante (ventana corrida) y **500 pendientes**; envío por **lotes de ≤ 100 cada 2 s**, uno en vuelo a la vez (si quedan más de 100, el siguiente sale al volver el anterior); ante un fallo, lo enviado vuelve a pendientes y se reintenta a los **5, 10 y luego cada 30 s**, sin cartel y **solo con la pestaña visible**; al ocultarse la pestaña y al desmontar, un último intento (si al desmontar había un lote en vuelo y sale bien, lo que quedaba sale encadenado). Es entrega **«al menos una vez»**: un envío cortado a los 8 s que el servidor sí había sumado se reintenta y suma de nuevo; aceptado. Lectura al montar y cada **60 s con la pestaña visible** (`useSondeoVisible`). **El número nunca baja**: cada clic suma 1 en el acto y cada total del servidor lo empuja a `max(mostrado, base + pendientes + en vuelo)` —una LECTURA hecha con un lote en vuelo no cuenta ese lote, porque puede venir ya incluido—; si el servidor topó, el número se queda arriba hasta que el total real lo alcance. Modos: `cargando` → `global`, o `local` si la lectura falla o la clave no tiene fila (vuelve a `global` solo, con la primera lectura o respuesta buena). |
| `src/components/BotonFelicitar.tsx` | La cara: `memo` aislado (los clics no re-renderizan la tarjeta), caja HUD (`.hud-chaflan` + `.boton-hud`) con relleno de `rellenoDeAcento` y texto blanco (ver arriba). Las reglas propias viven en `index.css`, «BOTÓN DE FELICITACIONES AL CAMPEÓN». |

**Sin el chunk de Supabase.** El cliente de Supabase es un chunk propio (55,86 kB gzip) que la
portada y `/torneos` no cargan. Hasta el 2026-12-18 `aplausos.ts` lo importaba y, como siempre
hay campeón, lo bajaba cada visitante solo para leer un número; desde entonces habla con el
REST directo y **ninguna de las dos páginas lo descarga** (verificado con la lista de requests
de Playwright). **No importes `./supabase` desde `lib/aplausos.ts`**: el chunk vuelve a las dos
páginas. `useAplausos` sigue pidiendo `lib/aplausos.ts` con `import()` al montarse (0,98 kB
gzip), así que sin campeón no baja nada.
Peso medido el 2026-12-17 (gzip): el chunk compartido de las dos páginas (`useBracketAtak`,
donde vive Campeon.tsx) pasó de 7,26 a 9,51 kB (con los arreglos de la revisión) y a 10,16 kB con el
rediseño del mismo día, y a 10,09 kB al sacar el cliente de Supabase (2026-12-18); el CSS de
25,39 a 25,91 kB y luego a 26,30; `aplausos` es un chunk diferido de 0,98 kB, sin nada más.

**Detalles que no se ven en el código a primera vista:**
- El `<button>` desarma la base de index.css (degradado, radio, borde, salto de 2 px con
  sombra en hover, `outline`) con utilidades y `.boton-aplausos:hover`; el **padding va en
  `style`** porque hasta 768 px una regla de index.css fuera de toda capa lo pisa. La sombra
  la anula `shadow-none` y **no** un `box-shadow: none` en la regla de hover: ese, en la misma
  capa y después, borraba el anillo de foco de teclado con el mouse encima.
- `will-change: transform` en el botón: sin capa propia, el `scale` de `:active` se pintaba
  dentro de la tarjeta y spameando con mouse la tarjeta entera se repintaba por clic.
- Un clic o un toque dejan el foco en el botón, y `:focus-within` encendía el hover de la
  tarjeta (rombos y vaivén en bucle). Una regla con `:where(:has(…))` lo apaga cuando el foco
  es del botón y no es de teclado; con Tab, la tarjeta se enciende como siempre. Lo mismo para
  el latido del emblema en `:active` en táctil.
- Partículas: **un juego fijo de 8**, reutilizadas en rueda, que alternan dos `@keyframes`
  idénticos de nombre distinto (`aplauso-sube-a` / `-b`) para reiniciarse sin crear nodos ni
  forzar un reflow. A lo sumo un disparo cada 80 ms; el conteo cuenta todos los clics.
- La cifra va en una caja de alto fijo (`.aplauso-cifra`, `1em`), así que crecer no mueve
  nada (0 CLS). Su tamaño SE AJUSTA AL ANCHO: el botón es contenedor (`@container`) y la cifra
  toma `min(tope, (100cqi − hexágono) / ancho del texto en em)`, con anchos de Orbitron medidos;
  solo se achica si no entra al tope (36 px desde 768; con la raíz de 14 px, 28 px por debajo
  de 640 y 31,5 entre 640 y 767). Con «999,999,999» sobran 2–4 px a cualquier ancho. La
  leyenda va en un solo renglón con el mismo cálculo, con tope de 12 px (subió de 11 el
  2026-12-20; «felicitaciones» llega a 12 de 320 a 1440, «tus felicitaciones» baja a ~10 en
  las columnas angostas). Blanco sobre el relleno: 4,51:1 en el punto más claro del barrido a
  320, sin margen: una letra mayor o un barrido más claro lo bajan de 4,5.
  ⚠ `container-type` le da al botón ancho intrínseco 0: necesita un ancho definido por el
  padre. En `/torneos` la columna de texto se estira (`w-full … sm:w-auto`) y el botón va a
  `w-full max-w-80`; antes medía lo que la línea del subcampeón (con «XO», 160 px y la
  invitación a 8 px). Sin soporte de `cqi` hay un respaldo `@supports not (width: 1cqi)` con
  tamaños fijos (en la práctica, Tailwind 4 ya exige navegadores que lo tienen).
  Desde mil millones, notación compacta (`es-MX`: «1234.6 M», «9007.2 B»); el nombre accesible
  lleva el número completo. **Formato `es-MX`: el separador de miles es la coma.**
  **Orbitron no tiene cifras tabulares**: `tabular-nums` no hace nada («111,111» mide 62 px y
  «888,888», 126). No mueve el layout (el número va solo y alineado a la izquierda), pero su
  ancho cambia con las cifras. Se dejó así por coherencia con el tablero de la final; si
  molesta, `font-mono` (JetBrains Mono) sí las tiene.
- Accesibilidad: el nombre accesible va en `aria-label`, armado con el mismo texto del título
  visible y el total («Felicitar a 2 DOPE, 12,345 felicitaciones»). Con un `sr-only`, aun dentro
  del span del título, Chrome metía un espacio antes de la coma (lo trata como bloque). El
  contador **no** es región viva.

**Verificado el 2026-12-17** con Playwright, interceptando Supabase (ninguna escritura en
producción): 25 clics/s durante 10 s → 150 aceptados, 5 llamadas separadas ≥ 2,16 s con
n ≤ 33, el número nunca bajó; 500, red caída y `NULL` → reintentos a +5, +10 y +30 s;
servidor que devuelve menos → el número no baja y los clics siguientes suman; valor enorme →
«9007.2 B» sin NaN; clave sin fila → contador local sin cartel; pestaña oculta → envío en el
acto; Enter y Espacio mantenidas → sin doble conteo; táctil → sin zoom. Tras la revisión:
lectura cruzada con un lote en vuelo → sin doble conteo; anillo de foco presente en hover;
cambio de ruta con un lote en vuelo → no se pierde nada; oculta → sin reintentos. Spameando 5 s: 0
tareas largas, 0 CLS, nodos DOM constantes y solo el botón se repinta. Tras el rediseño
(misma fecha) se repitió el spam con el mismo resultado: 150 aceptados en 5 lotes ≥ 2,12 s, el
número nunca bajó, 0 CLS, nodos constantes; Tab llega al botón y al enlace con anillo visible;
el paso de 0 a 1 no cambia el alto del botón.

### Logos y color de cada equipo (desde el 2026-12-11)

**De dónde salen.** Los logos del Split Otoño 2026 están **autoalojados** en
`public/equipos/<slug>.webp`: WebP de 128 px, salvo `2-dope.webp`, que va a **256 px** porque
es el campeón y el emblema de la portada lo pinta a ~100 px CSS (a 128 se veía blando en
pantallas 2x). Se convirtieron de una exportación manual de ATAK del 2026-12-09 (PNG de
256 px más un `colorFromLogo` por equipo). **No se hotlinkea `atakgg.revolution505.com`**:
el split está cerrado y ese dominio puede cambiar, así que los archivos viven en el repo.
La API pública **sí** trae hoy `teams[].logoUrl` (verificado el 2026-12-12: URL a un PNG en
atakgg, `null` para los que no tienen), pero el tipo `TorneoAtak` no lo recoge y el sitio no
lo usa. **Desde el split siguiente** el plan es leer `teams[].logoUrl` de la API, con caché,
y dejar de autoalojar. Colores, la API no trae.

**Faltan tres:** BreakersStorm, CT&S y Los Forjadores no tienen logo en ATAK. Oscar los va a
conseguir; mientras tanto se ven con monograma. Para sumar uno: el WebP en
`public/equipos/<slug>.webp` y `logo: true` en su entrada de `equipos.ts`.

**`src/lib/equipos.ts` — `datosDeEquipo(nombre)` → `{ logo?, acento, fondoOpaco? }`.**
- Recibe el nombre **tal como lo escribe ATAK**. La clave de la tabla es el **slug**
  (`slugEquipo`): NFD sin acentos, minúsculas, y cualquier tramo que no sea letra o dígito
  —espacios, `&`, puntos— pasa a un guion. «CT&S» → `ct-s`. Es el mismo nombre del archivo
  del logo. Los 19 nombres reales del split empatan (verificado contra la API el
  2026-12-11). Un nombre desconocido devuelve solo `acento: '#00d4ff'`: sin logo, en cian.
- `fondoOpaco`: el logo trae fondo propio en vez de transparencia (Mythical Dragons con
  cuadro blanco, False Promise con cuadro negro, Tlacuaches con ilustración a sangre).
- **El acento se pinta como TEXTO** (el kicker del campeón), así que tiene que dar ≥ 4,5:1
  contra `FONDO_ACENTO = #01416c`. Ese es el píxel más claro detrás del kicker de la portada,
  medido en Chrome a 375, 768 y 1440 px con los halos del lienzo forzados a su pico. Si cambia
  el fondo de la tarjeta del campeón o del lienzo, hay que volver a medirlo. Dos clases:
  - **derivado** (`colorLogo`): el `colorFromLogo` de ATAK con la luminosidad HSL subida lo
    justo, mismo matiz, hasta pasar 4,5:1. Lo calcula el código, no hay una tabla de
    resultados que se desactualice. Por eso los seis rojos (DinoRatas, Mythical, Nephyx,
    Requiem, REV505, The Town Boys) salen en salmones parecidos: hoy solo se pinta el acento
    del campeón, así que nunca están juntos. **`colorFromLogo` no es un color oficial**: lo
    calculó Kister del logo como punto de partida;
  - **curado** (`curado`): un token de la paleta que pasa 4,5:1 (`lqc-accent`, `lqc-metal`,
    `lqc-50`, `lqc-100`, `lqc-200`; `lqc-300` da 4,2:1 y no entra). Va así cuando el color del
    logo es **morado** (matiz HSL de 255° a 300°: False Promise y Heralds), cuando el logo es
    blanco y no tiene color (Galaxy Gaming, Los Rokosos, RAKU) o cuando no hay logo. El porqué
    de cada uno está comentado en la tabla. Un `colorLogo` morado que se cuele no se aclara:
    cae en el cian por defecto.
- **Para sumar un equipo:** su slug, `logo: true` si hay archivo, `fondoOpaco: true` si
  corresponde, y `colorLogo` o `curado`. Al cambiar de split hay que sumar los nuevos o se
  verán en cian y con monograma.

**`src/components/LogoEquipo.tsx` — `<LogoEquipo nombre size soloLogo? />`.** Una **placa**
cuadrada de esquinas redondeadas, igual para todos (`size` en px). Con un logo transparente,
`object-contain` con relleno sobre azul profundo y una luz suave al centro; con uno de fondo
opaco, `object-cover` a sangre. El anillo fino va en una capa encima de la imagen. Sin logo,
o si la imagen falla, muestra el monograma: el fallo se recuerda por URL, así que no hay bucle.
Mientras carga no muestra el monograma debajo, para que no parpadee. `<img>` con `width` y
`height` explícitos, `loading="lazy"` y `decoding="async"`. Es decorativo por defecto
(`alt=""`) porque el nombre va escrito al lado; con `soloLogo` se anuncia con el nombre.

**Dónde se ve:**
- **Campeón** (`Campeon.tsx`): dentro del hexágono de `EmblemaEquipo`, al 60 %. El logo opaco
  va como placa redondeada y no a sangre, porque el hexágono le cortaba las letras de los
  costados.
- **Clasificación** (`Clasificacion.tsx`, tabla y resumen de la portada): `LogoEquipo` de
  28 px. En la tabla va al lado del bloque nombre + barra, no del renglón del nombre.
- **Playoffs e historial** (`TarjetaSerie.tsx`): 20 px junto a cada nombre y junto al equipo
  que descansa. El BYE nunca llega a una fila de equipo, así que no lleva logo.
- **Siguen con monograma** el archivo de `/torneos` y la línea de tiempo de `/acerca`.

**No crecen las filas, salvo que el nombre se parta.** Los logos llevan margen vertical
negativo (`-my-1` y `-my-0.5`) para no estirar filas que miden un renglón más su padding.
Lo que sí puede pasar es que un nombre largo pierda el ancho del logo y se parta en dos
renglones. Se aceptó el 2026-12-12: a 375 px False Promise Gaming en la tabla (+17,5 px esa
fila), y a 1440 px dos tarjetas del cuadro de 4 columnas (+16 px cada una; el panel no cambia
de alto).

### Lo que NO se pinta, y por qué

- **`startDate`** dice `2026-09-01` y el reglamento oficial dice **25 de agosto**. Hay un
  dato mal y no se resuelve desde el sitio. La fecha del bloque destacado de `/torneos`
  sigue escrita a mano a propósito.
- **`rulesUrl`** es una ruta **relativa** (`/docs/reglamento-lqc.pdf`) que un `<a>`
  resolvería contra **nuestro** dominio y daría 404. El PDF ya tiene una sola fuente:
  `src/lib/reglamento.ts`.
- **`phase`**, **`format`** y **`teamsMax`** no los muestra ninguna pantalla, así que no
  están en el tipo.

**`teamsRegistered` es el único campo suelto que sí se usa**: es el «19 equipos
participantes» del bloque destacado de `/torneos`, que hasta el 2026-09-15 era un «Hasta
32 equipos» escrito a mano. Desde el 2026-12-10 también lo lee `/acerca`, con el mismo
criterio, en su fila de cifras vivas (equipos, series disputadas y partidas jugadas, estas
dos con `resumenDeSerie`, que solo suma `gamesPlayed` mayores que 0). Allá **no** hay
respaldo: si la API falla, o el número es 0, la cifra no se pinta. Las vivas van en su
propio grupo, bajo el rótulo «Split Otoño 2026 · datos de ATAK»; las manuales de `stats`
(hoy ocultas) van en otro grupo, arriba y sin rótulo. Cada grupo se centra solo con 1, 2 o
3 tarjetas del mismo ancho, no se pinta si queda vacío, y si no queda ninguno tampoco la
sección.

**Dice «participantes» y no «19 de 32», a propósito.** Una fracción comunica lugares
libres —«quedan 13»— y ese renglón está a cuatro líneas del badge «Inscripciones
cerradas»: desde el 2026-08-25 no hay cupo que ofrecer. Por eso `teamsMax` tampoco está en
el tipo: al salir de esa línea se quedó **sin un solo consumidor en el repo**, y un campo
que nadie lee es código muerto. El «Hasta 32 equipos» sobrevive únicamente como
**respaldo** si la petición falla, y ahí es un dato del **reglamento** («máximo de 32
equipos»), no un campo de ATAK.

## Carta de jugador (`/carta`)

**Hecho el 2026-08-14.** Generador de "carta de jugador": el usuario elige un campeón y la
página compone una tarjeta con el arte y la descarga como PNG. El catálogo y el arte de
campeones salen de **Riot Data Dragon** vía `src/lib/datadragon.ts` (~173 campeones); el
render final se arma en un **`<canvas>`** y se baja con `toBlob()`. Incluye el **aviso
legal de Riot** obligatorio (contenido no endosado por Riot). Se llega desde el **Home**
(CTA) y desde el **footer**. Desde el 2026-12-06 el CTA de la portada es una tarjeta de
póster con un **mazo de cartas de muestra hecho en CSS** (sin arte de Riot: el aviso legal vive
en `/carta`), los tres pasos en sustantivos y un botón cuya **jerarquía depende de
`INSCRIPCIONES_ABIERTAS`**: secundario con la convocatoria abierta (la primaria es
«Registrarme»), primario del canon con la convocatoria cerrada, cuando es la única acción de la
portada. Desde el 2026-12-17 el texto es **gancho + apoyo** (texto elegido entre dos variantes del
agente `contenido`): «Que todos sepan quién es tu main.» en Orbitron blanco con «tu main» en
el acento, y debajo «El arte de tu favorito, tu nombre en grande y el logo del LQC, listos para
presumir en tus redes.». El texto es el «por qué»; los pasos, el «cómo», y **no se repiten
palabras** (la primera versión, «Tu nick y el arte de tu campeón…», calcaba los pasos 01 y 02). Sin
chip: «en segundos» no se puede sostener. **Desde el 2026-12-18, más punch:** el kicker «Carta de
jugador» es un chip HUD de 13 px (`.hud-chaflan-chico`, con rombo); la línea de apoyo va en una
caja HUD (`.hud-chaflan-medio`, tinte cian, barra de acento) en Inter semibold blanca 16/17 px
—en Orbitron se iba a tres renglones— con «tu nombre en grande» y «presumir» en cian; y los
pasos son una secuencia en `<ol role="list">`: número en hexágono, ícono, título y una frase de
qué se hace («Escríbelo; si quieres, suma equipo o frase.» / «Búscalo por nombre y elígelo de
la lista.» / «Elige vertical u horizontal y descárgala.»), **en el orden del formulario de
`/carta`: nick, campeón, PNG**. Alto de la tarjeta: 418 → 473 a 1440 (tope del dueño +15 %,
~481); a 768 sube 366 → 494 porque los pasos van en lista vertical. ⚠ Lo que hace la herramienta, para no prometer de
más en ningún texto: elige campeón y nick (opcional), un campo opcional «Equipo o frase»,
formato vertical u horizontal, **solo descarga un PNG** (no comparte directo) y no pide cuenta.
Trampas de canvas: ver
[Animación y movimiento](#animación-y-movimiento).

## Scroll y animaciones

**Hecho el 2026-08-14/15.** Tres piezas de comportamiento visual, todas frontend:

- **`ScrollToTop.tsx` (global).** Montado una vez en el árbol de rutas; en cada cambio de
  ruta devuelve el scroll al tope, con **guard de hash** para no romper los anclajes
  `#seccion`. Reemplaza a los viejos `onClick={irAlTope}` regados por las páginas; **quedan
  4 onClick deliberados en el Footer** que no hay que borrar.
- **`Reveal.tsx`.** Animación de entrada al hacer scroll, con `IntersectionObserver`. **Hoy
  solo está en el Home**; extenderlo al resto de páginas es un pendiente menor abierto.
- **Glow del hero.** Glow animado sutil en los logos del hero: `<LogoBrillo>` +
  `.brillo-hero` (glow de reposo estático en la `<img>` y una capa `::before` que solo anima
  `opacity`). Efecto de 3 capas pensado para reusarse; **no colgarlo de `.pill-marca`** — ver
  la trampa correspondiente y «Animación y movimiento».

**El pase visual de la portada (2026-12-06)** sumó siete animaciones decorativas (seis keyframes: `credito-giro` reusa los de
`emblema-giro`) en
`index.css`, todas en CSS y todas **seguras bajo `prefers-reduced-motion`** por construcción
—terminan donde empiezan o arrancan y terminan fuera de su caja—, así que la manta de 0.01ms
las deja en reposo sin regla propia: `texto-barrido` (franja de luz sobre un texto: nombre del
campeón y crédito del pie), `emblema-giro` (borde del emblema del campeón), `carta-flota` y
`carta-brillo` (mazo de la sección de la carta), `patro-brillo` (ola sobre el muro de
patrocinadores, con `animation-delay` por celda) y, en el pie, `credito-giro` (borde de energía
del crédito de Revolution505) y `pie-chispa` (filo superior). Si agregás una que no cumpla eso,
necesita su `animation: none` en el bloque de movimiento reducido, como la copa.
El 2026-12-16 el hover del campeón sumó las `campeon-*` (vaivén, onda, destello, rebote,
rombos y el cambio de capa del nombre). Solo corren en hover o con foco, el vaivén se PAUSA al
salir (no se quita: así la capa funde de vuelta sin salto), y las dos transiciones de
`transform` (emblema y monograma) se apagan en el bloque de movimiento reducido.
El mismo día la tira de datos sumó `tira-hud-senal`, `tira-hud-dos-puntos` y `tira-hud-barrido`:
el reposo va declarado en la regla y la tira las pausa fuera de pantalla con su propio
`data-fuera-de-pantalla` (ver «La tira de datos (`TiraHud`)»).
El 2026-12-07 «Transmisión en Vivo» sumó cuatro más, con el mismo criterio: `transmision-chispa`
(filo del reproductor, fotogramas de `pie-chispa`), `transmision-escaneo` (banda que baja por la
pantalla en «Fuera de línea» y en el esqueleto), `transmision-radar` (barrido alrededor del ícono,
fotogramas de `emblema-giro`) y `transmision-onda` (anillo que se expande y se apaga). Más un
marco de visor con cuatro «L» **fuera** de la tarjeta —adentro pisarían el badge «EN VIVO» del
reproductor—.
El 2026-12-15 el visor se mudó a `src/components/transmision/VisorTransmision.tsx` (Home solo le
pasa `streamStatus`; la lógica del estado sigue en Home) y sumó: `transmision-vivo-anillo`
(anillo que late desde el badge rojo), `transmision-vivo-halo` (sombra ESTÁTICA roja ≤ 30 % y
azul, que solo anima opacidad), `transmision-vivo-respira` (latido de las «L» en vivo) y
`transmision-cursor` (cursor del HUD de «Fuera de línea»). Las ramas «en vivo» y «fuera de
línea» entran con `animate-fade-in` (la de «cargando» no), así que pasar de offline a online
funde en vez de cortar. Y la sección entera es `<SeccionConPausa>`: con `data-fuera-de-pantalla`
puesto, una regla sin capa de index.css pausa toda animación de adentro menos ese fundido, que
es de una vuelta y congelado dejaría invisible una rama montada fuera de pantalla. **Animación infinita nueva en una sección: o va dentro de una
`<SeccionConPausa>`, o explica por qué no.**
**La final del cuadro de playoffs (2026-12-16)** es la segunda `<SeccionConPausa>` y suma tres
clases que reusan fotogramas ajenos: `final-giro` (los de `emblema-giro`), `final-latido` (los
de `tira-hud-senal`) y `final-barrido` (los de `carta-brillo`, una vuelta). Tocar esos
keyframes cambia también la final. Con movimiento reducido el cometa se apaga por regla propia
(`opacity: 0`; sin ella quedaría quieto como una mancha), el halo queda en 1 y la franja fuera
de la fila. El costo se midió con trazas intercaladas contra la base: mismas cuentas de Paint,
0 long tasks y 0 CLS, también con la sección fuera de pantalla; sin `will-change`.
**El horario de transmisiones vive en `src/lib/horarioTransmisiones.ts`** (`HORARIO_TRANSMISIONES`,
`dia` con la convención de `getDay()`, horas de Querétaro). Lo leen el panel
(`HorarioTransmisiones.tsx`) y la «Próxima transmisión» del visor; la hora sale de `useHoraLocal`
(Intl, America/Mexico_City, quieto con la pestaña oculta). **Si el horario deja de estar
vigente hay dos salidas, y ninguna promete una próxima fecha:**
- **Terminó el split:** `SPLIT_TERMINADO = 'Split …'` (hoy, desde el 2026-12-27) y el arreglo se
  queda. El panel muestra el chip «… terminado», los días como referencia («desde 8:30 p.m.», sin
  «HOY» ni cuenta regresiva) y «Hora variable»; el visor, «Nos vemos en el próximo split».
- **Pausa o días sin definir:** se vacía el arreglo y el panel queda neutro.

**Al arrancar un split: `SPLIT_TERMINADO = null` y revisar días y horas.**

El botón al canal (`BotonTwitch.tsx`, diseño HUD propio, fuera del canon de `clasesCta.ts`) es
primario con la convocatoria cerrada y secundario con ella abierta; con la cerrada, la portada tiene dos primarios (este y «Crear mi carta»).
**Alineación con el visor (2026-12-18).** Desde `xl` (1280) visor, chat y barra lateral son
hijos DIRECTOS de la grilla y van ubicados a mano: visor fila 1 (columnas 1-2), chat fila 2,
barra fila 1 columna 3. La fila la fija el visor y no visor + chat, la barra es `flex-col`, el
panel de horario crece (`grow`) y el botón queda anclado abajo con su alto natural: su borde
inferior coincide con el de la tarjeta del visor (0 px medido en offline, cargando, en vivo y
con el horario vacío, que centra su texto). **Margen: 15 px.** La barra natural mide 480 contra
495 del visor; un renglón o padding nuevo en el panel o el botón, o una TERCERA fila en
`HORARIO_TRANSMISIONES` (aviso junto al arreglo), deja el botón ~60 px abajo. Entre 1024 y 1279
(`lg:max-xl:`) el visor va a todo el ancho y horario y botón en dos columnas debajo; debajo de
`lg`, apilado en el orden del DOM. La sección es `pt-20 pb-12` (con el `pt-20` del campeón,
`py-20` dejaba 160 px).
**El chat se pinta SOLO en 'online' (desde el 2026-12-22).** Antes la caja «Chat de Twitch»
también se pintaba en 'cargando', con un esqueleto, y al resolver en 'offline' —el estado normal
casi siempre— se quitaba y subía todo lo de abajo: −311 px a 375 y −420 desde 1024, CLS de 0,29 a
0,38 con la vista en la clasificación. Ahora el paso a offline no mueve nada por el chat a 375,
768 y 1440. El costo queda en el caso raro: con el canal en vivo la caja entra con
`animate-fade-in` (solo opacidad) y empuja lo de abajo una vez, con ese mismo CLS. **No le pongas
esqueleto ni reserva en 'cargando': devuelve el salto a la mayoría de las visitas.**
**El chaflán es compartido desde el 2026-12-16:** cada regla `.boton-twitch*` del bloque «BOTÓN
DE TWITCH» (index.css) lleva en la misma lista de selectores su alias genérico (`.hud-chaflan*`,
`.boton-hud*`). Lo usan las cajas y el botón del bloque compacto de clasificación, las tres
cajas de la tira de datos, la etiqueta de ubicación del pie, las tres piezas de su franja legal
(la pastilla de admin es `.boton-hud`) y la tarjeta de la final del cuadro de playoffs. Esa
última trajo `.hud-chaflan-recorte`, el único miembro genérico SIN gemelo `.boton-twitch-*`:
comparte el `clip-path` del relleno pero no su `position: absolute`, para una caja EN FLUJO que
recorta su propio fondo. Corregir una corrige todas:
después de tocarla, mirá también el botón de Twitch. En colores forzados el contorno es
`outline` con `outline-offset: -1px` y no `border`: no ocupa lugar (con `border`, la tira a
360 px saltaba a dos filas).
⚠ **La manta corta la animación pero NO deja el último fotograma**: sin `animation-fill-mode`,
el elemento vuelve a su estilo sin animar. Las animaciones de arriba funcionan porque su
estilo sin animar ya es el reposo (la chispa nace fuera de la caja por su `-left-1/4`). Si el
reposo depende del fotograma —`transmision-escaneo`, `transmision-onda`—, la clase lo declara
también (`translateY(-100%)`, `opacity: 0`).
**El sondeo de `twitch-status`** (Home.tsx, cada 60 s) se detiene con la pestaña oculta y al
volver consulta en el acto; la consulta en vuelo no se aborta al ocultar (caería en 'offline').
La regla de fondo no cambió: solo `online === true` es 'online'. Una excepción a propósito, que
no hay que «arreglar»: la consulta reemplazada por otra más nueva no escribe nada —decide la
última—; si escribiera, su abort pondría 'offline' y el reproductor parpadearía.
**Los sondeos de ATAK y del clima** (`useTorneoAtak`, `useBracketAtak`, `useClimaQro`) usan la
misma mecánica desde el 2026-12-16, sacada a `src/hooks/useSondeoVisible.ts`: quietos con la
pestaña oculta, una consulta al volver, y la consulta abortada (reemplazada o por unmount) no escribe estado.
Home.tsx NO usa el hook a propósito: la regla de 'offline' vive pegada a su fetch.
**El pie se reskineó sin tocar su estructura**: la grilla `[1fr_1fr_1fr_1fr_7rem]`, la caja de
38 px de cada botón de «Conectar» (medido a 1024 px: 38 px por botón, una sola fila), la columna
del QR con su flag y los 4 `onClick` siguen como estaban. Enlaces e íconos van en
`lqc-200` (desde el 2026-12-27). El `<footer>` pasó a `relative` **sin z-index** para colgar el
decorado: no crea contexto de apilamiento, así que su relación con el lienzo de `main` no cambia.
El 2026-12-07 la caja del crédito de Revolution505 ganó presencia sin salir de su franja: logo
en placa, separador, nombre más grande desde `sm`, el dominio en mono (el único dato del estudio
que el repo permite afirmar: **no** se agregan años, servicios ni clientes), pastilla «Visitar
sitio», esquinas de HUD y `credito-brillo` (franja que la cruza cada 9 s, fotogramas de
`carta-brillo`, nace fuera de la caja). Su nombre accesible ya **no** va en `aria-label`: sale
del contenido más un `sr-only` «(abre en pestaña nueva)», así coincide siempre con lo visible.
Ojo con los decorados dentro de un flex: un envoltorio vacío estático se come un `gap`; el de
esta caja va `absolute inset-0`.
**El 2026-12-16 el pie ganó cinco detalles**, sin tocar la grilla ni los 188 px de la
botonera de «Conectar»:
- **Emojis en «Navegación» y «Recursos».** Cada enlace lleva un emoji (componente `Emoji` de
  Footer.tsx): `aria-hidden`, caja fija `w-5`, `text-[0.9em]` y las fuentes de emoji del
  sistema, sin cargar ninguna. **El dibujo varía por sistema** (revisado solo en
  Chrome/Windows). Un destino nuevo lleva su emoji, de un solo código (con U+FE0F si no es
  emoji por defecto): nada de banderas, tonos de piel ni ZWJ. En `NAVEGACION` el campo
  `emoji` es obligatorio y TypeScript lo exige; en «Recursos» va a mano en el JSX.
- **Rombo y hover de las listas.** El rombo gris fijo se fue. Queda uno cian `absolute` que
  se ve solo en hover con mouse y en foco de teclado. El hover del texto también es solo con
  mouse: `pointer-fine:hover:`. `hover:` a secas de Tailwind 4 solo trae `(hover: hover)`, y
  en un táctil que lo declara quedaba pegado tras el toque; `pointer-fine:` compila a
  `@media (pointer:fine) { @media (hover:hover) {…} }`. Los enlaces tienen el anillo de foco
  del sitio.
- **Bloque de la marca.** «League Querétaro Championship» es un subtítulo propio y «Querétaro,
  México» una etiqueta con chaflán. Los dos van en mayúsculas con el patrón `sr-only` (forma
  normal) más visual `aria-hidden select-none`, y el árbol accesible del pie queda igual.
- **Frase de la liga (lockup desde el 2026-12-27).** «La liga de / League of Legends / de
  Querétaro», con barra cian: texto real, en `sr-only` como una sola frase y el visual
  `aria-hidden`. Tamaños medidos: 13 px en la columna de 196 px (1024) y 17 desde 1280.
- **Franja legal.** Los mismos tres textos, ahora en cajas con chaflán.
  - **Copyright:** placa con el año en mono cian.
  - **Aviso de Riot:** caja con `Info` y `max-w-[200px] text-balance`.
  - **Acceso al panel:** pastilla discreta con `Lock`. Es lo más tenue de la franja (`lqc-300`
    en reposo y nada de cian hasta el hover con mouse o el foco). No bajarla a `lqc-400`.
  - **No es un CTA:** no se «normaliza» a `CLASE_CTA_SECUNDARIO` ni se sube a 44 px. Mide
    26 px, por encima de los 24 de WCAG 2.5.8.
  - **Texto a 12 px absolutos:** el `text-xs` medía 10,5 px con la raíz de 14.

El 2026-09-16 se sumó una cuarta: la **copa de fondo**, una sola en `LayoutPublico`, con la
trayectoria continua entre páginas y recargas — ver «La copa de fondo» en el sistema de diseño.

## Stack

- **React 19** + **TypeScript** (strict) + **Vite 7**
- **Tailwind CSS 4** vía `@tailwindcss/vite` — el tema se define con `@theme` en
  `src/index.css`, **no** hay `tailwind.config.js`
- **react-router-dom 7** — rutas declaradas en `src/App.tsx`
- `lucide-react` (iconos), `react-lazy-load-image-component` (galería)
- **`@supabase/supabase-js`** — las dos RPC anónimas de `/registro`
  (`buscar_equipos` y `registrar_jugador`), el login + SELECT autenticado del
  panel de `/admin`, y la galería: SELECT público sobre `galeria_media` más
  **Storage** (`getPublicUrl`, `upload`, `remove`) sobre el bucket `galeria`
- **Infra:** Docker + nginx (`Dockerfile`, `nginx.conf`) y `nixpacks.toml`

## Estructura

```
src/
  App.tsx                  rutas (<Route>) + fallback de carga + 404
  main.tsx                 entrypoint
  index.css                tema Tailwind (@theme), tokens y utilidades
  vite-env.d.ts            tipos de las variables de entorno (VITE_*)
  components/
    ScrollToTop.tsx        vuelve al tope en cada cambio de ruta (con guard de hash)
    TiraHud.tsx            tira de datos (Querétaro · °C · hora de Querétaro) del layout público
    Reveal.tsx             animación de entrada al scroll (IntersectionObserver)
    Clasificacion.tsx      tabla de posiciones del split (variante completa / compacta);
                           solo presentación, y no se pinta si no hay datos
    Emparejamientos.tsx    la ronda en curso del bracket; se oculta cuando hay playoffs
    Campeon.tsx            campeón del split: BloqueCampeon (portada) y LineaCampeon (/torneos)
    BotonFelicitar.tsx     botón «Felicitar a {equipo}» con contador global; lo usan los dos
                           de arriba (ver «Felicitaciones al campeón»)
    BracketPlayoffs.tsx    cuadro de playoffs (/torneos)
    Reserva.tsx            guarda el alto de lo que llega tarde (cuadro, campeón, clasificación)
                           desde el primer pintado (ver «Altos reservados y `SE_ESPERA_CUADRO`»)
    HistorialSeries.tsx    rondas del suizo serie por serie, plegadas (/torneos)
    TarjetaSerie.tsx       tarjeta de una serie, compartida por los dos de arriba
    LogoEquipo.tsx         logo de un equipo en placa cuadrada; sin logo o si falla, monograma
    DecoradoPoster.tsx     decorado de las tarjetas de póster (franjas, halo, filo, esquinas HUD)
    clasesCta.ts           CLASE_CTA_PRIMARIO / CLASE_CTA_SECUNDARIO: los CTA con forma de
                           botón que son <a> o <Link> (Home, Torneos, Acerca, la 404)
    HeroPagina.tsx         hero de las páginas interiores: todas menos Home y la 404
    marcaHud.ts            MARCA_HUD / MARCA_HUD_ESPEJO: clases de las marcas «//» de los
                           hero (Home y HeroPagina)
    transmision/           «Transmisión en Vivo» de Home (2026-12-15); el estado del canal
                           (streamStatus) sigue en Home y baja por props
      SeccionConPausa.tsx  <section> que pausa sus animaciones fuera de pantalla
      VisorTransmision.tsx el visor en sus tres estados (en vivo, fuera de línea, cargando)
      HorarioTransmisiones.tsx  panel de horario (semana, filas, próxima transmisión)
      BotonTwitch.tsx      botón al canal: primario con la convocatoria cerrada
    layout/
      Header.tsx           navegación (arreglo navItems) + menú móvil
    blog/PiezasBlog.tsx    tarjeta, imagen, datos y aviso de Riot, para /blog y cada artículo
  blog/                    los artículos, como datos (ver «Blog»)
    indice.ts              la ficha de cada uno, y cómo agregar o publicar
    tipos.ts               FichaArticulo y los bloques del cuerpo
    articulos/<slug>.ts    el cuerpo y las fuentes; se baja al abrirlo
      Footer.tsx
  hooks/
    useTorneoAtak.ts       sondeo del torneo en ATAK cada 30 s; lo llama la PÁGINA, no
                           el componente (Torneos tiene dos consumidores del mismo dato)
    useBracketAtak.ts      sondeo del bracket, 30 s; gemelo del anterior
    useSondeoVisible.ts    el reloj de los sondeos: quieto con la pestaña oculta, consulta
                           al volver, abort de la consulta reemplazada (como twitch-status)
    useClimaQro.ts         sondeo de la temperatura (Open-Meteo), 15 min; quieto con la
                           pestaña oculta (useSondeoVisible)
    useHoraLocal.ts        reloj de la tira y del horario de transmisiones: un tick por minuto,
                           sin red, quieto con la pestaña oculta
    useAplausos.ts         motor del botón de felicitaciones: lotes cada 2 s, reintentos,
                           tope por segundo, un render por frame; el número nunca baja
  lib/
    clima.ts               temperatura de Querétaro (Open-Meteo, sin API key) + sus coordenadas
    horaQro.ts             hora local de Querétaro con Intl; sin red, nunca lanza
    horarioTransmisiones.ts HORARIO_TRANSMISIONES y su cálculo (duración, próxima, cuenta
                           regresiva); SPLIT_TERMINADO al cerrar un split
    supabase.ts            cliente de Supabase (perezoso; devuelve null sin credenciales)
    aplausos.ts            lectura y suma del contador de felicitaciones: fetch directo al REST
                           de Supabase, SIN el cliente; se carga DIFERIDO con import()
    atak.ts                API pública de ATAK.GG: valida un Riot ID y trae el torneo
                           con su clasificación; nunca lanza ni bloquea. También SLUG_TORNEO
                           y CLAVE_APLAUSOS, que cambian juntas con el split
    bracket.ts             lectura del bracket: rondas de playoffs, estado de cada serie, campeón,
                           resumen de series y partidas
    equipos.ts             datosDeEquipo(nombre): logo autoalojado, acento legible (4,5:1) y
                           fondo opaco de cada equipo, más el monograma (iniciales)
    temporadas.ts          las temporadas cerradas (el archivo de /torneos y la línea de tiempo
                           de /acerca); el split en curso sale de ATAK, no de acá. Las
                           páginas leen `temporadasVerificadas`; hoy las tres de 2025 están
                           en `verificado: false` (ver «Lo no verificado no se publica»)
    datadragon.ts          catálogo y arte de campeones (Riot Data Dragon) para la carta
    reglamento.ts          ruta, nombre de descarga y peso del PDF del reglamento
    inscripciones.ts       bandera INSCRIPCIONES_ABIERTAS: si se ve el formulario (no si la base acepta)
    enlaces.ts             Discord y Twitch en un solo lugar. DISCORD_URL / DISCORD_TEXTO: la
                           invitación (pie, Contacto, Registro, Acerca). TWITCH_CANAL, del que
                           salen TWITCH_URL / TWITCH_TEXTO: el canal lo leen Home (el chat, y se lo
                           pasa al visor y al botón de components/transmision/) y Acerca (texto del enlace y su aria-label); la URL, el
                           pie, Acerca y Contacto; el texto, Contacto (tarjeta y FAQ) y, en Home, el pie del visor y el subtítulo
                           de BotonTwitch. Dos
                           excepciones, ya una sola: el JSON-LD los toma de acá (lib/seo.ts), pero la Edge Function
                           `twitch-status` (Supabase, fuera del repo) consulta el canal por su
                           cuenta: si cambia, actualizarla y redesplegarla, o el estado en vivo
                           (que decide si se ven player y chat) sigue siendo el del canal viejo
  pages/                   Home · Torneos · Blog · Articulo · Galeria · Acerca · Contacto · Registro · Reglamento · Carta
    admin/                 panel protegido: Login · RutaProtegida · Panel ·
                           ListaInscripciones · SubirGaleria · GestionGaleria
public/                    assets, galeria/, images/, sponsors/, LOGO-COPA.ico,
                           reglamento-lqc-2026.pdf
```

El PDF del reglamento lo enlazan **dos** páginas —`/reglamento` (visor + acciones) y la
tarjeta del reglamento de `/registro`—, y por eso su ruta, su nombre de descarga y su
**peso escrito a mano** viven en `src/lib/reglamento.ts` y no en una de las dos. Al
reemplazar el PDF hay que actualizar `PESO_REGLAMENTO` ahí: no se calcula solo.

**SEO por página (2026-12-29).** `src/lib/seo.ts` tiene el título, la descripción y si se
indexa cada ruta. El build (`seoPorRuta` en `vite.config.ts`) escribe `dist/<ruta>.html` con esa
cabeza, los datos estructurados y el texto sin JavaScript, más `sitemap.xml`; `MetaRuta.tsx` la
cambia al navegar. nginx los sirve con `try_files $uri $uri.html /index.html`. Al agregar una
`<Route>` pública, sumarla en `seo.ts` (los artículos del blog se suman solos); no escribir metas en `index.html`, que solo tiene los huecos
`<!--seo-->` y `<!--sin-js-->`. `/admin` y las rutas que no existen van con `noindex`; `robots.txt`
no bloquea `/admin` a propósito, porque Google tiene que poder leer ese `noindex`. La imagen al
compartir es `assets/lqc-compartir.jpg` (1200×630, liviana para WhatsApp); en un artículo, su
ilustración.

### Blog (`/blog` y `/blog/<slug>`, 2026-12-30)

Los artículos son archivos del repo, sin Supabase: una ficha en `src/blog/indice.ts` y el cuerpo, en
bloques de datos, en `src/blog/articulos/<slug>.ts`. Los pasos para agregar uno están arriba de
`INDICE`. De la ficha salen solos la ruta, la tarjeta, el sitemap (con `lastmod`), el HTML propio
(`dist/blog/<slug>.html`), los datos `BlogPosting` y la imagen al compartir.

- **`borrador: true` solo se ve con `npm run dev`.** En producción esa dirección dice «Ese artículo no
  existe», con `noindex`. Con todos en borrador, `/blog` muestra un aviso y tampoco se indexa.
- **Texto original y con fuentes.** Nada copiado de Riot ni de wikis: se cuenta con palabras propias
  y cada dato lleva su enlace en `fuentes`. Lo que no tenga fuente no se publica.
- **Imágenes: solo el arte oficial de Data Dragon**, por id de campeón. `AvisoRiot` lleva el texto que
  pide Riot para proyectos de fans: no quitarlo del índice ni de los artículos.
- **El `slug` no se cambia después de publicar**: rompería los enlaces de Google y los compartidos.

**Iconos y favicon.** `index.html` declara `/LOGO-COPA.ico`, `/icono-192.png` y
`/apple-touch-icon.png`; `site.webmanifest`, los de 192 y 512.
Queda además un huérfano conocido: **`public/images/Logorevazul.ico` no lo referencia
nadie** —ni ahora ni en ningún commit de la historia— y sobrevivió a la limpieza de
assets del 2026-07-31 solo porque es un archivo único, no un duplicado, y podría estar
puesto para un cambio de favicon. Si nadie lo usa, se borra sin más análisis.

**No hay duplicados en `public/`.** Los había —el mismo logo en `assets/` y en
`sponsors/`, o en `images/` y en `sponsors/`— y se barrieron. Antes de agregar una imagen,
comprobá que no esté ya en otra carpeta: la copia sin usar se publica igual a `dist/` y se
sirve por nginx sin que nadie la pida.

**`public/galeria/` se llama igual que la ruta `/galeria`**, y eso rompía la ruta en carga
directa hasta que se sacó `$uri/` del `nginx.conf`. Antes de tocar esa línea o de agregar
algo en la raíz de `public/`, leé «nginx: una carpeta de `public/` con el nombre de una
ruta» en Trampas conocidas.

Las páginas se cargan con `lazy()` + `<Suspense>`. Cada página es un archivo
autocontenido con su markup y sus clases de Tailwind inline.

## Sistema de diseño (NO negociable)

- **Paleta azul/negro.** Azul principal `#0066ff`, acento cian `#00d4ff`, fondo
  `#0a0a0f`. La escala vive en `index.css` como tokens planos
  `--color-lqc-50` … `--color-lqc-900`, más `--color-lqc-accent` y
  `--color-lqc-metal`. En el markup conviven las clases `lqc-*` (superficies de
  marca: acento, CTA, tarjetas) y las `blue-*` de Tailwind para el resto.
- **REGLA "sin morado": nada de clases `purple-*`.** Es la regla de color central
  del proyecto. Ya no queda morado heredado (ver más abajo): `grep -rnE "purple-[0-9]" src/`
  debe seguir dando **0 resultados**. El grep con la palabra sola da 1, y es correcto: un
  comentario de `Header.tsx` que enuncia esta misma regla («Nada de `purple-*`»).
- **REGLA "sin gris plano" (2026-12-27):** Ningún texto visible en gris neutro y plano; todo
  texto secundario lleva jerarquía y color de marca, en toda la sección que se toque.
  Equivalencias del barrido de portada, torneos, header y pie: `gray-300` → `lqc-100` (texto de
  apoyo), `gray-400` → `lqc-200` (rótulos y enlaces), `gray-500` → `lqc-300` (lo más tenue);
  texto legal y Reglamento, `lqc-50`/`lqc-100`: solo ganan claridad, no se redactan de nuevo.
  `gray-100` y `gray-200` se leen blancos y quedan para el contenido principal; el `slate` del
  segundo puesto es plateado a propósito. **Pendientes, a barrer cuando se toquen:**
  admin, `ErrorBoundary` y la leyenda de `BotonFelicitar`.
- **Color con significado en Acerca, Contacto y Registro (2026-12-29, pedido del dueño).** Sobre
  el azul de siempre, cada color dice UNA cosa: **cian** información y enlaces, **azul**
  competencia, **verde** adelante (abierto, te respondemos, comunidad), **ámbar** lo que está en
  juego (dinero, campeón, gran final), **rojo** alto (cerradas, sanciones). Vive en
  `src/components/tonos.ts` (`TONOS`); lo toman `<Resalte tono>`, `<IconoHexagonal tono>` y las
  claves de `<TextoConClaves>` (`['$500 MXN', 'ambar']`). Títulos, fondo y maquetación no cambian,
  y el color siempre acompaña a un texto o icono que dice lo mismo. El rojo es `red-*`; `rose-*`
  sigue siendo solo de errores de formulario.
- **Estado de inscripciones: rojo cerradas, verde abiertas, en todo el sitio.** Lo decide
  `INSCRIPCIONES_ABIERTAS`: letrero del hero de Registro, primera pregunta de Contacto, insignia de
  Torneos y rótulo de Home (este solo se pinta abiertas).
- **Placas con volumen (2026-12-29, pedido del dueño: «que no se vea tan plano»)**, en Acerca, Carta,
  Contacto, Galería y Registro. `src/components/placa.css`, que carga `HeroPagina`: `.placa`
  (superficie con luz arriba, canto abajo y sombra, del color de su `data-tono`), `.placa-solida`
  (la acción y los iconos), `.placa-chica` (botón secundario), `.hueco` (campo o dato hundido) y
  `.piso-hud` (el piso del hero). Con JSX: `IconoFondo` e `IconoHexagonal relieve` (Marcador.tsx).
  Los colores significan lo mismo que en `tonos.ts`. `.placa` no va en un `<a>`: la base usa su
  `::after`; el enlace va adentro, con `MARCADOR_ENLACE_PLACA`. Las fotos de Galería llevan el canto
  pero no la sombra: un `filter` por foto cuesta en teléfono. Desde el 2026-12-30 también en Playoffs
  (`BracketPlayoffs`: verde pasa directo, ámbar la final y las series al límite, cian el resto) y en
  la Clasificación de `/torneos`. En Contacto, desde `lg`, el panel junto
  a las preguntas abre el chat de la Copa.
- **Chat de la Copa (2026-12-29, pedido del dueño).** Botón flotante en las páginas públicas
  (`src/components/chat/`, montado en LayoutPublico) con un personaje propio en SVG que brinca al
  tocarlo y abre 11 preguntas con respuesta FIJA: sin IA, sin red y sin llaves, por decisión suya.
  Los textos están en `respuestas.ts` y son versiones cortas de Contacto y del reglamento: **si
  cambia el costo, los requisitos, el reglamento o el campeón, cambiar también ese archivo**
  (inscripciones y horario se actualizan solos). El botón se hace a un lado cuando debajo hay un
  enlace, botón o campo; no quitarle esa revisión. La premiación no se contesta: el PDF la deja
  «por definir».
- **EXCEPCIÓN de paleta, solo en `/registro` (2026-12-15): un color por paso.** Equipo =
  cian de la marca, Datos = esmeralda (`emerald-300`), Pago = ámbar (`amber-300`), y
  Reglamento + Privacidad + botón = verde (`green-400`; el botón, degradado `green-800` →
  `green-700`). **La razón: guiar a quien se registra por los pasos** de un formulario
  largo; con todo en el mismo azul no se distinguía dónde estaba. El rosa sigue siendo
  SOLO de errores y no hay violeta ni magenta. Acotada a esa página: **no copies estos
  colores a otra**. Los tokens viven en un solo lugar, `TONO_PASO` de
  `src/pages/Registro.tsx`, junto con `PASOS` (la cinta de pasos). La cinta tiene **4
  pasos y el formulario 5 secciones**: «Enviar» agrupa Reglamento, Aviso de Privacidad y
  el botón, a propósito. El contraste se midió con Playwright el 2026-12-15, sobre las tarjetas
  de entonces (mínimo 4,95:1, «Registrarme» en blanco sobre `green-700`); **con el estilo
  «Marcador» (2026-12-28) no se volvió a medir**. El color nunca va solo: cada paso lleva número
  y etiqueta (y el icono desde 400 px). La raya de cada título toma el color del paso por
  `--marcador-raya` y `--marcador-raya-2`.
- **EXCEPCIÓN de paleta, solo en `/torneos`: la tarjeta del split y el subtítulo del hero (2026-12-18/20).**
  - **Botón «Ver en ATAK.GG»: el carmesí de ATAK.GG, marca de un tercero.** La paleta se
    midió en su sitio (`--td-red #e8323c`, `--td-red-hover #ff4b57`, `--td-red-deep
    #8d1a22`, fondos `#121216` / `#0e0e11`, texto `#f5f5f6` / `#b6b6c0`); sus capturas de
    referencia quedaron fuera del repo. Vive **solo en ese botón** (constantes `ATAK` y
    `CORTE_ATAK` de `Torneos.tsx`): no lo copies a otra parte. El `#e8323c` puro **nunca va
    bajo texto** —el blanco encima da 4,24:1; el propio ATAK no llega a AA—: va de filo,
    borde y flecha, y el relleno bajo el texto es `#8d1a22 → #a51f28` (título 7,69:1 en
    reposo y 4,98:1 en el pico del barrido de luz). **No es el rosa de errores** de
    Registro: el tono es vecino (356° contra 346°–352° de `rose-*`), pero el relleno es
    mucho más oscuro (luminosidad HSL 0,33–0,38 contra 0,56–0,82) y es una superficie grande
    con filo plateado y la daga, no texto claro sobre negro. Con inscripciones abiertas usa
    la variante oscura de ATAK (`#121216`, borde plateado → rojo) para no competirle a
    «Registrarme»; con cerradas es el protagonista de la tarjeta. La daga es
    `public/assets/logo-atak-recorte.webp` (recorte de 128 px, 5,2 KB); el original
    `logo-atakkgg.png` (274 KB) no se toca, y desde el 2026-12-19 ya no lo usa nadie: no lo
    vuelvas a conectar.
    El header (escritorio y menú móvil) y el muro de patrocinadores de Home usan desde el
    2026-12-19 `public/assets/logo-atak-header.webp` (192×128, 4,2 KB), con el **mismo
    encuadre 3:2** que el PNG: así la daga se ve del mismo tamaño sin tocar
    `CLASE_LOGO_BOTON` (compartida con Revolution505) ni `LogoPatrocinador`. El recorte
    cuadrado es solo para este botón: en las cajas `h-7 w-auto` pintaría la daga un 37 % más
    grande. Ninguna página pide ya el PNG (−270 KB por página con caché vacía).
  - **Insignia «Inscripciones abiertas»: la familia `emerald-300` del paso «Datos» de
    `/registro`**, por pedido explícito: es adonde lleva el CTA de al lado.
  - **Insignia «Inscripciones cerradas»: rojo de ESTADO** (2026-12-20; antes acero `slate`,
    que se leía como un dato más): texto y candado `red-400`, borde `red-400 → red-500`,
    relleno `red-950` casi opaco (75 → 90 %), sin animación. Texto 5,63:1 o más medido en
    píxeles de 320 a 1440 (con el relleno al 12 % se transparentaba el decorado azul y caía a
    4,22). `red-400` y no `red-300`, que en pantalla es casi el `rose-300` de los errores de
    `/registro`. **No compite con el carmesí del botón de ATAK** aunque el tono sea vecino
    (356–360°): se separan por forma y luz —la insignia es un contorno fino y brillante con
    texto chico en mono; el botón, un relleno grande y oscuro con filo plateado y la daga—.
    `red-*` ya estaba en el sitio: el punto «en vivo» del pie y el visor de la transmisión
    (estado), y la pastilla de ATAK del Header (identidad de ATAK, otro rol: no se «unifican»).
  - **«ATAK.GG» del subtítulo del hero es un enlace** (`EnlaceAtak`, Torneos.tsx, 2026-12-20)
    a `URL_TORNEO_ATAK`, en pestaña nueva, en **`#ff4b57`** (el hover de ATAK) y no en
    `#e8323c`: este no llega a 4,5:1 sobre la caja del subtítulo (3,9–4,3 medido); `#ff4b57`
    da 5,0–5,5 (4,57 en el peor caso, a 768 con los halos del fondo al máximo: **margen
    corto**, si alguien oscurece la ficha o baja el peso de la letra, vuelve a medir). Hover
    `#ff858d` solo con mouse, `:active` `#ffc2c6` (con `!`, si no el hover le gana), subrayado
    de 1 px (2 en hover), ícono aria-hidden, foco con anillo cian. Anula a propósito lo que
    hereda de la regla base `a` (barra `::after`, peso 500, transición de color). Su nombre
    accesible es «ATAK.GG, página del torneo (abre en pestaña nueva)» (2026-12-20) para no
    confundirse con la pastilla del Header, «ATAK.GG (abre en pestaña nueva)», que va a la
    lista de torneos (`/tournaments`).
- **Zonas de la clasificación (2026-12-21; reemplazan al ORO de la punta del 2026-12-20, que
  ya no existe: ni `ORO_*`, ni `amber-*`, ni `hayPunta`).** Pedidas por el dueño: «verde lo
  mejor, ámbar intermedio, rojo lo peor», llamativo pero no intenso. **La zona es la
  clasificación REAL, sacada del cuadro de playoffs** que las páginas ya consumen
  (`useBracketAtak`; sin peticiones nuevas): `clasificadosDePlayoffs()` en `lib/bracket.ts`
  mira la primera ronda de playoffs (`esBye`/`equipoQueDescansa`) y devuelve los directos, los
  de primera ronda y en qué ronda entran los directos. VERDE «Directo a cuartos» = bye; ÁMBAR
  «Playoffs» = juega la primera ronda; ROJO apagado «No clasificó» = no está en el cuadro. La
  ronda del verde sale de `final − rondaDirectos` (0 final, 1 semifinales, 2 cuartos, 3
  octavos), no del texto del nombre de la ronda. Nombres comparados con `mismoEquipo()`.
  **La tabla no se «corrige»:** al cierre de 2026 Axolotl y CT&S (13.º) juegan octavos y
  Heralds Of Cthulhu y The Town Boys (11.º) no; la zona dice lo que pasó en el cuadro.
  **Sin cuadro** (suizo u otro split), **o si ningún nombre del cuadro coincide** (ATAK
  renombró a alguien), se reparte por posición: cortes en ⌈n/3⌉ y ⌈2n/3⌉ sobre el puesto del
  GRUPO, **sin partir nunca un grupo «=»** (hoy da 8/4/6, por eso no se llama «tercio»), con
  las etiquetas «Parte alta / Parte media / Parte baja» y la leyenda encabezada por «Por
  posición». Si todo queda de un color (todos empatados), no se pinta nada.
  **Cuadro tarde, sin saltos (tanda N2, 2026-12-21; reemplaza al «Sin parpadeo» que dejaba
  la tabla en esqueleto hasta los 8 s del corte de `pedirJson`):** tabla y bloque esperan al
  bracket como mucho **2 s (`ESPERA_CUADRO_MS`) contados desde el montaje** de
  `<Clasificacion>` —el mismo commit en que la página dispara las dos peticiones, así que es
  lo que lleva esperando el bracket; contado desde la llegada de la tabla, los dos retrasos se
  sumarían—. Si no llegó, se pinta el respaldo por posición; si llega después (por el plazo o
  por un sondeo de 30 s que lo trae por primera vez), las zonas reales entran **fundidas sobre
  la misma geometría**: colores por `transition` (franja = `box-shadow`, tinte = las variables
  `--tw-gradient-from/to`, que Tailwind registra como `<color>`: el verde pasa al ámbar sin un
  fotograma gris), las tres marcas apiladas con opacidad (`FichaZona`, `MarcaZona`), las
  leyendas como capas en una grilla de una celda (sale la del respaldo, entra la real) y el
  trofeo con `@starting-style`. Mientras el cuadro está en camino se suma una leyenda
  invisible de reserva (`ZONAS_RESERVA`: tres zonas, «Directo a semifinales», trofeo) para que
  la real no pueda tener un renglón más. `respaldoVisto` y `reservar` son estado pegajoso
  guardado durante el render (no en un efecto: habría un fotograma sin capas). Con
  `prefers-reduced-motion` todo lleva `motion-reduce:transition-none` (la manta de index.css
  no anula los `delay`). Sin `aria-live`: el `sr-only` de cada fila y la leyenda salen del
  mismo objeto `zonas`, nunca hay mezcla. **Medido** (preview local, ATAK simulado): tabla a la
  vista con el cuadro rápido en ~0,7–0,9 s; a 1,5 s, ~2,1–2,2 s (ya con zonas reales); a 3 s,
  tabla a ~2,6 s y zonas reales a ~3,7 s; colgado, ~2,6 s (antes 8,6 s). Los 2 s corren desde
  el montaje, que llega ~0,6 s después de la navegación. Dentro de la sección el cambio no
  mueve nada: alto de sección, leyenda y filas idénticos en 320–1440, y la geometría de
  sección y leyenda igual a la de HEAD en el estado final (la ficha del trofeo de la leyenda de
  reserva lleva `-my-px`, solo en esa capa, para no agrandar la caja 2 px a 320–375).
  `respaldoVisto` mira la fuente EFECTIVA (`zonas.fuente !== 'cuadro'`): un cuadro con nombres
  ajenos cuenta como respaldo. **Deuda aceptada:** la reserva no se quita nunca en esa visita
  (quitarla achicaría la caja); con el cuadro colgado y todos empatados deja ~48 px vacíos en el
  pie de la portada a 320–375. **Lo que sí se mueve, y no es de la
  tabla:** cuando el bracket llega tarde, /torneos inserta el cuadro de playoffs (y quita el
  esqueleto de emparejamientos) y la portada el bloque del campeón, ARRIBA de la
  clasificación, sin anclaje de scroll: quien ya la esté mirando la ve bajar entera. También
  pasa en HEAD con el esqueleto; es deuda de las páginas.
  **Color:** en la portada, los tokens `--color-zona-alta`, `-media` y `-baja` (`index.css`,
  apagados). En la tabla de `/torneos`, desde el 2026-12-30, los colores del sitio: verde, ámbar y
  rojo en la cara y el canto de cada fila (`data-zona`, `.tabla-placas` en `placa.css`) y en el
  bloque del puesto (`SOLIDO`/`HUECO`, Clasificacion.tsx). **No solo color:** una ficha redonda de 14 px con ícono de
  12 px (`IconoZona`/`FichaZona`: chevrones, rombo, guion grueso), `aria-hidden`, sobre la
  esquina de la insignia de puesto (holgura con la tinta de «15»: 0,21 px a 375), y la zona en
  texto en el `sr-only` de cada fila: «1 (directo a cuartos) Mythical Dragons…». Simulado con
  deuteranopía y protanopía: verde y rojo quedan en grises parecidos y los separan las marcas.
  En la portada el panel «Puntaje más alto» toma el verde solo si todo el grupo puntero
  comparte zona; si no, queda cian. **En la portada la marca no va sobre la esquina del logo**
  (desde el 2026-12-21, tanda N1): `MarcaZona` de 16 px con el aro pleno, sobre una barra de
  color bajo cada logo de «Le siguen» y sobre la franja lateral en las filas de la punta (ver
  «Escalones con logos» en la sección de la clasificación). El campeón (`campeonDe`) sigue con trofeo y «Campeón» en
  el acento de SU equipo. **Pendiente de mirar en Safari/iPhone:** el tinte va en el `<tr>`,
  y WebKit históricamente pintaba fondos de fila celda por celda.
  **Leyenda de la tabla en el celular (2026-12-20):** bajo `md` se ocultan los chips «V
  Victorias», «D Derrotas» y «Pts Puntos» (y desde el 2026-12-21 también «# Puesto»)
  (`max-md:hidden`), porque el encabezado de la tabla
  ya muestra la sigla y `Columna` lleva el nombre largo en `sr-only`; la leyenda entera es
  `aria-hidden`. **Si alguien quita ese `sr-only` o esconde columnas en el teléfono, hay que
  volver a mostrar los chips.** El «=» dice «Mismo récord: comparten puesto». Alto: 173 → 100
  px a 320 y 145 → 72 a 375. El pie del bloque de la portada y «Sin rival» del historial van
  a 12 px (interlineado fijo de 16 en el pie: `text-[12px]` suelto hereda 1,5); de 320 a
  ~339 px la segunda etiqueta del pie baja a su renglón (+29 px), aceptado antes que recortar.
  Siguen por debajo de 12 px: la ficha «N SERIES» de `HistorialSeries` (11) y el título de
  columna del cuadro de playoffs (10,5). (Los «pts» y «N equipos» de los escalones de la
  portada se resolvieron el 2026-12-21: «pts» a 12 px y «N equipos» ya no existe.) La leyenda
  de la tabla con las tres zonas mide 100 px a 320 y 375 (+28 a 375).
- **Tipografía:** títulos con `--font-heading` (**Orbitron**), cuerpo con
  `--font-sans` (**Inter**).
- **Título de sección (canon desde el 2026-12-06): `<h2 className="titulo-seccion mb-12">`.**
  Una sola clase en `index.css` hace todo: Orbitron **900** en mayúsculas con tracking
  abierto, relleno en degradado blanco → cian claro con glow, marca «//» a la izquierda
  (`::before`) y línea que se apaga a la derecha (`::after`, oculta por debajo de 640 px).
  Variante `titulo-centrado` para tarjetas centradas. Reemplaza al encabezado viejo «barrita
  vertical + `<h2 className="text-3xl font-light">`», que ya no queda en ninguna página: Home,
  Torneos y Reglamento usan el canon en todos sus `<h2>` de sección, Galería no tiene títulos de
  sección, y Acerca, Contacto, Carta y Registro usan `.titulo-marcador` (viñeta siguiente). **No la uses como clase de un `<h1>`**: el
  hero de Home tiene su propia composición de portada (ver «Canon del título de hero») y no
  puede ser una sola línea. «Transmisión en Vivo» de Home la usa desde el 2026-12-07 con
  `min-w-0 flex-1`, para que la línea corra hasta el badge de estado.
  **Excepción: la 404 (`src/App.tsx`).** Ahí «Página no encontrada» lleva
  `titulo-seccion titulo-centrado` en un `<span>` **dentro** del `<h1>`, nunca en el `<h1>`
  mismo (que además trae degradado, sombra y tamaño propios de la base `h1`). En ese `<span>`
  `titulo-centrado` es **obligatorio**: el `<h1>` es una columna flex con `items-center`, así
  que el `<span>` es un ítem ajustado a su contenido y la línea del `::after` (con
  `flex: 1 1 0`) no tiene adónde crecer — queda como un muñón de `min-width` a la derecha. La
  variante centrada la cambia por la marca en espejo, que tiene ancho fijo.
  ⚠ Vive **fuera de toda capa** (para ganarle a la regla `h2` del `@media (max-width: 768px)`,
  que también está fuera), así que un `text-*`, `tracking-*` o `font-*` puesto en el mismo
  `<h2>` **no hace nada**. Los pesos 800/900 de Orbitron se cargan en las dos líneas de Google
  Fonts de `index.html`; sin ellos el 900 se pinta en 700 (`font-synthesis: none`).
- **Estilo «Marcador» (2026-12-28): Acerca, Contacto, Carta, Galería y Registro.** Jerarquía por tamaño y no por
  tono: frase inicial grande en Orbitron 800 con palabras clave en cian, texto de apoyo en
  `lqc-50`, filas separadas por líneas y nada de tarjetas (salvo el cierre de Acerca). Piezas:
  - `.titulo-marcador` (`index.css`): el `<h2>` de sección, blanco, 25–40 px, con una raya de tres
    tramos en su `::after`. Fuera de toda capa, como `.titulo-seccion`: un `text-*` en el `<h2>` no
    hace nada. Con `titulo-centrado`, la raya es simétrica (cierre de Acerca, éxito de Registro).
    La raya cambia de color con `--marcador-raya` y `--marcador-raya-2`; solo lo usa Registro.
  - `entrada` de `<HeroPagina>`: ver esa viñeta.
  - `src/components/clasesMarcador.ts` (clases de texto) y `src/components/Marcador.tsx`
    (`<IconoHexagonal>` y `<TextoConClaves>`, que resalta tramos de una cadena sin partirla en JSX;
    las claves van escritas tal cual aparecen en el texto).
  Sus tamaños van en **px**: la raíz de 14 px del teléfono dejaría rótulos por debajo de 12.
- **Piezas «Marcador» de Carta, Registro y Galería (2026-12-28).**
  - Campos (`MARCADOR_CAMPO*`, `MARCADOR_ETIQUETA`): 54 px de alto, borde de 2 px y fondo sólido. Sin
    `backdrop-blur`, así que el icono de adentro no necesita `z-10`.
  - Panel de canto diagonal (`MARCADOR_PANEL`): formato de Carta, filtros de Galería y cinta de pasos
    de Registro. El `clip-path` recorta un anillo de foco exterior: el foco va por dentro.
  - Campo de búsqueda (`MARCADOR_BUSCADOR*` en `clasesMarcador.ts`): el campeón en Carta y el equipo
    en Registro. 58 px de alto y el icono en un bloque azul de canto diagonal. En Registro el
    `pr-[36px]` está medido: a 320 px «Busca tu equipo» entra por 3 px.
  - Campeones de Carta: retratos en cuadrícula. El alto máximo (304 px) corta la tercera fila a
    propósito, para que se note que la lista sigue.
  - Lista de equipos de Registro: lugares ocupados como marcador («3 de 7» y siete tramos). El número
    y los tramos van `aria-hidden`; lo que se anuncia es «3 jugadores».
  - Filtros de Galería: número grande y nombre de `ETIQUETAS_FILTRO`. **Solo se montan si hay más de
    un tipo en `galeria_media`**; con pura foto va el total («62 fotos»), que sale de los datos.
  - Modal de Galería: deja libre el alto del header, que se pinta encima (`z-50` contra el `z-10` de
    la página) y tapaba el botón de cerrar en las fotos verticales.
- **Sombras:** usar los tokens `--shadow-lqc`, `--shadow-lqc-lg`, `--shadow-lqc-xl`.
  No inventar sombras nuevas.
- **Todos los textos de la UI van en español**, con acentos correctos.
- **Mobile-first**, con breakpoints `md` y `lg`.
- Preferir clases de Tailwind inline; CSS suelto solo para tokens en `index.css`.

### El lienzo de fondo (`.lqc-lienzo`) y su contrato de apilamiento

**Hecho el 2026-09-15**, en dos pasos. El fondo atmosférico del sitio público son **dos
pseudo-elementos** de la clase `lqc-lienzo`, que lleva el `<main>` de `LayoutPublico.tsx:12`:

| | Qué | Posición | Por qué |
| --- | --- | --- | --- |
| **el fondo de `main`** | `background-color: #001433` (`lqc-900`) | — | **el color del sitio**, desde el 2026-09-16 |
| `::before` | dos halos de marca | `fixed` | atmósfera de ventana, cubre siempre |
| `::after` | **el wordmark LQC gigante**, condensado y repetido en vertical (SVG inline, desde el 2026-09-16) | `absolute`, `100vh` | tratamiento de **cabecera**: con `fixed`, la tabla de 19 filas de `/torneos` le pasaría por debajo al scrollear. Ver «Las letras de fondo» |

**EL SITIO PÚBLICO ES AZUL, y el color vive en el fondo de `main`.** Hasta el 2026-09-16 cada
página se pintaba en su raíz un `bg-gradient-to-b from-black via-gray-950 to-black` **opaco**
que tapaba el fondo de `body` y su `body::before` — por eso los halos que `index.css` declara
**desde el commit inicial** nunca se habían visto. Las **8 raíces públicas se vaciaron**;
conservan el degradado negro las **4 que no son públicas** (`admin/Login` ×2, `admin/Panel`,
`ErrorBoundary`), a propósito: el panel es modo herramienta.

Por qué el color va ahí y no en los tres lugares obvios:

- **No en `body`:** `--gradient-dark` corre a 135° sobre el **documento** entero, así que en
  una página larga el azul queda en una esquina y el 98 % del alto es `#0a0a0f`. Y obligaría
  a tocar el `bg-black` de `App.tsx`, cuyo `<div>` envuelve **también `/admin`**.
- **No repintando las raíces:** la rampa sería **por página** sobre un `min-h-screen` que no
  es el alto real, o sea que el mismo token daría colores distintos según el largo del
  documento. Y deja 8 fuentes de verdad: la próxima página nace negra otra vez.
- **No como capa opaca en el `::before`:** ese pseudo es `fixed` dentro del contexto `z-10`
  de `main`, y **`<footer>` no está posicionado**. Con tintes del 5–6,5 % da igual, pero una
  capa **opaca** taparía el pie entero al scrollear hasta abajo.

El fondo del elemento que **establece** el contexto se pinta por debajo de todo lo de adentro
y **nunca fuera de su caja**: el pie queda intocable sin tocarle el `z-index`.

**Header y pie quedan NEGROS** (`bg-black`, los dos fuera de `main`) contra un `main` azul.
Es deliberado: el encuadre de póster de la liga, y es lo que la `TiraHud` ya asumía.

> **CONTRATO, y es lo único de esta sección que muerde: los dos pseudos van en `z-index: 0` y
> cada página pública envuelve TODO su contenido en un `<div className="relative z-10">`.**
> Una página nueva que no lo haga recibe el lienzo **encima** en vez de debajo. Hoy los tintes
> son del 5 % al 6,5 % y no rompe nada a la vista, pero **el margen es más fino de lo que
> parece**: el día que se probó una capa al 30 %, el texto del pie —que está exactamente en
> ese caso— cayó bajo AA. El wrapper es lo que separa «tinte inofensivo» de «texto atenuado».
> Ya pasó una vez: el 404 en línea de `App.tsx` era la única ruta pública sin ese wrapper y
> hubo que ponérselo.

Lo demás que conviene saber antes de tocarlo:

- **`position: fixed`, nunca `background-attachment: fixed`**: el segundo repinta en cada
  frame de scroll y iOS lo ignora.
- **No se anima**, así que `prefers-reduced-motion` no tiene nada que apagar. Si alguna vez se
  animara, tiene que ser ciclo cerrado tipo `hero-brillo` — ver «Animación y movimiento».
- **Los canales van literales** (`rgb(0 102 255 / 4%)`), no `var(--color-lqc-500)`, por lo
  mismo que `.pill-marca`. Están anotados en el comentario de la regla.
- **⚠ NO agregues una capa oscura al `::before`.** Se intentó —un oscurecedor vertical a
  30 % de negro, para recuperar contraste en la mitad inferior— y **rompía el pie**: el
  pseudo es `fixed` y cubre la ventana entera, y sobre el `<footer>`, que no está
  posicionado, el velo cae **encima** del texto en vez de debajo. Medido: `text-gray-400` del
  pie a **4,27:1** y `text-blue-400` a **3,28:1**, ocho elementos bajo AA, a cambio de +0,2
  de contraste en el cuerpo. Subir el pie a `z-20` tampoco sirve: el lightbox de `/galeria`
  es `fixed z-50` pero vive **dentro** del `relative z-10` de la página, o sea atrapado en el
  contexto de `main`, y el pie se le pintaría encima.
- **Contrastes sobre `#001433`** (L 0,00739 contra 0,00316 del negro anterior; paleta v4 en
  **oklch**, no los hex de v3 — `gray-400` es `#99a1af`, `gray-500` es `#6a7282`):
  `white` 18,3:1 · `gray-300` 12,4:1 · `gray-400` 7,0:1 · `gray-500` **3,8:1**.
  **Nada bajó de AA que no estuviera ya debajo.** Los `bg-black/NN` **mejoran** sobre azul (un
  negro translúcido lo oscurece), y el «ritmo de fondos» alternado pasa de 1,012:1 a 1,038:1,
  o sea que por fin se distingue.
- **Se apaga entero en `prefers-contrast: high`**, color de fondo incluido. Ojo: **ese media query no matchea en
  Chromium**, que solo reconoce `more`. Es un defecto **preexistente** que afecta a todo ese
  bloque —`body { background: #000 }` y los overrides de `.glass` incluidos—, no solo al
  lienzo. Arreglarlo es un cambio propio.
- **`/admin` no lo recibe**: sus rutas son hermanas de `LayoutPublico`, no hijas, así que
  nunca montan ese `<main>`. El panel queda negro plano a propósito.
- El **grano** de los pósters quedó afuera: `background-blend-mode: soft-light` sobre un
  lienzo casi-negro es invisible por definición —con backdrop en 0 el resultado es 0—, y
  forzarlo con blending `normal` sí sube la luminancia media. No es un pendiente.

### La copa de fondo (`.lqc-copa-deriva` / `.lqc-copa-balanceo`)

**Hecha el 2026-09-16.** La copa blanca que flota detrás del contenido vive **una sola vez**,
en `LayoutPublico.tsx`, como primer hijo del `<main>`. Antes eran **8 capas `fixed inset-0`
copiadas por página** —con la copa y una retícula de puntos— y **6 `<style>` que redefinían
`@keyframes float-slow`** cada uno; al navegar, la capa se remontaba y el movimiento
reiniciaba. Las 14 se borraron, y con ellas los keyframes `float` y `float-slow` de
`index.css`, que quedaron sin consumidores. Efectos buscados: **Reglamento gana copa** (no
tenía), **Registro pierde su movimiento de 6 s**, y las 8 públicas más el 404 tienen
exactamente el mismo fondo.

| | Valor | Por qué |
| --- | --- | --- |
| Tamaño | `min(58vw,45vh)` en base, `min(32vw,45vh)` desde `xl` | **405 px a 1440×900, 217 px a 375×812.** El tope en `vh` la mantiene entera en una ventana ancha y baja |
| Posición | `fixed`, `top-[20vh]`, centrada con `inset-x-0 mx-auto` | **completa en pantalla en todo el recorrido**, rotación incluida: medido de 320×568 a 2560×1440 y en 1920×600. Único roce: teléfono apaisado (375 de alto), donde la CAJA entra hasta 22 px bajo el header en el tope del balanceo — pero el dibujo empieza ~20 px adentro de la caja |
| Opacidad | `0.07` + `blur-[1px]` | es **blanco puro**, lo que más sube la luminancia detrás del texto. Con las letras de fondo al 6,5 %, **0,07 ya es el techo**: el peor punto de `gray-400` queda en 5,01:1 (ver «Las letras de fondo») |
| Deriva (el `<div>`) | `translateX` ±6vw, **97 s** | |
| Balanceo (la `<img>`) | `translateY` ±3,5vh y `rotate` ±2,5°, **61 s** | 97 y 61 son primos entre sí: la figura no se repite hasta 1 h 39 min |

- **Dos nodos porque son dos animaciones de `transform`**, y un elemento lleva una sola. Por
  lo mismo **se centra con `inset-x-0 mx-auto` y nunca con `-translate-x-1/2`**: la deriva
  pisaría el `transform` y la copa quedaría corrida media anchura.
- **La trayectoria sobrevive a navegar, a F5 y a volver de `/admin`.** Navegar entre hijas
  no remonta el layout (el mismo mecanismo que `TiraHud`). Para lo demás, cada animación
  lleva un **`animation-delay` negativo** igual a `(Date.now()/1000) % periodo`: arranca en la
  fase que le tocaría si hubiera corrido desde siempre. Cero rAF, cero timers. Es **aproximado**:
  en carga en frío la animación arranca ~0,35 s después del `Date.now()` (medido), o sea que
  la copa retrocede menos de 2 px al recargar. Con el chunk en caché son ~0,01 s.
  ⚠ **Los periodos están DOS veces**: en los keyframes de `index.css` y en
  `PERIODO_DERIVA_S` / `PERIODO_BALANCEO_S` de `LayoutPublico.tsx`. **Si cambiás uno sin el
  otro, la copa salta al recargar** y nada falla. La fase va en un `useState` con
  inicializador perezoso: recalcularla en un re-render movería la copa de golpe, y como
  constante de módulo arrastraría la fase vieja al volver de `/admin`.
- **La curva va por fotograma, no en el shorthand.** 0 %, 50 % y 100 % son el centro; 25 % y
  75 %, los extremos. Con un `ease-in-out` global la copa se **frenaría en el centro** cada
  vuelta; con media senoide por tramo la velocidad es continua.
- **`prefers-reduced-motion`: QUIETA y en el centro**, por su propio `animation: none` fuera
  de capas, no por la manta de `0.01ms`. Y aunque la manta actuara, el último fotograma ES el
  centro. **`prefers-contrast: high`** la oculta junto con los pseudos del lienzo (con el mismo
  defecto de Chromium de arriba).
- **Apilamiento:** `z-0`, igual que los pseudos. Orden de árbol dentro de ese nivel:
  `::before` (halos) → copa → `::after` (letras). Todo por debajo del `relative z-10` de cada
  página, así que el **contrato de arriba no cambia**.
- **⚠ Va dentro de un `<div className="absolute inset-0 z-0 [clip-path:inset(0)]">`, y ese
  recorte es lo que la saca del pie.** Es el mismo caso que el `::before`: `fixed` dentro del
  contexto `z-10` de `main`, con un `<footer>` sin posicionar. Sin el recorte, al scrollear
  hasta abajo la copa se pinta **encima** del pie negro — medido: la silueta se ve clara, y
  `gray-400` del pie baja de 8,1:1 a 7,8:1. No rompe AA, rompe el encuadre de póster. Las 8
  capas viejas tenían el mismo defecto, tapado porque estaban medio fuera de pantalla.
  `clip-path` recorta también a los descendientes `fixed` —`overflow: hidden` **no**—, y no
  crea bloque contenedor, así que la copa sigue anclada a la ventana. **No lo subas a
  `main`**: recortaría también el lightbox de `/galeria`, que vive adentro. Verificado en
  Chromium; Safari y Firefox, no.
- **La retícula de puntos blancos del fondo se retiró en este mismo cambio y no vuelve**, a
  propósito: blanco al 3 % sobre azul sube la luminancia de toda la pantalla, y las letras de fondo
  ya hacen de textura. La trama que sigue en `BloqueSinTransmision`
  (`src/components/transmision/VisorTransmision.tsx`) es otra cosa: vive dentro del bloque, sobre
  su propio negro.

### Las letras de fondo (el `::after` de `.lqc-lienzo`)

**Hechas el 2026-09-16.** Reemplazan al mosaico de 19 rectángulos. Son el **wordmark LQC real
a escala de póster**, calibrado contra un póster oficial de la liga: **«Top Visión · Ronda 3»**,
del material de Instagram de LQC. Todo lo de esta sección se midió contra esa imagen; si se
retoca, se vuelve a medir contra ella, no a ojo.

> **El póster NO está versionado, a propósito.** Muestra los gamertags reales de diez jugadores
> con sus estadísticas, el repo es **público** e incluye menores inscritos: lo que entra al
> historial de git no se borra aunque la liga baje el post. La copia de trabajo vive en local
> como `docs/referencia-letras-lqc.jpg` y está en `.gitignore`. Para volver a calibrar, se pide
> el póster a la organización. **No lo commitees**, ni pixelado sin preguntar antes.

| | Valor | De dónde sale |
| --- | --- | --- |
| Forma | el path de `public/assets/2 LQC.png` vectorizado: 4 contornos, 71 puntos | difiere del PNG en el 0,68 % de los píxeles de su recuadro, comparando los dos ya condensados |
| Proporción | palabra de ancho/alto **1,64** (el logo es 2,96) | ajuste del wordmark sobre el fondo del póster, correlación 0,61 |
| Tamaño | `background-size: 112% auto`, centrada | en el póster la palabra es más ancha que el cuadro |
| Repetición | `repeat-y`, junta del **14 %** del alto de la letra | tile de 410 × 284 (letra de 250 + junta de 34) |
| Fase vertical | `calc(-0.397 * 112vw * 284 / 410)` | la del póster: arriba la base de una fila, debajo el arranque de la siguiente |
| Intensidad | `#0066ff` con `fill-opacity` **.065** | el techo medido, ver abajo |
| Peso | data-uri de **545 B** | la mitad que el mosaico (1 133 B) |

**Lo que parece un defecto y NO lo es:**

- **Está cortada por los costados.** Un wordmark gigante recortado es lenguaje de póster. (Con
  la **copa** no se acepta lo mismo: la copa es un objeto, y cortado a la mitad parece un error.)
- **En una pantalla horizontal no se lee «LQC» entero.** Cada letra mide más que la ventana y
  la máscara solo deja ver la parte de arriba: es textura de marca, a propósito. En móvil sí se
  leen las filas. Achicarla para que se lea la convierte en un logo de fondo, que es otra cosa.
- **No se desvanece a los costados.** El póster corta en seco; lo que se apaga es la iluminación
  de arriba hacia abajo, y ese papel lo hace la máscara vertical de siempre.

> **LA INTENSIDAD ES UN TECHO, NO UN GUSTO.** El póster tiene **1,10:1** entre letra y hueco
> (el 10,4 % de `#0066ff`). Acá encima pasa texto, y la regla es que **`gray-400` nunca baje de
> 5:1 en el PEOR punto**: la copa pasando justo sobre el píxel más claro del lienzo, donde se
> suman el halo cian y una letra. Se mide con la copa **en esa posición**, no en reposo (en
> reposo el número sale más optimista). Medido **en Chromium**, en 1440, 1920, 375 y 390 px. El
> margen es de 0,014, así que en Safari o Firefox el redondeo podría dejarlo apenas bajo 5:1
> (AA, 4,5:1, no corre riesgo):
>
> | alfa | letra/hueco | peor punto con copa |
> | --- | --- | --- |
> | 4 % (techo del mosaico viejo) | 1,035:1 | 5,15:1 |
> | **6,5 %** | **~1,058:1** | **5,01:1** |
> | 7 % | — | 4,996:1 ✗ |
> | 10,4 % (el póster) | 1,10:1 | 4,80:1 ✗ |
>
> **Tres cosas suman en ese píxel y cualquiera que se toque obliga a volver a medir:** el alfa
> de la copa (`opacity-[0.07]`), los halos del `::before` y el color de fondo de `main`. La
> luminancia media de la primera pantalla sube ~8 % respecto del mosaico.

**Una sola regla para todas las páginas, sin `:has()`.** Se evaluó apagar las letras donde el
hero ya lleva el logo LQC (Home, Torneos y Acerca) con `:has()` y un segundo SVG, y **se
descartó**. La hipótesis era que había «tres marcas en el mismo centro», pero medido: el
wordmark del logo del hero mide **~37–54 px** de alto en Home (desde el 2026-12-15 es un recorte
al contenido, `lqc-logo-recorte.webp` a `h-11 md:h-14`; antes eran ~21–32 px con el PNG cuadrado)
y **~14–24 px** en Torneos y Acerca
(`<HeroPagina>`, `h-16 md:h-24`: 56 y 96 px), porque el wordmark ocupa el 25 % del alto de su
PNG cuadrado, contra letras de **~260 px en móvil y ~970–1 300 px en escritorio** (1440–1920 px de
ancho; el alto de letra es 0,683 × el ancho de `main`), más separación de escala que el propio
póster (~8 a 1) salvo en Home en el teléfono, que desde el logo grande queda en ~7 a 1 (260 contra
37 px; medido a ojo, sin competir). **Lo que competía era
la copa**, de 405 px en el mismo centro, y a esta escala las letras ya la contienen. **No
reintroduzcas la regla condicional sin volver a mirar ese número.**

**Otras decisiones que se midieron y quedaron afuera** —para no repetirlas—:

- **Bloques rectangulares formando «LQC»** (el primer plan): era una aproximación hecha sin el
  póster. El original usa las letras reales.
- **Mover las letras en vertical para esquivar el logo:** la máscara está anclada a la primera
  pantalla. Arriba del logo hay 197 px fijos y las letras de aquel prototipo ya medían
  329–494 px en escritorio (las de hoy, más todavía); abajo, la máscara dejaba entre el 16 % y
  el 39 % de ellas.
- **Grano:** el póster lo tiene, pero `soft-light` sobre un lienzo casi negro es invisible por
  definición y `normal` sube la luminancia media. Mismo motivo que en el lienzo.

⚠ **La fase va en `vw` y el tamaño en `%` de `main`.** En escritorio `main` es el viewport
menos la barra de scroll, así que con una barra de 17 px la fase se corre ~5 px. En una textura
no se ve; no lo persigas como bug.

### La tira de datos (`TiraHud`)

**Hecha el 2026-09-15** como la línea monoespaciada de los pósters
(`QRO · MX · 20.59°N 100.39°W · 22°C · 21:47 CST (UTC-6)`). **Rediseñada el 2026-12-16**: al
dueño le resultaba críptica y apagada. Ahora son tres cajas `.hud-chaflan-chico` separadas por
rombos:

```
[● QUERÉTARO, MÉXICO  20.59°N 100.39°W] ◆ [🌡 TEMPERATURA 22 °C] ◆ [HORA DE QUERÉTARO (UTC-6) 15:47]
```

**La hora es el dato principal**: blanca, de 15 a 18 px, con el mismo rótulo y formato que el
panel de horarios de transmisión (`HorarioTransmisiones.tsx`); si uno cambia, el otro también.
Las etiquetas van en cian, a 12 px como mínimo (px absolutos), y las coordenadas en `lqc-200`
como dato secundario.

La monta **`LayoutPublico.tsx`, como primer hijo del `<main>`**. Un solo punto de inserción
cubre las **8** páginas públicas más el 404 en línea de `App.tsx`, y deja fuera a `/admin`
**por construcción** — sus rutas son hermanas del layout, no hijas. Y como el layout es el
elemento de la ruta padre, **React Router no lo desmonta al navegar**: el reloj y el sondeo
del clima se montan una vez. En cada página, cada clic del nav dispararía un fetch nuevo.

- **Lleva `relative z-10`, y no es decorativo.** Un hijo de `main` sin posicionar se pinta
  antes que los pseudos del lienzo y recibiría el lavado encima. Ver el contrato de
  apilamiento más arriba.
- **Al scrollear no hace nada, y eso es el efecto.** El header es `sticky` **y opaco**, así
  que la tira se mete debajo y se funde con su negro sin ser una segunda barra. Sin listener
  de scroll, sin animación ligada al scroll, sin segunda fuente de verdad de la altura del
  header.
  ⚠ **No lo «mejores» con `animation-timeline: scroll()`**: la manta de
  `prefers-reduced-motion` pone `animation-duration: 0.01ms !important` y a una animación de
  scroll no la acelera, la deja **plantada en su fotograma final** — quien reduce movimiento
  vería la tira colapsada para siempre.
- **Qué se ve según el ancho:**
  - **Debajo de 640 px:** `QUERÉTARO` · `22 °C` · `HORA (UTC-6) 15:47`, sin rombos ni líneas.
  - **Debajo de 360 px:** se cae también `(UTC-6)`, que sigue en el `sr-only`.
  - **Desde md:** aparece «, MÉXICO».
  - **Desde lg:** aparecen «TEMPERATURA» y las coordenadas.

  Cada rombo viaja con la caja que lo sigue, así que al ocultarse no queda colgando. Las cajas
  son `whitespace-nowrap` dentro de un `flex-wrap`: si algo no entra, envuelven y nunca
  desbordan. Tienen alto fijo por ancho (26, 28 o 30 px), así que ni la fuente ni el clima
  cambian el alto. **A 360 px sobra menos de un carácter**: cualquier texto que se sume a la
  caja de la hora la hace envolver.
- **Degradación DISTINTA a la de ATAK: acá no desaparece la sección.** Ubicación,
  coordenadas y hora son locales —constantes + `Intl`— y funcionan sin conexión. Si falla el
  clima se cae **solo ese segmento**. Nada de `--°C` ni «n/d»: un placeholder permanente es
  un mensaje de error disfrazado. En la primera carga, la caja de temperatura queda invisible
  ocupando su lugar.
- **Accesibilidad:** la línea visible va `aria-hidden` y al lado hay un `sr-only` con la
  forma larga en español. **Sin `aria-live`**: la hora cambia sola cada minuto y anunciarla
  sería interrumpir.
- **Detalles (2026-12-16), todos `aria-hidden` y sin datos nuevos:** una línea de 1 px a
  cada lado que se apaga hacia afuera (la gramática del kicker de `HeroPagina`), un punto
  cian que late antes de «QUERÉTARO», los dos puntos de la hora parpadeando y un filo inferior
  tenue con un barrido cada 8 s. Las tres animaciones (`tira-hud-*`, index.css) son solo
  `opacity`/`transform`, con el reposo en la regla (punto y dos puntos visibles, barrido
  invisible). **Las líneas no pueden mover el texto:** grilla
  `minmax(0,1fr) auto minmax(0,1fr)`, con las cajas en la columna del medio (`col-start-2`);
  las líneas solo se ven desde 640 px. El punto va dentro de la primera caja, en el flujo.
  **Pausa fuera de
  pantalla:** la tira pone `data-fuera-de-pantalla` en su `<div>` con su propio
  IntersectionObserver (no `<SeccionConPausa>`, que renderiza un `<section>`), sin
  `rootMargin`: el header ya hace de margen.

**Open-Meteo, sin API key, y es requisito duro** — esta SPA es estática y toda `VITE_*` viaja
en el bundle. `access-control-allow-origin: *`, verificado. Refresco de **15 min**, que es el
`interval: 900` del propio dato, quieto con la pestaña oculta y con una consulta al volver
(`useSondeoVisible`). `clima.ts` tiene el mismo contrato que `atak.ts`: nunca
lanza, nunca escribe en consola, todo fallo colapsa en `null`.

> **Las coordenadas son constantes NUESTRAS, no de la API.** La respuesta trae un
> `latitude`/`longitude` que son los del centro de su celda de grilla: se pidió
> `20.5888 / -100.3899` y contestó `20.56239 / -100.43347`, ~5 km al oeste. Leerlas de ahí
> «para no repetirlas» publicaría coordenadas equivocadas.

La hora **no** sale del clima aunque su respuesta traiga `utc_offset_seconds`: eso ataría la
hora a la red. Sale de `Intl` con `America/Mexico_City`. Detalle: `timezone_abbreviation` de
Open-Meteo devuelve `"GMT-6"`, y **`CST` solo lo da el locale `en-US`**. Desde el 2026-12-16
la tira ya no muestra la abreviatura, solo el offset. `horaQro.ts` sigue formateando en `en-US`
porque de ahí lee el día de la semana (`DIAS_EN_US`). México abolió el horario de verano en 2022,
así que el offset es constante (verificado en enero y julio).

**JetBrains Mono se carga desde el 2026-09-15.** `--font-mono` la declaraba desde el commit
inicial pero `index.html` solo pedía Inter y Orbitron, así que `font-mono` caía en la mono
del sistema y medía distinto en cada aparato. Va en las **dos** líneas de `index.html`
(`preload` y `stylesheet`): si difieren, se precarga un recurso que no se usa.

## Morado heredado — ya migrado

**No queda morado en el sitio.** Las 25 ocurrencias de `purple-*` que había en 6
archivos (`App.tsx`, `Home`, `Torneos`, `Acerca`, `Contacto`, `Galeria`) se
migraron a azul/cian el 2026-07-22. La verificación es
`grep -rnE "purple-[0-9]" src/` → **0 resultados** (la palabra sola aparece una vez, en el
comentario de `Header.tsx` que enuncia la regla).

Convenciones que dejó esa migración, a respetar en páginas nuevas:

- **Hero de página interior: `<HeroPagina>`** (`src/components/HeroPagina.tsx`, desde el
  2026-12-11). Lo usan las siete páginas interiores: Torneos, Galería, Acerca, Contacto,
  Reglamento, Carta y Registro. Es la gramática de la portada de Home en escala menor —kicker
  mono, palabra central en Orbitron 900 con eco en contorno, piso opcional entre marcas «//»—,
  con padding `pt-20 pb-12 md:py-28`. Props que cambian el resultado:
  - `logos`: logo + copa con `<LogoBrillo>` (glow `.brillo-hero`), decorativos (`alt=""`, la marca ya la dice el
    kicker): `h-16 md:h-24` el logo y `h-14 md:h-20` la copa. Solo Torneos.
  - `largo`: escala menor de la palabra central (`text-4xl sm:text-7xl lg:text-8xl` en vez de
    `text-5xl sm:text-7xl md:text-8xl`). Solo Reglamento: «Reglamento» no entra en la escala
    normal a 360 px. Las medidas por palabra están en el comentario del componente; una palabra
    más ancha que «Contacto» sin `largo`, o que «Reglamento» con él, pide volver a medir.
  - `subtitulo`: el piso entre «//». Carta («Carta» + «de jugador») y Registro («Registro» +
    «Otoño 2026»).
  - `children`: lo que va debajo de la descripción. Registro cerrado pasa ahí el correo
    de dudas; el aviso de cierre va en `entrada`.
  - `descripcionFicha` (2026-12-18): la descripción en ficha HUD (`.hud-chaflan-medio`,
    filetes laterales, Inter semibold blanca) en vez del párrafo gris, con las palabras
    clave envueltas en `<Resalte>` (exportado del mismo archivo; por eso `descripcion`
    acepta nodos). **Solo Torneos**: se probó en las siete páginas y en las descripciones
    largas (Acerca, Contacto, Reglamento, Registro) se volvía un bloque que le peleaba al
    título, y en las compactas (Carta, Registro) sumaba ~42 px a 375. Sirve para una frase
    corta que nombra cosas.
  - `entrada` (2026-12-28): la primera parte de la frase, en grande; `descripcion` pasa a ser lo que
    la sigue, en el mismo `<p>`. Activa el hero «Marcador»: título de `clamp(40px, 13vw, 112px)`,
    kicker de 12 px y menos aire. **Todas menos Torneos y Reglamento.** «Contacto» es la palabra más ancha
    medida a 320 px. Sin `entrada`, el hero no cambia.
  **Una página nueva usa `<HeroPagina>`**, no una copia del `<h1>` de Home ni el canon viejo
  (nota al final de esta viñeta). Las clases de las marcas «//» (`MARCA_HUD*`) viven en
  `src/components/marcaHud.ts`, compartidas con Home.
  *Nota histórica:* hasta el 2026-12-11 las páginas interiores llevaban un `<h1>` de
  `font-heading font-bold uppercase text-4xl sm:text-5xl md:text-7xl` con el degradado
  `from-blue-400 via-blue-300 to-lqc-accent`, glow por `text-shadow` y una línea divisoria
  debajo. Ya no lo usa ninguna página: no lo copies.
- **En el sitio público, quedan aparte solo Home y la 404.** Fuera de `LayoutPublico` hay
  otros `<h1>` propios, más sobrios y sin la gramática del hero: el de `ErrorBoundary.tsx`
  (envuelve toda la app) y los de `/admin` (`Login.tsx` y `Panel.tsx`).
  Home conserva su `<section>` de portada (logo y copa más grandes y con `alt`, «LQC» como
  palabra central, «Otoño 2026» entre las `MARCA_HUD` de `marcaHud.ts`), así que la lógica
  del `<h1>` está en dos copias: es deuda, migrar Home al componente más adelante. La 404
  (`src/App.tsx`) compone su `<h1>` con un «404» gigante y «Página no encontrada» en
  `titulo-seccion titulo-centrado`. Detalle de las dos en «Canon del título de hero».
- **CTA primario:** `from-lqc-700 to-lqc-500` con
  `hover:from-lqc-600 hover:to-lqc-400` y `shadow-blue-900/30`. Rampa dentro de
  la escala `lqc` (#003d99 → #0066ff): salto de luminancia visible y ~4.8:1 con
  texto blanco. **No terminar en `lqc-accent`** (#00d4ff da 1.8:1 con blanco).
  Si el CTA es un `<a>` y no un `<button>`, agregarle `text-white`: la regla base
  `a { color: #66a3ff }` de `index.css` no da contraste sobre azul.
- **Tarjetas oscuras de CTA:** `from-blue-950/30 to-lqc-900/20`.
- **Secundario reforzado** (`CLASE_VER_REGLAMENTO` en `Registro.tsx`): `bg-lqc-900/40`
  con `border-lqc-accent/40` y `text-lqc-accent`. Es para la acción principal **de una
  tarjeta** cuando la página ya tiene su CTA primario en otra parte: el gradiente del
  canon repetido dentro de una tarjeta empata al CTA real y deja de haber un solo camino
  obvio. Va con `sm:flex-1` en las dos acciones de la tarjeta, o el ancho lo decide el
  largo del texto y la principal puede terminar más angosta que la secundaria.
- Al necesitar cian, usar el token `lqc-accent` — nunca `cyan-*` ni un morado.

## Reglas de trabajo

1. **`npm run build` debe pasar sin errores de TypeScript antes de cualquier commit.**
   El script es `tsc -b && vite build`: si los tipos fallan, el build entero se corta.
   Ojo: que el build pase **no** garantiza que el formulario funcione — ver
   "Variables de entorno" más abajo.
2. Al **agregar o renombrar una página** hay que tocar **dos** lugares: la `<Route>`
   en `src/App.tsx` **y** el arreglo `navItems` en `src/components/layout/Header.tsx`.
   Olvidar el segundo es el error más fácil de cometer acá. El nav tiene hoy
   **6 ítems** (Inicio, Torneos, Galería, Acerca, Contacto, Registro).
   **Excepción vigente: `/reglamento`.** Es pública y vive en `LayoutPublico`, pero **no**
   está en `navItems`: se entra desde el bloque "Recursos" del pie. No es un olvido — con
   6 ítems el menú ya se quedó sin ancho en la franja `md` (768–1023px) y hubo que
   compactarlo, y «Reglamento» es la etiqueta más larga. Sumarla es una línea en `navItems`
   **más** una revisión del layout a 768px. Está anotado también en `App.tsx`, al lado de
   la ruta.
3. **No inventar contenido** (fechas, resultados, nombres de torneos, patrocinadores).
   Si falta un dato, marcarlo como pendiente y preguntar. Lo que ya está escrito y no
   tiene respaldo se oculta con `verificado: false` (ver la subsección siguiente).
4. Rama de trabajo: `main`. Remoto: `github.com/ChristianJair27/LQC`.
5. Fix mínimo: no refactorizar de más ni tocar lo no relacionado.

### Lo no verificado no se publica, pero no se borra (`verificado: false`)

Un dato sin respaldo (una cifra, un hito, una afirmación, una temporada entera) **no se
borra**: lleva `verificado: false` en su propio objeto y el render lo filtra. Restaurarlo
es cambiar ese booleano y nada más: ni tocar el JSX ni reponer datos. **Si después de
filtrar una sección queda vacía, se va entera con su encabezado**: nada de títulos
colgando sobre un hueco, listas vacías ni «0 temporadas». Hoy se usa en:

- **`src/pages/Contacto.tsx`**: `descripcion.verificado` dentro de cada canal (un campo
  suelto de una tarjeta que se queda va como `{ texto, verificado }`) y `COMO_SE_JUEGA.tarjetas` (la sección «Cómo se juega», antes «Ubicación»).
- **`src/pages/Acerca.tsx`**: `stats` (las cifras fijas) y `milestones` (los hitos
  2019-2025).
- **`src/lib/temporadas.ts`**: el archivo de temporadas cerradas. `verificado` es
  **obligatorio** en el tipo `Temporada`, y el filtro vive en un solo lugar: las páginas
  leen `temporadasVerificadas`, nunca `tournaments`.

**El archivo 2025 está oculto desde el 2026-12-10.** Las tres temporadas de
`temporadas.ts` (Otoño, Verano y Primavera 2025, con Galaxy Gaming, CROW GAMING y
Querétaro Warriors, sus fechas, equipos, premios y cifras) vienen de la **plantilla del
commit inicial `3566743` (2026-02-01)**, y la página y ATAK.GG arrancaron en 2026: no
tienen respaldo. Las tres llevan `false`, así que en `/torneos` no se pinta el archivo
(selector, temporada elegida, podio e historial: la página termina en «Resultados por
serie») y la línea de tiempo de `/acerca` queda solo con la ficha del split en curso, que
sale de ATAK; si ATAK no responde, tampoco se pinta «Hitos Importantes». Con una sola
temporada en `true` vuelve todo su bloque, y la temporada inicial del selector es la
primera verificada, no un literal.

## Cómo trabajar en este proyecto

- **Medí el alcance real antes de actuar.** Antes de delegar o cambiar algo,
  contá las ocurrencias con `grep`. **No confíes en los conteos escritos en la
  documentación**: este archivo decía "17 ocurrencias" de `purple-*` y el conteo
  real era **25**. La doc envejece; el código no miente.
- **Cambios mínimos, un propósito por vez.** Nada de refactors oportunistas
  mientras arreglás otra cosa.
- **Después de cada cambio, verificá con `npm run build`**: debe terminar con
  **0 warnings y 0 errores**. Un warning nuevo es un fallo, no ruido. La regla
  es sobre `npm run build`: `docker build` emite 2 warnings esperados de
  BuildKit (`SecretsUsedInArgOrEnv`) que **no** hay que silenciar — ver
  "Variables de entorno".
- **Verificación independiente.** El reporte de un agente no alcanza como prueba.
  Confirmá por tu cuenta con `grep`, con el build y **leyendo el diff**.
- **Un cambio de UI se verifica MIRÁNDOLO.** Corré `npm run capturas` y abrí la hoja.
  El build, el lint, los contrastes y las medidas pueden dar todos verde con la página
  rota: pasó el 2026-09-16 con la copa de fondo cortada por el borde, que ningún número
  detectó y que se vio de un vistazo. Los números dicen *qué* cambió; solo la imagen dice
  si está **bien**. Ver [Capturas antes/después](#capturas-antesdespués-npm-run-capturas).
- **Pasá los cambios visibles por el agente `revisor`** antes de commitear.
- **Un commit por propósito.** Nunca mezcles un fix de infraestructura con
  cambios de UI.
- **Mantené este archivo al día.** Si cambia un conteo o un canon de diseño,
  actualizalo **en el mismo commit** que introduce el cambio.

## Capturas antes/después (`npm run capturas`)

**Qué es.** `scripts/capturas.mjs` arma una **hoja de contactos**: para las 8 rutas
públicas y en dos anchos (1440 y 375), pone lado a lado cómo se veía la página **antes**
de tus cambios y cómo se ve **después**. Sale en `capturas/index.html` y se abre sola en
el navegador. La carpeta `capturas/` está en `.gitignore`: se regenera en cada corrida y
**nunca** se versiona.

**Cómo se corre.**

```bash
npm run capturas              # árbol de trabajo contra HEAD  ← el caso normal
npm run capturas -- HEAD~3    # contra otro commit
npm run capturas -- --no-abrir
```

**Tarda unos 4 minutos** (medido: 242 s con las 8 rutas en los dos anchos, de los que los
dos builds son unos 17). El resto es deliberado: son **tres cargas completas por celda**
—dos del «antes» para medir el piso de ruido, una del «después»— y cada carga espera a que
la página se asiente de verdad antes de disparar. La versión de `0db42bb` tardaba 871 s, y
la diferencia se iba casi toda en esperar imágenes lazy que nunca se pedían (ver «Solo cuentan
las imágenes que salen en la foto», abajo).

Construye los dos lados (el «antes» en un `git worktree` aparte, así tu árbol de trabajo no
se toca), los sirve a la vez en dos puertos y los recorre con un solo Chrome. Necesita
`playwright-core` —ya está como devDependency— y el **Chrome del sistema**; no descarga
ningún navegador.

**LA REGLA: un cambio de UI se aprueba MIRANDO la hoja, no leyendo números.** El
2026-09-16 el build, el lint, los contrastes y las medidas daban todos verde y la copa de
fondo estaba **cortada por el borde**. Ningún número lo detectó, y se vio de un vistazo al
abrir el navegador. La verificación de entonces sí sacaba capturas, pero las metía en un
Buffer, las convertía en estadísticas y las tiraba: nunca hubo una imagen que un humano
pudiera abrir. Los números dicen *qué* cambió; solo la imagen dice si está **bien**.
`npm run build` sigue siendo obligatorio — esto no lo reemplaza, lo completa.

**Tres reglas del script que no son negociables** (están comentadas en el código, cada una
pagada con un día de depuración):

1. **Nunca se guardan imágenes «golden» de referencia.** Los dos lados se generan siempre
   juntos, en la misma corrida y con el mismo Chrome. El navegador se autoactualiza y
   cambia cómo antialiasea: una referencia vieja compara dos Chromes distintos y el diff
   se llena de falsos positivos que parecen bugs.
2. **El sondeo de red se congela antes de capturar.** `/torneos` consulta ATAK en
   intervalos; si una respuesta cae entre dos capturas, la página repinta sola y el diff
   reporta un cambio que no causó tu código.
3. **El piso de ruido se mide, no se supone.** De cada ruta se toman **tres** fotos: dos
   del «antes» —que dan el ruido de base— y una del «después». El umbral para declarar un
   cambio real sale de esa medición, con un piso mínimo de 20 px por fila.
   **La segunda foto del «antes» es una carga NUEVA, no un segundo disparo sobre la misma
   página ya congelada.** Al principio era lo segundo, y así medía la repetibilidad del
   screenshot —que da cero— en vez de la varianza de carga a carga, que es la que de verdad
   contamina la comparación. Medía algo cierto y completamente inútil.

**Trampas que ya se pagaron acá, para no repetirlas:**

- **La copa de fondo se mueve con el reloj, así que hay que capturar con movimiento
  reducido.** `lqc-copa-deriva` (97 s) y `lqc-copa-balanceo` (61 s) son infinitas y su
  `animation-delay` negativo se calcula en JS desde la hora real —a propósito, para que la
  trayectoria sobreviva a los cambios de página—, o sea que la posición de la copa es
  función del momento en que mirás. Entre la captura del «antes» y la del «después» pasan
  segundos: la primera corrida de esta herramienta acusó **14 de 16 rutas «con cambios»**
  cuando el único cambio era el propio script. Fijar `currentTime` a mano no alcanza, porque
  cada carga arranca con un delay distinto. El contexto se abre con
  `reducedMotion: 'reduce'`, que el sitio ya implementa dejando la copa quieta y centrada.
  **Consecuencia: la hoja no sirve para revisar la animación en movimiento.** Para eso, a
  mano en el navegador.
- **La carga perezosa y el revelado por scroll se desactivan durante la captura.**
  `fullPage` fotografía más allá del viewport **sin** disparar el `IntersectionObserver`,
  así que `Reveal.tsx` capturaba sus bloques en su estado previo a la animación. El script
  reemplaza el observador por uno que declara todo visible apenas lo observan: es agnóstico
  de la librería y da el mismo resultado en los dos lados. **Eso no alcanza al
  `loading="lazy"` nativo**, que Chrome resuelve por dentro sin pasar por el observador, y
  que usan `/galeria`, el pie, Home y `/carta`. En `/galeria` de teléfono más de la mitad de
  las fotos salían como rectángulos vacíos **en los dos lados**. La celda sí salía marcada
  como no confiable, pero se le echó la culpa a la red; mirando la captura se vio que esas
  fotos nunca se habían pedido. El script pasa a `eager` las imágenes que salen en la foto.
  (Una versión anterior de esta viñeta decía que el observador arreglaba las fotos de la
  galería: era falso, la galería nunca usó uno.) Si aun así queda una imagen a medio bajar,
  la celda lo dice en la hoja (**«OJO: N imágenes sin terminar de cargar»**) en vez de
  fingir que la comparación vale.
- **No se fuerza `img.decode()`, a propósito.** El `revisor` vio, en una reproducción aparte,
  una foto de `/galeria` salir como rectángulo liso con `complete: true` (descargada pero sin
  decodificar), y propuso esperar la decodificación antes de disparar. En el pipeline real
  hizo lo contrario: la misma foto salía con **dos remuestreos distintos** entre cargas
  —90 070 px en la galería de teléfono, 287 en el logo del pie—, con o sin
  `decoding = 'sync'`. Sin él: ruido 0 en esas celdas y ninguna foto vacía en seis cargas
  revisadas. Si alguna vez ves una foto lisa con el recuento en 0, esa es la hipótesis a
  retomar, pero **medí antes de volver a meterlo**: un arreglo que sube el piso de ruido se
  traga los cambios reales de la celda entera.
- **El visor de PDF de `/reglamento` se captura con la caja pero sin el contenido.** El
  `<object>` lo pinta un plugin del navegador cuando quiere y no hay evento que avise: salía
  gris en una carga y azul en la siguiente, con un piso de ruido de 228 px que se comía
  cualquier cambio real de esa página. Se le pone `visibility: hidden`, que apaga el pintado
  **conservando la caja**, así que el marco, el tamaño y la posición del visor —que sí son
  nuestra UI— se siguen comparando. Lo que se deja de mirar es el PDF adentro.
- **Solo cuentan las imágenes que salen en la foto.** `/carta` monta el catálogo de
  campeones en una lista con scroll propio de 288 px (`max-h-72 overflow-y-auto`). Los iconos
  que quedan fuera de esa caja no aparecen en la captura, y como son lazy y nadie la
  scrollea, nunca se piden. El script los contaba igual: la celda salía **«OJO: 438 imágenes
  sin terminar de cargar»** (146 por carga, sumadas las tres) y cada carga esperaba dos
  vueltas de 33 s algo que no podía pasar, más de 6 minutos por corrida. Se le atribuyó al
  CDN de Riot y **era falso**; se descubrió mirando la captura, que no tenía ningún hueco.
  `__imagenesEnCaptura` descarta las imágenes recortadas por un ancestro que recorta en ese
  eje. Ante la duda —una imagen `absolute` o `fixed`, que puede escapar del recorte— cuenta:
  esperar de más cuesta segundos, contar de menos da un «todo cargado» falso.
- **El reloj de `TiraHud` cambia solo cada minuto, y está en todas las páginas.** Si el
  minuto avanza entre la captura del «antes» y la del «después», las ocho rutas acusan un
  cambio que no existe. El script inyecta un `Date` fijado en un único instante —la hora
  real del arranque, para que la hoja siga siendo creíble— de modo que los dos lados vean
  el mismo «ahora». Lo mismo cubre cualquier otra cosa que se derive del reloj.
- **La temperatura de `TiraHud` es un dato ajeno (Open-Meteo), y también está en todas las
  páginas.** El reloj fijo no la cubre. En la corrida que validaba la herramienta, `/galeria`
  en teléfono acusó «10 filas cambian»: el «antes» mostraba «22°C» y en el «después» la
  consulta falló y el segmento desapareció. Mismo remedio que el reloj: el script intercepta
  `api.open-meteo.com`, pide la temperatura **una vez por corrida** y sirve esa misma
  respuesta —o el mismo fallo— a los dos lados. Una vez **por URL**: si tu cambio toca la
  consulta de `src/lib/clima.ts`, el «después» recibe la suya. Efecto colateral: interceptar
  apaga la caché HTTP del contexto, y Supabase y Data Dragon se vuelven a bajar en cada
  carga; los tiempos de arriba ya lo incluyen.
- **Los `.env` no están en git, y `git worktree` solo saca lo versionado.** Sin copiarlos a
  mano, el lado «antes» se construye sin `VITE_SUPABASE_*` y `/galeria` cae a su estado de
  error mientras el «después» trae las fotos reales: el diff deja de comparar código y pasa
  a comparar entornos. El script los copia (`copiarEntorno`) y **avisa por consola si algún
  lado se construyó sin variables**. Si ves ese aviso, la hoja no es confiable.
- **Las rutas son `React.lazy`: cuando se dispara `load` el `<body>` todavía está vacío** y
  lo único montado es el spinner del Suspense. Sin esperar a que aparezca contenido, las
  capturas salen en blanco. Por eso `esperarAppRenderizada` espera a que haya texto —el
  spinner no tiene, así que no da falsos positivos— y a que el alto deje de moverse.
- **Todo bucle que corre dentro de la página lleva tope de vueltas.** `page.evaluate` no
  respeta los timeouts de Playwright: la primera versión se colgó quince minutos en
  `/carta` sin avanzar ni fallar.

**Cómo lee los veredictos de la hoja.** Cada celda dice una de estas cosas, y la diferencia
importa:

- **«sin cambios visibles»** — ni un píxel distinto.
- **«N filas cambian»** — cambio por encima del umbral. Mirá qué es.
- **«cambios muy chicos (N px) — miralo igual»** — hay diferencia pero no llega al umbral.
  Un ícono de 12 px o un borde de 1 px caen acá: el chip NO afirma que esté bien.
  Uno conocido: el wordmark del encabezado (`2 LQC.png`, 2000 px mostrado a 44) puede salir
  con el contorno rasterizado distinto entre dos cargas del mismo código. En la validación
  del 2026-09-17 dio 330 px entre las filas 33 y 47 en `/torneos` de escritorio, con el
  mismo dibujo a ojo. Si el chip cae solo ahí, es eso.
- **«la página crece/encoge N px»** y **«se ensancha N px (¿desborde horizontal?)»** — lo
  segundo es la pista de un desborde lateral, que es justo lo que el diff no vería solo,
  porque compara hasta el menor de los dos anchos.
- **«OJO: N imágenes sin terminar de cargar»** — el veredicto de esa celda no vale, diga lo
  que diga. Volvé a correrlo.

**Con el árbol limpio** (nada sin commitear) no hay «después» que comparar, así que el
script compara **HEAD contra HEAD~1** y lo avisa por consola.

**Lo que NO cubre.** `/admin` (está tras login y no es UI pública), los estados que piden
interacción (menú móvil abierto, formulario con errores, lightbox de la galería), la
animación en movimiento (se captura con movimiento reducido) y los datos ajenos que cambien
entre una carga y otra, salvo el clima, que se fija: lo de ATAK, Supabase y Data Dragon se
vuelve a pedir en cada carga. Para eso, mirá a mano.

## Trampas conocidas (técnicas)

- **`@theme` solo acepta custom properties planas.** Los tokens van como
  `--color-lqc-500: #0066ff;`, uno por línea — **nunca** con sintaxis de objeto
  anidada entre llaves. Esa forma no es CSS válido: no compila, no genera
  utilidades y la paleta queda inerte mientras el build parece funcionar.
- **Tailwind 4 escanea todo el repo**, incluidas `.claude/agent-memory/` y
  `docs/`. Los nombres de clase escritos **en prosa** (notas, documentación) se
  detectan como uso real y se cuelan al CSS de producción. Por eso
  `src/index.css` tiene `@source not "../.claude";` y
  `@source not "../**/*.md";` — **mantenelos**. Ojo con el glob: `../*.md` solo
  cubre los `.md` de la raíz; `../**/*.md` cubre la raíz **y** las subcarpetas.
- **La regla base `a { color: #66a3ff }`** de `index.css` pisa el color de
  cualquier enlace. Todo `<a>` que funcione como CTA necesita `text-white`
  explícito o el contraste falla (llega a bajar a ~1.9:1). Los `<button>` no
  tienen el problema: la regla base ya les da `color: white`.
- **La regla base aplica un gradiente a todo `<button>`**, y las utilidades de
  Tailwind solo pisan `background-color`, **no `background-image`**. Un botón
  secundario con `bg-black/50` igual se pinta con el gradiente completo y termina
  viéndose **más vívido que el CTA primario**. Los secundarios necesitan `bg-none`.
- **Canon del CTA primario:** `from-lqc-700 to-lqc-500` con
  `hover:from-lqc-600 hover:to-lqc-400`. Para un CTA con forma de botón que sea `<a>` o
  `<Link>`, usar `CLASE_CTA_PRIMARIO` / `CLASE_CTA_SECUNDARIO` de
  `src/components/clasesCta.ts` (Home, Torneos, Acerca y la 404): no copiar la cadena.
  **Excepción a propósito: `BotonTwitch.tsx`** (Home, «Transmisión en Vivo»), con diseño HUD
  propio (chaflán, hexágono, subtítulo; index.css, bloque «BOTÓN DE TWITCH»). Su relleno
  primario va `lqc-700 → lqc-600` y no a `lqc-500` porque el subtítulo `lqc-50` sobre
  `lqc-500` da 4,2:1. No «arreglarlo» de vuelta a `CLASE_CTA_PRIMARIO`.
  **Segunda excepción (2026-12-16): «Ver clasificación completa»** del bloque compacto de la
  portada (`Clasificacion.tsx`), que es `.boton-hud`, con el mismo chaflán. Es secundario y no
  usa `CLASE_CTA_SECUNDARIO`.
  **Tercera excepción (2026-12-19): «Ver en ATAK.GG»** de la tarjeta del split de `/torneos`,
  con las clases de BotonTwitch (`.hud-chaflan-medio`, `.boton-hud`, `.boton-barrido`) y la
  identidad de ATAK.GG (ver la excepción de paleta, arriba). Ya no usa `CLASE_CTA_SECUNDARIO`.
  La pastilla «Acceso administradores» del pie (2026-12-16) también es `.boton-hud`, pero no
  es un CTA: es discreta a propósito y no entra en este canon.
- **Canon del título de hero: `<HeroPagina>`** (`src/components/HeroPagina.tsx`, desde el
  2026-12-11). Lo usan las siete páginas interiores: Torneos (con `logos`), Reglamento (con
  `largo`) y, con `entrada`, Acerca, Contacto, Galería, Carta y Registro (estas dos, también con
  `subtitulo`). Props y medidas en la viñeta de
  `<HeroPagina>` de «Morado heredado — ya migrado». **Una página nueva usa el componente.**
  *Nota histórica:* el canon anterior —`font-heading font-bold uppercase text-4xl sm:text-5xl
  md:text-7xl`, degradado `from-blue-400 via-blue-300 to-lqc-accent`, glow por `text-shadow` y
  una línea divisoria `h-px w-40` debajo (`w-full` y alineada a la izquierda en Registro)— ya
  no lo usa ninguna página. Quedan aparte, a propósito, solo dos:
  - **Home, desde el 2026-12-07: es la portada.** No usa `<HeroPagina>`. Su `<h1>` se
    compone en tres pisos —«League Querétaro Championship» chico en `font-mono` cian, «LQC»
    gigante en Orbitron 900 con degradado blanco → `#8be9ff`, glow por `drop-shadow` y un eco en
    contorno azul detrás, y «Otoño 2026» en Orbitron 900 entre dos marcas «//»—, sin línea
    divisoria aparte (las líneas van a los costados de los pisos). Es la energía de
    `.titulo-seccion` sin usar la clase. La línea de arriba dice el nombre oficial y **no**
    «League of Legends»: el pie aclara que el evento no está afiliado con Riot. Trampas que el
    `<h1>` desarma y que vuelven si alguien lo «simplifica»: la base `h1` hereda degradado
    metálico, `color: transparent` y `text-shadow` a los `<span>` (de ahí `bg-none
    [text-shadow:none]`), y el `h1 { font-size }` del `@media (max-width: 768px)` le gana a
    cualquier `text-*` en el `<h1>` (de ahí que el tamaño vaya en cada piso). El texto visible
    ya no coincide con el `<title>`/OG de `index.html` («LQC | League Querétaro Championship»)
    palabra por palabra, pero dice lo mismo; `index.html` no tiene copia del `<h1>`.
  - **La 404 (`src/App.tsx`, desde el 2026-12-10).** Un «404» en Orbitron 900 a
    `text-[6.5rem] sm:text-[8rem] md:text-[10rem]` con degradado `from-blue-400 via-blue-300
    to-lqc-accent` y glow por `drop-shadow`, y debajo «Página no encontrada» en un `<span>` con
    `titulo-seccion titulo-centrado` (ver «Título de sección»). Desarma las mismas dos trampas
    que Home: `bg-none [text-shadow:none]` en el `<h1>` y el tamaño en cada `<span>`.
- **Un guard derivado de estado NO protege contra el doble clic.** Un
  `const ocupado = estado === 'x'` recién se vuelve true **después de un re-render**, así
  que si el handler hace `await` **antes** de tocar estado, un segundo clic entra por esa
  ventana y lanza la operación dos veces. Le pasó al uploader de galería: el `await` de
  `getSession()` estaba antes del cambio de estado y un doble clic subía el lote entero
  **dos veces**, con archivos y filas duplicados que hay que limpiar a mano. Se cierra con
  un **`useRef` puesto en la primera línea del handler, antes de cualquier `await`, y
  liberado en un `finally`**: un ref cambia en el acto y no espera al render.
- **«0 filas sin error» también aplica a DELETE y a Storage.** Ya estaba documentado para
  el UPDATE de archivado, y vale igual para los dos casos nuevos: un `.delete()` de
  PostgREST **no devuelve filas** si no se le encadena `.select(...)`, y
  `storage.remove()` puede volver con `error: null` **sin haber borrado nada** si la
  política del bucket no lo permite. En los dos hay que comprobar `data.length > 0`, no
  el `error`.
- **Un build verde puede salir con el formulario muerto.** Si faltan las
  variables de entorno de Supabase, `npm run build` **pasa igual** (0 errores,
  0 warnings) y el sitio se ve perfecto, pero `/registro` no guarda nada: el
  cliente devuelve `null` y el formulario muestra su error genérico. La única
  señal es el aviso `[LQC] Aviso: faltan variables de entorno …` que imprime
  `vite.config.ts`. **No lo pases por alto.** Detalle: sin credenciales Rollup
  elimina `supabase-js` entero como código muerto, así que ese build tampoco
  sirve para probar la ruta real (el chunk de `/registro` pasa de ~238 kB a
  ~25 kB).

### nginx: una carpeta de `public/` con el nombre de una ruta, y por qué `$uri/` no va

**Arreglado el 2026-09-16.** `/galeria` daba **403 en carga directa** —abrirla desde un link,
con F5 o escribiendo la URL— durante meses sin que nadie lo viera, porque navegando
**dentro** del sitio React cambia de ruta sin pedirle nada al servidor. Solo fallaba esa
ruta.

**La causa eran dos cosas juntas:**

1. `nginx.conf` tenía `try_files $uri $uri/ /index.html;`.
2. Existe `public/galeria/` —las fotos viejas de antes del bucket— y Vite la copia a
   `dist/galeria/`. O sea, en el servidor hay un **directorio real** con el mismo nombre que
   la ruta de React.

Con eso:

- **`/galeria/`**: `$uri` ya es ese directorio → nginx busca `galeria/index.html`, no
  existe, y sin `autoindex` responde **403**. Nunca llega al `/index.html` de la SPA.
- **`/galeria`**: `$uri/` encuentra el directorio → nginx manda **301 a
  `http://…/galeria/`** —`http` porque escucha en el 80 detrás del proxy (entonces el de Coolify; hoy Dokploy, ver
  «Despliegue del frontend»)—, el
  proxy lo sube a https y termina en el mismo 403.

> **REGLA: en `nginx.conf` va `try_files $uri $uri.html /index.html;` y NUNCA `$uri/`.** Una SPA no
> tiene directorios con su propio `index.html`; lo único que hace `$uri/` es meterse en las
> carpetas de assets y devolver 301/403 donde tendría que responder React. Es la forma que
> traen casi todos los ejemplos de «nginx para SPA» copiados de internet, y por eso es fácil
> de reintroducir. Si vuelve, `/galeria` se rompe al instante: la carpeta sigue ahí.

- **Con la regla puesta, una CARPETA homónima ya no rompe nada**, pero un **ARCHIVO** sí:
  `$uri` sirve primero lo que exista, así que un `public/carta` sin extensión taparía la ruta
  `/carta`. Antes de agregar algo en la raíz de `public/`, comparalo contra las `<Route>` de
  `App.tsx`.
- **No se reproduce en local.** `npm run dev` y `vite preview` no usan nginx: los dos
  responden `/galeria/` con la SPA y 200 (verificado). Para probar algo de nginx hay que
  construir la imagen con el `Dockerfile` y pedir las rutas **con `curl`, en carga
  directa y con y sin barra**. Clickear en el sitio no prueba nada.
- **Producción usa ESTE `nginx.conf`**: Dokploy construye `lqc-front-test` con el
  `Dockerfile` (ver «Despliegue del frontend»). Cuando prod estaba en Coolify se verificó
  desde afuera que no usaba la config que Coolify genera para Nixpacks: `/50x.html` se servía
  —la de Coolify lo marca `internal`— y `/50x` caía al index —la de Coolify probaría
  `$uri.html`—. En Dokploy esa prueba está por re-verificar.
- **Finales de línea.** En git `nginx.conf` está en **LF**, y así lo clona Dokploy desde GitHub. El CRLF
  que se ve en Windows lo pone `core.autocrlf=true` al hacer checkout. Ojo: `sed -i` de Git
  Bash convierte la copia de trabajo a LF sin avisar. Al commitear da igual, porque git
  guarda LF, pero `cat -A` lo delata.

#### Pendientes de nginx (detectados el 2026-09-16, sin tocar a propósito)

Salieron en la misma batería de pruebas y quedan **fuera** de ese arreglo. Cada uno va en su
propio commit, con su propio análisis:

1. **Un archivo que no existe responde el `index.html` con 200.** `/assets/no-existe.js`
   devuelve `200 text/html`: el mismo fallback que hace andar las rutas de React se lo
   aplica también a los assets. Es el más importante de los tres. Lo esperable, **sin
   verificar todavía**: un navegador con el `index.html` viejo en caché que pide un chunk
   con hash de un deploy anterior recibe HTML en vez de un 404, y la importación dinámica
   falla con un error de MIME en vez de uno de red. Antes de arreglarlo hay que ver qué hace
   hoy `ErrorBoundary.tsx` con un chunk que falla (tiene un botón de recarga manual) y cómo
   se cachea `index.html`.
2. **`/favicon.ico` devuelve la SPA** (200 `text/html`) por la misma vía: no existe en
   `public/` (`robots.txt` sí, desde el 2026-12-29). El favicon real es `/LOGO-COPA.ico`, declarado en `index.html`.
   Pero hay navegadores y lectores de feeds que piden `/favicon.ico` igual.
3. **`site.webmanifest` sale como `application/octet-stream`** en vez de
   `application/manifest+json`: los `mime.types` de nginx no conocen esa extensión.

### Animación y movimiento

- **CORS de canvas: `crossOrigin` antes de `.src`.** Para exportar el canvas a PNG, la
  imagen de Data Dragon debe cargarse con `img.crossOrigin = 'anonymous'` **asignado antes**
  de `img.src`. Si se asigna después (o se omite), el canvas queda *tainted* y `toBlob()` /
  `toDataURL()` **lanzan SecurityError**: el build no avisa, la carta se ve bien en pantalla
  y lo único que revienta es la descarga.
- **Glow reusable de 3 capas: no colgarlo de `.pill-marca`.** El glow son 3 capas y está
  pensado para reusarse. Si se acopla a `.pill-marca` solo funciona ahí y se rompe al
  reusarlo en otro elemento. Debe vivir como utilidad propia, independiente de esa clase.
- **Un glow que late se anima con `opacity`, no con `filter` (2026-12-15).** El de los logos del
  hero (`.brillo-hero`, vía `<LogoBrillo>`) era un keyframe que interpolaba tres `drop-shadow`:
  el filtro se recalcula en cada cuadro y cuesta más cuanto más grande la imagen. Ahora la
  `<img>` lleva el glow de reposo ESTÁTICO y una capa `::before` con la misma imagen y el glow
  extra del pico es lo único que se anima, solo en `opacity`. Se comparó píxel a píxel contra el
  ciclo viejo en Home, Torneos y Acerca. Ojo al medirlo: en Chrome de escritorio la traza no ve
  diferencia (también componía el `filter` animado en la GPU, sin `Paint` en el hilo
  principal); la ganancia es que la GPU deja de re-filtrar en cada cuadro, y en motores que
  repintan los filtros animados. Cualquier glow que respire nuevo va con este patrón.
- **`prefers-reduced-motion` acelera a 0.01ms, no apaga — y no cubre la animación por JS.**
  El reset típico pone `animation-duration: 0.01ms` (ver la manta en `index.css:595-603`),
  que **acelera** a casi-instantáneo pero **no desactiva**. Como es media query de CSS,
  cubre cualquier animación declarada en CSS —incluido el `<Reveal>`, cuyo JS solo agrega la
  clase `animate-slide-in-up` y deja la animación al CSS— pero **no toca lo animado por JS
  puro** (canvas, rAF/WAAPI): eso necesita su propio chequeo con
  `matchMedia('(prefers-reduced-motion: reduce)')`.
- **Fase continua con `animation-delay` negativo inline: el shorthand no la pisa, un cambio
  de valor sí la rompe.** El `style={{ animationDelay }}` de la copa de `LayoutPublico` gana
  sobre el `animation:` de la clase porque un estilo inline le gana a cualquier selector. Lo
  que la rompe es **recalcular** el delay con la animación en curso: el navegador reubica la
  animación en el acto y la copa salta. Por eso va en un inicializador perezoso de
  `useState`, y por eso los periodos duplicados entre CSS y TS tienen que coincidir.
- **Reveal seguro: el estado oculto va en el keyframe, nunca en una clase base
  `opacity-0`.** Si el `opacity: 0` inicial vive en una clase base y el observer no dispara
  (JS desactivado, error, elemento que nunca entra al viewport), el contenido queda
  **invisible para siempre**. El estado oculto debe vivir **dentro del keyframe**, de modo
  que el default sin animar sea *visible*.

### Policies de `jugadores`: seguras HOY solo porque no hay login de jugador (deuda P1)

Las policies RLS de `public.jugadores` para el rol `authenticated` son permisivas sin
filtro real:
- **SELECT** "Solo admins leen jugadores" → `qual = true` (VIVA: `authenticated` tiene
  GRANT SELECT, necesario para el embed `equipos → jugadores` del panel).
- **UPDATE** "Solo admins actualizan jugadores" → `qual = true, check = true` (MUERTA:
  el GRANT UPDATE de `authenticated` está revocado, así que hoy no habilita nada. La
  única escritura legítima es la RPC `editar_jugador`, SECURITY DEFINER).

Los nombres MIENTEN: no filtran por admin. La base **no tiene concepto de admin de LQC**;
los 3 usuarios de `auth.users` son staff de confianza (todos `@revolution505.com`), así
que "cualquier authenticated lee todo" == "los admins leen todo". El registro de jugadores
es anónimo (`anon` no tiene SELECT), así que ningún jugador tiene sesión.

**Por qué es seguro hoy:** no hay nadie no-staff con sesión autenticada. Verificado
2026-08-09: 3 usuarios en `auth.users`, todos admins creados por el equipo.
**Ojo (2026-12-10):** ese «nadie» no está garantizado, porque el registro de Auth sigue
abierto. Ver «RIESGO ACEPTADO: el registro de Supabase Auth está abierto».

**GATILLO (P1) — antes de habilitar CUALQUIER login de jugador/capitán:** crear una tabla
`app_admins(user_id uuid)` con los uuids del staff y cambiar AMBAS policies a
`USING (auth.uid() in (select user_id from app_admins))`. Sin esto, el día que un jugador
pueda autenticarse podrá leer `/rest/v1/jugadores?select=*` con su token (saltándose el
frontend por completo, vía la API REST de PostgREST) y sacar nombre + correo de TODOS los
inscritos, menores incluidos. Es cambio de modelo de auth → va probado en local primero
(Cabo B), no en caliente sobre prod.

### Cabo B — entorno local que espeje prod (MONTADO y verificado el 2026-09-26)

> **⚠ Por re-verificar (2026-12-14): todo lo de prod en esta subsección es de la etapa
> Coolify.** Supabase y el frontend se movieron a Dokploy (`192.168.1.202`, ver «Despliegue
> del frontend»), una IP que no aparece en la tabla de abajo. Quedan sin confirmar:
> - la tabla de servidores y el guardia de hostname;
> - la ruta `/data/coolify/services/dd3pab1anj2tgzmw5xt6nvxd/`;
> - los nombres de contenedor y de volumen con el uuid de Coolify
>   (`supabase-db-dd3pab1anj2tgzmw5xt6nvxd`, `dd3pab1anj2tgzmw5xt6nvxd_supabase-db-data`);
> - las rutas de backups (`/root/backups/lqc/`).
>
> No corras nada contra prod con esos nombres sin confirmarlos de nuevo en el servidor.
> Los nuevos todavía no están documentados. Lo del entorno local (CLI, `supabase/`) no cambia.

**⚠ Dos servidores con nombres parecidos. El ancla es el HOSTNAME, no el usuario ni la IP:**

| Dirección SSH | Hostname | Qué es |
| --- | --- | --- |
| `revolution505@192.168.1.98` | `revolutionserv` | **El de LQC**: Coolify, Supabase self-hosted, backend de ATAK. |
| `rev@192.168.1.92` | `revolution505` | **OTRO servidor** (Dokploy, classify, sonora-musicplayer). **Nada de LQC**: no tiene el contenedor `supabase-db-dd3pab1anj2tgzmw5xt6nvxd`. |

Todo comando de infra sobre prod lleva un **guardia de hostname** que aborta si no es el correcto:
`test \`hostname\` = revolutionserv && docker exec $(docker ps -q -f name=supabase-db-dd3pab1anj2tgzmw5xt6nvxd) ...`.
Para PowerShell 5, los comandos con redirección van dentro de `cmd /c '...'` con comillas simples:
el `>` de PowerShell guarda en UTF-16 y las comillas dobles se comen los backticks del guardia.

**Cómo está montado prod (verificado 2026-08-10, vía SSH a revolutionserv):**
Supabase self-hosted armado con el **compose oficial de Supabase vía Coolify** (NO
instalación a mano, NO el CLI de Supabase). Raíz del proyecto en el servidor:
`/data/coolify/services/dd3pab1anj2tgzmw5xt6nvxd/` (de root: el usuario SSH no lo lee; el
`roles.sql` se lee desde dentro del contenedor, en
`/docker-entrypoint-initdb.d/init-scripts/99-roles.sql`). Los scripts de init de la DB viven en
`volumes/db/` (roles.sql, jwt.sql, realtime.sql, webhooks.sql, pooler.sql, logs.sql, _supabase.sql);
`roles.sql` solo fija contraseñas de los roles de servicio (todas desde `POSTGRES_PASSWORD`), no grants ni atributos.
Datos físicos en el volumen Docker `dd3pab1anj2tgzmw5xt6nvxd_supabase-db-data`.

**Versiones exactas del stack de prod:**
- Postgres: supabase/postgres:15.8.1.085 (server_version 15.8)
- PostgREST: v14.6 · GoTrue (auth): v2.186.0 · Storage API: v1.44.2
- MinIO: ghcr.io/coollabsio/minio (fork de Coolify, NO el oficial — ojo al espejar Storage)
- Kong 3.9.1 · Studio 2026.03.16 · supavisor 2.7.4 · realtime v2.76.5 · edge-runtime v1.71.2

**Estrategia (elegida y ejecutada): CLI oficial de Supabase en local, portando esquema + roles.**
NO se replica el compose de Coolify. El objetivo es probar RLS/policies/RPCs/triggers ANTES de tocar prod.

**Cómo se usa el local (`C:\Dev\LQC`):**
- El CLI es devDependency (`supabase` **2.118.0**). Se corre con `npx supabase ...`; requiere Docker Desktop.
- `supabase/config.toml` lleva **`major_version = 15`**. El default del CLI 2.118 es **17**: sin ese cambio el local
  corre otro motor que prod. Con 15 el CLI levanta `supabase/postgres:15.8.1.085`, **idéntica** a prod.
- `npx supabase db start` levanta solo Postgres (puerto 54322; el resto del rango 54320-54329 está reservado).
- `npx supabase db reset` **reconstruye desde cero** con un solo comando: `roles.sql` de la imagen, luego
  `supabase/migrations/` en orden y por último `supabase/seed.sql`.
- Conéctate como **`postgres`** (contraseña de desarrollo local: `postgres`; solo existe en tu PC). **No** trabajes como
  `supabase_admin`: ve permisos que las migraciones no producen (así se falló en una primera carga manual).
- `supabase/verificar-superficie.sql` es una consulta **solo de lectura** (quién ejecuta qué, privilegios en tablas,
  RLS, policies, triggers, privilegios por defecto). Correrla en local y en prod y comparar es la prueba de que el
  espejo sigue fiel.

**Qué contiene `supabase/`:**
- `migrations/20260926000000_esquema_base_prod.sql` — baseline: `pg_dump --schema-only -n public` de prod (15.8), saneado.
- `migrations/20260926000100_permisos_como_prod.sql` — reproduce los permisos de prod (ver la trampa de abajo).
- `seed.sql` — datos **100% ficticios** (5 equipos «Prueba», correos `@ejemplo.invalid`), cargados por la RPC real
  `registrar_jugador`. **Nunca copiar datos de prod al seed**: hay menores y datos personales.
- `migrations/20260926000200_cerrar_escrituras_anon_y_funciones_de_trigger.sql` — cierre de permisos (ver «Hallazgos»).
  Trae su `ROLLBACK` en comentarios. `verificar-cierre.sql` son sus 15 pruebas (cada una en su transacción, terminan en ROLLBACK).
- **⚠ Las dos primeras migraciones (base y permisos) son SOLO para el local. NO se aplican en prod**, que ya lo tiene todo.
  Los cambios nuevos van en migraciones posteriores: se prueban aquí con antes/después, luego se aplican a mano en prod
  (el SQL editor de Supabase corre en autocommit) y se **verifica con `verificar-superficie.sql` en prod**, no con el «Success».
  El editor SQL de prod corre como `postgres` y aun así puede revocar sobre objetos de `supabase_admin` (verificado 2026-09-26).

**Desviaciones conocidas del local respecto de prod (todas medidas, ninguna otra):**
1. **Dueño de los objetos:** en prod son de `supabase_admin` (superusuario); en local, de `postgres`, porque el CLI migra
   como `postgres` y este no puede hacer `OWNER TO supabase_admin`. Las sentencias omitidas quedan comentadas con la marca
   `-- [LOCAL: omitido ...]`. Una `SECURITY DEFINER` de `postgres` salta la RLS igual (tiene `bypassrls`), pero no es superusuario.
2. **Privilegios por defecto de `supabase_admin` en `public`** siguen permisivos en local (el CLI no permite tocarlos).
   Los de `postgres`, que es quien crea objetos en las migraciones, quedaron cerrados como en prod.
3. **`pg_net` no está instalada** y `atak_enviar` es un **no-op** (solo emite un `NOTICE`, sin secreto ni HTTP):
   un registro de prueba jamás llega a ATAK real. `pg_trgm` se instala en `public`, igual que en prod.
4. **Solo se espeja el esquema `public`, y solo Postgres.** El dump fue `-n public` y `db start` no levanta Storage, Auth ni Kong:
   no están en el local `auth.users`, el bucket `galeria` ni las policies de `storage.objects`. Lo que dependa de ellos
   (login del panel, uploader de galería) NO se puede probar en este local.
5. Difieren además los privilegios por defecto del esquema `supabase_functions` (de la imagen; el proyecto no lo usa).

**⚠ Trampa: `pg_dump` no reproduce permisos que FALTAN.** Solo emite los que existen. La imagen local otorga todo a
`anon`/`authenticated` en cada objeto nuevo, y el dump no trae los `REVOKE` que en prod los quitaron. Sin la migración de
permisos, el local dejaba a `anon` ejecutar las 11 funciones y tocar las 5 tablas: **pruebas de seguridad falsas**. Tras
cualquier cambio de esquema, vuelve a medir con `verificar-superficie.sql` contra prod.

**⚠ Los dumps de prod traen SECRETOS.** El cuerpo de `atak_enviar` lleva el secreto del webhook de ATAK, y
`pg_db_role_setting` (`app.settings.jwt_secret`) expone el **JWT secret**. Los dumps viven **fuera del repo**
(`C:\Dev\LQC-dumps\`); nunca se commitean. Al inspeccionarlos, filtra por conteos/nombres, no imprimas cuerpos ni ajustes.
Ambos secretos y las credenciales de MinIO quedaron a la vista en una sesión de trabajo el 2026-09-26.
- ✅ **Secreto del webhook de ATAK: ROTADO el 2026-09-26** por Oscar junto con Kister (dato confirmado por ellos; no se
  probó con `net._http_response`). Un dump viejo que lo contenga ya no sirve.
- ✅ **JWT secret (con claves `anon`/`service_role`) y credenciales de MinIO: ROTADOS el 2026-09-26** por Oscar (dato
  confirmado por él; no verificado desde aquí). Solo Oscar y Kister usan esas claves. Con esto no queda ningún secreto
  de los expuestos ese día sin rotar.

**Hallazgos de la medición (2026-09-26):**
- ✅ **CERRADO en prod el 2026-09-26.** `anon` tenía INSERT/UPDATE/DELETE/TRUNCATE sobre `galeria_media` (la RLS contenía las tres primeras;
  TRUNCATE no pasa por RLS). Ahora solo tiene `SELECT`. Probado en local antes/después y verificado en prod con la foto de permisos.
- ✅ **CERRADO en prod el 2026-09-26.** `anon`/`authenticated` tenían EXECUTE sobre 3 funciones de trigger (`notificar_atak`,
  `notificar_atak_equipo`, `guardia_no_borrar_equipos`). PostgreSQL solo exige EXECUTE al CREAR el trigger, no al dispararlo:
  probado en local que archivar y restaurar equipos siguen disparando. (En prod NO se probó el disparo: llamaría a ATAK de verdad.)
- `galeria_media` **ya tiene policy de UPDATE en prod** (`galeria_media update authenticated`): las secciones que dicen «falta policy» están desactualizadas.
- `equipos.capitan_gamertag` es una **columna huérfana**: existe en prod, pero ninguna función ni el frontend la usan. El capitán vive en `capitan_nombre` (Riot ID) y `capitan_celular`.

## Variables de entorno

Un build **funcional** necesita las dos variables documentadas en `.env.example`:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY` — la clave **anon/publishable**, nunca la
  `service_role`: toda variable `VITE_*` se empaqueta en el bundle del navegador.

Se inyectan en **tiempo de build**, así que cambiarlas exige rebuildear. No hay
`.env` en el repo (está en `.gitignore`); copiá `.env.example` como `.env`.

**En Docker** van como build args (el `Dockerfile` las declara con `ARG` + `ENV`
en la etapa `builder`; Vite las lee de `process.env` vía `loadEnv`, sin que haga
falta generar un `.env`):

```bash
docker build \
  --build-arg VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co \
  --build-arg VITE_SUPABASE_ANON_KEY=tu-clave-anon \
  -t lqc-web .
```

Si se omiten, la imagen se construye igual y sale con el formulario muerto: el
aviso `[LQC]` en el log del build es la única señal. BuildKit avisa
`SecretsUsedInArgOrEnv` por el nombre `*_KEY`: es un falso positivo esperado
—la anon key es pública por diseño— y **no se silencia a propósito**, porque esa
misma regla es la que avisaría si alguien pusiera la `service_role`.

`.dockerignore` deja fuera `.env` y `.env.*` (también `.env.example`, que el
build no necesita), además de `node_modules`, `dist` y `.git`.

**En nixpacks** (la otra vía de deploy) no hay nada que declarar en
`nixpacks.toml`: alcanza con configurar las dos variables en el entorno de
**build** de la plataforma, porque `loadEnv` las toma de `process.env`. Si la
plataforma solo las inyecta en runtime, no sirven: este es un sitio estático y
para cuando corre nginx el bundle ya está compilado. Nunca hardcodearlas en
`nixpacks.toml`: quedarían commiteadas.

**Verificado (2026-07-23):** las variables ya están configuradas en el deploy y
se confirmó un **registro real de punta a punta** — una inscripción anónima desde
producción llegó a la tabla `inscripciones`. Por eso `/registro` ya es una página
normal del nav (está en `navItems`).

## Despliegue del frontend (Dokploy)

**Ya no es Coolify.** Desde diciembre de 2026 el frontend y Supabase están en **Dokploy**.
Este dato lo dio el organizador el 2026-12-14 y no se puede verificar desde el repo.

- **Panel:** `http://192.168.1.202:3000`, proyecto **LQC**.
- **App del frontend: `lqc-front-test`.** Se construye desde GitHub `ChristianJair27/LQC`,
  rama `main`, con el `Dockerfile` del repo, y por lo tanto con su `nginx.conf`.
- **Build args:** `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`, guardados en la pestaña
  **Environment** de esa app. Va solo la anon, **nunca** la `service_role` (ver «Variables
  de entorno»).
- **Dominio:** `lqc.revolution505.com` apunta a `lqc-front-test`, puerto 80, HTTP y sin
  certificado en Dokploy. El HTTPS lo termina Cloudflare.
- **Respaldo: `lqc-front`.** Es la app vieja migrada de Coolify, con la imagen fija
  `localhost:5000/rev505/lqc-front:dbeb73cd85da`, en `lqc-old.192.168.1.202.sslip.io`.
  **No borrarla antes de que pase una semana desde el cambio** (indicado el 2026-12-14).

**Flujo de release:**
1. Push a `main`.
2. **Deploy MANUAL** de `lqc-front-test` en Dokploy. El webhook de GitHub no alcanza la IP
   privada del servidor, así que el push solo no cambia producción.

**Reversa:** intercambiar los hosts de los dominios entre `lqc-front-test` y `lqc-front`.

## Comandos

```bash
npm run dev       # servidor de desarrollo (Vite)
npm run build     # tsc -b && vite build  ← la verificación obligatoria
npm run lint      # eslint
npm run preview   # sirve el build de producción
npm run capturas  # hoja de contactos ANTES/DESPUÉS ← la verificación de todo cambio de UI
```

## Equipo de agentes

Definidos en `.claude/agents/`:

- **cazador-bugs** — depuración: causa raíz, fix mínimo, verificación con build.
- **ui-diseno** — UI, layout, responsive y estilo, con el sistema de diseño de arriba.
- **contenido** — copy y textos en español.
- **revisor** — revisión de código de solo lectura, antes de commitear.

## Seguridad de la base — endurecimiento del 2026-09-18

### Qué se revocó y por qué
Se quitó EXECUTE a `anon` (y a PUBLIC) en cinco funciones de `public`:
`atak_enviar`, `armar_roster_atak`, `editar_jugador`, `purgar_equipo`,
`sincronizar_capitan`.

Motivo: la cadena `buscar_equipos(texto)` -> `armar_roster_atak(id)` permitía
a cualquiera con la anon key (va en el bundle) obtener nombre, correo,
celular, municipio, escolaridad y género de todos los jugadores inscritos,
sin sesión. Las policies "solo admins leen" NO protegían: esas funciones son
SECURITY DEFINER con dueño `supabase_admin` (superusuario), que se salta RLS
siempre. **El único candado real sobre una función SECURITY DEFINER es el
EXECUTE, no la policy.**

No romper esto: las llamadas internas (registrar_jugador -> sincronizar_capitan
-> atak_enviar) siguen funcionando porque corren con los permisos del dueño.

### Estado verificado ese día
- RLS activo en `equipos` y `jugadores`; `anon` NO tiene SELECT en ninguna.
- El INSERT de `anon` sobre ambas tablas es inofensivo hoy (no hay policy de
  INSERT) pero sobra; pendiente revocarlo.
- `authenticated` conserva lo que el panel usa: SELECT en ambas tablas,
  UPDATE en `equipos`, EXECUTE en `editar_jugador`. Nada más se le necesita.
- La service_role NO está en el frontend, ni en el repo, ni en el historial
  de ninguna rama (verificado decodificando JWT, no solo buscando texto).
- RutaProtegida protege /admin solo del lado del cliente. La barrera real son
  los grants.

### Integración con ATAK
- El secreto `X-LQC-Secret` se rotó el 2026-09-18 (quedó expuesto en logs de
  una sesión). Verificado funcionando de ambos lados.
- **`atak_enviar` dispara y se olvida**: usa `net.http_post` y nadie lee la
  respuesta. Cualquier fallo de la integración es invisible.
  Para diagnosticar: `select id, status_code, content, created from
  net._http_response order by created desc limit 10;`
  Leer SIEMPRE `content`, no solo `status_code`. Las filas expiran en horas.
- Falla encontrada: desde que el torneo pasó a fase `active` (ronda 1), ATAK
  rechazaba con 409 toda llamada a `/register`. Es decir, ninguna edición de
  nombre o correo hecha en el panel llegó a ATAK en ese periodo.
  Kister lo corrigió; con el torneo en marcha `/register` ahora responde:
  `player_updated` al corregir nombre/correo, y `player_added` al dar de alta
  un refuerzo en un equipo existente. Un equipo nuevo sigue dando 409 a
  propósito (el bracket ya está generado).
- **Trampa de `codesRefreshed`**: al agregar un jugador a un equipo existente,
  ATAK regenera los códigos de lobby y los devuelve en el cuerpo. Como nadie
  lee el cuerpo, esos códigos se pierden y el equipo se queda con uno que ya
  no sirve. Tras agregar a alguien, leer `content` de esa llamada y pasarle
  los códigos nuevos al capitán. No hacerlo justo antes de una partida.
- **La llave del upsert de ATAK es el gamertag.** Editarlo en LQC crearía un
  jugador nuevo en ATAK en vez de renombrarlo. Hoy es imposible por diseño:
  `editar_jugador` solo acepta las claves `correo` y `nombre`, y
  `authenticated` no tiene UPDATE sobre `jugadores`. No aflojar ninguna de
  las dos cosas sin hablar con Kister.

### RIESGO ACEPTADO: el registro de Supabase Auth está abierto (Oscar, 2026-12-10)

**Estado, verificado el 2026-12-10 en `GET /auth/v1/settings`:** `disable_signup: false`,
`external.email: true`, `external.phone: true`, `phone_autoconfirm: true`, `sms_provider: ""`.
Es decir: cualquiera puede crearse una cuenta, y por teléfono queda confirmada al instante sin
recibir ningún SMS. Hoy hay 3 cuentas en `auth.users`, todas de staff (dato reportado por
Oscar el 2026-12-10). Oscar decidió aceptar el riesgo y no cerrarlo todavía.

**Qué obtiene quien se registre.** Una cuenta nueva tiene el rol `authenticated`, el mismo
que el staff. La base no distingue admins (ver «Policies de `jugadores`» y los permisos de
`authenticated` en «Continuación (19 al 25 de septiembre de 2026)»). Con esa sola sesión:
- **Lee `jugadores` completo**, con nombres, gamertags y CORREOS: la policy de SELECT es
  `qual = true`.
- **Ejecuta `editar_jugador`**, que es SECURITY DEFINER y no verifica que quien llama sea
  admin: puede cambiar nombre y correo de cualquier jugador, y el cambio se propaga a ATAK.
- **Tiene UPDATE en `equipos`.**
- **Tiene INSERT y DELETE en `galeria_media` y en el bucket `galeria`.**

El argumento «es seguro porque no hay nadie no-staff con sesión», que sostiene esas
policies, depende de que NADIE pueda abrirse una sesión. Con el registro abierto, eso hoy
no está garantizado: solo se cumple porque nadie lo ha hecho.

**Gatillos: cualquiera de estos obliga a cerrarlo ANTES de seguir.**
1. Integrar `replace-player` de ATAK.
2. Habilitar cualquier login de jugador o capitán.
3. Abrir las inscripciones del siguiente split.

**Cómo cerrarlo.** En el servicio de Supabase (era de Coolify; hoy está en Dokploy y dónde se
editan sus variables está por re-verificar), `DISABLE_SIGNUP=true` y
`ENABLE_PHONE_SIGNUP=false`, y redeploy. Después, comprobarlo en `/auth/v1/settings`:
`disable_signup` tiene que dar `true` y `external.phone`, `false`. El sitio no depende del
registro: el único uso de Auth en el SPA es `signInWithPassword` (`src/pages/admin/Login.tsx`),
y el staff ya tiene sus cuentas. Al cerrarlo, contar `auth.users` y revisar que solo estén
las de staff. Si apareció alguna otra, se registró mientras estuvo abierto.

### Candado de inscripciones (2026-09-18)

Hay **dos interruptores** y hacen cosas distintas:

- `INSCRIPCIONES_ABIERTAS` en `src/lib/inscripciones.ts` — controla si el
  FORMULARIO se ve en el sitio. Cambiarlo requiere build y deploy.
- La fila de `public.configuracion` — controla si la BASE acepta registros.
  Es el candado real. Cambiarlo es un UPDATE, sin deploy.

`registrar_jugador` y `registrar_equipo` consultan la tabla como primer paso
y devuelven `{"ok":false,"error":"inscripciones_cerradas"}` si está en false.
Antes de esto, apagar el formulario NO cerraba la base: cualquiera con la
anon key podía seguir llamando las RPC.

La tabla tiene RLS activo y CERO permisos para `anon` y `authenticated`; solo
la leen las funciones, que corren como `supabase_admin`.

**Reabrir para un suplente tardío (sin deploy):**
```sql
update public.configuracion set inscripciones_abiertas = true, actualizado_en = now();
-- registrar al jugador por la RPC o por el formulario si está visible
update public.configuracion set inscripciones_abiertas = false, actualizado_en = now();
```

**⚠ Trampa al crear objetos en `public`:** hasta el 2026-09-25, los
privilegios por defecto concedían TODO a `anon` y `authenticated` en cada
tabla nueva; por eso `configuracion` se creó con su `revoke all` explícito.
Desde entonces el problema es el inverso: una tabla o función nueva nace SIN
permisos, y si el sitio debe usarla hay que concedérselos a mano. Ver
[«Continuación (19 al 25 de septiembre de 2026)»](#continuación-19-al-25-de-septiembre-de-2026).

Respaldo del estado previo de ambas funciones:
`respaldos/rpc-antes-del-candado-2026-09-18.sql`.

### Continuación (19 al 25 de septiembre de 2026)

**La tabla `inscripciones` era un rodeo del candado.** Es la tabla del modelo
viejo, anterior a la migración del 2026-07-29. No la usa ninguna parte del
frontend (verificado: cero `.from('inscripciones')` en `src/`), pero tenía
todos los grants para `anon` y `authenticated` —incluidos DELETE y TRUNCATE—
y una policy llamada «Cualquiera puede registrarse» de INSERT para `anon` con
`with_check: true`. O sea que cualquiera con la anon key podía hacer POST
directo a `/rest/v1/inscripciones`, saltándose por completo el candado de
`public.configuracion`, y cada INSERT disparaba `trg_notificar_atak` hacia
ATAK.

Lo que NO estaba expuesto: la lectura (el SELECT era solo para
`authenticated`) y el borrado (RLS lo bloqueaba por falta de policy). Las 12
filas con datos personales nunca fueron legibles desde fuera.

Cerrado con `revoke all ... from anon, authenticated` y borrando esa policy.
La policy se quitó además del revoke porque su nombre invita a reabrir el
hueco sin querer.

**Deuda de datos pendiente:** esas 12 filas siguen ahí con nombre, fecha de
nacimiento, celular y correo de gente real. Decidir si se archivan o se
borran; hoy son datos personales en una tabla muerta.

**`SET search_path` en las SECURITY DEFINER que no lo tenían.** Se le puso a
`atak_enviar`, `purgar_equipo` y `notificar_atak` con ALTER FUNCTION (no hace
falta reescribir el cuerpo, y así el secreto de `atak_enviar` no vuelve a
salir a la luz). Sin search_path fijo, una función SECURITY DEFINER de dueño
superusuario puede ser secuestrada por quien logre crear objetos en un esquema
que quede antes en la ruta de búsqueda. Verificado después: ninguna de las 10
SECURITY DEFINER de `public` tiene `proconfig` nulo.

**Privilegios por defecto: la raíz de casi todo lo anterior.** Hasta el
2026-09-25, `postgres` y `supabase_admin` concedían EXECUTE sobre cada función
nueva de `public` a `anon` y `authenticated`, y TODOS los privilegios sobre
cada tabla nueva. Por eso `armar_roster_atak` nació pública sin que nadie lo
decidiera. Corregido con ALTER DEFAULT PRIVILEGES para los dos roles, sobre
funciones y tablas. Las secuencias se dejaron como estaban a propósito.

⚠ **Esto cambia cómo se trabaja de aquí en adelante.** Una función nueva que
el sitio deba llamar necesita su `grant execute on function ... to anon;`
explícito, o el frontend truena con «permission denied for function». Lo mismo
para una tabla nueva que PostgREST deba ver. Exponer algo es ahora una
decisión, no un accidente. Si algo deja de funcionar tras crear un objeto
nuevo, revisa esto ANTES de buscar en otro lado.

**`registrar_equipo` ya no es pública.** El inventario del frontend encontró
exactamente tres llamadas `.rpc(`: `buscar_equipos`, `registrar_jugador` y
`editar_jugador`. `registrar_equipo` no la llama nadie — es resto del modelo
viejo. Se le revocó EXECUTE a `anon` y a PUBLIC. Sigue existiendo y se puede
llamar desde el editor SQL.

**Estado final de la superficie pública (verificado el 2026-09-25):**
- `anon` puede ejecutar: `registrar_jugador` y `buscar_equipos`. Nada más.
- `authenticated` puede ejecutar además `editar_jugador` y `registrar_equipo`,
  y sobre las tablas solo tiene SELECT en `equipos`/`jugadores` y UPDATE en
  `equipos`.
- `anon` no tiene ningún privilegio directo sobre `equipos`, `jugadores` ni
  `inscripciones`.

### Pendiente de esta línea de trabajo

1. **Validaciones de `registrar_equipo`, con gatillo.** No valida tope de 32
   equipos ni gamertag duplicado, a diferencia de `registrar_jugador`. Hoy no
   importa porque no está expuesta. **Antes de volver a darle EXECUTE a `anon`,
   ponerle las dos validaciones.**
2. **Las 12 filas de `inscripciones`** (ver arriba): decidir archivar o borrar.
3. **`atak_enviar` dispara y se olvida.** Debería registrar el código de
   respuesta, o al menos avisar cuando no sea 2xx. Hoy cualquier fallo de la
   integración es invisible; así estuvo semanas el 409 de la fase del torneo.
4. **Policies de `jugadores` / `app_admins`**, con su gatillo de siempre: antes
   de habilitar cualquier login de jugador o capitán.
5. **Cerrar el registro de Supabase Auth.** Es un riesgo aceptado (Oscar, 2026-12-10)
   con tres gatillos: integrar `replace-player`, habilitar un login de jugador o
   capitán, o abrir las inscripciones del siguiente split. Ver «RIESGO ACEPTADO: el
   registro de Supabase Auth está abierto».
