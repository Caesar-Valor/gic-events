# GIC Events & Weddings — website + catalog

Client website for **GIC Events & Weddings** (wedding & event planners, Dominican Republic).
Goal: a rebuilt-from-scratch website for https://gicevents.com.do, plus English version,
gallery by event type, FAQ, request form with e-mail notice, WhatsApp button, admin panel and
(phase 7) a catalog with WhatsApp orders.

The full brief lives in the prompt the owner gave (sections 0–12). Key rules are repeated here.

**Current stage: round 4, back to what the client asked for** (26 Dec 2026, see "Round 4" in Phases). It overrides everything below that
disagrees: only Outfit and Inter, nothing moves while scrolling, no ovals, no old laurel logo in any photo. Round 3 (22 Dec 2026) still
holds: only the five colors of the brand board, no script lettering, no counters. The owner's corrections of 29 Dec 2026 (end of Phases) come on top of both. It builds on the home redesign after the reference video (`copiaesto.mp4`, frames in `docs/rediseno/referencia-video/`) on branch
`rediseno-marca`: the owner asked to recreate that page's layout, motion and look with GIC's palette, photos, video and texts
(fonts and layout free). The client's round 2 comments still hold: **nothing moves on the page** except the videos,
the changing word of the intro and the hover colors; no intro, no laurel logo. Before that: brand redesign phases A–E (brief in `docs/rediseno/PROMPT-rediseno-marca.md`).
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
| Animations | No library (GSAP stays uninstalled). The only things that move are the videos (hero clip, work video) and the changing word of the intro. Nothing reacts to scrolling. Elsewhere 150 ms color transitions (`--dur-ui`) and short opacity fades (lightbox, mobile menu). All off with reduced motion |
| i18n | Astro i18n: Spanish at `/` (default), English at `/en/` |
| Backend | Two Cloudflare Workers in `backend/`: `gic-web` (page, requests, gallery, files) and `gic-panel` (React + Vite panel, behind Access). Hono, zod |
| Database | Cloudflare D1 (SQLite) `gic-events`, migrations in `backend/migrations` |
| Gallery files and videos | Cloudflare R2 `gic-media` |
| E-mail | Resend |
| Anti-spam | Cloudflare Turnstile |
| Hosting | Cloudflare Workers with static assets, not Pages (free tiers) |

## Design system (brand redesign — source of truth)

Only one design exists (no themes). All values are CSS variables in `src/styles/tokens.css`.

**Colors** (round 3, the client's request: exactly the five colors of the GIC brand board, no other). Contrast is WCAG:

| Variable | Hex | Brand board | Use |
| --- | --- | --- | --- |
| `--chocolate` | `#54483B` | Pantone 404 C (her brown, one of her two favorites) | all small text, solid buttons, header, dark bands (intro, manifesto), mobile menu, lightbox, photo veils |
| `--tinta` | `#322B23` | not in the board: the same brown, darker (owner's request) | only text on arena (7.1:1; chocolate there is 4.5:1). Set by `.page-arena`; `.band-lino` goes back to chocolate |
| `--taupe` | `#837568` | Pantone 402 C (her other favorite) | band under the home team photo, title band of inner pages, borders, icons, lines on arena and lino. Never text on arena (2.3:1); elsewhere text only from 24 px up (4.0:1 with marfil, 3.4:1 on lino) |
| `--lino` | `#E2DFD8` | Warm Gray 1 C | light bands: services and quote (`.band-lino`), light hovers, photo placeholders |
| `--arena` | `#C4B7A7` | Warm Gray 3 C | page background of the site, under the logo pattern (`.page-arena`; the client asked for it on 29 Dec). In the catalog: 1 px lines (`--rule`) and the search highlight |
| `--marfil` | `#F2F2F2` | first swatch | quote form panel, catalog background, solid buttons on hover, text on chocolate, taupe and photos. No longer the page background |

- Small text on light backgrounds is always chocolate (7.9:1 on marfil, 6.7:1 on lino, 4.5:1 on arena). `.page-arena` and `.band-lino` set `--rule: var(--taupe)`;
  in the catalog (marfil) `--rule` is arena. Lines use `var(--rule)` so they follow the band they sit on.
- **Page background** (client, 29 Dec): `.page-arena` (base.css), set on `<body>` by `BaseLayout` for every page except the catalog: the brand board's
  "Patrón Digital-07", the logo capsules in lino 70 % on arena. It is a plain background image (`src/assets/patterns/gic-capsulas-lino.svg`, written by
  `npm run pattern`), never the `.pattern-monogram` mask: a page-high mask is too heavy for phones. Sections without a color of their own let it through.
- Veils and shadows are chocolate with alpha (`rgb(84 72 59 / …)`), never black or another brown.
- Logo as in the brand board: `--logo-light` = marfil on photos and chocolate, `--logo-dark` = chocolate on light backgrounds.
- The old laurel logo is gone everywhere (logo variant, background pattern, provisional PNGs). The wordmark and the monogram (interlaced letters) in `src/assets/logo/`
  are the exact outlines of the client's official PDF (Drive: `LOGOTIPO/PDF/Logo Digital.pdf`): never trace or redraw them. Favicon and apple-touch-icon = marfil monogram on chocolate; `og-image.jpg` = photo, chocolate veil and light wordmark, no text.

**Type** (round 4: the two typefaces of the brand board. Fontsource static files, latin, `src/lib/fonts.ts`):
**Outfit** 300 for titles, statements, the words of the intro and accent words (`--font-display`, `--font-heading`, `--font-accent`);
**Inter** 400/500 for text, labels, menu, buttons and forms (`--font-body`). **No italics anywhere** (the client finds slanted letters too cursive).
No other family or weight is loaded: never ask for Outfit 400+ or Inter 300 (the browser would fake it), nor any italic. **No script fonts.**
- `.t-hero` / `.t-section` / `.t-card`: Outfit 300 uppercase, `--ls-title` .04em, balanced lines. `.t-statement`: Outfit 300.
  `.t-kicker` / `.t-label`: Inter 12 px spaced capitals (.16em). **12 px is the smallest size on the site.**
- Body 15 px, lh 1.7. Secondary text `.t-muted` = chocolate.
- Calls to action of the redesign: `.arrow-btn` (chocolate; `--light` marfil) and `.arrow-link` (line under text), both with a long
  thin `.arrow` (base.css). Solid buttons turn into outline ones on hover (marfil background, chocolate text and border).

**Components**
- Square corners everywhere; the only round element is the floating WhatsApp button.
- `Button.astro`: min height 48 px (`size="sm"` = 44 px, header), padding 22–28 px, Inter 13 px.
  Variants `solid` (chocolate → outline on hover), `light` (marfil → lino, over photos), `outline` (taupe border → chocolate fill,
  marfil text), `outline-light` (marfil 70 % border → marfil fill). Hover is a plain 150 ms color change, nothing moves.
  The quote form's `.btn-like` result buttons copy it.
- Service-style lists: no bullets, items separated by 1 px lines (`.line-list`, `--rule`). Plain line: `.rule`.
- Links (`.link`, footer, quote contact): thin `--rule` underline at rest, chocolate 2 px on hover/focus.
- Gallery (`Gallery.astro`): fixed mosaic (round 2). Desktop 4 columns, 240 px rows, `grid-auto-flow: dense`; `formato: tall` spans
  2 rows, `wide` 2 columns. Phones: 2 columns, 200 px rows. Filters (taupe chips, wrap onto a second line, never cut) hide cells.
  A click opens the lightbox (short fade). No autoplay, no counter, no captions under the photos (the lightbox shows the title).
- Home sections live in `src/components/home/` (order in `HomePage.astro`): Intro (chocolate, H1 = hero.subtitle, sentence with the
  changing word), About (`#nosotros`: framed collage climbing into the band above, title, text, arrow button), Team
  (`#equipo`: label, statement, link, `equipo-gic.jpg` — the photo without uniforms, 1080 px, never larger — whose lower half rests on a taupe band without text), WorkVideo, Offer
  (`#lo-que-hacemos`: three still cards, photo on top and text below, columns from 860 px and stacked at 500 px max under it; "Cotizar este evento" sends
  `{kind: 'event', label, eventType}`, social events only add the note `whatWeDo.eventNote`), Services (`#servicios`, lino list
  band, "Cotizar este servicio"), Stories (testimonials: square-cornered portrait + capitals fragment + quote + names in Outfit; wide photo + "Explora la
  galería"; second text on a darkened photo), then Gallery, Manifesto (chocolate, values in large capitals), Instagram, Faq, QuoteSection.
  New texts: dictionaries `home.*` and `whatWeDo.items[].accent`.
- "Nuestro trabajo en video" (`WorkVideo.astro`, `#video`, after the team): `VIDEO_URL` (`PUBLIC_VIDEO_URL`). YouTube → a poster
  link that swaps in the youtube-nocookie player on click (nothing from YouTube loads before); MP4 → `<video controls preload="none">`;
  empty → not rendered (production until the client sends the unlisted link). Poster `video-trabajo.jpg` = a 1080p frame of the film.
- `home/Faq.astro` (`#preguntas-frecuentes` / `#faq`, before the quote form, linked in the footer): native `<details>`. Items with `draft: true` in
  the dictionaries show only in the preview copy (`IS_PREVIEW` in `src/config.ts` = `PUBLIC_NOINDEX`), labeled "Borrador". When an answer arrives:
  write it in both dictionaries and set `draft: false`.
- Privacy notice (`views/PrivacyPage.astro`, `/privacidad`, `/en/privacy`; texts `privacy.*`), linked in the footer and above "Enviar solicitud" (new
  tab, so the form is not lost). It only says what the site really does: update it when a service that handles visitors' data is added.
- Header: a thin fixed chocolate bar (64 px, 56 on phones) on every page, light logo left, spaced capital links, ES/EN and a
  "Cotizar evento" outline box; below 860 px logo + "Menú ≡" → `MobileMenu.astro`. From 860 to 1199 px the letter spacing and gaps tighten so that six links fit on one line and the logo keeps its size. BaseLayout always adds the spacer under it.
  `BaseLayout header="catalog"` switches it to the catalog variant (see "Catálogo").
- Nav "Equipo" (header, mobile menu, footer) opens the Our Team page (marked `aria-current` there); the other nav items are
  home sections. The website links to the catalog only with its real products (see "Catálogo"). Our Team opens with the whole-team photo (`equipo-gic.jpg`, same as the home team band) rising into the
  title band; each member has a 160 px square portrait (`retrato-*.png`, cropped above the laurel embroidered on the uniforms; provisional).
- Footer (reference video): no background of its own (the page's arena pattern shows), big dark logo, tagline and contact in spaced capitals,
  numbered menu between two lines (with FAQ, and the catalog when it is not a demo), "Contáctanos" in Outfit, Instagram / WhatsApp / e-mail icons (lino square on hover/focus), copyright, privacy notice, and a
  full-width chocolate "Volver arriba" bar. Floating WhatsApp (56 px chocolate circle, line icon, the only shadow; taupe on hover) and a square back-to-top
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
| `npm run local` | Page (8790), panel (8791) and an e-mail catcher (8792) on this PC, with a local database. `-- --rol contenido` enters as an editor |
| `npm run local:wifi` | The same, with the panel (only the panel) open to the phone on the wifi |
| `npm run pruebas` | Types + `pruebas:api` (Vitest) + `pruebas:navegador` (Playwright at 390 and 1440) |
| `npm run migrar` / `usuario` / `media:inicial` | Database, panel users and starting media; local, or Cloudflare with `-- --remoto` |
| `npm run desplegar -- web` / `panel` | Publishes a Worker (the owner runs it) |
| `npm run icons` | Favicon and apple-touch-icon (monogram) and `og-image.jpg` from the vector logo |
| `npm run qr` | Catalog QR → `docs/catalogo-qr.svg` + `.png` (1024 px, chocolate on marfil, level H). URL from `CATALOGO_URL` (default: the GitHub Pages preview) |

Video compression uses the ffmpeg bundled with Remotion (not installed globally), called from its path:
`C:\Users\Cesar Valenzuela\OneDrive\Desktop\Videos\node_modules\@remotion\compositor-win32-x64-msvc\ffmpeg.exe`.
Do not copy it into this project. Original and compressed videos live in `originales/` (git-ignored). `.gitignore` ignores every
`*.mp4`/`*.webm` except `public/video/`, which holds only the short hero clip (round 2; production plays it from R2).

## Folders

- `docs/referencia/` — screenshots and extracted texts of the current site (not published, git-ignored).
- `docs/rediseno/` — approved redesign proposal: screenshots, reference HTML, cropped photos (git-ignored).
- `material-cliente/` — official client material (not published as-is).
- `originales/` — original/compressed video files (git-ignored, never in the repo).
- `src/assets/logo/` — official wordmark and monogram (SVG from the client's PDF).
- `src/i18n/` — dictionaries (es/en must have the same keys; `en satisfies Dictionary` enforces it) and route helpers.
- `src/lib/fonts.ts` — brand @font-face rules + preloads.
- `PENDIENTES.md` — data still missing from the client.
- `src/data/catalogo.ts` — catalog products, categories, photos and `CATALOGO_CONFIG` (see "Catálogo").
- `docs/catalogo-qr.*` — printable catalog QR (`npm run qr`). `docs/rediseno/catalogo/` — catalog screenshots (git-ignored).

## Gotchas

- Astro scopes component styles. A class passed to a child component is styled from the parent with `:global(.x)`,
  and when the child already sets the same property, raise specificity (`.parent :global(.x)`).
- Home hero (`Hero.astro`): background clip under the header bar (100svh − header), `public/video/hero.mp4` (`HERO_VIDEO` in `src/config.ts`, how it was cut is
  noted there) under a flat 80 % chocolate veil (like the cover of the brand board), the tagline in Outfit capitals above the light logo, no buttons. No entrance: logo,
  tagline and veil are there from the first paint. `<video autoplay muted loop
  playsinline preload="metadata" poster>` whose `<source>` only has `data-src`: the script gives it the URL after `load` +
  `requestIdleCallback`, so the clip never competes with the first paint (with reduced motion it is never attached until the
  visitor presses play; without JS the poster stays). The poster is preloaded (`HomePage.astro`); the LCP is the clip (≈3 s simulated mobile). "Pausar video" sits bottom right, left of the WhatsApp circle,
  and fires `hero:motion`, which also stops the changing word. The ffmpeg bundled with Remotion is minimal (no fps, tile or
  setpts filters): cut segments with `-ss/-t` and join them with the concat demuxer (`-f concat -c copy`).
- `home/Intro.astro`: the large word (`home.intro.changing`) cross-fades every 2.6 s, only while on screen and while the hero clip plays (`hero:motion`).
  Screen readers, reduced motion and no JS get the full sentence (`home.intro.words`): keep both keys in step.
- `home/Offer.astro`: `servicio-logistica.png` is 500 px wide, so the cards never pass 500 px (3:2 photos).
- Photos with the old laurel logo on the uniforms (`nosotros-equipo.jpg`, `equipo-gabriela.png`, `equipo-lissann.png`) were moved to
  `originales/fotos-sin-uso/`: do not bring them back.
- `astro.config.mjs` reads `CATALOGO_CONFIG.demo` from `src/data/catalogo.ts` as text (that file imports photos): keep the `demo: true,` line format.
- `src/pages/robots.txt.ts` writes robots.txt with the sitemap of the current domain; `public/_redirects` (read by the Worker's static assets) sends `/login` to `/`.
- `celular` is `type="text" inputmode="tel"`: `autocomplete="tel-national"` is not valid on `type="tel"`.
- `scripts/assets/og-photo.jpg` (the candles photo) is used only by `npm run icons` for og-image.jpg.
- "Cotizar este servicio" / "Cotizar este evento" store `{kind, label, eventType?}` in `sessionStorage['gic-quote-service']` and fire
  `quote:service`; the quote form reads it (`noteIntent` in `QuoteForm.astro`).
- Request form: option values live in `src/lib/request-options.ts` (the server imports it: never copy it); labels in the dictionaries.
- Logo: the wordmark is defined once per page as `<symbol id="gic-wordmark">` (`LogoSprite.astro`, in `BaseLayout`) and `Logo.astro`
  draws it with `<use>`. `src/lib/svg.ts` compacts its path data.
- CSS is inlined into each page (`build.inlineStylesheets: always`) to avoid render-blocking requests.
- Security: `security.csp` in `astro.config.mjs` writes a Content-Security-Policy `<meta>` on every page with the hashes of Astro's
  scripts and styles. Consequences: no `style="…"` attributes and no inline `<script>`/`<style>` that Astro does not process (use
  classes; set styles from JS instead), and every new outside service (a CDN for photos, analytics…) must be added to its
  directives. `public/_headers` adds the headers a `<meta>` cannot carry (frame-ancestors, HSTS, nosniff…) on static files only: the Workers' own answers set theirs in code.
  External links use `rel="noopener noreferrer"`.
- 404: `src/pages/404.astro` (es) and `src/pages/en/404.astro` (en). Cloudflare serves the closest `404.html` (`not_found_handling`), so an
  integration in `astro.config.mjs` moves `/en/404/index.html` to `/en/404.html` after the build. `astro preview` always shows the root one.
- WhatsApp links go through `whatsappUrl()` (`src/lib/whatsapp.ts`) with the page's first message (`floating.messages`);
  views pass `whatsapp="team" | "request"` to `BaseLayout` (default `home`).
- SEO: `BusinessSchema.astro` (JSON-LD LocalBusiness, home only, confirmed data only). Analytics: Cloudflare Web Analytics
  beacon only when `PUBLIC_CF_ANALYTICS_TOKEN` is set.
- Hero veil: flat rgb(84 72 59 / .8): the lowest contrast of the tagline over the whole clip (the white cake) is 4.6:1; re-check it if the clip changes.
  Dark testimonial: rgb(84 72 59 / .82), lowest 4.8:1.
- Contrast: taupe fails for small text on every light color, so hovers thicken the underline instead of recoloring.
- Quote form (`QuoteForm.astro`, inside `QuoteSection.astro` on the home `#cotizar` and on `/nueva-solicitud`): 3 steps only with JS.
  `html.js` (inline script in `BaseLayout` <head>) hides steps 2–3 from the first paint; without JS the whole form shows and posts
  normally to `/api/solicitudes` (the Worker answers that form-encoded POST with a page that offers WhatsApp; it is not stored). Field `name`s are the API contract: do not rename them.
- Pages are thin wrappers (`src/pages/*.astro`, `src/pages/en/*.astro`) around shared views in `src/views/` that take `locale`.
- Formats per language via `src/lib/format.ts` (es-DO / en-US). Form default currency: DOP (es), USD (en).
- `npm run traduccion` regenerates `docs/traduccion-revision.md` from the dictionaries; run it after changing any text.
- Links must go through `routePath`/`sectionHref`/`withBase` (the GitHub Pages preview lives under `/gic-events`).
- GitHub Pages publishes the preview from `main`. To publish, the owner pushes both branches: `git push origin rediseno-marca rediseno-marca:main`.
- Below 860 px the floating WhatsApp / back-to-top hide while the quote form is on screen (`html.has-form-on-screen`, `FloatingActions.astro`).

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
Palette mapping: their teal → chocolate, slate → cacao, white → marfil (cacao left in round 3). Screenshots: `docs/rediseno/ronda3/`.
Lighthouse (simulated mobile): home 83–91 performance, 100 accessibility / best practices / SEO; team 97, request 99.

### Round 3 (client comments, 22 Dec 2026, branch `rediseno-marca`)

The client reviewed the home on her phone and sent the brand board (`BRANDBOARD_GIC Events`), three captions and a voice note:
- colors exactly from the board. The light brown (`#89614A`) was not in it. She loves the last two (`#837568`, `#54483B`), the second
  (`#E2DFD8`) may be used, the third (`#C4B7A7`) as little as possible;
- the counters block "Nuestros eventos" is not needed → `home/Proof.astro` and its texts deleted;
- the script lettering is too cursive → Outfit; "¿Conversamos?" → "Contáctanos" / "Contact us".

### Round 4 (26 Dec 2026, branch `rediseno-marca`)

No new design: fixes what had drifted from the client's requests and from quote 002-2026. Brand board typefaces (Outfit + Inter) on the site, the
catalog and the QR; no ovals; no laurel in any photo; no parallax, sticky photo or smooth scrolling; one photo per event type; new About, team and
Google texts; FAQ; privacy notice; conditional catalog link; robots.txt and `_redirects`. Screenshots before/after: `docs/rediseno/ronda4/`.
Lighthouse (simulated mobile, local): home 95–98, other pages 99–100, accessibility / best practices / SEO 100 (catalog SEO 66 while `noindex`).

### Owner's corrections (29 Dec 2026, branch `rediseno-marca`)

Seven comments on the live preview: new H1, a new intro sentence (its three words change one at a time: the owner asked for the animation back), no "No eres un cliente más…" kicker, "se ve así",
"Servicio de bebidas" instead of catering and cocktails (the service keeps `id: "catering"`), and the brand's light logo pattern wherever the page was white.

## Backend (phase 5, quote 002-2026)

Part A (everything local) is done; Part B puts it online (steps for the owner in `DESPLIEGUE.md`; not deployed yet). The pattern comes from `C:\dev\panel-catalogo`.

- `backend/site` — `gic-web`: `POST /api/solicitudes`, `GET /api/galeria`, `GET /media/…` and the cron (`scheduled.ts`, every 15 min: retries
  notices, cleans `limites`, erases old data at 08:00 UTC). **It has no route that reads requests.** Only `/api/*` and `/media/*` run the Worker.
- `backend/panel` — `gic-panel`: `server/` (API, Access JWT in `access.ts`, closed by default) and `web/` (React, Spanish only, no animations, real
  paths because Access loses what follows a `#`). Roles `admin` / `contenido` come from the table `usuarios`; for `contenido` requests and settings are 404.
- `backend/shared` — code of both Workers (notice e-mail, R2 files, states) and `panel-types.ts`, the contract between the panel and its API.
- `backend/tools`, `backend/tests` — commands and tests. `backend` has its own tsconfigs and is excluded from the site's.
- Tables and fields are in Spanish because they are the form's. Field names of the form = the API contract.
- The website: `Gallery.astro` draws the built-in photos and replaces them with `/api/galeria` if it brings any. `PUBLIC_TURNSTILE_SITEKEY`,
  `PUBLIC_VIDEO_URL` and `PUBLIC_HERO_VIDEO_URL` switch on Turnstile and the R2 videos; without them the page works as before.
- `ENTORNO=local`, `CORREO_LOCAL` and `RESEND_URL_LOCAL` only exist in the `local.env` files / `--var` of the tools: in production they would open the panel.
- Never log names, e-mails, phones or messages. The repository is public: no real e-mails, keys or client data in it.
- Local gotchas: the panel's wrangler starts after the page's one, and wrangler's local traces are off, because both share a SQLite file
  (SQLITE_BUSY). Playwright traces are off: the recorder reads `blob:` images and the panel's CSP blocks it. In CSS, `.sr-only` needs its `!important`.

## Catálogo (phase 7, quote 003-2026)

Rental / decoration catalog with orders sent by WhatsApp, after Fecafe's menu (`C:\dev\_referencias\fecafe-web`, reference only)
without its table mode, open/closed state, dark mode or animations. Routes `/catalogo` and `/en/catalog` (`ROUTES.catalog`).

**Separate product, linked when real** (round 4: the client was told the main page would link to it): the header, mobile menu, footer and
sitemap include the catalog only when `CATALOGO_CONFIG.demo` is `false`. While it is `true` it is reached only by its URL / the QR.
The catalog itself links to nothing of the website (logo is not a link, no "back to the site", its own footer with only the logo and
copyright: `BaseLayout header="catalog"` renders `<slot name="footer">` instead of the site footer and skips the mobile menu).

**Changing products** — everything lives in `src/data/catalogo.ts`:
- `CATALOGO_CONFIG.demo`: `true` while the data is the example (lino notice on top, `noindex`, not linked and not in the sitemap). Set `false` with the real list: the links appear by themselves.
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

**QR**: `npm run qr` (`scripts/generate-qr.mjs`, `qrcode` + `opentype.js` to draw "Catálogo · GIC Events" in Outfit as outlines).
Regenerate with `CATALOGO_URL=https://gicevents.com.do/catalogo npm run qr` when the site moves to the final domain.

QA (Dec 2026): Playwright flow at 1440 / 390 (ES + EN), keyboard (dialogs keep Tab inside, focus returns), axe-core clean except the
site-wide `region` note on the floating WhatsApp, no-JS view. Lighthouse simulated mobile: performance 89–93, accessibility / best
practices 100, SEO 100 with `demo: false` (63 while `noindex` is on, by design).

