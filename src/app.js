import { loadGame, loadGameList, themeUrl } from "./game.js";
import { mountMenu, updateMenu } from "./menu.js";

const SESSION_GROUPS = 4;

const app = document.getElementById("app");

async function main() {
  const game = new URLSearchParams(location.search).get("game");
  try {
    if (game) {
      await renderGame(game);
    } else {
      await renderFrontPage();
    }
  } catch (err) {
    app.innerHTML =
      '<p class="error">Något gick fel: kunde inte ladda sidan.</p>';
    console.error(err);
  }
}

async function renderFrontPage() {
  const games = await loadGameList({ onChange: renderFrontPageList });
  renderFrontPageList(games);
}

function renderFrontPageList(games) {
  document.title = "Spelregler";
  const list = games
    .map(
      (g) =>
        `<li><a class="game-link" href="?game=${encodeURIComponent(g.id)}">${escapeHtml(g.name)}${tagline(g.tagline, "span")}</a></li>`,
    )
    .join("");
  app.innerHTML = `
    <header class="front">
      <h1>Spelregler</h1>
      <p class="tagline">Korta regler och husregler för familjens spel.</p>
    </header>
    <ul class="game-list">${list}</ul>`;
}

async function renderGame(id) {
  // Start the theme downloading alongside the rules, not after them.
  const theme = themeUrl(id);
  if (theme) {
    document.head.insertAdjacentHTML(
      "beforeend",
      `<link rel="stylesheet" href="${theme}">`,
    );
  }

  // The menu is built alongside the rules rather than after them, and an
  // unreachable manifest costs the menu, not the page — the same bargain the
  // loader already makes for a game's logo.
  const menu = loadGameList({
    onChange: (games) => updateMenu(games, id),
  }).then(
    (games) => mountMenu(games, id),
    (err) => console.error(err),
  );

  const game = await loadGame(id, { onChange: renderGameContent });
  if (!game) {
    app.innerHTML = '<p class="error">Spelet hittades inte.</p>';
    return;
  }
  renderGameContent(game);
  await menu;
}

// Called on the initial load, and again — silently, in place — whenever a
// background cache revalidation finds the rules file has changed.
function renderGameContent(game) {
  const logo = game.logoUrl
    ? `<img class="game-logo" src="${game.logoUrl}" alt="${escapeHtml(game.title)}">`
    : "";

  document.title = game.title ? `${game.title} – Spelregler` : "Spelregler";
  app.innerHTML = `${logo}<article class="rules">
    <h1>${escapeHtml(game.title)}</h1>${tagline(game.tagline, "p")}
    ${game.rulesHtml}</article>`;
  if (game.variants) {
    app.insertAdjacentElement(
      "beforeend",
      buildVariantsSheet(game.title, game.variants),
    );
  }
}

function buildVariantsSheet(title, variants) {
  const sheet = document.createElement("section");
  sheet.className = "sheet";

  const groupHeaders = range(SESSION_GROUPS)
    .map((i) => `<th colspan="2" class="g-start">${i + 1}</th>`)
    .join("");
  const rows = variants
    .map((v) => {
      const note = v.note ? `<div class="note">${v.note}</div>` : "";
      const groups = range(SESSION_GROUPS)
        .map(
          () =>
            `<td class="opt g-start">${v.no}</td><td class="opt">${v.yes}</td>`,
        )
        .join("");
      return `<tr><td class="rule"><div>${v.rule}</div>${note}</td>${groups}</tr>`;
    })
    .join("");

  sheet.innerHTML = `
    <table class="variants">
      <thead>
        <tr>
          <th rowspan="2">
            <h2>${escapeHtml(title)}</h2>
            <h3>Husregler</h3>
          </th>
          <th colspan="${SESSION_GROUPS * 2}" class="group-title">Spelomgång</th>
        </tr>
        <tr>${groupHeaders}</tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>`;
  return sheet;
}

// A tagline is optional, and is already inline HTML from the rules file — like
// the variants cells, it is our own Markdown, not user input to escape. The
// front page needs it inside a link, so the element is the caller's choice.
function tagline(html, tag) {
  return html ? `<${tag} class="tagline">${html}</${tag}>` : "";
}

function range(n) {
  return Array.from({ length: n }, (_, i) => i);
}

function escapeHtml(s) {
  return s.replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );
}

main();
