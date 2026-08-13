// Everything the site knows about how a Game is stored: the game folder layout,
// the manifest, and how a rules file becomes a page. Callers get an id in and a
// Game out.

// A relative path, so the browser and Node load this same file with no
// resolution config on either side. See vendor/README.md to update it.
import { marked } from "../vendor/marked.esm.js";

// Fetched paths are relative to index.html at the site root, not to this file.
const MANIFEST_URL = "games/games.json";
// An underscore-prefixed folder is not a game, so `_template` is neither
// listed by the manifest generator nor reachable as `?game=_template`.
const GAME_ID = /^(?!_)[\w-]+$/;

// The browser's fetch, unless a caller supplies one. It must stay bound to the
// global object, so it is wrapped rather than aliased.
const browserFetch = (url, opts) => globalThis.fetch(url, opts);

function fetcher({ fetch } = {}) {
  return fetch ?? browserFetch;
}

// The browser's localStorage, unless a caller supplies one (tests) or there is
// none (Node, or a browser with storage disabled) — caching is a nice-to-have
// enhancement, so its absence degrades to always-fresh fetches, not an error.
function storageOf({ storage } = {}) {
  if (storage !== undefined) return storage;
  return globalThis.localStorage ?? null;
}

/**
 * Where a game's Theme lives, or null if that is no game id. Known from the id
 * alone so the caller can start the stylesheet downloading before the Game is
 * loaded — the page must never paint unthemed.
 */
export function themeUrl(id) {
  return GAME_ID.test(id) ? `games/${id}/theme.css` : null;
}

/**
 * The games on the site, in display order — the manifest is generated already
 * sorted (see scripts/manifest.js), so ordering is not decided again here.
 */
export async function loadGameList(deps) {
  const fetch = fetcher(deps);
  const games = await fetchManifest(fetch, deps);
  if (!games) throw new Error(`${MANIFEST_URL} is unavailable`);
  return games;
}

/**
 * The Game with this id, or null if there is no such game. `title` and
 * `tagline` are lifted out of the rules file, so `rulesHtml` is the prose
 * below the header — the caller assembles the header itself.
 * @returns {Promise<null | {
 *   title: string, tagline: string, rulesHtml: string,
 *   logoUrl: string | null,
 *   variants: null | Array<
 *     { rule: string, no: string, yes: string, note: string }>,
 * }>}
 */
export async function loadGame(id, deps) {
  const fetch = fetcher(deps);
  if (!GAME_ID.test(id)) return null;

  // Captured by reference: a background revalidation of either resource can
  // fire long after this call returns, and each rebuild needs both the rules
  // text and the manifest entry, not just whichever one just changed.
  let rulesText, entry;
  const notify = () => deps.onChange(buildGame(id, rulesText, entry));

  const [res] = await Promise.all([
    cachedFetch(`games/${id}/rules.md`, {
      fetch,
      storage: deps?.storage,
      onChange: deps?.onChange
        ? (body) => {
            rulesText = body;
            notify();
          }
        : undefined,
    }).then((r) => {
      rulesText = r.body;
      return r;
    }),
    manifestEntry(fetch, id, {
      storage: deps?.storage,
      onChange: deps?.onChange
        ? (e) => {
            entry = e;
            notify();
          }
        : undefined,
    }).then((e) => (entry = e)),
  ]);
  if (!res.ok) return null;

  return buildGame(id, res.body, entry);
}

function buildGame(id, rulesText, entry) {
  const tokens = marked.lexer(rulesText);
  const { rest, variants, title, tagline } = splitRules(tokens);

  return {
    title,
    tagline,
    rulesHtml: marked.parser(rest),
    logoUrl: entry?.logo
      ? `games/${id}/${encodeURIComponent(entry.logo)}`
      : null,
    variants,
  };
}

// null when the manifest is not there; each caller decides what that costs.
async function fetchManifest(fetch, deps) {
  const res = await cachedFetch(MANIFEST_URL, {
    fetch,
    storage: deps?.storage,
    onChange: deps?.onChange
      ? (body) => deps.onChange(JSON.parse(body))
      : undefined,
  });
  return res.ok ? JSON.parse(res.body) : null;
}

// An unreachable manifest costs a game its logo, not its page.
async function manifestEntry(fetch, id, deps) {
  const games = await fetchManifest(fetch, {
    storage: deps?.storage,
    onChange: deps?.onChange
      ? (updated) => deps.onChange(updated?.find((g) => g.id === id) ?? null)
      : undefined,
  });
  return games?.find((g) => g.id === id) ?? null;
}

// Fetches a URL through a two-part cache, keyed on the URL alone: a warm
// localStorage entry is returned immediately (no round trip on the critical
// path), while a conditional GET runs in the background to keep it fresh —
// `onChange` fires only when that background check finds different content,
// so a caller can silently update a page already on screen. A cold cache (or
// no storage available at all) falls back to a plain, deduped fetch.
async function cachedFetch(url, { fetch, storage, onChange }) {
  storage = storageOf({ storage });
  const cached = storage && readCache(storage, url);
  if (cached) {
    revalidate(url, fetch, storage, cached, onChange);
    return { ok: true, body: cached.body };
  }

  return dedupe(url, fetch, async () => {
    const res = await fetch(url);
    if (!res.ok) return { ok: false, body: null };
    const body = await res.text();
    if (storage) writeCache(storage, url, body, res.headers?.get("etag"));
    return { ok: true, body };
  });
}

// One request per page load per URL, generalising the manifest's old
// sharedManifest behaviour to every cached URL, both for the initial fetch
// and for revalidation — a game page fetches the manifest twice over (once
// for the menu, once for a game's logo), and a warm cache must not turn that
// into two conditional GETs. Only the browser's fetch is shared — a caller
// that supplied its own must see every call, or tests could not count them.
const inFlight = new Map();

function dedupe(url, fetch, run) {
  if (fetch !== browserFetch) return run();
  if (!inFlight.has(url)) {
    inFlight.set(
      url,
      run().finally(() => inFlight.delete(url)),
    );
  }
  return inFlight.get(url);
}

// Fire-and-forget: the caller already has an answer from the cache, so a slow
// or failed revalidation must never hold up (or reject) its return. The
// network round trip is deduped, but each caller still gets its own diff
// check and `onChange` — two callers can be watching the same URL for
// different reasons (e.g. the menu and a game's logo both reading the
// manifest) and neither's callback may be dropped in favour of the other's.
async function revalidate(url, fetch, storage, cached, onChange) {
  try {
    const fresh = await dedupe(url, fetch, () =>
      conditionalGet(url, fetch, cached),
    );
    if (!fresh || fresh.body === cached.body) return;
    if (storage) writeCache(storage, url, fresh.body, fresh.etag);
    onChange?.(fresh.body);
  } catch {
    // Network failure: the page keeps showing the cached content.
  }
}

// null on a 304 or any other non-ok response — the caller already has
// content to show either way.
async function conditionalGet(url, fetch, cached) {
  const res = await fetch(
    url,
    cached.etag ? { headers: { "If-None-Match": cached.etag } } : undefined,
  );
  if (res.status === 304 || !res.ok) return null;
  return { body: await res.text(), etag: res.headers?.get("etag") };
}

const CACHE_PREFIX = "cache:v1:";

// A future change to the stored shape orphans old entries under a new prefix
// instead of needing defensive parsing of the old one.
function readCache(storage, url) {
  try {
    const raw = storage.getItem(CACHE_PREFIX + url);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCache(storage, url, body, etag) {
  try {
    storage.setItem(CACHE_PREFIX + url, JSON.stringify({ body, etag }));
  } catch {
    // Storage full or unavailable: caching is a nice-to-have, not required.
  }
}

// Splits the token stream into the pieces that have a name of their own — the
// title, the tagline, the `## Variants` table — and the free-form prose that
// is left. Everything in `rest` is rendered as ordinary Markdown.
function splitRules(tokens) {
  const rest = [];
  let variants = null;
  let title = "";
  let tagline = "";
  let skipTable = false;
  let atTagline = false;

  for (const tok of tokens) {
    if (!title && tok.type === "heading" && tok.depth === 1) {
      title = tok.text;
      atTagline = true;
      continue;
    }
    // The tagline is the paragraph right after the H1, and it is optional:
    // anything else there is prose and ends the search.
    if (atTagline) {
      if (tok.type === "space") continue;
      atTagline = false;
      if (tok.type === "paragraph") {
        // One line by definition, so a hard-wrapped source line collapses —
        // it renders the same either way, and keeps the manifest single-line.
        tagline = marked.parseInline(tok.text).replace(/\s*\n\s*/g, " ");
        continue;
      }
    }
    if (
      tok.type === "heading" &&
      tok.depth === 2 &&
      tok.text.trim() === "Variants"
    ) {
      skipTable = true;
      continue;
    }
    if (skipTable) {
      if (tok.type === "table") {
        variants = tok.rows.map((cells) => ({
          rule: cellHtml(cells[0]),
          no: cellHtml(cells[1]),
          yes: cellHtml(cells[2]),
          note: cellHtml(cells[3]),
        }));
        skipTable = false;
        continue;
      }
      if (tok.type === "space") continue;
      skipTable = false; // heading without a table: fall through
    }
    rest.push(tok);
  }
  return { rest, variants, title, tagline };
}

function cellHtml(cell) {
  return cell ? marked.parseInline(cell.text) : "";
}
