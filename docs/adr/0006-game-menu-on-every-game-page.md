# A game menu on every game page, one list in two shapes

Reaching a game used to mean going through the front page: a game page's only
navigation was a `← Alla spel` back link. Every game page now carries the whole
game list, and that back link is gone — the list's first row, "Alla spel", is
the way to the front page, so there is one navigation control instead of two.
The front page itself is unchanged at every width: it _is_ the game list, and a
menu repeating it beside its own cards would be the same list twice.

There is one `<nav id="menu">` in the document and CSS decides its shape. At
`min-width: 880px` it is a full-height column beside the rules, sticky at the
viewport top with the list scrolling inside it, so the menu is still there
several screens into a long rule card. Below that width the same element is an
off-canvas drawer over a dimmed backdrop, opened from a thin sticky header that
carries the button and the site's name. The name stays on both sides of the
breakpoint — above it the header is no longer a bar, just the name on a plain
row above the rules. Two shapes rather than one because 200px of menu plus the
640px rules column stops fitting at about 880px — the breakpoint is where the
layout runs out of room, not a device size.

The rules column is no longer centered on its own. `#shell` is the centering box
and the menu and the content are centered together as a pair, which is why
`#content` sets side margins rather than `margin: 0 auto` — as a flex item,
`auto` margins would eat the shell's free space and re-centre the column by
itself. Those side margins are also what lets the page background show beside
the column on a narrow screen. One `--gap` value serves both that inset and the
space between menu and content.

Menu rows are game names only, in the manifest's order — one ordering, defined
by the generator, used by both the front page and the menu. The game being read
is marked with a left accent rule rather than omitted from the list, since a
list that silently drops an item makes the whole set look wrong. Every row's
border is declared transparent so marking one shifts nothing. Like the rest of
the page the menu is styled through the theme variables, so it takes on each
game's colours, and print hides it along with the header.

The drawer is modal, so `src/menu.js` moves focus into it, traps Tab inside it,
returns focus to the button on close, closes on Escape, on the backdrop, and on
activating a row, and locks the page's scroll while it is open. All of that asks
the media query first: the sidebar is ordinary in-page navigation and needs none
of it.

A game page needs the manifest twice over now — once for the menu's list, once
for the game's logo — so `loadManifest` shares one request per page load. Only
the browser's fetch is shared; a caller that supplied its own adapter still sees
every call, or the tests could not count them. The menu is built alongside the
rules rather than after them, and an unreachable manifest costs the menu rather
than the page, which is the bargain the loader already made for a logo.

Two candidate designs were prototyped before this landed: a responsive
sidebar↔hamburger and an always-hamburger menu at every width, together with
three ways of placing a sidebar against the centered column. Responsive won, and
of the three placements only the centered pair survived — a sidebar floating in
the gutter needed roughly 1040px before it stopped colliding, which handed the
hamburger to any laptop in a split window. The prototype, its variants and its
controls are kept on the `proto/game-menu` branch.
