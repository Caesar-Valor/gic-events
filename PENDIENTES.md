# Pendientes del cliente

Datos que faltan. En el código aparecen como `TODO(cliente)`.

## Material

- [x] `material-cliente/` recibido (logo-oscuro, logo-claro, membrete, swatches-digital.svg). El logo se vectoriza desde `logo-oscuro.png`; `logo-claro.png` (gris claro sobre blanco) solo sirve de respaldo.
- [ ] Logo de laurel (pie de página y CTA): no viene en el material oficial; se sigue usando el del sitio actual. Pedir el archivo en alta calidad.
- [ ] Logo en vector (SVG, AI o PDF) y el logo con laurel en alta calidad
- [x] Paleta oficial digital (Swatches Digital.svg): recibida
- [x] Tema: se aprobó el rediseño con el manual de marca y la paleta de la ropa del equipo (rama `rediseno-marca`). La versión anterior queda en la rama `version-calco`.
- [ ] Fotos originales en alta resolución, organizadas por tipo de evento
- [ ] Fotos adicionales para el hero (con una sola foto queda fija; con dos o más pasa a slider con fundido)
- [ ] Texto de la historia (desde 2020) para Nosotros y fotos del equipo actualizadas
- [ ] Canal de YouTube o videos
- [ ] **Subir el video a YouTube** y poner el enlace en `PUBLIC_VIDEO_URL` (el lightbox ya acepta YouTube o MP4).
- [ ] Enlace de Facebook
- [ ] Acceso al dominio gicevents.com.do

## Rediseño de marca

- [ ] **Logo en chocolate:** ¿se puede usar el logo en chocolate `#583827` para que combine con la nueva paleta? Hoy se usan los colores oficiales: claro `#CDC9C3` y oscuro `#54483B`.
- [ ] **Agregados sobre la propuesta aprobada (mostrárselos al cliente):**
  - sección **Testimonios** (entre Galería y Equipo, banda champán, un testimonio a la vez);
  - botón **"Ver video"** junto a los filtros de la galería, que abre el video promocional.
  - **intro sin flores azules** (pedido del dueño: «se ve muy infantil»): marco fino caqui tipo invitación, firma del logo, línea y lema que se abren desde el centro, y un telón chocolate + champán que sube y descubre la foto del hero (≈ 4 s en total, antes 5,4 s).
- [ ] Encabezado sólido: el brief pedía fondo `#F2F2F2` (tono del manual); se usa el marfil `#F7F3EE` de la paleta del equipo para no sumar un sexto color. Confirmar.

### Textos propuestos, falta aprobación del cliente

Todos están en `docs/traduccion-revision.md` con su traducción.

- Encabezado y menú: «Cotizar evento», «Menú», «Cerrar»; navegación Nosotros · Servicios · Galería · Equipo · Contacto.
- Pie de página: «Events & Wedding Planners en República Dominicana.», «Navegación», «Síguenos», «© {año} GIC Events & Weddings. Todos los derechos reservados.»
- Intro: «Events & Wedding Planners · República Dominicana» (igual en ES y EN), «Saltar intro» / «Skip intro».
- Inicio: «Creando momentos memorables» (H1), «Cotizar mi evento», «Ver nuestro trabajo», «Conócenos».
- Valores: **Disciplina** «Cronogramas, ensayos y logística resueltos antes del gran día.» · **Detalle** «Cada proveedor, cada mesa y cada flor, revisados por nuestro equipo.» · **Elegancia** «Diseños sobrios y atemporales que se sienten tuyos.»
- Contadores en minúscula: «bodas por año», «bautizos», «baby showers», «cumpleaños».
- Servicios: «Nuestros servicios», «Del primer boceto al último invitado: diseñamos, coordinamos y servimos cada parte de tu evento.», «Cotizar este servicio»; títulos «Diseño y decoración», «Catering y coctelería».
- Galería: «Momentos inolvidables», «Ver video». Equipo: «Un equipo que cuida cada detalle», «Conoce al equipo».
- Cotizador: «Cotiza tu evento», «Cuéntanos qué celebras y te enviaremos una propuesta a tu medida. Son tres pasos.», pasos «Evento · Fecha · Contacto», «¿Qué celebras?», «¿Cuándo y dónde?», «¿Cómo te contactamos?», «Continuar», «Atrás», «Nueva solicitud», «Elige un tipo de evento para continuar.» y la nota automática «Me interesa el servicio de {servicio}.».
- [ ] Horario de atención mostrado en el cotizador: «8:00 a.m. – 5:00 p.m.» (sale del sitio actual). Confirmar días (¿lunes a viernes? ¿sábados?).
- La página /nueva-solicitud usa ahora el mismo bloque que el inicio; el título anterior «¿Te interesa uno de nuestros servicios? ¡Contáctanos!» se reemplazó por «Cotiza tu evento».
- Los botones del paso 1 usan los tipos de evento del sitio actual («Propuesta de Matrimonio», «Baby Shower/Gender Reveal», «Fiestas corporativas»); la propuesta mostraba «Propuesta de matrimonio», «Baby shower / Gender reveal», «Fiesta corporativa». Confirmar cuál prefiere.
- Subtítulo del hero (dice qué hacen y dónde, también ayuda en Google): «Planificación de bodas y eventos sociales y corporativos en República Dominicana.» / «Wedding, social and corporate event planning in the Dominican Republic.»
- Primer mensaje de WhatsApp según la página: inicio «Hola, GIC Events. Vi su página web y quiero información para mi evento.»; equipo «…Conocí a su equipo en la página web…»; contacto «Hola, GIC Events. Prefiero contarles de mi evento por aquí.»
- Página 404: «Esta página no existe», «Puede que el enlace esté mal escrito o que la página haya cambiado de dirección.», «Ir al inicio», «Cotizar evento».

### Mejoras después de la fase E

- [ ] **Tiempo de respuesta:** ¿pueden prometer «Respondemos en menos de 24 horas»? Si sí, se agrega junto al cotizador (no se puso sin confirmar).
- [ ] **Analítica:** crear el sitio en Cloudflare Web Analytics (gratis, sin cookies) y poner el token en `PUBLIC_CF_ANALYTICS_TOKEN`. Sin token no se carga nada.
- [ ] **Datos para Google (JSON-LD del inicio):** faltan los días de atención, la dirección (si tienen oficina) y el Facebook para completarlos.
- [ ] Contenido que pide material del cliente: galería real por tipo de evento, historias de bodas, más testimonios, el resto del equipo (la foto grupal tiene 6 personas).

### Fase E (control de calidad)

- [ ] **Páginas legales:** el sitio actual no tiene ninguna. Como el formulario recoge nombre, correo y WhatsApp, conviene una **Política de privacidad** (y quizá Términos). Falta el texto del cliente o de su abogado; no se inventó. Cuando llegue, se arma con la cabecera champán de `PageHeader`.
- [ ] **Fotos del equipo en mayor resolución:** las de Gabriela y Lissann miden 381 × 518 px (bajadas del sitio actual). Se ven bien a ese tamaño, pero en pantallas retina se notan suaves. Pedir los originales.
- [ ] **Lighthouse en el dominio real:** medido en local (móvil simulado): accesibilidad, buenas prácticas y SEO en 100 en todas las páginas; rendimiento 97–99 en Equipo y Contacto, 90–92 en el inicio. El inicio en inglés dio entre 65 y 92 por ruido de la máquina (con la CPU controlada mide igual que el español). La intro es la parte más pesada del inicio. Repetir con PageSpeed Insights cuando el sitio esté publicado.
- Fotos que dejaron de usarse con el rediseño (testimonios, fondos, `hero-gabriela-abraham.jpg`, etc.): movidas a `originales/fotos-sin-uso/` (fuera de git); siguen en el historial y en la rama `version-calco`.

## Contenido
- [ ] FAQ: la sección se quitó del inicio en el rediseño; sus 4 preguntas (borrador) siguen en los diccionarios. Si el cliente quiere FAQ, faltan las preguntas y respuestas reales.
- [ ] **Aprobación del inglés:** enviar al cliente `docs/traduccion-revision.md` (todos los textos, español e inglés). Si cambia algún texto, editar `src/i18n/en.json` y regenerar con `npm run traduccion`.
- [ ] (El bloque CTA se quitó del inicio en el rediseño; sus textos siguen en los diccionarios.) Inglés: el CTA ya dice «LET US KNOW IF YOU'RE COMING». En español se mantiene «LET US KNOW IF YOU COMING», como en el sitio actual: confirmar con el cliente si también se corrige ahí.

## Formulario de solicitudes

- [ ] Correo que recibe las solicitudes (por defecto `info@gic-events.com`)
- [ ] Rangos de presupuesto en dólares (provisionales: 0 - 8,000 · 8,000 - 16,000 · 16,000 - 33,000 · 33,000 - 50,000 · 50,000+)
- [x] Tipo de evento: "Fiesta Corporativas" se corrige a "Fiestas corporativas".
- [x] Todos los campos con `*` serán obligatorios (incluye "Cantidad de invitados" y "Mensaje").

## Hallazgos al revisar el sitio actual (Fase 0)

- [x] **Hero:** calco con una sola foto (Gabriela & Abraham), como hoy.
- [x] **Nosotros:** foto del equipo = Squarespace "Soraya%26CristhianWedding-254".
- [x] **Video:** se usa la versión 720p (`-crf 28 -preset veryfast -movflags +faststart`, audio AAC 96k): **41 MB** (41.030.979 bytes, 5:45). Está en `originales/gic-events-720p.mp4`, fuera del repo; en desarrollo se sirve desde ahí y no se copia a `dist/`.
- [ ] Video en producción: supera el límite de 25 MiB por archivo de Cloudflare Pages, así que en la Fase 5 se sube a R2 y su URL va en `PUBLIC_VIDEO_URL`. Hasta entonces, en producción el botón de play no tiene video.
- [ ] Fotos de testimonios: el rediseño muestra solo el texto y el nombre, sin foto. (Antes: `1-_7MB8w.jpeg` → Daviana & Manuel y `PG8O8QHk.jpeg` → Glory & Andrés.)
- [ ] Fotos del equipo: `team-1-1.png` → Gabriela y `team-1-2.png` → Lissann (por el orden del sitio). Confirmar.

## Galería (Fase 3)

- [ ] El botón «Ver video» solo aparece si hay video configurado (`PUBLIC_VIDEO_URL`). En producción no se ve hasta que el video esté en YouTube o R2.

- [ ] Fotos y videos reales de la galería. Mientras tanto se usan 6 fotos del sitio actual (`src/data/gallery.ts`).
- [ ] Confirmar la categoría de cada foto (Bodas, Eventos sociales, Corporativos): las actuales son provisionales. La galería usa por ahora las 8 fotos de la propuesta (`src/data/gallery.ts`).

## Catálogo (Fase 7)

- [ ] Lista de productos por categoría con precios y fotos
- [ ] Número de WhatsApp para pedidos (¿el mismo 829-562-4787?)
- [ ] ¿Horario y ubicación en el catálogo?
- [ ] ¿Panel administrativo para editar productos? (extra no aprobado todavía)

## Ajustes de diseño después de la fase E (pendientes de aprobar con el cliente)

- Títulos con letra con remates (EB Garamond) en lugar de Outfit, para que combinen con el logo. Es un cambio sobre la propuesta aprobada: mostrárselo al cliente.
- Testimonios: cada uno abre con una frase destacada copiada tal cual de su propio texto ("Todo salió tan hermoso y perfecto." / "Fue un sueño hecho realidad."). TODO(cliente): confirmar las frases o elegir otras.
- Nosotros usa otra vez la foto del equipo con uniformes (`nosotros-equipo.jpg`, del sitio actual). TODO(cliente): confirmar que sigue vigente o enviar una más reciente.
- Galería: tres fotos no combinan con el resto (anillos en blanco y negro, evento corporativo con luz fluorescente, recepción con luz verde). Se quedan hasta que llegue material real. TODO(cliente): enviar fotos de tono cálido y parejo, incluida al menos una de evento corporativo.
- Intro: ahora es clara (champán) con una cinta azul empolvado que entra deslizándose y forma un lazo, dando una vuelta sobre sí misma al entrar (se ve su revés más claro); ondea como tela, el lazo se ajusta, un brillo la recorre y al final se va volando hacia arriba. El azul está fuera de la paleta: aprobar o quitar (`--ribbon` en tokens.css).
- Fondo con el laurel GIC repetido muy suave en las secciones claras (Nosotros, Galería, Cotiza tu evento). Es una prueba pedida por el dueño: aprobar con el cliente o quitar (clase `bg-laurel`).
- Testimonios con la foto de boda de cada pareja (las mismas del carrusel, como en el sitio actual). TODO(cliente): confirmar que las fotos corresponden a cada pareja y que autorizan usarlas junto a su testimonio.
- "Equipo" en el menú ahora abre la página Nuestro Equipo, que empieza con la foto de todo el equipo. TODO(cliente): esa foto mide 1080 px de ancho y se ve algo suave en pantallas de alta densidad; pedir el original en tamaño completo.
- Portada de prueba: foto de las velas entera (vertical) junto al logo GIC events, como la imagen para compartir. Se cambia a la portada anterior con `HERO_LAYOUT = 'full'` en `src/config.ts`. Decidir cuál queda.
- Intro sin botón "Saltar intro" (pedido del dueño); se puede cerrar con Esc.
- Galería: ya no muestra la descripción debajo de cada foto (sigue en el visor y en el texto alternativo).
