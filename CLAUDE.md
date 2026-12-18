# GIC Events & Weddings — website + catalog

Client website for **GIC Events & Weddings** (wedding & event planners, Dominican Republic).
Goal: a rebuilt-from-scratch website for https://gicevents.com.do, plus English version,
gallery by event type, FAQ, request form with e-mail notice, WhatsApp button, admin panel and
(phase 7) a catalog with WhatsApp orders.

The full brief lives in the prompt the owner gave (sections 0–12). Key rules are repeated here.

**Current stage: round 2 (client comments)** on branch `rediseno-marca`, phases A–D (see "Round 2" under Phases).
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
| Animations | None (round 2). GSAP was uninstalled. Only 150 ms color transitions on hover/focus (`--dur-ui`) and a short opacity fade for the lightbox and the mobile menu |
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

**Type** (Fontsource static files, latin, `src/lib/fonts.ts`). Changed after phase E at the owner's request ("más profesional y estética"):
display titles in **EB Garamond** 400 (+ italic, `--font-display`), a Garamond that echoes the GIC logo and the current site;
Outfit 300/400 for small UI headings (`--font-heading`: values, form steps); Inter 400/500 for text.
Cormorant Garamond was tried and dropped: its acute accents render off-center (ó, á, í).
- H1 `.t-hero` (home: the chocolate headline band): Garamond 400, `--fs-hero`, lh .95.
- H2 section `.t-section`: Garamond 400, `--fs-h2`, lh 1. Service titles `.t-card`: `--fs-h3`.
- About phrase `.t-statement`: Garamond 400, `--fs-statement`, lh 1.2. Testimonial highlight: Garamond italic `--fs-quote`.
- Counters `.t-number` (Garamond). Secondary text `.t-muted` = cacao, only on marfil (on arena it turns chocolate).
- Body 15–17 px, lh 1.6. Nav and small labels `.t-label`: 12 px, uppercase, `.2em`.
- **No small labels above titles.**

**Components**
- Square corners everywhere; the only round element is the floating WhatsApp button.
- `Button.astro`: min height 48 px (`size="sm"` = 44 px, header), padding 22–28 px, Inter 14 px.
  Variants `solid` (chocolate → cacao on hover), `light` (marfil → arena, over photos), `outline` (taupe border → chocolate fill,
  marfil text), `outline-light` (marfil 70 % border → marfil fill). Hover is a plain 150 ms color change, nothing moves.
  The quote form's `.btn-like` result buttons copy it.
- Service-style lists: no bullets, items separated by 1 px lines (`.line-list`, `--rule`). Plain line: `.rule`.
- Links (`.link`, footer, quote contact): thin `--rule` underline at rest, chocolate 2 px on hover/focus.
- Gallery (`Gallery.astro`): fixed mosaic (round 2). Desktop 4 columns, 240 px rows, `grid-auto-flow: dense`; `formato: tall` spans
  2 rows, `wide` 2 columns. Phones: 2 columns, 200 px rows. Filters (taupe chips, wrap onto a second line, never cut) hide cells.
  A click opens the lightbox (short fade). No autoplay, no counter, no captions under the photos (the lightbox shows the title).
- "Lo que hacemos" (`WhatWeDo.astro`, `#lo-que-hacemos`, between about and services): Bodas / Eventos sociales / Corporativos,
  a 560 px photo with a marfil card over it (right, left, right: the couple stands on the left of the wedding photo); on phones the
  photo, then the text. "Cotizar este evento →" sends `{kind: 'event', label, eventType}` like "Cotizar este servicio": the quote
  form presses the chip `boda` / `corporativo`; social events (several types) only add the note `whatWeDo.eventNote` to the message.
- "Nuestro trabajo en video" (`WorkVideo.astro`, `#video`, before testimonials): `VIDEO_URL` (`PUBLIC_VIDEO_URL`). YouTube → a poster
  link that swaps in the youtube-nocookie player on click (nothing from YouTube loads before); MP4 → `<video controls preload="none">`;
  empty → not rendered (production until the client sends the unlisted link). Poster `video-trabajo.jpg` = a 1080p frame of the film.
- Services are editorial rows (photo 7/12 + text 5/12, alternating), no card box. About = statement + team photo, counters in a lined band.
- Header: fixed; transparent over the home hero (`BaseLayout headerOverHero`) with navigation only (no logo: the hero shows it),
  solid after 80 px (marfil, dark logo fades in,
  caqui bottom line; colors only, no movement). Solid from the start on other pages. Below 860 px: logo + "Menú" → `MobileMenu.astro`
  (full-screen chocolate `<dialog>`, short opacity fade, links in Garamond 34 px). Login → `/admin` only in that panel and the footer.
- Testimonials: each couple's wedding photo (4:5, same files as the gallery, as on the current site; map `PHOTOS` in
  `Testimonials.astro`) with a marfil panel overlapping its lower edge; the second column sits 120 px lower (desktop).
- Nav "Equipo" (header, mobile menu, footer) opens the Our Team page (marked `aria-current` there); the other nav items are
  home sections. Our Team opens with the whole-team photo (`equipo-gic.jpg`, same as the home team band) rising into the
  title band.
- Footer on arena with a 1 px taupe top line (it follows the arena quote band on the home and the request page); floating WhatsApp (56 px chocolate circle, line icon, the only shadow; cacao on hover) and a square back-to-top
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

## Gotchas

- Astro scopes component styles. A class passed to a child component is styled from the parent with `:global(.x)`,
  and when the child already sets the same property, raise specificity (`.parent :global(.x)`).
- Home hero (`Hero.astro`): full-screen background clip `public/video/hero.mp4` (`HERO_VIDEO` in `src/config.ts`, how it was cut is
  noted there) under a flat 50 % chocolate veil, light logo + tagline in the center, no buttons. `<video autoplay muted loop
  playsinline preload="metadata" poster>` whose `<source>` only has `data-src`: the script gives it the URL after `load` +
  `requestIdleCallback`, so the clip never competes with the first paint (with reduced motion it is never attached until the
  visitor presses play; without JS the poster stays). The poster is preloaded (`HomePage.astro`); Chrome does not count a
  full-screen image as LCP, so the LCP is the tagline (Inter 400, preloaded: keep it that weight). "Pausar video" sits bottom right, left of the WhatsApp circle,
  and fires `hero:motion`, which also stops the changing word. The ffmpeg bundled with Remotion is minimal (no fps, tile or
  setpts filters): cut segments with `-ss/-t` and join them with the concat demuxer (`-f concat -c copy`).
- `HeadlineBand.astro`: chocolate band under the hero with the page H1. ES "Creando momentos <word>", EN "Moments made <word>"
  (the word must be last so nothing shifts); words stacked in one grid cell, 3 s each, 400 ms opacity fade, only while the band is
  on screen (IntersectionObserver); hidden words are also `visibility: hidden` so contrast checkers skip them. The full H1 is a
  visually hidden text, the visible parts are aria-hidden.
- `scripts/assets/og-photo.jpg` (the candles photo) is used only by `npm run icons` for og-image.jpg.
- "Cotizar este servicio" / "Cotizar este evento" store `{kind, label, eventType?}` in `sessionStorage['gic-quote-service']` and fire
  `quote:service`; the quote form reads it (`noteIntent` in `QuoteForm.astro`).
- Request form: option values live in `src/lib/request-options.ts` (shared with the phase 5 API); labels in the dictionaries.
- Logo: the wordmark is defined once per page as `<symbol id="gic-wordmark">` (`LogoSprite.astro`, in `BaseLayout`) and `Logo.astro`
  draws it with `<use>`. `src/lib/svg.ts` rounds the potrace path data to whole units (half the size, invisible at the sizes used).
- CSS is inlined into each page (`build.inlineStylesheets: always`) to avoid render-blocking requests.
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
7. Catalog with WhatsApp orders.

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
