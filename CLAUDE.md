# GIC Events & Weddings — website + catalog

Client website for **GIC Events & Weddings** (wedding & event planners, Dominican Republic).
Goal: a rebuilt-from-scratch website for https://gicevents.com.do, plus English version,
gallery by event type, FAQ, request form with e-mail notice, WhatsApp button, admin panel and
(phase 7) a catalog with WhatsApp orders.

The full brief lives in the prompt the owner gave (sections 0–12). Key rules are repeated here.

**Current stage: brand redesign** (branch `rediseno-marca`, phases A–E, brief in `docs/rediseno/PROMPT-rediseno-marca.md`).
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
| Animations | GSAP + ScrollTrigger + SplitText + ScrollSmoother (GSAP "Standard no-charge license", verified on npm: gsap 3.15.x) — all in `src/scripts/animations.ts`, one isolated function per effect |
| i18n | Astro i18n: Spanish at `/` (default), English at `/en/` |
| Backend | Cloudflare Pages Functions (`/functions/api`) |
| Database | Cloudflare D1 (SQLite), migrations in `/migrations` |
| Gallery files | Cloudflare R2 |
| E-mail | Resend |
| Anti-spam | Cloudflare Turnstile |
| Hosting | Cloudflare Pages (free tiers) |

## Design system (brand redesign — source of truth)

Only one design exists (no themes). All values are CSS variables in `src/styles/tokens.css`.

**Colors** (team clothing palette, approved over the brand manual). Use exactly these, no intermediate tones:

| Variable | Hex | Use |
| --- | --- | --- |
| `--chocolate` | `#583827` | main text, solid buttons, dark bands (team, intro, mobile menu) |
| `--cacao` | `#89614A` | form field borders, link hover on light backgrounds (never text on champán: 4.3:1) |
| `--caqui` | `#C2A68A` | 1 px lines, chip and outline-button borders (never text on light backgrounds) |
| `--champan` | `#F0E4D5` | light bands (services, quote, footer); light text on chocolate |
| `--marfil` | `#F7F3EE` | page background, cards on champán, text on photos and chocolate |

- Back to the brand manual = change only those five values (`#54483B`, `#837568`, `#C4B7A7`, `#E2DFD8`, `#F2F2F2`).
- Logos keep their official colors: light `#CDC9C3` (`--logo-light`), dark `#54483B` (`--logo-dark`). Do not recolor without approval.
- The intro is light (champán, then a marfil curtain, dark logo). The blue flowers of the proposal were dropped ("too childish");
  later the owner asked for a sliding blue ribbon: `--ribbon` / `--ribbon-sheen` (dusty blue) are the only tones outside the palette,
  used only by the intro ribbon, on trial until the owner approves it. The ribbon is a band drawn every frame by
  `src/scripts/intro-ribbon.ts` (front face `--ribbon`, reverse `--ribbon-sheen`): it slides in turning over once on itself
  (the twist travels with the material), its tails sway, the loop tightens, a marfil glint runs along it and it lifts away.
  Route in `data-ribbon` (Intro.astro); every handle moves with its anchor so the curve stays smooth; values in `RIBBON_CONFIG`.
- The brief says the solid header is `#F2F2F2`; it uses `--marfil` so the palette has no sixth tone.

**Type** (Fontsource static files, latin, `src/lib/fonts.ts`). Changed after phase E at the owner's request ("más profesional y estética"):
display titles in **EB Garamond** 400 (+ italic, `--font-display`), a Garamond that echoes the GIC logo and the current site;
Outfit 300/400 for small UI headings (`--font-heading`: values, form steps); Inter 400/500 for text.
Cormorant Garamond was tried and dropped: its acute accents render off-center (ó, á, í).
- H1 hero `.t-hero`: Garamond 400, `--fs-hero`, lh .95.
- H2 section `.t-section`: Garamond 400, `--fs-h2`, lh 1. Service titles `.t-card`: `--fs-h3`.
- About phrase `.t-statement`: Garamond 400, `--fs-statement`, lh 1.2. Testimonial highlight: Garamond italic `--fs-quote`.
- Counters `.t-number` (Garamond). Secondary text `.t-muted` = cacao, only on marfil (never on champán).
- Body 15–17 px, lh 1.6. Nav and small labels `.t-label`: 12 px, uppercase, `.2em`.
- **No small labels above titles.**

**Components**
- Square corners everywhere; the only round element is the floating WhatsApp button.
- `Button.astro`: min height 48 px (`size="sm"` = 44 px, header), padding 22–28 px, Inter 14 px.
  Variants `solid` (chocolate), `light` (marfil, over photos), `outline` (caqui border), `outline-light` (marfil 70 % border).
  Hover / keyboard focus: a fill rises from the bottom and leaves upwards (`::before`, colour `--btn-fill`: cacao on solid,
  champán on light, chocolate on outline with marfil text, marfil on outline-light with chocolate text). The quote form's
  `.btn-like` result buttons copy it.
- Service-style lists: no bullets, items separated by 1 px caqui lines (`.line-list`). Plain line: `.rule`.
- Links (`.link`, footer, quote contact): thin caqui underline at rest, chocolate 2 px on hover/focus.
- Gallery (`Gallery.astro`): endless strip that bleeds off the right edge and drifts slowly (28 px/s; slides cloned once,
  clones aria-hidden). Press-and-hold stops it, mouse drag / swipe move it, it resumes 1.6 s after release; it also stops on
  keyboard focus, with the lightbox open and off screen, and never moves with reduced motion. Pause/play button (WCAG 2.2.2),
  "03 / 08" counter, 1 px progress line, prev/next buttons (hidden on phones). A short tap opens the lightbox.
  No captions under the photos (owner request; the lightbox shows the title). Filters hide originals and clones; when the
  visible photos fit on screen (e.g. one category) there are no clones, no drift and no controls.
- Laurel background (`.bg-laurel`, on trial): the GIC laurel (without "events") repeated very faintly in caqui on the marfil
  sections (about, gallery, quote). Tile `src/assets/patterns/laurel-tile.webp` from `npm run pattern`
  (`scripts/generate-pattern.mjs`, size/opacity there: mark 72 px, tile 280 px, 36 %); its URL is set as `--pattern-laurel` on <html> by BaseLayout.
- Services are editorial rows (photo 7/12 + text 5/12, alternating), no card box. About = statement + team photo, counters in a lined band.
- Header: fixed; transparent over the home hero (`BaseLayout headerOverHero`), solid after 80 px (marfil, dark logo,
  caqui bottom line, 300 ms). Solid from the start on other pages. Below 860 px: logo + "Menú" → `MobileMenu.astro`
  (full-screen chocolate `<dialog>`, links in Outfit 300 34 px). Login → `/admin` only in that panel and the footer.
- Testimonials: each couple's wedding photo (4:5, same files as the gallery, as on the current site; map `PHOTOS` in
  `Testimonials.astro`) with a marfil panel overlapping its lower edge; the second column sits 120 px lower (desktop).
- Nav "Equipo" (header, mobile menu, footer) opens the Our Team page (marked `aria-current` there); the other nav items are
  home sections. Our Team opens with the whole-team photo (`equipo-gic.jpg`, same as the home team band) rising into the
  title band.
- Intro has no visible skip button (owner request); Esc closes it.
- Footer on champán; floating WhatsApp (56 px chocolate circle, line icon, the only shadow) and square back-to-top above it.

**Spacing**: container 1180 px with 5 % side padding (`.container`); sections 144 px vertical padding (96 px on mobile, `.section`).

**Quality**: AA contrast on all text, 44 px touch targets, visible focus, no decorative gradients or shadows,
`prefers-reduced-motion: reduce` disables all animation.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Astro dev server |
| `npm run build` | `astro check` + production build (must pass at the end of every phase) |
| `npm run preview` | Preview the build |
| `npm run logo` | Vectorize the logos with potrace → `src/assets/logo/*.svg` (uses `material-cliente/` when present) |
| `npm run icons` | Favicon (GIC monogram), apple-touch-icon and `og-image.jpg` from the vector logo |

Video compression uses the ffmpeg bundled with Remotion (not installed globally), called from its path:
`C:\Users\Cesar Valenzuela\OneDrive\Desktop\Videos\node_modules\@remotion\compositor-win32-x64-msvc\ffmpeg.exe`.
Do not copy it into this project. Original and compressed videos live in `originales/` (git-ignored).

## Folders

- `docs/referencia/` — screenshots and extracted texts of the current site (not published, git-ignored).
- `docs/rediseno/` — approved redesign proposal: screenshots, reference HTML, cropped photos (git-ignored).
- `material-cliente/` — official client material (not published as-is).
- `originales/` — original/compressed video files (git-ignored, never in the repo).
- `src/assets/logos-provisionales/` — logos downloaded from the current site; replaced by `material-cliente/` when it arrives.
- `src/i18n/` — dictionaries (es/en must have the same keys; `en satisfies Dictionary` enforces it) and route helpers.
- `src/lib/fonts.ts` — brand @font-face rules + preloads.
- `PENDIENTES.md` — data still missing from the client.

## Gotchas

- Astro scopes component styles. A class passed to a child component is styled from the parent with `:global(.x)`,
  and when the child already sets the same property, raise specificity (`.parent :global(.x)`).
- Home hero: one photo (`hero-velas.jpg`, a 2500 px crop of the client original with the proposal framing), no slider.
  On trial: `HERO_LAYOUT` in `src/config.ts` = `'split'` (HeroSplit.astro: the whole vertical original `hero-velas-vertical.jpg`
  beside the GIC wordmark on champán, like og-image.jpg; never enlarged, it drifts slowly along the table; solid header;
  every 9 s a quick caqui → marfil light sweeps diagonally across the letters, masked by `gic-wordmark.svg?url`, paused off screen)
  or `'full'` (Hero.astro, header over the photo).
- ScrollTrigger scrolls the page to the top while it measures, which cancels the browser jump to a URL anchor;
  `restoreHashTarget()` in `animations.ts` scrolls back to the section after `ScrollTrigger.refresh()`.
- `[data-counter]` is reserved for the count-up numbers in `animations.ts`: never reuse that attribute for other elements.
- Scroll animation hooks (`animations.ts`): `.reveal` (rise 14 px + fade), `.curtain` (soft clip-path reveal of a photo wrapper),
  large titles with `.reveal` (`.t-section`, `.t-statement`, `.team-band__title`) slide up line by line out of a mask (SplitText),
  `.line-list` lines draw left → right (they are backgrounds sized by `--line`). Hover: nav hairline grows, service photos zoom 3.5 %.
  No ScrollSmoother: the page scrolls natively (`scroll-padding-top` keeps anchors below the fixed header).
- "Cotizar este servicio" stores `{id, label}` in `sessionStorage['gic-quote-service']` and fires `quote:service`; the quote form reads it.
- Playwright: the test tab must be in front (`page.bringToFront()`), otherwise GSAP timelines freeze (requestAnimationFrame is paused).
- Request form: option values live in `src/lib/request-options.ts` (shared with the phase 5 API); labels in the dictionaries.
- Logo: the wordmark is defined once per page as `<symbol id="gic-wordmark">` (`LogoSprite.astro`, in `BaseLayout`) and `Logo.astro`
  draws it with `<use>`. `src/lib/svg.ts` rounds the potrace path data to whole units (half the size, invisible at the sizes used);
  the intro uses the same compacted data.
- CSS is inlined into each page (`build.inlineStylesheets: always`) to avoid render-blocking requests.
- 404: `src/pages/404.astro` (es) and `src/pages/en/404.astro` (en). Cloudflare Pages serves the closest `404.html`, so an
  integration in `astro.config.mjs` moves `/en/404/index.html` to `/en/404.html` after the build. `astro preview` always shows the root one.
- WhatsApp links go through `whatsappUrl()` (`src/lib/whatsapp.ts`) with the page's first message (`floating.messages`);
  views pass `whatsapp="team" | "request"` to `BaseLayout` (default `home`).
- SEO: `BusinessSchema.astro` (JSON-LD LocalBusiness, home only, confirmed data only). Analytics: Cloudflare Web Analytics
  beacon only when `PUBLIC_CF_ANALYTICS_TOKEN` is set. Hero photo is a `<Picture>` (AVIF + WebP).
- Hero veil is stronger on phones (texts sit over the candles): re-measure contrast if the hero photo changes.
- Contrast: cacao on champán is 4.3:1, so hovers on champán bands thicken the underline instead of turning cacao.
- Quote form (`QuoteForm.astro`, inside `QuoteSection.astro` on the home `#cotizar` and on `/nueva-solicitud`): 3 steps only with JS.
  `html.js` (inline script in `BaseLayout` <head>) hides steps 2–3 from the first paint; without JS the whole form shows and posts
  normally to `/api/solicitudes` (phase 5 must accept that form-encoded POST too). Field `name`s are the API contract: do not rename them.
- Pages are thin wrappers (`src/pages/*.astro`, `src/pages/en/*.astro`) around shared views in `src/views/` that take `locale`.
- Formats per language via `src/lib/format.ts` (es-DO / en-US). Form default currency: DOP (es), USD (en).
- `npm run traduccion` regenerates `docs/traduccion-revision.md` from the dictionaries; run it after changing any text.
- Links must go through `routePath`/`sectionHref`/`withBase` (the GitHub Pages preview lives under `/gic-events`).
- Pages call `window.dispatchEvent(new Event('layout:changed'))` after changing height so ScrollTrigger refreshes.
- Intro (home only): `IntroGate.astro` (inline `<head>` script, adds `html.intro-on`), `Intro.astro` (markup, in the `overlays` slot),
  `src/scripts/intro.ts` (GSAP timeline). The signature splits the vectorized wordmark into its 9 letter subpaths, sorted left → right;
  re-running `npm run logo` keeps it working as long as each letter stays one subpath. Hero texts that enter after the intro carry
  `data-intro-rise="1"` / `"2"`; the hero photo carries `data-intro-zoom` (settles 1.08 → 1 as the curtains rise). Scroll is locked with event listeners (not `overflow: hidden`) to avoid a layout shift.
  It plays on every load of the home page (owner's request), except with an anchor in the URL or reduced motion; `?intro` forces it.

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
B. Animated intro (home ES/EN only, on every home load (first it was once per session), signature drawn from the vector logo).
C. Home: hero, about, values, counters, services, gallery with filters (+ "Ver video" button), testimonials, team band.
D. 3-step quote form (home `#cotizar` and `/nueva-solicitud`, ES/EN) keeping every field, validation and the API contract.
E. Our Team, 404, legal pages, English review; QA (Playwright 1440/390 vs `docs/rediseno/capturas/`, contrast, keyboard,
   reduced motion, Lighthouse ≥ 90, no CLS). Legacy token aliases deleted.
