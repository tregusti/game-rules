# Game Name

One-line tagline describing the game (optional, rendered muted).

<!--
Conventions:
- One game = one folder under games/ named by the game id, containing:
  - rules.md (this file) — rule card prose plus the Variants section
  - theme.css — the game's colors (see theme.css here for the variables)
  - an optional logo image, named logo.* (logo.png, logo.svg, ...)
- Copy this folder, fill it in, then run `npm run manifest` — games.json is
  generated from the game folders and must never be edited by hand.
- The H1 is the game name; it also becomes the variants sheet header.
- The paragraph directly under the H1 is the tagline. It is lifted out of the
  rules and shown muted under the heading and in the front page list.
- All other sections are free-form except `## Variants` — use whatever
  headings the game needs (Förberedelser, Spelets gång, Vinst, ...).
- Keep prose minimal; bullet lists are the norm.
- Rules content is user-facing, so write it in Swedish.
-->

## Section

- Short list-form rule
- Another rule

## Variants

<!--
- The `## Variants` heading (exactly that, in English) is magic: its table
  becomes the printable A6 variants sheet and is not rendered as a table.
- Exactly four columns: Rule | No | Yes | Note. The No/Yes headers are
  author-facing labels; the renderer only reads the cell texts.
- Option texts can be anything short ("1 kort", "Tills spelbart") — they are
  repeated in every session group on the sheet, so keep them REALLY short.
- Note is optional; it renders muted under the rule name, never as a column.
- This folder is named with a leading underscore, which is what keeps it out
  of the manifest and unreachable as a game page.
-->

| Rule                       |   No   |      Yes       | Note                   |
| -------------------------- | :----: | :------------: | ---------------------- |
| A yes/no house rule        |  Nej   |       Ja       | Optional clarification |
| A rule with custom options | 1 kort | Tills spelbart |                        |
