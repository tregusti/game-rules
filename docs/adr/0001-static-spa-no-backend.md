# Static SPA with no backend

The site is a single static page (`index.html` + `app.js` + `style.css`) that
fetches game Markdown files at runtime; `marked` (GFM) is loaded from a CDN. A
custom Node.js server was considered and rejected — it would only re-implement
static file serving. Since a static site cannot list directories, available
games are declared in a hand-maintained `games/games.json` manifest. Local use
needs any one-liner static server; deployment is any static host.
