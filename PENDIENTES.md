# Pendientes del cliente

Datos que faltan. En el código aparecen como `TODO(cliente)`.

## Material

- [x] `material-cliente/` recibido (logo-oscuro, logo-claro, membrete, swatches-digital.svg). El logo se vectoriza desde `logo-oscuro.png`; `logo-claro.png` (gris claro sobre blanco) solo sirve de respaldo.
- [x] **Monograma** (las letras entrelazadas): recibido en el Drive de GIC (`LOGOTIPO/PNG/Logo Digital-05.png`, también en PDF y AI). Falta ponerlo en la página: ver «Ronda 4».
- [x] **Logo** en PNG, PDF y AI: recibido en el Drive de GIC (carpeta `LOGOTIPO`).
- [x] **Colores:** los cinco del manual, recibidos y en uso.
- [x] **Tipografías:** Outfit e Inter, las del manual, en uso desde la ronda 4.
- [x] Paleta oficial digital (Swatches Digital.svg): recibida
- [x] Tema: se aprobó el rediseño con el manual de marca y la paleta de la ropa del equipo (rama `rediseno-marca`). La versión anterior queda en la rama `version-calco`.
- [ ] Fotos originales en alta resolución, organizadas por tipo de evento
- [x] Historia para Nosotros (agosto de 2020, profesionalismo y calidad humana): recibida.
- [ ] Fotos del equipo actualizadas, sin el logo viejo en el uniforme
- [ ] Canal de YouTube o videos
- [ ] **Subir el video a YouTube** (no listado): ya no hace falta para publicar, porque el video sale de R2 (fase 5). Solo si se prefiere YouTube.
- [ ] Enlace de Facebook
- [ ] Acceso al dominio gicevents.com.do

## Rediseño de marca

- [x] **Colores del logo:** como en el manual de la clienta (ronda 3): claro `#F2F2F2` sobre foto y marrón, oscuro `#54483B` sobre fondos claros.
- [ ] **Agregados sobre la propuesta aprobada (mostrárselos al cliente):**
  - sección **Testimonios** (entre Galería y Equipo, banda arena).
- [x] Encabezado sólido: marrón del manual `#54483B` (ronda 3).

### Textos propuestos, falta aprobación del cliente

Todos están en `docs/traduccion-revision.md` con su traducción.

- Encabezado y menú: «Cotizar evento», «Menú», «Cerrar»; navegación Nosotros · Servicios · Galería · Equipo · Contacto.
- Pie de página: «Events & Wedding Planners en República Dominicana.», «Navegación», «Síguenos», «© {año} GIC Events & Weddings. Todos los derechos reservados.»
- Lema bajo el logo del hero (fase B): «Events & Wedding Planners · República Dominicana» (igual en ES y EN).
- Inicio: «Cotizar mi evento», «Conócenos», «Pausar video» / «Reproducir video».
- Valores: **Disciplina** «Cronogramas, ensayos y logística resueltos antes del gran día.» · **Detalle** «Cada proveedor, cada mesa y cada flor, revisados por nuestro equipo.» · **Elegancia** «Diseños sobrios y atemporales que se sienten tuyos.»
- Servicios: «Nuestros servicios», «Del primer boceto al último invitado: diseñamos, coordinamos y servimos cada parte de tu evento.», «Cotizar este servicio»; títulos «Diseño y decoración», «Catering y coctelería».
- Galería: «Momentos inolvidables». Equipo: «Un equipo que cuida cada detalle», «Conoce al equipo».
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

- [x] **Páginas legales:** el aviso de privacidad ya existe como borrador (ronda 4); falta aprobarlo: ver «Ronda 4».
- [ ] **Fotos del equipo en mayor resolución:** los retratos actuales son recortes de 216 y 172 px (ronda 4). Pedir fotos nuevas.
- [ ] **Lighthouse en el dominio real:** medido en local en la ronda 2 (móvil simulado, dos pasadas): accesibilidad, buenas prácticas y SEO en 100 en todas las páginas, CLS 0; rendimiento: contacto 98–100, equipo 93–98, inicio 89–91 (LCP 2,9 s). El inicio en inglés dio 74 y 94 con la misma compilación (ruido de la máquina, como en la fase E). Repetir con PageSpeed Insights cuando el sitio esté publicado.
- Fotos que dejaron de usarse con el rediseño (testimonios, fondos, `hero-gabriela-abraham.jpg`, etc.): movidas a `originales/fotos-sin-uso/` (fuera de git); siguen en el historial y en la rama `version-calco`.

## Contenido
- [ ] FAQ: volvió al inicio en la ronda 4; faltan cuatro respuestas (ver «Ronda 4»).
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
- [ ] Video en producción: se sube a R2 con `npm run media:inicial -- --remoto` (parte B de la fase 5) y su dirección va en `PUBLIC_VIDEO_URL`.
- [ ] Fotos de testimonios: el rediseño muestra solo el texto y el nombre, sin foto. (Antes: `1-_7MB8w.jpeg` → Daviana & Manuel y `PG8O8QHk.jpeg` → Glory & Andrés.)
- [ ] Fotos del equipo: `team-1-1.png` → Gabriela y `team-1-2.png` → Lissann (por el orden del sitio). Confirmar.

## Galería (Fase 3)

- [ ] Fotos y videos reales de la galería. Mientras tanto se usan 6 fotos del sitio actual (`src/data/gallery.ts`).
- [ ] Confirmar la categoría de cada foto (Bodas, Eventos sociales, Corporativos): las actuales son provisionales. La galería usa por ahora las 8 fotos de la propuesta (`src/data/gallery.ts`).

## Catálogo (Fase 7, cotización 003-2026)

El catálogo (`/catalogo`, `/en/catalog`) está hecho con **29 productos y precios de ejemplo** en 6 categorías (`src/data/catalogo.ts`).
Mientras `demo: true`, la página muestra el aviso «Productos y precios de ejemplo…» y no se indexa en Google (`noindex`).

- [ ] **Lista real de productos:** nombre, descripción corta, precio en RD$ y unidad (c/u, por persona, la docena, por set o por evento) de cada uno, por categoría. Indicar cuáles son precio «desde». Con la lista real se cambia `demo` a `false`.
- [ ] **Una foto por producto** (hoy hay una por categoría, tomadas de la galería). Si no hay foto de cada uno, al menos una buena foto por categoría.
- [ ] **Número de WhatsApp que recibe los pedidos:** hoy usa el del sitio (829-562-4787). Confirmar o enviar otro.
- [ ] **Qué incluyen los precios:** ITBIS, transporte y montaje. Hoy la nota dice «Precios de alquiler por evento. Transporte, montaje e ITBIS se confirman por WhatsApp.» Confirmar o corregir.
- [ ] **Horario de atención con días** (el sitio muestra «8:00 a.m. – 5:00 p.m.» sin días): para decir cuándo se responden los pedidos.
- [ ] **Panel para editar productos:** extra de RD$3,000, **no aprobado**. Sin él, los cambios de productos y precios los hace el desarrollador en `src/data/catalogo.ts`.
- [ ] **QR con el dominio final:** `docs/catalogo-qr.svg` / `.png` apuntan hoy a la vista previa (`https://caesar-valor.github.io/gic-events/catalogo`). Al publicar en gicevents.com.do, regenerarlo con `CATALOGO_URL=https://gicevents.com.do/catalogo npm run qr` antes de imprimirlo.
- [ ] **Aprobar los textos del catálogo** (`catalog.*` en los diccionarios, revisión en `docs/traduccion-revision.md`), sobre todo el mensaje de WhatsApp y las búsquedas rápidas (Sillas, Centro de mesa, Arco, Baby shower, Luces).

## Ajustes de diseño después de la fase E (pendientes de aprobar con el cliente)

- Testimonios: cada uno abre con una frase destacada copiada tal cual de su propio texto ("Todo salió tan hermoso y perfecto." / "Fue un sueño hecho realidad."). TODO(cliente): confirmar las frases o elegir otras.
- Galería: tres fotos no combinan con el resto (anillos en blanco y negro, evento corporativo con luz fluorescente, recepción con luz verde). Se quedan hasta que llegue material real. TODO(cliente): enviar fotos de tono cálido y parejo, incluida al menos una de evento corporativo.
- Testimonios con la foto de boda de cada pareja (las mismas del carrusel, como en el sitio actual). TODO(cliente): confirmar que las fotos corresponden a cada pareja y que autorizan usarlas junto a su testimonio.
- "Equipo" en el menú ahora abre la página Nuestro Equipo, que empieza con la foto de todo el equipo. TODO(cliente): esa foto mide 1080 px de ancho y se ve algo suave en pantallas de alta densidad; pedir el original en tamaño completo.
- Galería: ya no muestra la descripción debajo de cada foto (sigue en el visor y en el texto alternativo).


## Ronda 2 (comentarios del cliente)

Hecho en la fase A: sin intro ni cinta, sin animaciones (solo cambios de color de 150 ms al pasar el mouse y un fundido corto en el visor de fotos y el menú del celular), galería en mosaico fijo, sin el logo viejo con laurel ni su fondo repetido, y la banda rosada (champán `#F0E4D5`) reemplazada por arena `#C4B7A7` con detalles taupe `#837568`.

- [x] Monograma: recibido, ver «Material» arriba.
- [ ] Favicon e imagen para compartir: el fondo rosado `#FFF4EF` pasó a marfil. Se rehacen con el monograma cuando llegue.
- [ ] **Palabras del titular** (banda chocolate bajo el video): «Creando momentos memorables · elegantes · inolvidables · únicos». En inglés la palabra tiene que ir al final para que nada se mueva, así que dice «Moments made memorable · elegant · unforgettable · unique» (antes «Creating memorable moments»). Aprobar ambas.
- [ ] **Clip del hero:** 9,8 s de la película de la boda Gabriela & Abraham (mesas con velas y decoración de la recepción, sin audio, 0,9 MB). Confirmar que se puede usar en la portada o enviar un video propio de decoración. Las otras dos opciones (ceremonia con candelabros de flores, entrada de la novia) están en `originales/hero-clip/`.
- [ ] **Textos de «Lo que hacemos»** (borradores, en `docs/traduccion-revision.md`): título «Lo que hacemos»; Bodas «Diseñamos y coordinamos tu boda de principio a fin: la ceremonia, la recepción y cada detalle del día.»; Eventos sociales «Cumpleaños, bautizos, baby showers y propuestas de matrimonio, con el mismo cuidado que una boda.»; Corporativos «Lanzamientos, fiestas de empresa y encuentros corporativos, con la logística resuelta de principio a fin.»; enlace «Cotizar este evento →». Aprobar o corregir.
- [ ] **Fotos de «Lo que hacemos»:** se usan las del material actual (boda nocturna con el pastel, rincón lounge, evento corporativo). La del corporativo mide solo 500 px de ancho y se ve suave a ese tamaño. Pedir una foto en alta resolución de cada tipo de evento, sobre todo de un evento corporativo y de uno social.
- [ ] **Video del trabajo:** título «Mira cómo vivimos cada evento» (aprobar). La sección queda oculta hasta poner el enlace de YouTube no listado en `PUBLIC_VIDEO_URL`. Su portada es un cuadro de la propia película (toma aérea de la novia bajo el arco floral).

### Lo que hay que pedir o confirmar con el cliente (resumen de la ronda 2)

- [x] **Monograma** (las letras entrelazadas): recibido en el Drive.
- [x] **Monograma oficial para el favicon:** recibido (PDF y AI). (El patrón de fondo usa la cápsula GC vectorizada desde `Patron-Impresion-19.png`; un SVG oficial la reemplazaría con trazo exacto.)
- [ ] **Aprobar las palabras del titular** (ES memorables · elegantes · inolvidables · únicos; EN «Moments made …») y **los textos de «Lo que hacemos»**.
- [ ] **Días del horario de atención:** el cotizador muestra «8:00 a.m. – 5:00 p.m.» sin días (¿lunes a viernes? ¿sábados?).
- [ ] **Permiso de las parejas de los testimonios** (Daviana & Manuel, Glory & Andrés) para usar su foto de boda junto a su testimonio.
- [ ] **Más fotos en alta resolución**, sobre todo de eventos corporativos y sociales (la foto corporativa de «Lo que hacemos» mide 500 px), y los originales del equipo.
- [ ] **Enlace de YouTube no listado** del video del trabajo y permiso para usar la película de la boda de Gabriela & Abraham en la portada.

## Rediseño del inicio según el video de referencia

- [ ] **Aprobar los textos nuevos** (diccionarios `home.*`): la frase de la banda oscura («Bodas y eventos hay todos los días. Nosotros creamos momentos … — celebraciones que tus invitados recordarán por años.»), «No eres un cliente más…», «Somos GIC Events & Weddings», «Cuando planificamos tu evento, se ve más o menos así —», el texto de Instagram.
- [ ] **Aprobar las palabras de las tarjetas** (`whatWeDo.items[].accent`): «A tu medida», «Con cariño», «Impecables». En la ronda 3 la clienta pidió cambiarles la letra, no el texto.
- [ ] **Fotos de Instagram:** hoy son tres fotos de la galería; si prefieren, enviar publicaciones recientes.
- [ ] **Prensa, premios o destinos:** la referencia tiene logos de prensa, un reconocimiento y una lista de destinos. No se pusieron porque GIC no los ha enviado; si existen, se agregan.
- [ ] **Permiso de las parejas** para usar su foto y su testimonio (en rectángulo y sobre foto) — mismo pendiente de la ronda 2.

## Ronda 3 (comentarios de la clienta, 22 de diciembre de 2026)

Hecho: la página y el catálogo usan solo los cinco colores del manual (`#F2F2F2`, `#E2DFD8`, `#C4B7A7`, `#837568`, `#54483B`); se quitó el bloque «Nuestros eventos» con los números; la letra manuscrita pasó a Outfit, la del manual; «¿Conversamos?» ahora dice «Contáctanos».

- [x] **Letra del resto de la página:** toda la página usa Outfit e Inter desde la ronda 4.
- [ ] **Manual de marca (`BRANDBOARD_GIC Events`) en PDF:** hoy solo hay una captura.

## Ronda 4 (26 de diciembre de 2026)

Hecho: letras del manual (Outfit e Inter), fotos sin óvalos ni logo viejo, página quieta al bajar, una foto por tipo de evento, textos nuevos, preguntas frecuentes, aviso de privacidad, robots.txt y redirección de `/login`.

- [ ] **Poner el monograma** en `apple-touch-icon.png` y `og-image.jpg`, y compararlo con las letras «GIC» para el favicon. No se pudo: falta copiar `material-cliente/drive/LOGOTIPO/PNG/` en el proyecto. La imagen para compartir también tiene letra Georgia: se cambia en ese momento.

### Por aprobar (textos propuestos)

- [ ] **Nosotros**, español e inglés («GIC Events & Weddings nació en agosto de 2020…»).
- [ ] **Biografías** de Gabriela y Lissann en español, y la frase nueva de Lissann en inglés.
- [ ] **Título y descripción para Google**, español e inglés.
- [ ] **Preguntas frecuentes con respuesta:** «¿Qué tipo de eventos organizan?», «¿Qué incluye su servicio?», «¿Cómo pido una cotización?».
- [ ] **Aviso de privacidad** (`/privacidad`, `/en/privacy`) y la frase junto al botón: «Al enviar aceptas nuestro aviso de privacidad». Debe aprobarlo GIC y, si se puede, un abogado.

### Falta que el cliente responda

- [ ] **Cuánto tiempo guardan los datos** de las solicitudes: el aviso no lo dice todavía.
- [ ] **Cuatro preguntas frecuentes sin respuesta** (solo se ven en la vista previa, como «Borrador»): anticipación, ciudades donde trabajan, contratar un solo servicio y cómo se define el presupuesto.
- [ ] **Retratos nuevos** de Gabriela y Lissann sin el logo viejo. Los de ahora son recortes provisionales.
- [ ] **Foto de un evento social:** la de la tarjeta «Eventos sociales» (`servicio-lounge.jpg`) parece ser de la misma boda que la tarjeta «Bodas» (mismo arco de flores y mismas banquetas verdes). Y una corporativa de más de 500 px.

### Para el desarrollador

- Si se activa Cloudflare Web Analytics o el video de YouTube o se agregan videos de YouTube a la galería (su miniatura se pide a YouTube al abrir la página), revisar el aviso de privacidad.
- El enlace al catálogo en el menú, el pie y el mapa del sitio aparece solo al poner `demo: false` en `src/data/catalogo.ts`.

## Fase 5: solicitudes, avisos y panel (26 de diciembre de 2026)

Hecho (parte A, en local): el formulario guarda cada solicitud y avisa por correo, y el panel organiza solicitudes, galería y ajustes.

### Falta que el cliente responda

- [ ] **Cuánto tiempo se guardan las solicitudes** (de 6 a 120 meses). Hay que decirlo en el aviso de privacidad y poner el mismo número en Ajustes. Mientras esté vacío no se borra nada.
- [ ] **Correo que recibe los avisos.**
- [ ] **Quién entra al panel** y con qué permiso: `admin` (todo) o `contenido` (solo la galería).
- [ ] **Aprobar la sección nueva del aviso de privacidad:** «Dónde se guardan y quién los procesa».

### Para el desarrollador

- [ ] Parte B: seguir `DESPLIEGUE.md` (ya escrito) y publicar en Cloudflare con la dirección gratis.
- [ ] Verificar un dominio en Resend: sin él, los avisos solo llegan al correo de la cuenta de Resend.
- [ ] Poner este repositorio en privado cuando el cliente use el enlace nuevo.
