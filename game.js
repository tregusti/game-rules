// Everything the site knows about how a Game is stored: the game folder layout,
// the manifest, and how a rules file becomes a page. Callers get an id in and a
// Game out.

const MANIFEST_URL = "games/games.json";
const GAME_ID = /^[\w-]+$/;

// Browser adapters; tests pass their own.
function adapters({ fetch, marked = globalThis.marked } = {}) {
  // fetch must stay bound to the global object, so it is wrapped, not aliased.
  return { fetch: fetch ?? ((url) => globalThis.fetch(url)), marked };
}

/**
 * Where a game's Theme lives, or null if that is no game id. Known from the id
 * alone so the caller can start the stylesheet downloading before the Game is
 * loaded — the page must never paint unthemed.
 */
export function themeUrl(id) {
  return GAME_ID.test(id) ? `games/${id}/theme.css` : null;
}

/** The games on the site, ordered for display. */
export async function loadGameList(deps) {
  const { fetch } = adapters(deps);
  const games = await loadManifest(fetch);
  if (!games) throw new Error(`${MANIFEST_URL} is unavailable`);
  return games.sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * The Game with this id, or null if there is no such game.
 * @returns {Promise<null | {
 *   title: string, rulesHtml: string, logoUrl: string | null,
 *   variants: null | Array<
 *     { rule: string, no: string, yes: string, note: string }>,
 * }>}
 */
export async function loadGame(id, deps) {
  const { fetch, marked } = adapters(deps);
  if (!GAME_ID.test(id)) return null;

  const [res, entry] = await Promise.all([
    fetch(`games/${id}/rules.md`),
    manifestEntry(fetch, id),
  ]);
  if (!res.ok) return null;

  const tokens = marked.lexer(await res.text());
  const { rest, variants, title } = extractVariants(tokens, marked);

  return {
    title,
    rulesHtml: marked.parser(rest),
    logoUrl: entry?.logo
      ? `games/${id}/${encodeURIComponent(entry.logo)}`
      : null,
    variants,
  };
}

// null when the manifest is not there; each caller decides what that costs.
async function loadManifest(fetch) {
  const res = await fetch(MANIFEST_URL);
  return res.ok ? res.json() : null;
}

// An unreachable manifest costs a game its logo, not its page.
async function manifestEntry(fetch, id) {
  const games = await loadManifest(fetch);
  return games?.find((g) => g.id === id) ?? null;
}

// Splits the token stream: everything except the `## Variants` heading and
// its table is rendered as ordinary Markdown.
function extractVariants(tokens, marked) {
  const rest = [];
  let variants = null;
  let title = "";
  let skipTable = false;

  for (const tok of tokens) {
    if (tok.type === "heading" && tok.depth === 1 && !title) title = tok.text;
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
          rule: cellHtml(marked, cells[0]),
          no: cellHtml(marked, cells[1]),
          yes: cellHtml(marked, cells[2]),
          note: cellHtml(marked, cells[3]),
        }));
        skipTable = false;
        continue;
      }
      if (tok.type === "space") continue;
      skipTable = false; // heading without a table: fall through
    }
    rest.push(tok);
  }
  return { rest, variants, title };
}

function cellHtml(marked, cell) {
  return cell ? marked.parseInline(cell.text) : "";
}
