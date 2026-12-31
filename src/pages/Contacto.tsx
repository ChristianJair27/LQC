import { useState } from 'react'
import {
  Mail, Facebook, Twitch, ChevronRight, ChevronDown,
  Route, Radio, Globe, MonitorPlay, Lock, ShieldCheck, UserPlus, ListChecks, ClipboardList,
  Users, MapPin, ScrollText, CircleDollarSign, Crown, Trophy, Lightbulb
} from 'lucide-react'
import { INSCRIPCIONES_ABIERTAS } from '../lib/inscripciones'
import { DISCORD_TEXTO, DISCORD_URL, TWITCH_TEXTO, TWITCH_URL } from '../lib/enlaces'
import HeroPagina from '../components/HeroPagina'
import IconoDiscord from '../components/IconoDiscord'
import { IconoFondo, IconoHexagonal, Letrero, Renglon, TextoConClaves, type Clave } from '../components/Marcador'
import { TONOS, type Tono } from '../components/tonos'
import CopaMascota from '../components/chat/CopaMascota'
import { ABRIR_CHAT } from '../components/chat/respuestas'
import { MARCADOR_FILA_TEXTO, MARCADOR_FILA_TITULO, MARCADOR_TEXTO } from '../components/clasesMarcador'

/* Una respuesta de las preguntas frecuentes, partida en sus ideas: cada una va en un <Renglon> con su
   icono. Se leen de corrido, así que juntas tienen que seguir siendo la respuesta completa. */
type Punto = { icono: typeof Mail | typeof IconoDiscord; tono: Tono; texto: string }

/* Las dos redacciones de la respuesta «¿Cómo nos inscribimos?», elegidas por
   INSCRIPCIONES_ABIERTAS.

   Nacieron así el 2026-08-25 corrigiendo un error del commit del cierre: ahí la respuesta
   quedó reescrita a mano, con un comentario que decía que el flag «no la alcanza por ser
   una cadena y no un bloque de JSX». Eso era falso —el flag gobierna cualquier expresión,
   no solo JSX— y tenía una consecuencia concreta: al reabrir, ESTA respuesta —la primera,
   la que el acordeón abre por defecto— habría seguido diciendo «cerradas» hasta que
   alguien se acordara de editarla.

   Van a nivel de módulo y no dentro de `faqs` para que las dos redacciones se lean juntas
   y ninguna quede escondida en un comentario, donde nada la verifica. */
const RESPUESTA_INSCRIPCION_ABIERTA: Punto[] = [
  { icono: UserPlus, tono: 'verde', texto: "Cada jugador se registra por su cuenta, desde la sección Registro del menú." },
  { icono: ListChecks, tono: 'cian', texto: "Al escribir el nombre del equipo aparecen los que ya están inscritos: si el tuyo está en la lista, elígelo de ahí para no crear uno repetido; si eres el primero de tu equipo, escribe el nombre y se crea con tu registro." },
  { icono: ClipboardList, tono: 'cian', texto: "Se piden Riot ID, nombre, fecha de nacimiento, celular, correo, municipio, escolaridad y género, más una casilla opcional para marcar quién es el capitán." },
  { icono: Users, tono: 'azul', texto: "Un equipo compite con 5 a 7 jugadores: los 5 primeros en registrarse quedan como titulares y del 6º en adelante como suplentes." }
]

const RESPUESTA_INSCRIPCION_CERRADA: Punto[] = [
  { icono: Lock, tono: 'rojo', texto: "Las inscripciones para el Split Otoño 2026 están cerradas." },
  { icono: ShieldCheck, tono: 'verde', texto: "Si tu equipo ya se registró, su lugar sigue en pie y no hay nada más que hacer desde aquí." },
  { icono: Mail, tono: 'cian', texto: "Si tienes dudas sobre un registro que ya enviaste, escríbenos a contactolqc@revolution505.com." }
]

/* Canales de contacto. Cada uno tiene destino REAL: la fila entera es el enlace, así que
   no hay ningún control que parezca accionable y no haga nada. Antes esta página ofrecía
   además un formulario que simulaba enviar —un setTimeout y una pantalla de "¡Mensaje
   Enviado!"— sin transmitir nada a ningún lado; se quitó, porque una consulta que el usuario
   cree enviada y nadie recibe es peor que no tener formulario.
   Las URLs se copian de Footer.tsx, que es donde viven. `externo` marca las que salen del
   sitio y necesitan target/rel; el mailto no abre pestaña.

   `descripcion` lleva su propio `verificado`: una afirmación que nadie respaldó no se
   publica, pero tampoco se borra. Con `false` la línea no se pinta y la fila sigue
   entera; restaurarla es cambiar el booleano.

   `tono` separa para qué sirve cada canal: verde donde te respondemos, cian donde sigues a la
   liga. Es la misma división que cuenta el párrafo de arriba de la lista. */
const canales: {
  icon: typeof Mail | typeof IconoDiscord
  titulo: string
  tono: Tono
  descripcion: { texto: string; verificado: boolean }
  valor: string
  accion: string
  href: string
  externo: boolean
  aria: string
}[] = [
  {
    icon: Mail,
    titulo: "Correo Electrónico",
    tono: 'verde',
    descripcion: { texto: "Respuesta en 24-48 horas", verificado: true },
    valor: "contactolqc@revolution505.com",
    accion: "Enviar correo",
    href: "mailto:contactolqc@revolution505.com",
    externo: false,
    /* El `aria` empieza SIEMPRE con el título visible: como pisa el nombre que saldría del
       contenido, si no lo incluyera incumpliría WCAG 2.5.3 (Label in Name) y quien navega
       por voz no podría activar la fila diciendo lo que lee en pantalla. */
    aria: "Correo electrónico: escribir a contactolqc@revolution505.com"
  },
  {
    icon: IconoDiscord,
    titulo: "Discord",
    tono: 'verde',
    /* «24/7» no tiene respaldo: nadie confirmó que el servidor tenga actividad o moderación
       a toda hora. */
    descripcion: { texto: "Comunidad activa 24/7", verificado: false },
    valor: DISCORD_TEXTO,
    accion: "Unirse al servidor",
    href: DISCORD_URL,
    externo: true,
    aria: "Discord: unirse al servidor de LQC (abre en pestaña nueva)"
  },
  {
    icon: Facebook,
    titulo: "Facebook",
    tono: 'cian',
    descripcion: { texto: "Página oficial de la liga", verificado: true },
    valor: "facebook.com/lolqrochampionship",
    accion: "Seguir la página",
    href: "https://www.facebook.com/lolqrochampionship/",
    externo: true,
    aria: "Facebook: ver la página de LQC (abre en pestaña nueva)"
  },
  {
    icon: Twitch,
    titulo: "Twitch",
    tono: 'cian',
    descripcion: { texto: "Transmisiones en vivo", verificado: true },
    valor: TWITCH_TEXTO,
    accion: "Ver el canal",
    href: TWITCH_URL,
    externo: true,
    aria: "Twitch: ver el canal de LQC (abre en pestaña nueva)"
  }
]

/* ===================================================================================
   TEXTO EDITABLE DE «CÓMO SE JUEGA». Para cambiar el copy de esa sección, se toca SOLO esto.
   ===================================================================================
   La liga no tiene sede fija: los partidos se juegan en línea y algunas ediciones suman un
   evento presencial. Por eso la sección dejó de llamarse «Ubicación» y ya no habla de un
   lugar: no hay dirección, sede ni mapa que publicar, y NO se inventan.

   Cada tarjeta lleva `verificado`: lo que nadie respaldó no se publica, pero tampoco se
   borra —se pinta solo lo que está en `true`, y restaurar una tarjeta es cambiar su
   booleano—. Las dos últimas vienen de la vieja sección «Ubicación» y al 2026-12-10 nadie
   había confirmado que la liga tenga un estudio de transmisión PROPIO, ni que su alcance
   cubra TODO el estado. */
const COMO_SE_JUEGA = {
  titulo: 'Cómo se juega',
  bajada:
    'El LQC tiene su base en Querétaro. No tenemos una sede fija: la liga se juega en línea y algunas ediciones suman un evento presencial.',
  /* Lo que va en negrita dentro de la bajada, escrito tal cual aparece en ella. */
  claves: ['No tenemos una sede fija:', ['en línea', 'cian'], ['evento presencial', 'verde']] as Clave[],
  tarjetas: [
    {
      icon: MonitorPlay,
      titulo: 'Online',
      tono: 'cian' as Tono,
      texto: 'Los partidos de liga se juegan en línea y se transmiten por Twitch.',
      verificado: true
    },
    {
      icon: Route,
      titulo: 'Presencial',
      tono: 'verde' as Tono,
      texto: 'Algunas ediciones incluyen evento en sede. La sede y la fecha se anuncian en Discord.',
      verificado: true
    },
    {
      icon: Radio,
      titulo: 'Estudio',
      tono: 'cian' as Tono,
      texto: 'Estudio de transmisión propio.',
      verificado: false
    },
    {
      icon: Globe,
      titulo: 'Cobertura',
      tono: 'verde' as Tono,
      texto: 'Cobertura en todo el estado de Querétaro.',
      verificado: false
    }
  ]
}
const tarjetasComoSeJuega = COMO_SE_JUEGA.tarjetas.filter((t) => t.verificado)

/* Columnas de la grilla de «Cómo se juega» según cuántas tarjetas quedan. Clases ENTERAS:
   Tailwind solo genera las que encuentra escritas. Una sola tarjeta no se estira a todo el
   ancho: se queda en un ancho de tarjeta. */
const COLUMNAS_COMO_SE_JUEGA = {
  1: 'sm:max-w-sm',
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-3'
} as const

export default function Contacto() {
  /* OJO: estas respuestas describen el modelo de registro, así que envejecen con él.
     Ya envejecieron una vez: hasta el 2026-07-30 esta FAQ decía que el capitán
     registraba al equipo entero en un solo envío, y siguió diciéndolo un rato después
     de que dejara de ser cierto. Hoy el modelo es individual —cada quien manda lo suyo
     y ELIGE su equipo de las sugerencias de `buscar_equipos`—.
     Los números del roster (5 a 7, 5 titulares) y la lista de campos que se piden son
     los de `src/pages/Registro.tsx` —MIN_JUGADORES, MAX_JUGADORES, TITULARES y los
     campos del payload— y los hace cumplir la RPC `registrar_jugador`. Si cambian ahí,
     hay que tocarlos acá y en la tarjeta CTA de Home.tsx: son tres copias en prosa que
     nada sincroniza.

     La regla de residencia sale del REGLAMENTO, no del código: residentes del estado de
     Querétaro con hasta 2 foráneos que residan en México. Se enuncia tal cual y se
     remite al documento sin resumirla más, y eso es deliberado. El reglamento SÍ define
     «jugador local» —haber vivido en Querétaro al menos 6 meses en los últimos «3-5
     años», y 10 años si ya jugó la liga—, pero ese rango está sin cerrar y choca con su
     propia definición de foráneo («quien no resida en el Estado»), que no es la misma
     prueba. Los organizadores lo van a aclarar. Hasta entonces, parafrasearlo acá es
     elegir por ellos. NO lo resumas.

     Antes de afirmar CUALQUIER cosa sobre el reglamento, leelo — se extrae con:
       pdftotext -layout -enc UTF-8 public/reglamento-lqc-2026.pdf salida.txt
     (Verificado el 2026-07-29. `pdftotext` viene con Git for Windows. Descomprimir los
     streams a mano NO sirve: las fuentes van en subconjunto y el texto sale como
     índices de glifo.)

     Qué dice hoy sobre cifras, para no inventar ni quedarse corto: inicio 25/08/2026,
     gran final 28/11/2026, «máximo de 32 equipos» y «Premiación — Por definir». O sea
     que fechas y cupo SÍ tienen fuente y los premios NO: nunca publicar un monto. */
  /* `claves`: los tramos que van resaltados en cada respuesta, escritos tal cual aparecen en ella
     (ver <TextoConClaves>). Si una clave contiene a otra, la larga va primero. */
  /* `tono`: el color de la pregunta (ver tonos.ts). El de la inscripción sale del mismo interruptor
     que su respuesta: rojo cerradas, verde abiertas. */
  const faqs: { question: string; tono: Tono; answer: Punto[]; claves: Clave[] }[] = [
    {
      /* La ÚNICA respuesta que depende del estado de la convocatoria. Se queda PRIMERA —es
         la que el acordeón abre por defecto (ver el estado de más abajo)— justamente por
         eso: quien llega buscando cómo inscribirse tiene que toparse con el cierre antes
         que con cualquier otra cosa. Las dos redacciones están arriba, a nivel de módulo. */
      question: "¿Cómo nos inscribimos?",
      tono: INSCRIPCIONES_ABIERTAS ? 'verde' : 'rojo',
      answer: INSCRIPCIONES_ABIERTAS
        ? RESPUESTA_INSCRIPCION_ABIERTA
        : RESPUESTA_INSCRIPCION_CERRADA,
      claves: INSCRIPCIONES_ABIERTAS
        ? ['sección Registro', '5 a 7 jugadores']
        : [['cerradas', 'rojo'], ['su lugar sigue en pie', 'verde'], 'contactolqc@revolution505.com']
    },
    {
      question: "¿Cuáles son los requisitos para participar?",
      tono: 'azul',
      answer: [
        { icono: Users, tono: 'azul', texto: "Tener al menos 16 años cumplidos y formar un equipo de 5 a 7 jugadores: 5 titulares y 2 suplentes opcionales." },
        { icono: MapPin, tono: 'cian', texto: "El equipo debe estar conformado por residentes del estado de Querétaro, y puede incluir hasta 2 integrantes foráneos siempre que residan en México." },
        { icono: ScrollText, tono: 'verde', texto: "Qué cuenta como jugador local lo define el reglamento oficial, que está enlazado en el pie del sitio: revísalo antes de armar el equipo." }
      ],
      claves: ['16 años cumplidos', '5 a 7 jugadores', '2 integrantes foráneos', 'reglamento oficial']
    },
    {
      question: "¿Hay algún costo de inscripción?",
      tono: 'ambar',
      answer: [
        { icono: CircleDollarSign, tono: 'ambar', texto: "Sí: $500 MXN por equipo, no por jugador." },
        { icono: Crown, tono: 'ambar', texto: "Es un solo pago que realiza el capitán por transferencia, con el nombre del equipo como concepto." },
        ...(INSCRIPCIONES_ABIERTAS
          ? []
          : [{ icono: Lock, tono: 'rojo' as Tono, texto: "Las inscripciones están cerradas: los datos para pagar se publican cuando se reabran." }])
      ],
      claves: [['cerradas', 'rojo'], ['$500 MXN por equipo', 'ambar'], ['un solo pago', 'ambar'], ['nombre del equipo', 'ambar']]
    },
    {
      question: "¿Dónde se transmiten los partidos?",
      tono: 'cian',
      answer: [{ icono: Twitch, tono: 'cian', texto: `Los encuentros oficiales se transmiten en vivo por ${TWITCH_TEXTO}.` }],
      claves: [TWITCH_TEXTO]
    },
    /* Esta respuesta ya NO repite la regla del reglamento 2026. La sección «Restricciones y
       Modalidad de Juego» del PDF dice que el torneo es online con final PRESENCIAL
       OBLIGATORIA, que el TOP 4 debe confirmar su participación y que no presentarse es
       abandono. Pero la modalidad de la final varía por edición, así que el FAQ solo dice lo
       que vale siempre: fase regular y Play Offs online («Play Offs» es palabra del PDF) y la
       final online o presencial, anunciada en Discord. Mismo criterio que «Cómo se juega» aquí
       y en Acerca. Si una edición fija la modalidad, esa regla vive en su reglamento, no acá. */
    {
      question: "¿El torneo es online o presencial?",
      tono: 'cian',
      answer: [
        { icono: MonitorPlay, tono: 'cian', texto: "La fase regular y los Play Offs se juegan online." },
        { icono: Trophy, tono: 'ambar', texto: "La gran final puede ser online o presencial según la edición;" },
        { icono: IconoDiscord, tono: 'verde', texto: "la modalidad y, si es presencial, la sede se anuncian en Discord." }
      ],
      claves: [['online o presencial', 'ambar'], 'online', ['Discord', 'verde']]
    }
  ]

  /* Qué pregunta está abierta, por índice. Arranca en 0 —«¿Cómo nos inscribimos?»— porque es
     la que trae a la mayoría a esta página y la más larga de las cuatro.
     Un solo índice y no un conjunto: el acordeón es de apertura única, así que abrir una cierra
     la anterior. `null` es «todas cerradas», el estado al que se llega pulsando la abierta.
     Este es el ÚNICO estado del archivo; antes no había ninguno. */
  const [faqAbierta, setFaqAbierta] = useState<number | null>(0)

  return (
    <div className="min-h-screen text-white">
      <div className="relative z-10">
        {/* La promesa, en una placa (ver placa.css). */}
        <HeroPagina
          kicker="League Querétaro Championship"
          titulo="Contacto"
          entrada={
            <>
              <span className="block [text-shadow:0_2px_0_#0057db,0_8px_12px_rgba(0,0,0,0.7)]">
                Estamos aquí para
              </span>{' '}
              <span
                data-tono="cian"
                className="placa placa-solida mt-[12px] inline-block px-[14px] py-[12px] text-[length:clamp(17px,5.4vw,34px)] font-black uppercase leading-[1.1] text-white md:mt-[16px] md:px-[34px] md:py-[16px]"
              >
                resolver tus dudas<span className="sr-only">,</span>
              </span>
            </>
          }
          descripcion={
            <span className="flex flex-wrap items-center justify-center gap-x-[12px] gap-y-[10px] pt-[4px] font-semibold text-white">
              <Letrero piezas={[{ icono: Lightbulb, colorIcono: 'text-lqc-accent', color: 'bg-lqc-600', texto: 'recibir propuestas' }]} />{' '}
              y ayudarte a formar parte de la{' '}
              <Letrero piezas={[{ icono: Users, colorIcono: 'text-green-300', color: 'bg-green-800', texto: 'comunidad competitiva' }]} />{' '}
              de Querétaro.
            </span>
          }
        />

        {/* Canales de contacto: el camino principal de la página desde que no hay
            formulario. La fila ENTERA es el <a>, así que el área clickeable es toda ella y la
            línea de acción es un <span>, no un botón que no hace nada. */}
        <section className="py-[30px] md:py-14">
          <div className="container mx-auto px-6 max-w-6xl">
            <h2 className="titulo-marcador">Canales oficiales</h2>
            {/* Para qué sirve cada canal, con los iconos y el color de sus tarjetas de abajo. */}
            <p className="mt-[18px] grid grid-cols-[minmax(0,1fr)] gap-[12px] md:mt-6 md:grid-cols-2 md:gap-7">
              {[
                {
                  tono: 'verde' as const,
                  iconos: [Mail, IconoDiscord],
                  texto: (
                    <>
                      Por correo y Discord{' '}
                      <strong className="font-extrabold text-green-400">respondemos normalmente en <span className="whitespace-nowrap">24-48 horas</span></strong>.
                    </>
                  )
                },
                {
                  tono: 'cian' as const,
                  iconos: [Facebook, Twitch],
                  texto: (
                    <>
                      En Facebook y Twitch puedes{' '}
                      <strong className="font-extrabold text-lqc-accent">seguir a la liga</strong>.
                    </>
                  )
                }
              ].map(({ tono, iconos, texto }) => (
                <span key={tono} data-tono={tono} className="placa placa-chica flex items-center gap-[12px] p-[12px] md:gap-[16px] md:p-[16px]">
                  <span className="flex shrink-0 gap-[6px]" aria-hidden="true">
                    {iconos.map((Icono, i) => (
                      <span key={i} className="hueco grid size-[40px] place-items-center max-[359px]:size-[34px] md:size-[46px]">
                        <Icono className={`size-[21px] md:size-[24px] ${TONOS[tono].texto}`} />
                      </span>
                    ))}
                  </span>
                  <span className="min-w-0 text-[15px] font-semibold leading-[1.45] text-white md:text-[17px]">{texto} </span>
                </span>
              ))}
            </p>

            {/* Dos columnas como máximo, también en `lg`: con cuatro, el correo y
                «facebook.com/lolqrochampionship» no entran en un renglón. */}
            <div className="mt-[22px] grid gap-[18px] md:mt-8 md:grid-cols-2 md:gap-7">
              {canales.map((canal) => (
                <div
                  key={canal.titulo}
                  data-tono={canal.tono}
                  className="placa group min-w-0 transition-transform duration-200 pointer-fine:hover:-translate-y-[5px]"
                >
                {/* El mismo icono, enorme y apenas visible: llena el ancho de la placa. */}
                <span className="placa-recorte" aria-hidden="true">
                  <canal.icon
                    className={`absolute -right-[18px] top-1/2 size-[150px] -translate-y-1/2 -rotate-12 opacity-[0.13] md:right-[4px] md:size-[210px] ${TONOS[canal.tono].texto}`}
                  />
                </span>
                <a
                  href={canal.href}
                  {...(canal.externo
                    ? { target: '_blank', rel: 'noopener noreferrer' }
                    : {})}
                  aria-label={canal.aria}
                  /* `after:hidden` mata la barra de gradiente que la regla base `a::after` de
                     index.css dibuja en hover. `text-white` es obligatorio porque la regla base
                     `a { color: #66a3ff }` pisaría el color de todo el contenido. El anillo de foco
                     va explícito porque, sin la barra de hover, tabulando solo quedaría el outline
                     del navegador sobre fondo oscuro.
                     `min-w-0` evita el desborde: un ítem de grid tiene `min-width: auto` y el correo
                     estiraría la columna.
                     Dos filas: el icono con el texto, y la acción debajo del texto. La primera se
                     lleva lo que sobra (`1fr`), así que en dos columnas las acciones de una misma
                     fila quedan a la misma altura aunque Discord no tenga descripción. */
                  className="after:hidden grid h-full min-w-0 grid-cols-[auto_minmax(0,1fr)] grid-rows-[1fr_auto] items-center gap-x-[16px] p-[16px] text-white max-[359px]:gap-x-[12px] max-[359px]:p-[13px] md:gap-x-[22px] md:p-[26px] focus-visible:outline-hidden focus-visible:inset-ring-2 focus-visible:inset-ring-white"
                >
                  <span
                    aria-hidden="true"
                    data-tono={canal.tono}
                    className="placa placa-solida grid size-[56px] place-items-center max-[359px]:size-[46px] md:size-[78px]"
                  >
                    <canal.icon className="size-[29px] text-white [stroke-width:2.2] drop-shadow-[0_2px_1px_rgba(0,0,0,0.4)] max-[359px]:size-[25px] md:size-[40px]" />
                  </span>
                  <div className="@container min-w-0">
                    <h3 className="font-heading text-[19px] font-extrabold leading-[1.2] tracking-normal text-white md:text-[25px]">
                      {canal.titulo}
                    </h3>
                    {canal.descripcion.verificado && (
                      <p className={`mt-[3px] text-[13px] font-semibold leading-[1.4] md:text-[15px] ${TONOS[canal.tono].suave}`}>
                        {canal.descripcion.texto}
                      </p>
                    )}
                    {/* La dirección va SIEMPRE en un renglón: la más larga,
                        «facebook.com/lolqrochampionship», mide 16,9 em, así que `5.8cqi` (de la
                        columna, que es contenedor) la achica lo justo donde no entra. A 320 queda
                        en ~12,7 px. `break-words` es la red si una dirección nueva mide más. */}
                    <div className="mt-[3px] break-words text-[length:min(15px,5.8cqi)] font-semibold leading-[1.35] text-white md:text-[length:min(18px,5.8cqi)]">
                      {canal.valor}
                    </div>
                  </div>
                  <span data-tono={canal.tono}
                    className="placa placa-solida col-span-2 mt-[16px] inline-flex min-h-[46px] items-center justify-between gap-[6px] px-[16px] md:col-span-1 md:col-start-2 md:justify-self-start font-heading text-[14px] font-extrabold uppercase leading-none text-white md:mt-[18px] md:px-[20px] md:text-[16px]">
                    {canal.accion}
                    <ChevronRight
                      className="size-[18px] shrink-0 transition-transform duration-300 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </span>
                </a>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ACÁ NO HAY «HORARIOS DE ATENCIÓN». Se fue la sección entera y con ella el array
            `supportHours` que la alimentaba, que no lo usaba nadie más — dejarlo habría hecho
            fallar a `tsc` por variable sin leer.
            También se fue su párrafo de cierre, que prometía respuesta «al siguiente día
            hábil». Ese dato ya no lo promete nadie; lo que sí queda dicho, y con fuente en la
            propia fila, es el «Respuesta en 24-48 horas» del correo. */}

        {/* FAQs. Sin fondo tintado: las secciones las separa el título con su raya. */}
        <section className="py-[30px] md:py-14">
          <div className="container mx-auto px-6 max-w-6xl">
            <h2 className="titulo-marcador">Preguntas Frecuentes</h2>

            {/* Acordeón de apertura única. Antes eran cuatro tarjetas siempre abiertas: la
                primera respuesta sola mide unos 640 caracteres, así que la sección obligaba a
                scrollear un muro de texto para llegar a la pregunta que uno traía.
                Cómo está armado, y por qué así:
                · La cabecera es un <button> DENTRO del <h3>, no un <h3> con onClick. El botón
                  es lo que le da a la cabecera su rol, su foco por teclado y su activación con
                  Enter y Espacio sin escribir un solo manejador; el <h3> mantiene el esquema de
                  encabezados para quien navega saltando de título en título.
                · `aria-expanded` dice si está abierta y `aria-controls` apunta al panel. El
                  panel NUNCA se desmonta —colapsa a alto cero— porque un `aria-controls` que
                  apunta a un id ausente no es válido; es la misma advertencia que documenta el
                  desplegable de ListaInscripciones.tsx.
                · La animación va con `grid-template-rows` de 0fr a 1fr sobre un hijo con
                  `overflow-hidden`. Es el único modo de animar hacia «alto automático» en CSS:
                  una transición de `height` necesita un valor concreto, y un `max-height`
                  estimado o corta el texto o deja un retardo visible al cerrar.
                · Colapsado también lleva `invisible`, que lo saca del árbol de accesibilidad.
                  Sin eso, un lector de pantalla leería las cuatro respuestas de corrido aunque
                  en pantalla se vean cerradas, que es justo lo que el acordeón viene a evitar.
                  `visibility` transiciona de forma discreta: al abrir cambia de inmediato y al
                  cerrar espera a que termine el colapso, que es el orden que uno quiere.
                La regla global de `prefers-reduced-motion` de index.css desactiva las dos
                transiciones sola. */}
            <div className="mt-[22px] md:mt-8 lg:grid lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-8">
            <div className="grid content-start gap-[13px] md:gap-4">
              {faqs.map((faq, index) => {
                const abierta = faqAbierta === index
                const idPanel = `faq-panel-${index}`
                const idCabecera = `faq-cabecera-${index}`

                return (
                  <div key={faq.question} data-tono={faq.tono} className="placa min-w-0">
                    {/* La abierta se enciende en su color, con su número enorme de fondo: una capa que
                        aparece por `opacity`. */}
                    <span
                      aria-hidden="true"
                      className={`placa-recorte bg-gradient-to-r to-transparent transition-opacity duration-300 ${TONOS[faq.tono].fondo} ${
                        abierta ? 'opacity-100' : 'opacity-0'
                      }`}
                    >
                      <span
                        className={`absolute -bottom-[22px] right-[14px] font-heading text-[150px] font-black leading-none opacity-[0.09] md:text-[190px] ${TONOS[faq.tono].texto}`}
                      >
                        {index + 1}
                      </span>
                    </span>
                    <h3 className="relative">
                      {/* Neutraliza lo que index.css le pone a todo <button>: el gradiente azul
                          de fondo (`bg-none`), el borde de 2px (`border-0`), el radio propio
                          (`rounded-none`) y el salto con halo del hover. Los rellenos llevan `!`
                          porque el `button { padding }` del `@media (max-width: 768px)` está fuera
                          de capas y le gana a las utilidades; por lo mismo el tamaño del texto va
                          en los <span> y no en el botón.

                          EL FOCO: `focus:outline-hidden` apaga el outline de la base, que incluye
                          `:focus` a secas y se quedaba puesto al hacer clic. Va `outline-hidden` y
                          no `outline-none` porque en Tailwind 4 este último compila a
                          `outline-style: none` a secas y dejaría sin nada al modo de alto contraste
                          de Windows. `focus-visible:inset-ring-2` repone el indicador SOLO para
                          teclado, por dentro de la fila. */}
                      <button
                        type="button"
                        id={idCabecera}
                        aria-expanded={abierta}
                        aria-controls={idPanel}
                        onClick={() => setFaqAbierta(abierta ? null : index)}
                        className={`flex w-full items-center gap-[12px] rounded-none border-0 bg-none py-[14px]! pl-[14px]! pr-[14px]! text-left tracking-normal text-white hover:[transform:none] hover:shadow-none focus:outline-hidden focus-visible:inset-ring-2 focus-visible:inset-ring-lqc-accent/70 md:gap-5 md:px-[20px]! md:py-[18px]!`}
                      >
                        <span
                          aria-hidden="true"
                          className={`hueco grid size-[42px] shrink-0 place-items-center text-[22px] font-black leading-none md:size-[52px] md:text-[28px] ${TONOS[faq.tono].texto}`}
                        >
                          {index + 1}
                        </span>
                        <span className="min-w-0 flex-1 text-[16px] font-bold leading-[1.35] md:text-[20px]">
                          {faq.question}
                        </span>
                        <ChevronDown
                          aria-hidden="true"
                          className={`size-[22px] shrink-0 transition-transform duration-300 ${TONOS[faq.tono].texto} ${
                            abierta ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                    </h3>

                    <div
                      id={idPanel}
                      role="region"
                      aria-labelledby={idCabecera}
                      className={`relative grid transition-all duration-300 ease-out ${
                        abierta ? 'grid-rows-[1fr] visible' : 'grid-rows-[0fr] invisible'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <p className="grid grid-cols-[minmax(0,1fr)] gap-[10px] px-[14px] pb-[18px] md:pb-[24px] md:pl-[92px] md:pr-12">
                          {faq.answer.map((punto) => (
                            <Renglon key={punto.texto} icono={punto.icono} tono={punto.tono}>
                              <TextoConClaves
                                texto={punto.texto}
                                claves={faq.claves}
                                clase="font-bold text-[#5fe6ff]"
                              />
                            </Renglon>
                          ))}
                        </p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

              {/* Solo desde `lg`, donde el acordeón dejaba un tercio vacío: abre el mismo chat que el
                  botón flotante. En teléfono sobra, el botón ya está en pantalla. */}
              <div
                data-tono="azul"
                className="placa hidden flex-col items-center justify-center px-[24px] pb-[28px] pt-[30px] text-center lg:flex"
              >
                <span
                  className="absolute inset-x-[10px] top-1/2 -z-1 h-[280px] -translate-y-[72%] rounded-full bg-[radial-gradient(closest-side,rgba(0,212,255,0.45),transparent)]"
                  aria-hidden="true"
                />
                <CopaMascota className="h-[160px] w-[150px] drop-shadow-[0_14px_12px_rgba(0,0,0,0.55)]" />
                <p className="mt-[20px] font-heading text-[21px] font-extrabold leading-[1.25] text-white">
                  ¿No está tu duda?
                </p>
                <p className="mt-[8px] text-[16px] leading-[1.5] text-lqc-50">
                  La Copa contesta más preguntas de la liga y del reglamento.
                </p>
                <span data-tono="cian" className="placa placa-solida mt-[18px] block w-full">
                  <button
                    type="button"
                    onClick={() => window.dispatchEvent(new Event(ABRIR_CHAT))}
                    className="min-h-[50px] w-full rounded-none border-0 bg-none px-[12px]! py-[8px]! text-[15px] font-extrabold text-white hover:[transform:none] hover:shadow-none focus:outline-hidden focus-visible:inset-ring-2 focus-visible:inset-ring-white"
                  >
                    Preguntarle
                  </button>
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Cómo se juega. Fue «Ubicación» hasta el 2026-12-14. Antes de eso fue una grilla con
            un PLACEHOLDER DE MAPA —una caja 4:3 vacía con un pin gigante— y un «Centro de
            operaciones LQC», que se fueron porque sugerían un lugar que no existe: la liga NO
            tiene sede fija. Ahora la sección dice cómo se juega —en línea, y a veces en sede—
            en dos filas con hexágono, sin dirección, sede ni mapa.
            Todo el texto vive en `COMO_SE_JUEGA`, arriba del componente, para editarlo sin
            tocar el JSX. La grilla toma tantas columnas como tarjetas verificadas queden. */}
        <section className="py-[30px] md:pt-14 md:pb-20">
          <div className="container mx-auto px-6 max-w-6xl">
            <h2 className="titulo-marcador">{COMO_SE_JUEGA.titulo}</h2>
            <p className={`mt-[14px] max-w-3xl ${MARCADOR_TEXTO}`}>
              <TextoConClaves
                texto={COMO_SE_JUEGA.bajada}
                claves={COMO_SE_JUEGA.claves}
                clase="font-bold text-white"
              />
            </p>

            {tarjetasComoSeJuega.length > 0 && (
              <div className={`mt-[22px] grid gap-[18px] md:mt-8 md:gap-7 ${COLUMNAS_COMO_SE_JUEGA[Math.min(tarjetasComoSeJuega.length, 3) as 1 | 2 | 3]}`}>
                {tarjetasComoSeJuega.map(({ icon: Icono, titulo, texto, tono }) => (
                  <div
                    key={titulo}
                    data-tono={tono}
                    className="placa flex items-center gap-[16px] p-[18px] md:gap-[24px] md:p-[30px]"
                  >
                    <IconoFondo icono={Icono} tono={tono} />
                    <IconoHexagonal icono={Icono} tono={tono} relieve />
                    <div className="min-w-0">
                      <h3 className={MARCADOR_FILA_TITULO}>{titulo}</h3>
                      <p className={MARCADOR_FILA_TEXTO}>{texto}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        
      </div>
    </div>
  )
}