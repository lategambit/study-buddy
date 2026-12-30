/// <reference lib="webworker" />
// Custom Service Worker (injectManifest strategy).
// Handles offline precaching, SPA navigation fallback, and the Web Share Target POST.

import { precacheAndRoute, cleanupOutdatedCaches, createHandlerBoundToURL } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { clientsClaim } from 'workbox-core'

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: Array<{ url: string; revision: string | null }> }

const SHARE_CACHE = 'sb-share-inbox'

cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)

// SPA: serve index.html for navigations (offline-capable), except the share endpoint.
const navHandler = createHandlerBoundToURL('index.html')
registerRoute(
  new NavigationRoute(navHandler, {
    denylist: [/^\/share-target/, /^\/__shared\//],
  }),
)

// --- Web Share Target -------------------------------------------------------
// The manifest posts shared files to /share-target. We stash them in a Cache
// and redirect the client to /import, which reads them back out. Fully offline,
// no backend involved.
self.addEventListener('fetch', (event: FetchEvent) => {
  const url = new URL(event.request.url)
  if (event.request.method === 'POST' && url.pathname === '/share-target') {
    event.respondWith(handleShareTarget(event.request))
  }
})

async function handleShareTarget(request: Request): Promise<Response> {
  try {
    const formData = await request.formData()
    const files = formData.getAll('files').filter((f): f is File => f instanceof File)
    const cache = await caches.open(SHARE_CACHE)

    const ids: string[] = []
    let i = 0
    for (const file of files) {
      const id = `${Date.now()}-${i++}`
      const headers = new Headers({
        'content-type': file.type || 'application/octet-stream',
        'x-filename': encodeURIComponent(file.name || `shared-${id}`),
      })
      await cache.put(`/__shared/${id}`, new Response(file, { headers }))
      ids.push(id)
    }

    // Capture any shared text / url / title as well.
    const meta = {
      title: (formData.get('title') as string) || '',
      text: (formData.get('text') as string) || '',
      url: (formData.get('url') as string) || '',
      ids,
      at: Date.now(),
    }
    await cache.put('/__shared/meta', new Response(JSON.stringify(meta), { headers: { 'content-type': 'application/json' } }))

    return Response.redirect('/import?shared=1', 303)
  } catch {
    return Response.redirect('/import?shared=error', 303)
  }
}

self.skipWaiting()
clientsClaim()
