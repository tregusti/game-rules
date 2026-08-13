# Cache the manifest and rules files, at two layers

`games/games.json` and every game's `rules.md` were refetched fresh on every
page load, with no persistence across loads — only an in-flight dedupe kept a
single page load from requesting the manifest twice. Repeat visits paid a full
round trip before anything rendered, producing a visible flicker as the game
menu and front-page list popped in.

Two layers now do this, deliberately kept separate.

The HTTP layer is a Netlify `_headers` file scoping
`Cache-Control: max-age=0, stale-while-revalidate=86400` to `games/**`. Netlify
sets a content-hash `ETag` on static assets automatically, so this needs no
extra config to get a real validator. This layer alone removes the round trip
from the critical path on most loads, since a browser serves a
stale-while-revalidate response instantly and revalidates in the background —
but the revalidation only updates the browser's HTTP cache for the _next_ load;
it does not touch the page already on screen.

The app layer is a generalised `cachedFetch(url, deps)` in `src/game.js`, used
by both the rules-file fetch in `loadGame` and `fetchManifest`. It:

- Renders synchronously from `localStorage` before any network request, so a
  warm cache paints with zero round trip even on a hard reload.
- Revalidates with a conditional `GET` (`If-None-Match` against the stored
  `ETag`) on every load — no throttle or TTL, since a `304` costs no body and is
  cheap enough not to need one.
- On a changed response, updates the cache and re-renders the page in place,
  immediately and silently, for both resources.
- On `304` or a network failure, no-ops — the page already shows the right (or
  best-available) content, matching the existing "an unreachable manifest costs
  a game its logo, not its page" degrade-quietly stance.
- Dedupes concurrent calls to the same URL within one page load, generalising
  the manifest's existing `sharedManifest` behaviour to every cached URL.
- Keys `localStorage` entries with a versioned prefix (`cache:v1:<url>`) so a
  future change to the stored shape orphans old entries instead of needing
  defensive parsing.

The app layer exists because the HTTP layer alone cannot make the _current_ page
view update when content changes mid-visit, and cannot paint before the
conditional request's round trip on a load Netlify's CDN doesn't serve
stale-while-revalidate for (e.g. the very first visit after a deploy from a
given edge node). Relying on HTTP caching alone was considered and rejected for
that gap; relying on the app-level cache alone (skipping the `_headers` file)
was rejected because it would leave `curl`/non-JS clients and the first-ever
fetch of a URL without any caching at all.

The `_headers` policy is scoped to `games/**` only, not the whole static asset
set (`index.html`, `src/*.js`, `vendor/marked.esm.js`, `games/*/theme.css`) —
those weren't reported as flickering and a stale app shell is a different,
riskier failure mode than stale content. Broader static-asset caching is tracked
separately.
