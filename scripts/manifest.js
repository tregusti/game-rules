// Writes games/games.json from the game folders, so a Game is described in one
// place — its folder — and the manifest cannot drift from it. Run it with
// `npm run manifest`; `--check` reports drift instead of fixing it.
//
// Games are read through loadGame with a filesystem fetch adapter, the same
// interface the browser uses, so the manifest is by construction what the page
// will render.

import { readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { loadGame } from "../src/game.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const GAMES_DIR = join(ROOT, "games");
const MANIFEST = join(GAMES_DIR, "games.json");

// URLs in the loader are relative to the site root, which is the repo root.
// games.json itself is deliberately missing here: the generator must never
// read its own output, or a stale entry could survive a regeneration.
async function fsFetch(url) {
  if (url === "games/games.json") return { ok: false, status: 404 };
  try {
    const text = await readFile(join(ROOT, url), "utf8");
    return { ok: true, status: 200, text: async () => text };
  } catch {
    return { ok: false, status: 404 };
  }
}

/** The game folders, in filesystem order. `_`-prefixed folders are not games. */
async function gameIds() {
  const entries = await readdir(GAMES_DIR, { withFileTypes: true });
  return entries
    .filter((e) => e.isDirectory() && !e.name.startsWith("_"))
    .map((e) => e.name);
}

// A game has a logo iff its folder holds exactly one `logo.*` file. Two of
// them is an authoring mistake with no right answer, so it stops the run.
async function logoFile(id) {
  const files = await readdir(join(GAMES_DIR, id));
  const logos = files.filter((f) => f.startsWith("logo."));
  if (logos.length > 1) {
    throw new Error(
      `games/${id}: more than one logo file (${logos.join(", ")})`,
    );
  }
  return logos[0] ?? null;
}

async function entryFor(id) {
  const game = await loadGame(id, { fetch: fsFetch });
  if (!game) throw new Error(`games/${id}: no rules.md`);
  if (!game.title) throw new Error(`games/${id}: rules.md has no H1 heading`);

  const logo = await logoFile(id);
  return {
    id,
    name: game.title,
    ...(game.tagline ? { tagline: game.tagline } : {}),
    ...(logo ? { logo } : {}),
  };
}

async function build() {
  const ids = await gameIds();
  const games = await Promise.all(ids.map(entryFor));
  games.sort((a, b) => a.name.localeCompare(b.name, "sv"));
  return JSON.stringify(games, null, 2) + "\n";
}

async function main() {
  const wanted = await build();
  const check = process.argv.includes("--check");
  const current = await readFile(MANIFEST, "utf8").catch(() => null);

  if (current === wanted) return;
  if (check) {
    throw new Error(
      "games/games.json is out of date with the game folders — run `npm run manifest`",
    );
  }
  await writeFile(MANIFEST, wanted);
  console.log(`games/games.json updated (${JSON.parse(wanted).length} games)`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
