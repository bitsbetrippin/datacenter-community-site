# Archived editions

When a major data refresh replaces what the site says, the outgoing edition
is kept online, unchanged, so readers can compare what the site said then
with what it says now. Archived editions are historical records. They are
never edited, restyled, or re-researched.

## What exists

| Edition | Version | Published | Address | Built from |
| --- | --- | --- | --- | --- |
| v1 | v1.2.4 | August 2026 | `/datacenters/archive/v1/` | commit 827c7e0 |

Files live in `public/archive/<edition>/`. Vite copies `public/` into the
build as is, so the archive is served by the same worker as the current
edition and reaches bitsbetrippin.io through the same `/datacenters/*` proxy.

## How an edition is archived

Do this at the start of the next major release, before the new content lands
on `main`.

1. Export the outgoing edition's source into a scratch folder outside the
   repo (`git archive <tag-or-commit> | tar -x -C <folder>`).
2. In that copy, change the two base paths to the archive address:
   `base` in `vite.config.ts` and `basename` in `src/App.tsx`
   (for example `/datacenters/archive/v2/`).
3. In that copy's `index.html`, add the archived-edition notice above
   `<div id="root">`, the `noindex, follow` robots tag, and the
   "(archived edition, <month year>)" title suffix. Copy all three from
   `public/archive/v1/index.html` and update the version and date.
4. `npm ci && npm run build`, then copy the resulting `dist/` into
   `public/archive/<edition>/` in this repo.
5. Add the edition to `ARCHIVED_EDITIONS` in `cloudflare/worker.js` (newest
   last), to the "Earlier editions" section in `src/pages/About.tsx`, to the
   footer in `src/components/Layout.tsx`, and to the table above.
6. Check locally with `npm run build:cf` and `npx wrangler dev`: the archive
   home, one deep link inside it, and the link back to the current edition.
7. On the main site (bitsbetrippin_website), repoint the outgoing edition's
   content-stream card at the archive address and add a card for the new
   edition.

## Rules

- No content changes inside an archive, including corrections. A correction
  belongs in the current edition, with a changelog entry.
- The notice must stay at the top of every archived page and must link to
  the current edition.
- Archived pages stay `noindex` so search results lead to current figures.
