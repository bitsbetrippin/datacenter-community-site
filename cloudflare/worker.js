/**
 * Data Centers, Answered With Data (BitsBeTrippin)
 * Runs only when a request does not match a static asset file:
 * root redirect plus SPA fallback for deep links like /datacenters/faq.
 *
 * Earlier editions are kept as frozen static builds under
 * /datacenters/archive/<edition>/ (files in public/archive/). Each archived
 * edition is its own single-page app, so its deep links fall back to that
 * edition's index, not to the current one.
 */
const ARCHIVE_ROOT = '/datacenters/archive'
const ARCHIVED_EDITIONS = ['v1'] // newest last

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const path = url.pathname
    if (path === '/' || path === '/datacenters') {
      return Response.redirect(url.origin + '/datacenters/', 301)
    }
    if (path === ARCHIVE_ROOT || path.startsWith(ARCHIVE_ROOT + '/')) {
      const edition = path.slice(ARCHIVE_ROOT.length + 1).split('/')[0]
      if (ARCHIVED_EDITIONS.includes(edition)) {
        return env.ASSETS.fetch(new Request(`${url.origin}${ARCHIVE_ROOT}/${edition}/`, request))
      }
      // /datacenters/archive with no edition, or an unknown one: newest archive
      const newest = ARCHIVED_EDITIONS[ARCHIVED_EDITIONS.length - 1]
      return Response.redirect(`${url.origin}${ARCHIVE_ROOT}/${newest}/`, 302)
    }
    if (path.startsWith('/datacenters')) {
      // Ask for the directory, not index.html: the assets layer answers a request
      // for .../index.html with a redirect to the directory, which sent every
      // deep link (and its query string) to the home page on workers.dev.
      return env.ASSETS.fetch(new Request(url.origin + '/datacenters/', request))
    }
    return new Response('Not found', { status: 404 })
  },
}
