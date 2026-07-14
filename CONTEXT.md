# Game Rules

Short, list-form rules for board and card games, plus printable variants sheets
so a group can agree on house rules before play starts. One game = one Markdown
file; a static page renders everything. UI chrome is in Swedish; all project
texts are in English.

## Language

**Game**: A board or card game whose rules are documented as a single Markdown
file in `games/`.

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
