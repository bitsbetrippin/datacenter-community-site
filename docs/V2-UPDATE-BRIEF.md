# v2.0 Update Brief: Data Centers, Answered With Data

This document is the working prompt for the next major version of the site. It is written
so that any Claude agent (or human developer) can execute it from a cold start. Read it
top to bottom before touching code.

Prepared: December 2026. Repo state at time of writing: v1.2.4 (public), validator green
with 116 facts, 109 FAQs, 11 case studies, 32 rumor-fact blocks.

---

## 0. Orientation (do this first)

1. Clone or pull https://github.com/bitsbetrippin/datacenter-community-site (main branch).
2. Read, in order: `CLAUDE.md` (agent rules), `docs/REQUIREMENTS.md` (brief-to-implementation
   map), `docs/INTEGRATION.md` (deployment architecture), `CHANGELOG.md` (history).
3. Run `npm install`, then `node scripts/validate-content.mjs` and `npm run build` to confirm
   a green baseline before any change.
4. Live site: https://www.bitsbetrippin.io/datacenters/ (main site reverse-proxies the
   Cloudflare Worker `datacenter-community-site`). Do not modify the routing architecture,
   the GA4 tag in `index.html`, or `wrangler.jsonc` deployment settings unless a change is
   explicitly requested.

## 1. Mission

Produce v2.0.0 of the site with four workstreams:

- A. Refresh the factual current state of US data center development from web sources
  (the quarterly source re-verification is overdue; the data was researched in August 2026
  and it is now December 2026).
- B. Refactor the four separate tools into one high-quality, state-aware Data Center
  Model Builder that works both as a community explainer and as a state-level tax and
  impact estimator. County-level data is explicitly backlog; do not build it now.
- C. Review the structure of the site and modernize each section (proposals below are the
  starting point; validate them against the actual code before implementing).
- D. Make everything read very user friendly (plain language standards below).

Version target: v2.0.0. Rationale: the tool consolidation and structural modernization
change the site's information architecture, which justifies a major version under the
project's scheme (middle digit for features, last digit for deployment and bug fixes;
first digit reserved for structural overhauls like this one).

## 2. Standing rules (non-negotiable, carried from v1.x)

1. No unattributed statistics. Every number rendered on the site traces to a fact record
   in `src/content/facts.json` with org, title, date, tier, URL, confidence, and caveats.
   `scripts/validate-content.mjs` is the gate; extend it for any new content file.
2. Neutrality. Opposition claims and industry claims get the same scrutiny. Modeled vs
   measured, company-reported vs independent, always labeled.
3. No em dashes or en dashes anywhere in site content or code comments. Plain hyphens in
   ranges (18-36 months) and compounds (closed-loop) are fine. Check with
   `grep -rn "—\|–" src/` before any commit.
4. Preserve the BitsBeTrippin/Claude attribution banners in source files, the Claude
   transparency notice on the home page, the About page audit section, CREDITS.md, and
   the MIT (code) / CC BY 4.0 (content) licensing.
5. All site text and numbers live in `src/content/*.json`. Pages stay thin renderers.
6. Accessibility features stay: 4-level font scale, dark mode, reduced-motion guards,
   hover affordance rings, LevelTabs three-level information model.
7. Commit style: conventional short subjects, version tags (`v2.0.0`), CHANGELOG entries
   for every release. GitHub is the source of truth.

## 3. Workstream A: data refresh (research wave 8)

Goal: the site should accurately describe the state of US data center development as of
late 2026, and every existing fact should either be re-verified or updated.

### A1. Re-verification of existing facts

- Link-check all fact URLs in `facts.json`. Replace dead links with archived or successor
  URLs from the same organization. Note bot-blocked-but-verified URLs as before.
- For every fact with a fast-moving value, search for a newer edition from the same source
  and update value + pubDate if one exists. Known fast movers:
  - LBNL United States Data Center Energy Usage Report (any 2026 update or errata)
  - EPRI load forecasts
  - EIA electricity price and demand data (update to latest monthly/annual series)
  - PJM capacity auction results (the 2026/2027 and 2027/2028 auctions)
  - BLS OEWS wages (May 2025 release, published spring 2026) for the jobs role matrix
  - Loudoun County tax rates (FY2027 adopted rates) for calculator defaults
  - Uptime Institute annual survey (2026 edition)
  - Public opinion polling on data centers (Pew, Gallup, Heatmap, AP-NORC 2026 editions)
- Where a newer edition changes a number materially, update dependent content: FAQ answers,
  rumor-fact blocks, reality check entries, calculator constants, pareto data.

### A2. Current-state additions (what happened since August 2026)

Research and add sourced facts covering, where solid sources exist:

- National pipeline status: GW under construction, announced vs built, vacancy rates
  (CBRE/JLL H2 2026 reports, Semianalysis or EPRI if independent numbers exist).
- Grid and rates developments: new large-load tariffs approved by state commissions,
  FERC proceedings on co-location and large loads, notable 2026 rate cases tied to
  data center growth.
- Legislative and local-government developments: new state laws on data center taxes,
  ratepayer protection, or siting passed in 2026 sessions; new moratoriums or notable
  approvals/rejections (candidates for new case studies).
- Market corrections or cancellations: any major announced project cancellations or
  scale-backs in 2026 (important for neutrality; communities hear about these).
- Technology adoption: liquid cooling share, waterless cooling deployments, SMR
  agreements that advanced or slipped.

Add 1-3 new case studies from 2026 events if they teach something the existing 11 do not.

### A3. Data freshness surface

- Add a visible "Data current as of <month year>" badge (sourced from a single
  `meta.lastReviewed` field in content) on the home page and Sources page.
- Sources page: add a per-fact "last verified" date column from a new optional
  `lastVerified` field on fact records. Validator should accept but not require it.

## 4. Workstream B: the Data Center Model Builder (flagship feature)

Replace the Tools page's four separate calculators with one unified builder. The four
existing tools (WhatIfExplorer, WaterSimulator, NoiseCalculator, EconomicCalculator)
become sections/views within it. Keep the concern-page embeds working: each concern page
should embed the relevant builder view with the concern's defaults, or deep-link into the
builder with query params (e.g. `/tools?state=VA&mw=250&view=water`).

### B1. Concept

A resident, official, or developer builds a hypothetical facility step by step and watches
every community-relevant output update live:

1. Pick a state (50 states + DC). This sets tax treatment, electricity prices, climate
   for water modeling, and context notes (incentive programs, notable legislation).
2. Pick facility size (50 MW to 1 GW slider with presets).
3. Pick cooling technology (evaporative, air-cooled, closed-loop liquid, hybrid).
4. Pick power architecture (grid, grid + demand response, onsite gas, nuclear PPA).
5. Pick setback distance and acoustic mitigation.
6. Optionally adjust economic assumptions (capex, equipment share, abatement).

Outputs, each with a methodology drawer citing fact records:

- Land: acreage range, building count.
- Power: MW demand, annualized MWh, equivalent homes, state electricity price context,
  grid interconnection notes by architecture.
- Water: gallons/day and annual, by cooling tech and state climate zone, with
  benchmark comparisons (homes, golf course, farm irrigation).
- Noise: modeled dBA at the chosen setback with and without barriers, against typical
  residential ordinance limits.
- Jobs: construction FTE range and operations headcount range, with the 24/7 staffing
  math, state wage context where available.
- Taxes (the new core): estimated annual property tax revenue using state-average
  methodology (below), effect of the state's equipment/BPP treatment, sales tax
  exemption status, and abatement scenarios. Every output labeled "state average;
  actual rates vary by county and are set locally." County-level modeling is backlog.
- Construction: timeline range, truck traffic and workforce peaks.

### B2. State dataset: `src/content/states.json` (research wave 9)

New content file, one record per state + DC. Every field needs a source (fact record or
inline source fields validated like fact records). Schema:

```jsonc
{
  "asOf": "2026-12",
  "states": [{
    "code": "VA",
    "name": "Virginia",
    // Taxes
    "avgEffectivePropertyTaxRate": 0.0,      // statewide average effective rate on real property
    "taxesEquipmentBPP": "yes|no|partial",   // does the state tax business tangible personal property
    "bppNote": "",                            // e.g. local option, M&T classification, phase-outs
    "dcSalesTaxExemption": "yes|no|partial", // data center equipment sales/use tax exemption
    "exemptionNote": "",                      // thresholds (jobs, capex), sunset dates
    // Energy
    "industrialElecPrice": 0.0,              // cents/kWh, EIA latest
    "residentialElecPrice": 0.0,             // cents/kWh, EIA latest
    // Water modeling
    "climateZone": "cool|moderate|hot-dry|hot-humid",  // drives WUE defaults
    // Context
    "dcMarketNote": "",                       // market size/status in one sentence
    "legislationNote": "",                    // 2025-2026 laws affecting data centers, if any
    "sources": { "propertyTax": "factId|url", "bpp": "...", "exemption": "...", "elec": "...", "climate": "..." }
  }]
}
```

Sourcing guidance:

- Property tax rates: Tax Foundation or Lincoln Institute 50-state property tax
  comparison (latest edition), or Census/ACS-derived effective rates. One consistent
  source for all 50 states; do not mix methodologies across states.
- BPP/equipment taxation: Tax Foundation tangible personal property tax studies and
  Lincoln Institute. This is the single biggest lever in data center tax revenue
  (equipment is most of the assessed value where it is taxable); explain that clearly.
- Sales tax exemptions: state statutes, state economic development agency pages, and
  Good Jobs First / Tax Foundation data center incentive surveys. Record thresholds.
- Electricity prices: EIA Electric Power Monthly, latest full-year state averages.
- Climate zones: map states to the existing WUE climate buckets with a defensible
  source (ASHRAE climate zones or NOAA), noting single-zone assignment is a
  simplification for large states.

Validator: extend `scripts/validate-content.mjs` to require all 51 records, all fields
present, rates within sane bounds, and every `sources` entry resolving to a fact record
or https URL.

### B3. Tax methodology (state-average)

Keep the existing EconomicCalculator math as the engine, parameterized by state:

- Real property: capex building share times state average effective rate.
- Equipment: capex equipment share times equipment rate ONLY where `taxesEquipmentBPP`
  is yes/partial; use a documented proxy (state average effective rate applied to
  depreciated equipment value, or a published state-specific BPP rate where available).
  Where "no," show the revenue difference vs a BPP state to teach the lever.
- Sales tax: show one-time construction/equipment sales tax, zeroed where exempt,
  with the exemption's threshold conditions noted.
- Abatement slider stays. Jobs payroll estimate stays (update salary from BLS refresh).
- Every formula visible in a "Show the math" drawer with sources, consistent with the
  site's don't-take-our-word-for-it principle.

### B4. UX requirements

- Single page, stepper or left-rail inputs with sticky results; fully responsive
  (inputs collapse to accordion on mobile).
- URL-encoded state so any configuration is shareable/linkable.
- Presets: "Typical hyperscale campus (VA)", "Mid-size colo (OH)", "AI campus (TX)".
- Compare mode (nice to have): pin one configuration and change the state or cooling
  tech to see deltas.
- Plain-language captions under every output ("That is about as much water as X homes
  use"), consistent with existing benchmark style.
- Keep all existing hover/focus affordances, font scaling, and dark mode support.

## 5. Workstream C: section modernization (proposals; validate then implement)

- Navigation: consolidate 9 top-level items. Proposal: Home, Concerns (dropdown or hub),
  Model Builder, FAQ, Evidence (merges Sources + Cases + Trade-offs under one hub with
  tabs), Playbook, About. Preserve all existing URLs via redirects or route aliases.
- Home: keep hero + Pareto + concern hub, add the data-freshness badge and a compact
  "What's new in the data (late 2026)" strip sourced from wave 8. Trim any duplicated
  featured-fact content that also appears on concern pages.
- Concern pages: add a "Model it yourself" callout linking into the builder with that
  concern's view preselected. Review each Level 2 body for stale numbers after wave 8.
- FAQ: add client-side search with concern filters (static, no backend), and "most
  asked" ordering. Verify all 109 answers against refreshed facts.
- Tour: no structural change; recheck labels at all font scales.
- Case studies: add 2026 cases from wave 8; add outcome tags (approved, rejected,
  moratorium, negotiated) and a filter row.
- Playbook: surface the commitment dashboard example more prominently; no data change
  unless wave 8 contradicts something.
- Sources: filterable/sortable table (tier, concern, org, last verified), count badges,
  and the freshness badge. This page is the site's credibility anchor; invest here.
- About: keep audit section and transparency notice; add a short "How we update this
  site" paragraph describing the quarterly re-verification cycle.

## 6. Workstream D: user-friendliness standards

- Level 1 text targets roughly 8th grade reading level; short sentences; no jargon
  without an inline plain-English gloss (consider a shared Term component with a
  tap-friendly tooltip for PUE, WUE, dBA, BPP, PPA, substation, interconnection).
- Every chart and number gets a one-line "what this means" caption.
- Scannability: section intros of 1-2 sentences, consistent card patterns, no walls
  of text at Level 1 or 2. Level 3 can stay dense.
- Mobile first: check every new component at 360px width and font scale 3.
- Run a sweep for dash violations, broken LevelTabs, and orphaned links after edits.

## 7. Process and acceptance criteria

1. Research waves run before build: wave 8 (refresh + current state) and wave 9 (state
   dataset) using parallel agents with the project's standing agent rules: cite only
   URLs that appeared in actual search results, structured JSON returns, no em/en dashes,
   tier labeling, company-reported flags.
2. All new facts enter `facts.json` through the validator. No number reaches a component
   except through content JSON.
3. Green gates before release: `node scripts/validate-content.mjs`, `npm run build`,
   `npm run build:cf`, dash grep clean, link check on all fact URLs, screenshot review
   of home, builder (3 states), one concern page, FAQ, Sources at default and max font
   scale, light and dark.
4. Deliverables: commits on main (or a v2 branch if preferred), tag `v2.0.0`, CHANGELOG
   entry, README version bump, updated docs/REQUIREMENTS.md decision log, and updated
   screenshots for the README if present.
5. Update the claude.ai project charter and add a `site/v2.0-status.md` status doc.

## 8. Backlog (explicitly out of scope for v2.0)

- County-level tax rates and jurisdiction-specific modeling (the state dataset schema
  should not preclude a future `counties` extension).
- Supabase-backed live features (commitment dashboards, question intake, fact-issue
  reports) as documented in docs/INTEGRATION.md.
- Spanish translation / i18n.
- Embeddable widget versions of builder views for third-party sites.
