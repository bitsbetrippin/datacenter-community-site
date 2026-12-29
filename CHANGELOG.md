# Changelog

## v2.0.1 (2026-12-28)

Deployment release: the previous edition is archived instead of overwritten.

- Archive: v1.2.4, the August 2026 edition, stays online as a frozen static
  build at `/datacenters/archive/v1/` (files in `public/archive/v1/`). It was
  built from commit 827c7e0 with three changes only: the base path, an
  "archived edition" notice at the top of every page that links back to the
  current edition, and a noindex tag so search engines keep pointing at the
  current figures. Process for the next edition: `docs/ARCHIVE.md`.
- About: new "Earlier editions" section; the footer links to the archive.
- Worker: deep links inside an archived edition fall back to that edition's
  own index, and `/datacenters/archive` redirects to the newest archive.
- Worker fix: a deep link to the current edition (for example a shared Model
  Builder configuration) was answered with a redirect to the home page when
  the worker was reached directly on workers.dev, which also dropped the
  query string. The fallback now returns the app shell itself. Traffic
  through bitsbetrippin.io was not affected because the main site follows
  the redirect.
- Lint: oxlint skips the frozen archive bundle and build output; `.wrangler`
  (local dev state) is git-ignored.
- Correction: fact record `taxfoundation-tpp-2025` said fourteen states
  "plus DC" do not tax business equipment. The Tax Foundation counts DC
  among the jurisdictions that tax it above a de minimis exemption, which is
  also how `states.json` already classified DC (partial). The record now
  reads 14 states with no tax, 16 partial (15 states and DC), 21 broad.

## v2.0.0 (2026-12-28)

The December 2026 major release: a full quarterly data refresh plus the
state-aware Model Builder. Specification: `docs/V2-UPDATE-BRIEF.md`.

### The Model Builder (new flagship tool)
- One unified tool replaces the four separate calculators on the Tools page
  (now "Builder" in the nav): pick any US state, size the facility (50 MW to
  1 GW), choose cooling, power architecture, and setback, and watch land,
  electricity, water, noise, jobs, and year-1 local tax revenue update
  together. Configurations are URL-encoded and shareable; three presets.
- New sourced 51-state dataset (`src/content/states.json`, as of 2026-12):
  effective commercial property tax rates (Lincoln Institute 50-state study),
  business equipment (BPP) tax treatment (Tax Foundation), data center sales
  tax exemption status with thresholds (NTU 2026 survey, cross-checked),
  EIA state electricity prices (Oct 2026), DOE/PNNL climate zones for water
  modeling, plus market and legislation notes for key states.
- Tax outputs are explicitly state-average estimates with a "show the math"
  drawer stating every assumption and limit; equipment revenue renders as a
  range in partial-BPP states and zero in no-BPP states. County-level rates
  remain on the backlog by design.
- Concern pages (power, water, noise, taxes, jobs, land use, construction)
  link into the Builder with the matching output highlighted; the v1
  single-topic calculators remain embedded on concern pages.
- `scripts/validate-content.mjs` now enforces the state dataset: 51 complete
  records, enum and bounds checks, and every source resolving to a fact
  record or https URL.

### Research wave 8: quarterly data refresh (first review, December 2026)
- 34 new fact records (116 to 150) covering late-2026 developments, with
  negative and positive findings kept side by side per the site's rules:
  record H1 2026 absorption and ~$720-740B hyperscaler capex alongside 232
  projects (66+ GW) paused or canceled with 62% citing local opposition;
  PJM's two newest capacity auctions clearing at the cap; the Dallas Fed
  wholesale price study; 27 states with large load tariffs; the November 2026
  ballot wave (44 of 47 restrictive measures passed); New York's Responsible
  Data Center Development Act; Pew's 2026 polling; BLS May 2025 wages; the
  2026 sustainability report WUEs for all four hyperscalers (company-reported).
- 14 existing facts updated to newest editions (EPRI 2026, Uptime 2026
  survey, Loudoun FY2027 budget, Google/Microsoft water, Embold third wave,
  PJM series), and 5 dead source URLs repaired. All 150 fact URLs re-checked.
- 3 new case studies: the Ohio ballot sweep and recall, Spartanburg County's
  under-threshold approvals, and New York's moratorium-to-statute arc (11 to
  14 total).
- FAQ: 3 new questions (ballot power, states cutting tax breaks, large load
  tariffs) and 4 answers refreshed with current figures (109 to 112).
- Reality Check: 2 new promoter-side claims tested ("opposition is a fringe",
  "every announced gigawatt is coming") (10 to 12 items).
- Jobs role matrix updated to BLS May 2025 medians.

### Site modernization
- Home: "Data current as of" freshness badge, a "What changed in late 2026"
  strip of the headline findings, and a Model Builder callout.
- Sources: text search and newest-first sort added to the tier filter.
- About: new "How we keep the data current" section describing the quarterly
  re-verification cycle.
- Footer counts now computed from the content layer (no more stale totals);
  `src/content/meta.json` carries the last-review date shown site-wide.
- New `scripts/linkcheck.mjs` for the quarterly URL re-verification.

## v1.2.4 (2026-08-17)

- About: new "Audit the site itself" section at the top linking to the
  public GitHub repository, explaining that the full source code, fact
  records, and calculation constants are available for independent audit

## v1.2.3 (2026-08-17)

Alignment release with the bitsbetrippin.io proxy architecture.
- index.html: Google Analytics 4 tag added (property-wide standard)
- docs/INTEGRATION.md: routing section rewritten for the current
  architecture (main site reverse-proxies this worker's workers.dev;
  no routes on this worker; branding and counting injected upstream)
- CLAUDE.md: architecture summary updated to match; React version
  corrected to 19
- Removed obsolete cloudflare/datacenters-proxy-worker.js (documented
  the pre-proxy route setup that now conflicts with production)

## v1.0.0 (2026-08-16)

First tagged release. A BitsBeTrippin project built with Claude support.

Added in v1.0:
- Text-size toggle in the header: 4 levels (0-3), each step ~2pt larger, persisted per visitor
- Larger section headers with edge shadow for clearer section scanning
- Hover highlight ring on every interactive element (links, buttons, expanders, selects, sliders)
- Attribution headers across all source files; CREDITS.md
- Agent-facing context docs (CLAUDE.md, docs/REQUIREMENTS.md, docs/INTEGRATION.md) for future bitsbetrippin.io integration
- Repository structure for GitHub: this changelog, git history, v1.0.0 tag

Carried from the R0-R4 development series (2026-08-16):
- R0: React + Vite + Tailwind foundation, design system, fact-record content architecture, content integrity validator, Azure Static Web Apps CI/CD
- R1: 54-fact evidence base (research waves 0-3), interactive opposition Pareto, Power/Water/Noise explainers with Rumor→Fact→Proof blocks, animated power-path diagram, decibel ladder
- R2: waves 4-5 research (85 facts), all 10 concern explainers, water simulator, noise distance calculator, economic impact calculator, /tools page
- R3: wave 6 research (96 facts), What-If design explorer, clickable facility tour, case study library (11 cases), trade-offs page with adjustable scorecard and industrial comparison, sitewide em-dash style pass, AI transparency notice
- R4: wave 7 research (106 facts), 109-question FAQ, playbook (commitment dashboard model, 20 acceptance strategies, 10-stage engagement timeline), persona pathways, link health check

## v1.1.0 (2026-08-17)

- Jobs section overhaul: full role and salary matrix (entry technician through principal engineer) with BLS OEWS government wage data separated from labeled self-reported aggregator figures; "Why 24/7/365 operation changes the headcount math" explainer with the sourced shift-relief arithmetic (4.2-5.4 FTEs per continuous post). The "published jobs figures are one shift, multiply by 5" claim was researched and corrected: published figures (JLARC ~50/facility) are total headcount across all shifts, while the per-seat relief ratio explains why 24/7 campuses with NOC/SOC operations carry headcounts in the hundreds.
- Reality Check section on the home page: 10 popular claims (6 heard in opposition, 4 heard from promoters) each tested against the evidence base with verdicts and citations.
- Sitewide neutrality pass: 31 editorial adjustments so opposition claims and industry claims receive identical scrutiny; all documented findings and caveats retained.
- Evidence base grown to 116 fact records (BLS wage data, ISC2, shift-relief factor, Uptime staffing guidance).

## v1.2.0 (2026-08-17)

- Converted to a path-based subsite of bitsbetrippin.io: Vite base and BrowserRouter basename set to /datacenters, clean URLs (bitsbetrippin.io/datacenters/faq)
- Cloudflare deployment kit: `npm run build:cf` packaging (dist-cf with nested app + _redirects SPA fallback), Worker proxy script (cloudflare/datacenters-proxy-worker.js) with dashboard setup steps for the bitsbetrippin.io/datacenters* route
- docs/INTEGRATION.md rewritten Cloudflare-first: deploy walkthrough, main-site nav snippet, theming constraints, future Supabase hooks (live commitment dashboards, question intake); Supabase not required today
- README and CLAUDE.md updated for the subsite architecture; Azure workflow retained as legacy fallback

## v1.2.1 (2026-08-17)

- Added wrangler.jsonc so the git-connected Cloudflare Workers build is fully repo-driven: worker name datacentercommunitysite, static assets served from dist-cf, optional commented routes block for future automation
- docs/INTEGRATION.md deploy walkthrough rewritten for the as-deployed single-Worker flow (no proxy worker needed); proxy worker script retained as legacy alternative

## v1.2.2 (2026-08-17)

Deployment fixes (no feature changes):
- Worker name aligned to the CI-connected Worker (datacenter-community-site), removing the deploy-time name mismatch warning and Cloudflare's auto-PR
- SPA fallback and root redirect moved from _redirects (rejected by the Workers assets validator as a loop) to cloudflare/worker.js with an ASSETS binding; package-cf.mjs no longer writes _redirects
- Build output (dist-cf) removed from version control and added to .gitignore
- Legacy Azure Static Web Apps workflow deleted (Cloudflare Workers Builds is the deployment pipeline)
