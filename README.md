# The Owlbear's Table — concept mockup

A six-page Astro site for **The Owlbear's Table**, a fictional board game shop
and play space on Wickenden Street in Providence, RI. Built by Atlas Studio as
a portfolio piece — this is a **concept build, not a client site**. No such
business exists; the address, phone, staff, and testimonials are invented.

Ported from the Atlas Studio design system in Claude Design (project
`5b78c5e0-3edd-4692-abc2-b097220f4fd1`) and rebuilt as a real deployable Astro
project. See `atlas-studio-internal/guides/mockup-workflow.md` Stage 6 for the
process.

## Stack

- **Astro 5**, static output — no server routes, no framework islands
- Plain CSS: [`src/styles/tokens.css`](src/styles/tokens.css) (Atlas design
  tokens) + [`src/styles/owlbear.css`](src/styles/owlbear.css) (the deep-indigo
  brand theme). Everything else reads `var(--token)`.
- One shared TypeScript module for all interactive behavior
- Deploys to Cloudflare Pages

## Commands

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # → dist/
npm run preview   # serve the built output
npm run deploy    # wrangler pages deploy dist
```

## Pages

| Route | Sections |
|-------|----------|
| `/` | Split hero · 3 pillars · 4 category cards · stats · testimonial slider · CTA |
| `/shop/` | Crumb bar · filterable 8-product grid · 2 alternating rows · CTA |
| `/events/` | Crumb bar · 6 event cards · 4 process steps · tabbed FAQ (3 panels × 3) · CTA |
| `/play-space/` | Slim crumb bar · split hero + policy list · 10-tile lightbox gallery · 3 pricing tiers · CTA |
| `/about/` | Crumb bar · founder spotlight · 4-person team grid · 2 philosophy rows · CTA |
| `/contact/` | Crumb bar · form + details · CSS map · hours card · footer CTA |

Every page carries the dismissible announcement bar, sticky header, and mega
footer.

## Images

The Claude Design source used `<image-slot>` — a drag-and-drop authoring
element backed by a sidecar file and the `window.omelette` bridge. That runtime
doesn't exist outside the design canvas, so every slot was replaced with
[`ImageSlot.astro`](src/components/ImageSlot.astro): a plain div rendering a
textured placeholder captioned with the photo that belongs there.

There are **34 slots** across the six pages (Events and Contact use none). To
drop in a real photo, pass `src` (and `alt`):

```astro
<ImageSlot src="/photos/rpg-room.jpg" alt="The RPG room mid-session" />
```

The placeholder styling falls away automatically once `src` is set. Put files
in `public/` and reference them by absolute path.

## Interactive pieces

All in [`src/scripts/owlbear.ts`](src/scripts/owlbear.ts), loaded once from the
layout. Each block no-ops on pages that lack its markup:

- **Announcement bar** — dismissal persists per visitor via `localStorage`
  (wrapped in try/catch so privacy modes don't break the page)
- **Header** — solid-on-scroll, hamburger drawer under 720px
- **Testimonial slider** — crossfade, auto-advances every 6s, pauses on hover
- **Shop filter tabs** — client-side category filtering
- **Tabbed FAQ** — three panels of accordions
- **Lightbox** — click a gallery tile, arrow keys and Escape work

Forms are **visual only** — both the contact form and the footer newsletter
carry `data-visual`, and the script blocks their submit. There's no backend.

## Notes

- Content lives in frontmatter arrays at the top of each page, so copy edits
  don't mean touching markup.
- Nav and testimonials are shared via [`src/data/site.ts`](src/data/site.ts).
- Fonts are Cormorant Garamond + Raleway, loaded from Google Fonts by an
  `@import` in `owlbear.css`.
- The map on `/contact/` is drawn in CSS — no Maps embed, no API key.
- Auto-advance on the testimonial slider is skipped under
  `prefers-reduced-motion`; the dots still work.
- The footer carries a concept-build disclosure. This vertical needs no trade
  license, so there was no invented license number to strip (see Stage 6).
