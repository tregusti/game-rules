# Game Rules

Short, list-form rules for board and card games, plus printable variants sheets
so a group can agree on house rules before play starts. One game = one folder; a
static page renders everything. UI chrome is in Swedish; all project texts are
in English.

## Language

**Game**: A board or card game whose rules and presentation live in a single
game folder.

**Game folder**: The folder in `games/` named by the game's id, holding
everything about one game: its rules file, its theme, and optionally its logo.
It is the single source of truth about a game — everything the site knows is
read from it. A folder whose name starts with `_` is not a game (`_template`).

**Manifest**: `games/games.json`, the list of games the static site fetches
because it cannot list directories. Generated from the game folders by
`npm run manifest` and committed; never hand-edited.

**Game menu**: The list of every game that each game page carries, so a reader
can switch games without going through the front page. One list in two shapes: a
sidebar column beside the rules on a wide screen, a drawer behind a header
button on a narrow one. It reads the manifest, and the front page does not have
one. _Avoid_: navigation, sidebar (the sidebar is only one of its two shapes)

**Rules file**: The one Markdown file in a game folder, holding the rule card
prose and the variants section together — the rules stay next to the variants so
they are at hand when authoring variants.

**Theme**: A game's small set of colors that restyles its entire page. Every
game has one; the template's theme is the default look. Printing is itself a
theme — the same five variables re-pointed at grayscale — so the printed sheet
stays black on white whatever a game's theme does. The print theme outranks a
game's on specificity, which holds only as long as themes declare their colors
on a plain `:root`.

**Tagline**: A game's one-line description — the paragraph directly under the H1
in its rules file. Optional. Shown muted under the game's heading and under its
name in the front page list.

**Logo**: An optional image for a game, shown on its page above the rules and
omitted in print. Named `logo.*` in the game folder, which is how the manifest
generator finds it; a folder with two of them is an error.

**Rule card**: A game's rules in short list form, meant to print on A6 and be
read fast. Prose is kept to a minimum — bullet lists are the norm. _Avoid_:
rulebook, manual

**Variant**: A house rule phrased as a two-way choice — one question with
exactly two options. Defined as one row of the game's Variants table. _Avoid_:
house rule (in code and docs; fine in user-facing prose)

**Option**: One of a variant's two short texts (conventionally "No"/"Yes", but
any short text, e.g. "1" / "until playable"). The author writes both options in
the table; the No/Yes column headers are author-facing labels only.

**Note**: Short clarifying text for a variant. Rendered muted under the
variant's name, never as its own column on the sheet.

**Variants sheet**: The printable A6 sheet: game name on top, one row per
variant, and the option pair repeated across several session groups.
Non-interactive — options are circled with a pen. _Avoid_: score sheet, scoring
paper

**Session group**: One repetition of the option column pair on the variants
sheet. Each game night fills in one group, so the same printed sheet is reused
across many plays. Fixed count per paper size (4 on A6).

**Variants section**: The magic Markdown heading `## Variants` in a game file.
Its four-column table (Rule | No | Yes | Note) is intercepted by the renderer
and becomes the variants sheet. All other headings in the file are free-form.
