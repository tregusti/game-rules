// The game menu: the list of games a game page carries so a reader can switch
// games without going back to the front page.
//
// There is one list in the document, and CSS decides its shape — a full-height
// sidebar column beside the rules on a wide screen, an off-canvas drawer behind
// a header button on a narrow one. Only the drawer is modal, so everything below
// that concerns opening, closing, and trapping focus asks the media query first.

// Must agree with the breakpoint in style.css: below it there is no room for the
// sidebar beside the 640px column.
const WIDE = "(min-width: 880px)";

const wide = () => matchMedia(WIDE).matches;

/**
 * Fills the menu with these games, marks the one being read, and reveals the
 * menu and the header. Call it once per page load.
 */
export function mountMenu(games, currentId) {
  const menu = document.getElementById("menu");
  const toggle = document.getElementById("menu-toggle");

  updateMenu(games, currentId);
  menu.hidden = false;
  document.getElementById("nav").hidden = false;

  toggle.addEventListener("click", () => (isOpen() ? close() : open()));
  document.getElementById("menu-backdrop").addEventListener("click", close);
  // A link inside the drawer navigates, but same-page links would leave it
  // standing open.
  menu.addEventListener("click", (e) => {
    if (e.target.closest("a")) close();
  });
  addEventListener("keydown", onKeydown);
  // Growing past the breakpoint turns the drawer into the sidebar, and a
  // sidebar is never "open".
  matchMedia(WIDE).addEventListener("change", (e) => e.matches && close());
}

/**
 * Replaces the menu's game rows in place, e.g. when the manifest changes
 * underneath an already-mounted page. Unlike mountMenu, safe to call more
 * than once per page load — it touches no event wiring.
 */
export function updateMenu(games, currentId) {
  document
    .getElementById("menu-list")
    .replaceChildren(...rows(games, currentId));
}

// "Alla spel" first — the front page is a destination of its own — then a rule,
// then the games in the manifest's order.
function rows(games, currentId) {
  return [
    row("Alla spel", "./", false),
    Object.assign(document.createElement("li"), { className: "menu-sep" }),
    ...games.map((g) =>
      row(g.name, `?game=${encodeURIComponent(g.id)}`, g.id === currentId),
    ),
  ];
}

function row(name, href, current) {
  const a = document.createElement("a");
  a.href = href;
  a.textContent = name;
  if (current) a.setAttribute("aria-current", "page");
  const li = document.createElement("li");
  li.append(a);
  return li;
}

/* ---------- the drawer ---------- */

const isOpen = () => document.documentElement.classList.contains("menu-open");
let lastFocused = null;

function open() {
  lastFocused = document.activeElement;
  document.documentElement.classList.add("menu-open");
  document.getElementById("menu-toggle").setAttribute("aria-expanded", "true");
  document.querySelector("#menu-list a").focus();
}

function close() {
  if (!isOpen()) return;
  document.documentElement.classList.remove("menu-open");
  document.getElementById("menu-toggle").setAttribute("aria-expanded", "false");
  lastFocused?.focus();
}

function onKeydown(e) {
  if (!isOpen() || wide()) return;
  if (e.key === "Escape") close();
  if (e.key === "Tab") trapTab(e);
}

// The drawer covers the page, so tabbing has to stay inside it until it closes.
function trapTab(e) {
  const links = document.querySelectorAll("#menu-list a");
  const edge = e.shiftKey ? links[0] : links[links.length - 1];
  if (document.activeElement !== edge) return;
  e.preventDefault();
  (e.shiftKey ? links[links.length - 1] : links[0]).focus();
}
