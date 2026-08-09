# Game loading behind one module, app.js as an ES module

How a Game is stored — the game folder layout, the manifest lookup, and turning
a rules file into page HTML — lives in `src/game.js` behind `loadGame(id)`,
which takes an id and returns a Game. `src/app.js` is now an ES module that
imports it and does nothing but assemble DOM. Previously `renderGame` did all of
it inline, so the folder layout was restated at three call sites and nothing
could run outside a browser.

Source lives in `src/`, with `games/` and `vendor/` beside it and `index.html`
at the repo root. The root is the site root: `index.html` must sit there because
the loader's fetch paths (`games/…`) resolve against the document, not against
the module. So the static server keeps serving `.`.

`loadGame` takes an optional `fetch` adapter, defaulting to the browser's, so
tests drive the same interface the page does with in-memory fixtures. Tests run
on `node:test` (`npm test`) with no runner dependency.

`marked` moves from the CDN into the repo at `vendor/marked.esm.js`, imported by
relative path. There is deliberately one way to resolve it: browsers and Node
both follow a relative path natively, so the page and the tests load the same
file with no package manager, import map or bundler in between, and no second
mechanism that has to be kept agreeing with the first. `vendor/README.md` has
the update recipe.

Two alternatives were rejected. Keeping the CDN and importing it in the tests
fails because Node dropped HTTPS imports in v22, so tests would need the network
and break offline. Depending on `marked` from npm and pointing an import map at
`node_modules` works, but it is two resolvers for one specifier, and it makes
`node_modules` a deploy artifact.

This refines ADR-0001 rather than reopening it — the site is still static with
no backend, and needs no build step — but it does contradict that ADR's "loaded
from a CDN". Two costs are accepted. A 90 KB third-party file is committed and
updated by hand rather than by a version range. And the entry point is
`<script type="module">`, so modules are CORS fetched and opening `index.html`
over `file://` no longer works — a static server was already required for local
use.

In exchange the site has no runtime dependencies at all: `npm install` is for
tooling only, and deploying is still copying the repo's files to any static
host.

A game's Theme URL is derived from the id alone (`themeUrl(id)`) rather than
being part of the loaded Game, so the stylesheet can start downloading in
parallel with the rules file. Returning it on the Game would delay the link by a
round trip and let the page paint unthemed.
