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
const browserFetch = (url) => globalThis.fetch(url);

function fetcher({ fetch } = {}) {
  return fetch ?? browserFetch;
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
  const games = await loadManifest(fetch);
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

  const [res, entry] = await Promise.all([
    fetch(`games/${id}/rules.md`),
    manifestEntry(fetch, id),
  ]);
  if (!res.ok) return null;

  const tokens = marked.lexer(await res.text());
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

// One request per page load: a game page needs the manifest twice over, once
// for the menu's game list and once for the game's logo. Only the browser's
// fetch is shared — a caller that supplied its own must see every call, or
// tests could not count them.
let sharedManifest = null;

function loadManifest(fetch) {
  if (fetch !== browserFetch) return fetchManifest(fetch);
  sharedManifest ??= fetchManifest(fetch);
  return sharedManifest;
}

// null when the manifest is not there; each caller decides what that costs.
async function fetchManifest(fetch) {
  const res = await fetch(MANIFEST_URL);
  return res.ok ? res.json() : null;
}

// An unreachable manifest costs a game its logo, not its page.
async function manifestEntry(fetch, id) {
  const games = await loadManifest(fetch);
  return games?.find((g) => g.id === id) ?? null;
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
