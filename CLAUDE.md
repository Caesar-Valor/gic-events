# GIC Events & Weddings — website + catalog

Client website for **GIC Events & Weddings** (wedding & event planners, Dominican Republic).
Goal: a rebuilt-from-scratch website for https://gicevents.com.do, plus English version,
gallery by event type, FAQ, request form with e-mail notice, WhatsApp button, admin panel and
(phase 7) a catalog with WhatsApp orders.

The full brief lives in the prompt the owner gave (sections 0–12). Key rules are repeated here.

**Current stage: home redesign after the reference video** (`copiaesto.mp4`, frames in `docs/rediseno/referencia-video/`) on branch
`rediseno-marca`: the owner asked to recreate that page's layout, motion and look with GIC's palette, photos, video and texts
(fonts and layout free). That overrides round 2's "nothing moves" for the motions listed under "Home redesign" in Phases.
The client's round 2 comments override everything below that disagrees: **nothing moves on the page**, no intro,
no laurel logo, arena + taupe instead of champán. Before that: brand redesign phases A–E (brief in `docs/rediseno/PROMPT-rediseno-marca.md`).
The previous "calco" version (replica of the current site, two themes) lives in the branch `version-calco`.
The approved proposal is `docs/rediseno/referencia/*-equipo.dc.html` + `docs/rediseno/capturas/equipo-*.png`:
treat its inline styles, sizes, texts, section order, keyframes and flower SVG as the exact spec
(ignore the editor tags `<x-dc>`, `<sc-if>`, `<sc-for>`, `{{…}}`, `DCLogic`).

## Working rules (mandatory)

1. Work **by phases** (see "Phases"). At the end of each phase:
   - run `npm run build` and fix every error;
   - list the files created/changed and what each one does;
   - propose a commit message;
   - **stop and wait** until the owner says "sigue".
2. **Never commit or push.** The owner commits. Never add `Co-Authored-By` or list the assistant as a contributor anywhere.
3. Missing or ambiguous client data: **do not invent it**. Leave `TODO(cliente)` in the code and add it to `PENDIENTES.md`.
4. Code and comments in **English**. Website copy in **Spanish and English**, always from the dictionaries
   `src/i18n/es.json` / `src/i18n/en.json` — never hard-coded text in components.
5. **Do not copy** HTML, CSS, JS or template decorative images from the current site (it is a purchased
   template by another vendor). Rebuild everything. Client-owned material (logos, photos, video, texts) may be used.
6. No secrets in the repo: `.dev.vars` (git-ignored) locally, Cloudflare env vars in production; `wrangler.toml` without keys.
7. Client material in `material-cliente/` overrides this file if they disagree (colors, fonts, logos) — tell the owner what changed.
8. Talk to the owner in Spanish.

## Stack

| Part | Tech |
| --- | --- |
| Site | Astro + TypeScript, own CSS with custom properties (no Bootstrap, no jQuery) |
| Animations | No library (GSAP stays uninstalled). Home only: hero entrance, changing word, sticky photo under the offer cards, slow parallax (`data-parallax`, script in `HomePage.astro`). Elsewhere 150 ms color transitions (`--dur-ui`) and short opacity fades. All off with reduced motion |
| i18n | Astro i18n: Spanish at `/` (default), English at `/en/` |
| Backend | Cloudflare Pages Functions (`/functions/api`) |
| Database | Cloudflare D1 (SQLite), migrations in `/migrations` |
| Gallery files | Cloudflare R2 |
| E-mail | Resend |
| Anti-spam | Cloudflare Turnstile |
| Hosting | Cloudflare Pages (free tiers) |

## Design system (brand redesign — source of truth)

Only one design exists (no themes). All values are CSS variables in `src/styles/tokens.css`.

**Colors** (round 2: the champán `#F0E4D5` looked pink and was replaced by the brand-manual arena + taupe). Use exactly these:

| Variable | Hex | Use |
| --- | --- | --- |
| `--chocolate` | `#583827` | main text, solid buttons, dark bands (team band, mobile menu, lightbox) |
| `--cacao` | `#89614A` | form field borders, solid-button hover, secondary text **on marfil only** (2.8:1 on arena) |
| `--caqui` | `#C2A68A` | 1 px lines **on marfil** only (1.2:1 on arena, invisible) |
| `--arena` | `#C4B7A7` | light bands: services, testimonials, quote, footer, page titles (`.band-arena`) |
| `--taupe` | `#837568` | accents: chip / filter / outline-button borders, lines on arena, icons. Never small text on arena (2.3:1); white text on taupe only ≥ 24 px |
| `--marfil` | `#F7F3EE` | page background, cards on arena (quote form, testimonial panels), text on photos and chocolate |

- Text on arena is always chocolate (5.3:1). `.band-arena` sets `--rule: var(--taupe)` and turns `.t-muted` chocolate; on marfil `--rule` is caqui.
  Lines use `var(--rule)` so they follow the band they sit on.
- Logos keep their official colors: light `#CDC9C3` (`--logo-light`), dark `#54483B` (`--logo-dark`). Do not recolor without approval.
- The old laurel logo is gone everywhere (logo variant, background pattern, provisional PNGs). The new monogram (interlaced letters)
  must come from the client: never hand-draw it (PENDIENTES.md). Favicon = the "GIC" letters cut from the wordmark, on marfil.
- The solid header is marfil (the brief said `#F2F2F2`).

**Type** (Fontsource static files, latin, `src/lib/fonts.ts`), chosen to match the reference video (all render Spanish accents well):
**Newsreader** 200 for thin uppercase titles and 300 italic for statements, quotes and the changing word (`--font-display`);
**Montserrat** 300/400/500 for text, spaced labels and buttons (`--font-body`, `--font-heading`); **Mrs Saint Delafield**
(`--font-script`, `.t-script`) for one or two words only (card words, couple names, "¿Conversamos?"). EB Garamond, Outfit and
Inter were removed.
- `.t-hero` / `.t-section` / `.t-card`: Newsreader 200 uppercase. `.t-statement`: Newsreader 300 italic. `.t-kicker`: 11 px spaced
  capitals (the small sentences of the reference). `.t-number`: Newsreader 200.
- Body 15 px, lh 1.75, Montserrat 300–400. Secondary text `.t-muted` = cacao, only on marfil (on arena it turns chocolate).
- Calls to action of the redesign: `.arrow-btn` (chocolate; `--light` marfil) and `.arrow-link` (line under text), both with a long
  thin `.arrow` (base.css). `.band-cacao`: marfil text on cacao (4.9:1), the reference's slate band.

**Components**
- Square corners everywhere; the only round element is the floating WhatsApp button.
- `Button.astro`: min height 48 px (`size="sm"` = 44 px, header), padding 22–28 px, Montserrat 12 px.
  Variants `solid` (chocolate → cacao on hover), `light` (marfil → arena, over photos), `outline` (taupe border → chocolate fill,
  marfil text), `outline-light` (marfil 70 % border → marfil fill). Hover is a plain 150 ms color change, nothing moves.
  The quote form's `.btn-like` result buttons copy it.
- Service-style lists: no bullets, items separated by 1 px lines (`.line-list`, `--rule`). Plain line: `.rule`.
- Links (`.link`, footer, quote contact): thin `--rule` underline at rest, chocolate 2 px on hover/focus.
- Gallery (`Gallery.astro`): fixed mosaic (round 2). Desktop 4 columns, 240 px rows, `grid-auto-flow: dense`; `formato: tall` spans
  2 rows, `wide` 2 columns. Phones: 2 columns, 200 px rows. Filters (taupe chips, wrap onto a second line, never cut) hide cells.
  A click opens the lightbox (short fade). No autoplay, no counter, no captions under the photos (the lightbox shows the title).
- Home sections live in `src/components/home/` (order in `HomePage.astro`): Intro (chocolate, H1 = hero.subtitle, sentence with the
  changing italic word), About (`#nosotros`: framed collage climbing into the band above, kicker, title, text, arrow button), Team
  (`#equipo`: label, italic statement, link, photo overlapping the next band), Proof (cacao: counters, "Ver nuestro trabajo",
  WorkVideo `bare`), Offer (`#lo-que-hacemos`: marfil cards with a script word over a sticky photo; "Cotizar este evento" sends
  `{kind: 'event', label, eventType}`, social events only add the note `whatWeDo.eventNote`), Services (`#servicios`, arena list
  band, "Cotizar este servicio"), Stories (testimonials: oval photo + capitals quote + script names; wide photo + "Explora la
  galería"; second text on a darkened photo), then Gallery, Manifesto (chocolate, values in large capitals), Instagram, QuoteSection.
  New texts: dictionaries `home.*` and `whatWeDo.items[].script`.
- "Nuestro trabajo en video" (`WorkVideo.astro`, `#video`, before testimonials): `VIDEO_URL` (`PUBLIC_VIDEO_URL`). YouTube → a poster
  link that swaps in the youtube-nocookie player on click (nothing from YouTube loads before); MP4 → `<video controls preload="none">`;
  empty → not rendered (production until the client sends the unlisted link). Poster `video-trabajo.jpg` = a 1080p frame of the film.
- Header: a thin fixed chocolate bar (64 px, 56 on phones) on every page, light logo left, spaced capital links, ES/EN and a
  "Cotizar evento" outline box; below 860 px logo + "Menú ≡" → `MobileMenu.astro`. BaseLayout always adds the spacer under it.
  `BaseLayout header="catalog"` switches it to the catalog variant (see "Catálogo").
- Nav "Equipo" (header, mobile menu, footer) opens the Our Team page (marked `aria-current` there); the other nav items are
  home sections. The website never links to the catalog (see "Catálogo"). Our Team opens with the whole-team photo (`equipo-gic.jpg`, same as the home team band) rising into the
  title band.
- Footer (reference video): marfil with the monogram pattern (taupe 7 %), big dark logo, tagline and contact in spaced capitals,
  numbered menu between two lines, "¿Conversamos?" in script, Instagram / WhatsApp / e-mail icons, copyright + Login, and a
  full-width chocolate "Volver arriba" bar. Floating WhatsApp (56 px chocolate circle, line icon, the only shadow; cacao on hover) and a square back-to-top
  above it (taupe border, appears after 300 px without animation).

**Spacing**: container 1180 px with 5 % side padding (`.container`); sections 144 px vertical padding (96 px on mobile, `.section`).

**Quality**: AA contrast on all text, 44 px touch targets, visible focus, no decorative gradients or shadows,
`prefers-reduced-motion: reduce` disables the few transitions left.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Astro dev server |
| `npm run build` | `astro check` + production build (must pass at the end of every phase) |
| `npm run preview` | Preview the build |
| `npm run logo` | Vectorize the logos with potrace → `src/assets/logo/*.svg` (uses `material-cliente/` when present) |
| `npm run icons` | Favicon (GIC letters of the wordmark, marfil background), apple-touch-icon and `og-image.jpg` from the vector logo |
| `npm run qr` | Catalog QR → `docs/catalogo-qr.svg` + `.png` (1024 px, chocolate on marfil, level H). URL from `CATALOGO_URL` (default: the GitHub Pages preview) |

Video compression uses the ffmpeg bundled with Remotion (not installed globally), called from its path:
`C:\Users\Cesar Valenzuela\OneDrive\Desktop\Videos\node_modules\@remotion\compositor-win32-x64-msvc\ffmpeg.exe`.
Do not copy it into this project. Original and compressed videos live in `originales/` (git-ignored). `.gitignore` ignores every
`*.mp4`/`*.webm` except `public/video/`, which holds only the short hero clip (round 2; it moves to R2 in phase 5).

## Folders

- `docs/referencia/` — screenshots and extracted texts of the current site (not published, git-ignored).
- `docs/rediseno/` — approved redesign proposal: screenshots, reference HTML, cropped photos (git-ignored).
- `material-cliente/` — official client material (not published as-is).
- `originales/` — original/compressed video files (git-ignored, never in the repo).
- `src/assets/logos-provisionales/` — wordmark PNGs from the current site: the `npm run logo` fallback when `material-cliente/` (git-ignored) is missing.
- `src/i18n/` — dictionaries (es/en must have the same keys; `en satisfies Dictionary` enforces it) and route helpers.
- `src/lib/fonts.ts` — brand @font-face rules + preloads.
- `PENDIENTES.md` — data still missing from the client.
- `src/data/catalogo.ts` — catalog products, categories, photos and `CATALOGO_CONFIG` (see "Catálogo").
- `docs/catalogo-qr.*` — printable catalog QR (`npm run qr`). `docs/rediseno/catalogo/` — catalog screenshots (git-ignored).

## Gotchas

- Astro scopes component styles. A class passed to a child component is styled from the parent with `:global(.x)`,
  and when the child already sets the same property, raise specificity (`.parent :global(.x)`).
- Home hero (`Hero.astro`): background clip under the header bar (100svh − header), `public/video/hero.mp4` (`HERO_VIDEO` in `src/config.ts`, how it was cut is
  noted there) under a flat 50 % chocolate veil, the tagline in Newsreader capitals above the light logo, no buttons. Entrance: the
  text fades in over an almost black veil that lightens to 50 % once the clip plays (the clip is never hidden, so its poster counts
  for LCP). `<video autoplay muted loop
  playsinline preload="metadata" poster>` whose `<source>` only has `data-src`: the script gives it the URL after `load` +
  `requestIdleCallback`, so the clip never competes with the first paint (with reduced motion it is never attached until the
  visitor presses play; without JS the poster stays). The poster is preloaded (`HomePage.astro`); the LCP is the clip (≈3 s simulated mobile). "Pausar video" sits bottom right, left of the WhatsApp circle,
  and fires `hero:motion`, which also stops the changing word. The ffmpeg bundled with Remotion is minimal (no fps, tile or
  setpts filters): cut segments with `-ss/-t` and join them with the concat demuxer (`-f concat -c copy`).
- `home/Intro.astro`: the changing word (hero.titleWords) cross-fades every 2.6 s, only while on screen (IntersectionObserver) and
  while the hero clip plays (`hero:motion`); hidden words are also `visibility: hidden` so contrast checkers skip them. The full
  sentence is a visually hidden text, the visible parts are aria-hidden.
- `home/Offer.astro`: the fixed photo is `position: sticky` (background-attachment: fixed does not work on phones); the cards sit
  in a container pulled up by one screen height. Full-page screenshots cannot show the effect: check it in the viewport.
- Parallax (`data-parallax="<speed>"`, HomePage script): transform only, one rAF per scroll, skipped off screen and with reduced motion.
- `scripts/assets/og-photo.jpg` (the candles photo) is used only by `npm run icons` for og-image.jpg.
- "Cotizar este servicio" / "Cotizar este evento" store `{kind, label, eventType?}` in `sessionStorage['gic-quote-service']` and fire
  `quote:service`; the quote form reads it (`noteIntent` in `QuoteForm.astro`).
- Request form: option values live in `src/lib/request-options.ts` (shared with the phase 5 API); labels in the dictionaries.
- Logo: the wordmark is defined once per page as `<symbol id="gic-wordmark">` (`LogoSprite.astro`, in `BaseLayout`) and `Logo.astro`
  draws it with `<use>`. `src/lib/svg.ts` rounds the potrace path data to whole units (half the size, invisible at the sizes used).
- CSS is inlined into each page (`build.inlineStylesheets: always`) to avoid render-blocking requests.
- Security: `security.csp` in `astro.config.mjs` writes a Content-Security-Policy `<meta>` on every page with the hashes of Astro's
  scripts and styles. Consequences: no `style="…"` attributes and no inline `<script>`/`<style>` that Astro does not process (use
  classes; set styles from JS instead), and every new outside service (Turnstile in phase 5, a CDN for photos…) must be added to its
  directives. `public/_headers` adds the headers a `<meta>` cannot carry (frame-ancestors, HSTS, nosniff…) on Cloudflare Pages.
  External links use `rel="noopener noreferrer"`.
- 404: `src/pages/404.astro` (es) and `src/pages/en/404.astro` (en). Cloudflare Pages serves the closest `404.html`, so an
  integration in `astro.config.mjs` moves `/en/404/index.html` to `/en/404.html` after the build. `astro preview` always shows the root one.
- WhatsApp links go through `whatsappUrl()` (`src/lib/whatsapp.ts`) with the page's first message (`floating.messages`);
  views pass `whatsapp="team" | "request"` to `BaseLayout` (default `home`).
- SEO: `BusinessSchema.astro` (JSON-LD LocalBusiness, home only, confirmed data only). Analytics: Cloudflare Web Analytics
  beacon only when `PUBLIC_CF_ANALYTICS_TOKEN` is set.
- Hero veil: flat rgb(46 28 18 / .5); re-check the tagline contrast if the clip changes.
- Contrast: cacao (2.8:1) and taupe (2.3:1) on arena fail for text, so hovers on arena bands thicken the underline instead of recoloring.
- Quote form (`QuoteForm.astro`, inside `QuoteSection.astro` on the home `#cotizar` and on `/nueva-solicitud`): 3 steps only with JS.
  `html.js` (inline script in `BaseLayout` <head>) hides steps 2–3 from the first paint; without JS the whole form shows and posts
  normally to `/api/solicitudes` (phase 5 must accept that form-encoded POST too). Field `name`s are the API contract: do not rename them.
- Pages are thin wrappers (`src/pages/*.astro`, `src/pages/en/*.astro`) around shared views in `src/views/` that take `locale`.
- Formats per language via `src/lib/format.ts` (es-DO / en-US). Form default currency: DOP (es), USD (en).
- `npm run traduccion` regenerates `docs/traduccion-revision.md` from the dictionaries; run it after changing any text.
- Links must go through `routePath`/`sectionHref`/`withBase` (the GitHub Pages preview lives under `/gic-events`).

## Phases

0. Brief, reference screenshots, `CLAUDE.md`, `PENDIENTES.md`, plan → wait for approval.
1. Astro project, tokens, fonts, assets, top bar, header, side menu, footer, buttons, titles.
2. Full home with all animations; visual comparison at 1440 px and 390 px.
3. Our Team, Contact (visual form + browser validation), gallery with placeholder data, floating WhatsApp, back-to-top.
4. Full English version + language switcher.
5. Backend: D1, API, Turnstile, Resend, auth, admin panel, tests (Vitest + Playwright).
6. SEO, performance, accessibility, `_headers`, redirects, `DEPLOY.md`.
7. Catalog with WhatsApp orders (done with example data, quote 003-2026: see "Catálogo").

### Brand redesign (branch `rediseno-marca`)

A. Tokens, fonts, no themes, buttons, titles, lines, header (transparent/solid/mobile menu), footer, floating buttons.
B. Animated intro (removed in round 2).
C. Home: hero, about, values, counters, services, gallery with filters (+ "Ver video" button), testimonials, team band.
D. 3-step quote form (home `#cotizar` and `/nueva-solicitud`, ES/EN) keeping every field, validation and the API contract.
E. Our Team, 404, legal pages, English review; QA (Playwright 1440/390 vs `docs/rediseno/capturas/`, contrast, keyboard,
   reduced motion, Lighthouse ≥ 90, no CLS). Legacy token aliases deleted.

### Round 2 (client comments, branch `rediseno-marca`)

The client's comments override the earlier phases: no movement, no intro, no laurel logo, arena + taupe instead of champán.
The only motion accepted: the hero background video, one changing word in the headline and a work video further down.

A. Remove the intro, every animation (GSAP uninstalled), the carousel (fixed mosaic), the laurel logo and pattern; arena + taupe palette.
B. Full-screen hero with a background clip (`public/video/`, poster, pause button, poster only with reduced motion), header without
   logo over it; chocolate band "Creando momentos <word>" (only the last word changes every 3 s with a 400 ms fade).
C. "Lo que hacemos" (Bodas / Eventos sociales / Corporativos, photo + marfil card) and "Nuestro trabajo en video" (`VIDEO_URL`,
   hidden while empty). "Eventos sociales" does not preselect a type in the quote form.
D. Review of the other pages, leftover grep, screenshots in `docs/rediseno/ronda2/`, Lighthouse ≥ 90, PENDIENTES.md.
   Link names start with the visible text (WCAG 2.5.3): "Cotizar este servicio: …", "Cotizar este evento: …".
   Lighthouse locally: `npx -y lighthouse@12 <url>` with `CHROME_PATH` set to Playwright's Chromium; the home TBT is noisy on
   this machine (run it two or three times).

### Home redesign after the reference video (branch `rediseno-marca`)

The owner sent `copiaesto.mp4` (a phone recording of another planner's site, kept out of git) and asked to recreate its layout,
motion and design with GIC's palette, photos, video and texts; fonts and layout free. Their texts, logo and press claims are not copied.
Palette mapping: their teal → chocolate, slate → cacao, white → marfil. Screenshots: `docs/rediseno/ronda3/`.
Lighthouse (simulated mobile): home 83–91 performance, 100 accessibility / best practices / SEO; team 97, request 99.

## Catálogo (phase 7, quote 003-2026)

Rental / decoration catalog with orders sent by WhatsApp, after Fecafe's menu (`C:\dev\_referencias\fecafe-web`, reference only)
without its table mode, open/closed state, dark mode or animations. Routes `/catalogo` and `/en/catalog` (`ROUTES.catalog`).

**Separate product**: the catalog shares the repo, the build and the brand, but it is not connected to the website. No website page
links to it (header, menu, footer) and it is not in the sitemap; the catalog links to nothing of the website (logo is not a link, no
"back to the site", its own footer with only the logo and copyright: `BaseLayout header="catalog"` renders `<slot name="footer">`
instead of the site footer and skips the mobile menu). It is reached only by its URL / the QR. Keep it that way.

**Changing products** — everything lives in `src/data/catalogo.ts`:
- `CATALOGO_CONFIG.demo`: `true` while the data is the example (arena notice on top + `noindex`). Set `false` with the real list.
- `CATALOGO_CONFIG.maxCantidad` caps one line; `CATALOGO_CONFIG.foto` is the wide cover photo.
- Categories: `{id, nombre {es,en}, foto {src, alt {es,en}, pos?}, prefijo? {es,en}, productos}`. The category order is the page order;
  `prefijo` is added to the name in the WhatsApp message ("Paquete Baby shower").
- Products: `{id, nombre {es,en}, descripcion {es,en}, precio (RD$, whole number), unidad, desde?, activo?}`.
  `unidad` is one of `unidad | persona | docena | set | evento` (labels in `catalog.units`). `desde: true` prints "desde RD$ X".
  `activo: false` hides a product without deleting it; a category with no visible product disappears.
- **Never change an `id`** once published: the order saved in visitors' browsers (`localStorage['gic-catalogo-pedido-v1']`, `[{id, q}]`)
  points to it; unknown ids are dropped on load.
- Photos go in `src/assets/` and are imported at the top of the file (Astro optimizes them). `foto.pos: 'izquierda' | 'derecha'`
  keeps that side when the photo is cropped (a class, because the CSP blocks style attributes).

**Files**: `src/views/CatalogPage.astro` (markup + styles; `data-config` passes texts, products and the WhatsApp number to the script),
`src/lib/catalog-app.ts` (browser behaviour), `src/lib/catalog.ts` (pure helpers: prices, search, highlight, WhatsApp message),
texts in `catalog.*` of the dictionaries (the message format is `catalog.message`), thin pages `src/pages/catalogo.astro` and
`src/pages/en/catalog.astro`. Header variant `catalog` (logo, ES/EN, WhatsApp; no mobile menu).

**Behaviour**: sticky search (quick searches while the field is empty, accent-insensitive, matches names and descriptions, phrase first then
every word, `<mark>` highlight, Escape clears) and category chips (solid chocolate = section on screen). Row "+" → "− n +"; the name opens
a `<dialog>` sheet ("Agregar 2 · RD$ 350"). Chocolate order bar → order panel (− / +, typed quantities, "Vaciar" with "Deshacer" toast,
estimated total, price note, name + date required, place / guests / notes optional) → WhatsApp (`BUSINESS.whatsappNumber`) → thanks view.
Without JS: the full list with prices and a general WhatsApp link. The floating WhatsApp / back-to-top move up while the order bar shows
(`html.has-order`). Product lists use `content-visibility: auto` (performance); chip jumps re-aim on the next two frames for that reason.
Data checks: the WhatsApp number must be 8–15 digits or the script does not start; the saved order keeps only known ids with whole
quantities 1…`maxCantidad`; free text (name 80, place 120, notes 500 characters) loses control characters and line breaks; guests
1–5000; the date must be YYYY-MM-DD and not past. Everything the script writes as HTML is escaped (`esc`, `highlight`).

**QR**: `npm run qr` (`scripts/generate-qr.mjs`, `qrcode` + `opentype.js` to draw "Catálogo · GIC Events" in Newsreader as outlines).
Regenerate with `CATALOGO_URL=https://gicevents.com.do/catalogo npm run qr` when the site moves to the final domain.

QA (Dec 2026): Playwright flow at 1440 / 390 (ES + EN), keyboard (dialogs keep Tab inside, focus returns), axe-core clean except the
site-wide `region` note on the floating WhatsApp, no-JS view. Lighthouse simulated mobile: performance 89–93, accessibility / best
practices 100, SEO 100 with `demo: false` (63 while `noindex` is on, by design).

