# CLAUDE.md: agent onboarding for this repository

You are working on "Data Centers, Answered With Data" (v2.0), a BitsBeTrippin
project built with Claude support. Read this file fully before changing
anything. Companion docs: `docs/REQUIREMENTS.md` (what this site must be),
`docs/INTEGRATION.md` (how it integrates with bitsbetrippin.io), and
`docs/V2-UPDATE-BRIEF.md` (the v2.0 specification and standing workstreams).

## Non-negotiable rules

1. **No unattributed statistics.** Every number rendered anywhere must come
   from a fact record in `src/content/facts.json` (schema in
   `src/content/types.ts`). Run `node scripts/validate-content.mjs` after any
   content change; CI runs it before deploy and fails the build on violations.
2. **Label honestly.** Industry-tier facts require `companyReported: true`.
   Modeled projections carry `modeled: true`. Where credible studies disagree
   (electricity rates, property values), present the disagreement; never pick
   a side silently.
3. **Style: no em dashes or en dashes** in any site content or code comments.
   Use commas, colons, periods, or parentheses. Plain hyphens in numeric
   ranges (18-36) and compound words (closed-loop) are correct. Check with:
   `grep -rn "—\|–" src/` (the → arrow in PowerPathDiagram's comment is the
   only allowed special dash-adjacent character).
4. **Keep the AI transparency notice** on the home page and the attribution
   banner comments in source files.
5. **Negative findings stay in.** Credibility over advocacy is the product.

## Architecture in one minute

- React 19 + Vite + TypeScript + Tailwind v4 (tokens in
  `src/styles/index.css`, palette follows a validated accessible system).
- BrowserRouter with basename '/datacenters' and Vite base '/datacenters/':
  the app is a path-based subsite of bitsbetrippin.io, served by this
  repo's Worker (static assets + SPA fallback) and reverse-proxied by the
  main bitsbetrippin.io worker (see docs/INTEGRATION.md; do not add
  bitsbetrippin.io routes on this worker). Local dev serves at
  localhost:5173/datacenters/. Do not remove the basename without also
  changing the Vite base and the deploy config.
- All content is data: `src/content/*.json` (facts, concerns, faq, rumorfact,
  explainers, pareto, case-studies, twin, bigpicture, playbook, noiselevels,
  states, meta). Pages are thin renderers over this layer. To change what the
  site says, change the JSON; to change how it looks, change components.
- `states.json` (v2.0) is the sourced 51-jurisdiction dataset behind the
  Model Builder: property tax rates (Lincoln Institute), BPP treatment (Tax
  Foundation), sales tax exemption status (NTU 2026), EIA electricity prices,
  DOE climate zones. The validator enforces completeness, bounds, and source
  resolution. Tax outputs are state averages by design; county-level data is
  backlog. `meta.json` carries lastReviewed (shown site-wide) and the home
  page's whatsNew fact ids.
- Interactive tools (`src/components/tools/`) embed sourced constants with
  methodology accordions; if you change a constant, update its methodology
  text and the underlying fact record together. `ModelBuilder.tsx` is the
  unified state-aware tool (the Tools page); the four v1 calculators remain
  as concern-page embeds and must stay consistent with the builder's
  constants.
- `public/archive/` holds earlier editions as frozen static builds, served at
  `/datacenters/archive/<edition>/` (v1 = v1.2.4, August 2026). They are
  historical records: never edit, restyle, or re-research them, and keep the
  validator, linter, and dash check pointed at `src/` only. The worker
  (`cloudflare/worker.js`) lists the editions; `docs/ARCHIVE.md` has the
  steps for archiving the current edition at the next major refresh.
- Accessibility: 4-level font scale via `:root[data-fontscale]`, dark mode via
  `[data-theme="dark"]` (a selected palette, not an auto-flip), hover
  affordance ring on interactive elements, reduced-motion handling on
  animations.

## Working conventions

- Verify builds with `npm run build` (tsc + vite); validate content with
  `node scripts/validate-content.mjs`; check dashes with the grep above.
- Fact records: prefer original sources over aggregators; write `caveats`
  honestly; use tier per the hierarchy (government > academic > independent >
  industry > community) and never launder an industry claim upward.
- Sources are re-verified quarterly (last review December 2026, next due
  ~March 2027); this research field moves fast. Run
  `node scripts/linkcheck.mjs` (HEAD/GET over facts.json URLs; bot-blocked
  403s from news sites are usually fine), refresh fast movers (capacity
  auctions, polls, BLS wages, Loudoun budget, company sustainability
  reports, states.json exemption statuses), then bump meta.json
  lastReviewed and states.json asOf.
- Known open items are listed at the end of docs/REQUIREMENTS.md.
