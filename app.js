const SESSION_GROUPS = 4;

const app = document.getElementById("app");
const nav = document.getElementById("nav");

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
  nav.hidden = true;
  const res = await fetch("games/games.json");
  if (!res.ok) throw new Error(`games.json: ${res.status}`);
  const games = await res.json();

  document.title = "Spelregler";
  const list = games
    .sort((a, b) => a.name.localeCompare(b.name))
    .map(
      (g) =>
        `<li><a class="game-link" href="?game=${encodeURIComponent(g.id)}">${escapeHtml(g.name)}</a></li>`,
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
  nav.hidden = false;
  if (!/^[\w-]+$/.test(id)) {
    app.innerHTML = '<p class="error">Spelet hittades inte.</p>';
    return;
  }
  document.head.insertAdjacentHTML(
    "beforeend",
    `<link rel="stylesheet" href="games/${id}/theme.css">`,
  );
  const [res, games] = await Promise.all([
    fetch(`games/${id}/rules.md`),
    fetch("games/games.json").then((r) => (r.ok ? r.json() : [])),
  ]);
  if (!res.ok) {
    app.innerHTML = '<p class="error">Spelet hittades inte.</p>';
    return;
  }
  const md = await res.text();

  const tokens = marked.lexer(md);
  const { rest, variants, title } = extractVariants(tokens);

  const logoFile = games.find((g) => g.id === id)?.logo;
  const logo = logoFile
    ? `<img class="game-logo" src="games/${id}/${encodeURIComponent(logoFile)}" alt="${escapeHtml(title)}">`
    : "";

  document.title = title ? `${title} – Spelregler` : "Spelregler";
  app.innerHTML = `${logo}<article class="rules">${marked.parser(rest)}</article>`;
  if (variants) {
    app.insertAdjacentElement("beforeend", buildVariantsSheet(title, variants));
  }
}

// Splits the token stream: everything except the `## Variants` heading and
// its table is rendered as ordinary Markdown.
function extractVariants(tokens) {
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
  return { rest, variants, title };
}

function cellHtml(cell) {
  return cell ? marked.parseInline(cell.text) : "";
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
    <header class="sheet-header">
      <h2>${escapeHtml(title)}</h2>
      <span class="sheet-tag">Husregler</span>
    </header>
    <table class="variants">
      <thead>
        <tr><th class="rule"></th><th colspan="${SESSION_GROUPS * 2}" class="group-title">Spelomgång</th></tr>
        <tr><th class="rule"></th>${groupHeaders}</tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>`;
  return sheet;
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
