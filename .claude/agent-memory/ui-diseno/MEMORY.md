# Memoria — ui-diseno (LQC)

- [Migración sin morado](project_migracion-sin-morado.md) — el porqué de cada mapeo de color azul/cian; los patrones ya viven en AGENTS.md.
- [Verificar alcance con grep](feedback_verificar-alcance-con-grep.md) — los conteos de AGENTS.md envejecen; medir y pegar la salida de verificación.
- [Contraste y reglas base](feedback_contraste-y-reglas-base.md) — `<a>` hereda #66a3ff y `<button>` blanco; comprobar contraste antes de cerrar.
- [Canon de formularios](project_canon-formularios.md) — error en `rose`, selección con `lqc-accent`, controles con `peer sr-only`; reusar en formularios nuevos.
- [Panel admin: modo herramienta](project_admin-panel-tool-mode.md) — /admin es sobrio (font-sans, marca solo en detalles), distinto del modo póster público.
- [Acción en encabezado de tarjeta admin](project_admin-card-header-accion.md) — botón hermano (no anidado) en la banda del header: items-center, shrink-0, margen ≥ radio de esquina.
- [Feedback no textual → aria-live](project_admin-feedback-no-textual.md) — descargas/copiar/refrescar del panel necesitan región sr-only role="status" que anuncie el resultado.
- [Header md resuelto](project_deuda-header-md.md) — 6 ítems entran compactando nav+promo solo en md; un 7º exige remedir. lg intacto.
- [Lienzo de fondo en main](project_lienzo-fondo-main.md) — dos pseudos: `::before` fijo (halos) y `::after` absoluto (letras LQC); el grano quedó afuera por matemática de blending.
- [Medir con navegador real](feedback_medir-con-navegador-real.md) — alturas y solapamientos se miden con playwright-core + Chrome del sistema; ojo con el root de 14px a 375px.
- [Copy en tuteo mexicano](project_registro-espanol-tuteo.md) — el sitio usa "Recarga/inténtalo", no el voseo de mis instrucciones; no mezclar registros.
- [Pase visual Home + Torneos](project_pase-visual-home.md) — `titulo-seccion`, póster, hero en 3 pisos, trampas de reduced-motion; reusar.
- [HeroPagina](project_hero-pagina.md) — hero de las 7 interiores: props por página, `largo` (root 14px + max-w-5xl), `compacto`; Home es deuda.
- [Sin stash con autocrlf](feedback_no-stash-con-autocrlf.md) — stash/checkout reescriben en CRLF los archivos LF; comparar con `git show HEAD:ruta`.
- [Verificado y cifras vivas](project_verificado-y-cifras-vivas.md) — `verificado:false` + filter; cifras sin 0 de respaldo; grupos centrados con flex (no grid).
- [Logos de equipo](project_logos-equipos.md) — autoalojados; acento derivado/curado contra #01416c; placa, emblema al 60 %, 2-dope a 256.
- [Botón HUD con chaflán](project_boton-chaflan-hud.md) — BotonTwitch: borde evenodd 1px, foco en el <a> sin clip-path, hover con pointer fine.
- [Leer el JSON completo](feedback_leer-json-completo.md) — antes de afirmar qué trae una API, imprimir el objeto entero (error con teams[].logoUrl).
