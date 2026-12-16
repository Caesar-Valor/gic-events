# Pendientes del cliente

Datos que faltan. En el código aparecen como `TODO(cliente)`.

## Material

- [x] `material-cliente/` recibido (logo-oscuro, logo-claro, membrete, swatches-digital.svg). El logo se vectoriza desde `logo-oscuro.png`; `logo-claro.png` (gris claro sobre blanco) solo sirve de respaldo.
- [ ] Logo de laurel (pie de página y CTA): no viene en el material oficial; se sigue usando el del sitio actual. Pedir el archivo en alta calidad.
- [ ] Logo en vector (SVG, AI o PDF) y el logo con laurel en alta calidad
- [x] Paleta oficial digital (Swatches Digital.svg): recibida
- [ ] ¿Tema "web" (colores y fuentes de la web actual) o tema "marca" (manual de marca: marrones, Outfit e Inter)?
- [ ] Fotos originales en alta resolución, organizadas por tipo de evento
- [ ] Fotos adicionales para el hero (con una sola foto queda fija; con dos o más pasa a slider con fundido)
- [ ] Texto de la historia (desde 2020) para Nosotros y fotos del equipo actualizadas
- [ ] Canal de YouTube o videos
- [ ] **Subir el video a YouTube** y poner el enlace en `PUBLIC_VIDEO_URL` (el lightbox ya acepta YouTube o MP4).
- [ ] Enlace de Facebook
- [ ] Acceso al dominio gicevents.com.do

## Contenido
- [ ] FAQ: las 4 preguntas de la home son borrador (con etiqueta "Borrador" visible). Faltan las preguntas y respuestas reales.
- [ ] **Aprobación del inglés:** enviar al cliente `docs/traduccion-revision.md` (todos los textos, español e inglés). Si cambia algún texto, editar `src/i18n/en.json` y regenerar con `npm run traduccion`.
- [ ] Inglés: el CTA ya dice «LET US KNOW IF YOU'RE COMING». En español se mantiene «LET US KNOW IF YOU COMING», como en el sitio actual: confirmar con el cliente si también se corrige ahí.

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
- [ ] Fotos de testimonios: según el orden del sitio actual, `1-_7MB8w.jpeg` → Daviana & Manuel y `PG8O8QHk.jpeg` → Glory & Andrés. Confirmar.
- [ ] Fotos del equipo: `team-1-1.png` → Gabriela y `team-1-2.png` → Lissann (por el orden del sitio). Confirmar.

## Galería (Fase 3)

- [ ] Fotos y videos reales de la galería. Mientras tanto se usan 6 fotos del sitio actual (`src/data/gallery.ts`).
- [ ] Confirmar la categoría de cada foto (Bodas, Eventos sociales, Corporativos): las actuales son provisionales.

## Catálogo (Fase 7)

- [ ] Lista de productos por categoría con precios y fotos
- [ ] Número de WhatsApp para pedidos (¿el mismo 829-562-4787?)
- [ ] ¿Horario y ubicación en el catálogo?
- [ ] ¿Panel administrativo para editar productos? (extra no aprobado todavía)
