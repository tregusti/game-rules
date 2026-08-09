import assert from "node:assert/strict";
import test from "node:test";

import { loadGame, loadGameList, themeUrl } from "./game.js";

// A fetch adapter backed by an in-memory map of url -> body. Anything not in
// the map answers 404, like a static host would.
function fakeFetch(files) {
  return async (url) => {
    const body = files[url];
    if (body === undefined) return { ok: false, status: 404 };
    return {
      ok: true,
      status: 200,
      text: async () => body,
      json: async () => JSON.parse(body),
    };
  };
}

const manifest = JSON.stringify([
  { id: "uno", name: "Uno", logo: "logo.png" },
  { id: "sjuan", name: "Sjuan" },
]);

function deps(files) {
  return { fetch: fakeFetch(files) };
}

test("loadGameList returns the manifest in file order", async () => {
  const games = await loadGameList(deps({ "games/games.json": manifest }));

  assert.deepEqual(
    games.map((g) => g.id),
    ["uno", "sjuan"],
  );
  assert.equal(games[0].name, "Uno");
});

test("loadGameList throws when the manifest is unreachable", async () => {
  await assert.rejects(() => loadGameList(deps({})), /games\.json/);
});

test("loadGame returns null for an id that is not a game folder name", async () => {
  const game = await loadGame(
    "../secrets",
    deps({ "games/games.json": manifest }),
  );

  assert.equal(game, null);
});

test("loadGame returns null for an underscore-prefixed folder", async () => {
  const game = await loadGame(
    "_template",
    deps({
      "games/games.json": manifest,
      "games/_template/rules.md": "# Game Name\n",
    }),
  );

  assert.equal(game, null);
});

test("loadGame returns null when the rules file is missing", async () => {
  const game = await loadGame("nosuch", deps({ "games/games.json": manifest }));

  assert.equal(game, null);
});

test("themeUrl names the game folder's theme, and rejects a non-id", () => {
  assert.equal(themeUrl("uno"), "games/uno/theme.css");
  assert.equal(themeUrl("../secrets"), null);
});

test("loadGame lifts the title out of the rules and renders the rest", async () => {
  const game = await loadGame(
    "sjuan",
    deps({
      "games/games.json": manifest,
      "games/sjuan/rules.md": "# Sjuan\n\n## Setup\n\n- Deal seven cards\n",
    }),
  );

  assert.equal(game.title, "Sjuan");
  assert.equal(game.tagline, "");
  assert.doesNotMatch(game.rulesHtml, /<h1>/);
  assert.match(game.rulesHtml, /<h2>Setup<\/h2>/);
  assert.match(game.rulesHtml, /Deal seven cards/);
});

test("loadGame lifts the paragraph after the title out as the tagline", async () => {
  const game = await loadGame(
    "sjuan",
    deps({
      "games/games.json": manifest,
      "games/sjuan/rules.md":
        "# Sjuan\n\nBlock the others,\nlose your cards *first*.\n\n- Play a seven\n",
    }),
  );

  assert.equal(
    game.tagline,
    "Block the others, lose your cards <em>first</em>.",
  );
  assert.doesNotMatch(game.rulesHtml, /Block the others/);
  assert.match(game.rulesHtml, /Play a seven/);
});

test("loadGame has no tagline when prose does not follow the title", async () => {
  const game = await loadGame(
    "sjuan",
    deps({
      "games/games.json": manifest,
      "games/sjuan/rules.md": "# Sjuan\n\n- Play a seven\n",
    }),
  );

  assert.equal(game.tagline, "");
  assert.match(game.rulesHtml, /Play a seven/);
});

test("loadGame lifts the variants section out of the rules", async () => {
  const game = await loadGame(
    "sjuan",
    deps({
      "games/games.json": manifest,
      "games/sjuan/rules.md": [
        "# Sjuan",
        "",
        "- Play a seven",
        "",
        "## Variants",
        "",
        "| Rule | No | Yes | Note |",
        "| --- | --- | --- | --- |",
        "| Stack draws | 1 | until playable | *see below* |",
        "| Jokers | out | in | |",
        "",
      ].join("\n"),
    }),
  );

  assert.deepEqual(game.variants, [
    {
      rule: "Stack draws",
      no: "1",
      yes: "until playable",
      note: "<em>see below</em>",
    },
    { rule: "Jokers", no: "out", yes: "in", note: "" },
  ]);
  assert.doesNotMatch(game.rulesHtml, /Variants/);
  assert.doesNotMatch(game.rulesHtml, /Stack draws/);
  assert.match(game.rulesHtml, /Play a seven/);
});

test("loadGame reports no variants when the section is absent", async () => {
  const game = await loadGame(
    "sjuan",
    deps({
      "games/games.json": manifest,
      "games/sjuan/rules.md": "# Sjuan\n\n- Play a seven\n",
    }),
  );

  assert.equal(game.variants, null);
});

test("loadGame keeps a variants heading without a table in the rules", async () => {
  const game = await loadGame(
    "sjuan",
    deps({
      "games/games.json": manifest,
      "games/sjuan/rules.md": "# Sjuan\n\n## Variants\n\nNone agreed yet.\n",
    }),
  );

  assert.equal(game.variants, null);
  assert.match(game.rulesHtml, /None agreed yet\./);
});

test("loadGame points at the logo the manifest declares", async () => {
  const game = await loadGame(
    "uno",
    deps({
      "games/games.json": manifest,
      "games/uno/rules.md": "# Uno\n",
    }),
  );

  assert.equal(game.logoUrl, "games/uno/logo.png");
});

test("loadGame has no logo when the manifest declares none", async () => {
  const game = await loadGame(
    "sjuan",
    deps({
      "games/games.json": manifest,
      "games/sjuan/rules.md": "# Sjuan\n",
    }),
  );

  assert.equal(game.logoUrl, null);
});

test("loadGame escapes a logo file name for the URL", async () => {
  const game = await loadGame(
    "uno",
    deps({
      "games/games.json": JSON.stringify([
        { id: "uno", name: "Uno", logo: "my logo.png" },
      ]),
      "games/uno/rules.md": "# Uno\n",
    }),
  );

  assert.equal(game.logoUrl, "games/uno/my%20logo.png");
});

test("loadGame still loads when the manifest is unreachable", async () => {
  const game = await loadGame(
    "sjuan",
    deps({ "games/sjuan/rules.md": "# Sjuan\n" }),
  );

  assert.equal(game.title, "Sjuan");
  assert.equal(game.logoUrl, null);
});
