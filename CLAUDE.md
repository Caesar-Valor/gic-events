# GIC Events & Weddings — website + catalog

Client website for **GIC Events & Weddings** (wedding & event planners, Dominican Republic).
Goal: an improved, rebuilt-from-scratch replica of https://gicevents.com.do, plus English version,
gallery by event type, FAQ, request form with e-mail notice, WhatsApp button, admin panel and
(phase 7) a catalog with WhatsApp orders.

The full brief lives in the prompt the owner gave (sections 0–12). Key rules are repeated here.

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

## Design system

- Two themes via `<html data-theme="web">` (default) and `data-theme="marca"`; in dev, `?tema=marca` switches.
  All colors and fonts are CSS variables (`--gold`, `--heading`, `--text`, `--blush`, `--font-heading`, `--font-body`, …).
- Theme `web`: EB Garamond (headings) + Prompt (body/menu/buttons), Playwrite MX only for the contact-page phrase.
- Theme `marca`: official palette (`#54483B`, `#837568`, `#C4B7A7`, `#E2DFD8`, `#F2F2F2`), Outfit + Inter.
- Fonts self-hosted with Fontsource (`font-display: swap`).
- Buttons have square corners. Botanical ornaments are our own SVGs.
- `prefers-reduced-motion: reduce` disables all animations.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Astro dev server (both themes' fonts are loaded; switch with `?tema=marca`) |
| `npm run build` | `astro check` + production build (must pass at the end of every phase) |
| `npm run preview` | Preview the build |
| `npm run logo` | Vectorize the logos with potrace → `src/assets/logo/*.svg` (uses `material-cliente/` when present) |
| `npm run icons` | Favicon (GIC monogram), apple-touch-icon and `og-image.jpg` from the vector logo |

Theme for a build: `PUBLIC_THEME=web|marca` (see `.env.example`). Production ships only that theme's fonts.

Video compression uses the ffmpeg bundled with Remotion (not installed globally), called from its path:
`C:\Users\Cesar Valenzuela\OneDrive\Desktop\Videos\node_modules\@remotion\compositor-win32-x64-msvc\ffmpeg.exe`.
Do not copy it into this project. Original and compressed videos live in `originales/` (git-ignored).

## Folders

- `docs/referencia/` — screenshots and extracted texts of the current site (not published).
- `material-cliente/` — official client material (not published as-is).
- `originales/` — original/compressed video files (git-ignored, never in the repo).
- `src/assets/logos-provisionales/` — logos downloaded from the current site; replaced by `material-cliente/` when it arrives.
- `src/i18n/` — dictionaries (es/en must have the same keys; `en satisfies Dictionary` enforces it) and route helpers.
- `src/theme/fonts.ts` — per-theme @font-face generation.
- `PENDIENTES.md` — data still missing from the client.

## Gotchas

- Astro scopes component styles. A class passed to a child component is styled from the parent with `:global(.x)`,
  and when the child already sets the same property, raise specificity (`.parent :global(.x)`).
- Hero component (phase 2): one photo = static; two or more = crossfade slider.
- `[data-counter]` is reserved for the odometer counters in `animations.ts`: never reuse that attribute for other elements.
- With ScrollSmoother active, Playwright `fullPage` screenshots come out blank below the first screen; take viewport screenshots while scrolling instead.
- Fixed elements (floating buttons, header) must live outside `#smooth-content`; dialogs are fine anywhere (top layer).
- Request form: option values live in `src/lib/request-options.ts` (shared with the phase 5 API); labels in the dictionaries.
- Pages are thin wrappers (`src/pages/*.astro`, `src/pages/en/*.astro`) around shared views in `src/views/` that take `locale`.
- Formats per language via `src/lib/format.ts` (es-DO / en-US). Form default currency: DOP (es), USD (en).
- `npm run traduccion` regenerates `docs/traduccion-revision.md` from the dictionaries; run it after changing any text.
- Links must go through `routePath`/`sectionHref`/`withBase` (the GitHub Pages preview lives under `/gic-events`).
- Pages call `window.dispatchEvent(new Event('layout:changed'))` after changing height so ScrollTrigger refreshes.

## Phases

0. Brief, reference screenshots, `CLAUDE.md`, `PENDIENTES.md`, plan → wait for approval.
1. Astro project, tokens, fonts, assets, top bar, header, side menu, footer, buttons, titles.
2. Full home with all animations; visual comparison at 1440 px and 390 px.
3. Our Team, Contact (visual form + browser validation), gallery with placeholder data, floating WhatsApp, back-to-top.
4. Full English version + language switcher.
5. Backend: D1, API, Turnstile, Resend, auth, admin panel, tests (Vitest + Playwright).
6. SEO, performance, accessibility, `_headers`, redirects, `DEPLOY.md`.
7. Catalog with WhatsApp orders.
