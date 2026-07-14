# Variants encoded as a plain Markdown table

Variants are written as an ordinary GFM table (`Rule | No | Yes | Note`) under a
magic `## Variants` heading, rather than as a structured data block (YAML/JSON
in a fenced block). Chosen so game files stay 100% readable Markdown that
degrades gracefully anywhere (GitHub, editors), at the cost of expressiveness:
every variant is a strict two-way choice, and the renderer depends on the exact
heading text and column count. This convention shapes every game file, so
changing it later means migrating all of them.
