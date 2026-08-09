# Game loading behind one module, app.js as an ES module

How a Game is stored — the game folder layout, the manifest lookup, and turning
a rules file into page HTML — lives in `game.js` behind `loadGame(id)`, which
takes an id and returns a Game. `app.js` is now an ES module that imports it and
does nothing but assemble DOM. Previously `renderGame` did all of it inline, so
the folder layout was restated at three call sites and nothing could run outside
a browser.

`loadGame` takes its `fetch` and `marked` as optional adapters, defaulting to
the globals, so tests drive the same interface the page does with in-memory
fixtures. Tests run on `node:test` (`npm test`) with no runner dependency, and
`marked` is a devDependency pinned to the same major as the CDN copy — those two
have to be bumped together.

This refines ADR-0001 rather than reopening it: the site is still static with no
backend, and the browser still gets `marked` from the CDN. Two costs are
accepted. The entry point is `<script type="module">`, so modules are CORS
fetched and opening `index.html` over `file://` no longer works — a static
server was already required for local use. And the site is now three runtime
files rather than two.

A game's Theme URL is derived from the id alone (`themeUrl(id)`) rather than
being part of the loaded Game, so the stylesheet can start downloading in
parallel with the rules file. Returning it on the Game would delay the link by a
round trip and let the page paint unthemed.
