#!/usr/bin/env python3
"""Align (pretty-print) every GFM pipe table in the given files, in place.

Preserves per-column alignment markers (:---, ---:, :---:) and justifies
cell contents to match. Idempotent: running twice changes nothing.
"""
import re
import sys


def is_pipe_line(l):
    s = l.strip()
    return s.startswith('|') and s.endswith('|')


def split_row(l):
    s = l.strip()
    return [c.strip() for c in s[1:-1].split('|')]


def is_sep(cells):
    return cells and all(re.fullmatch(r':?-+:?', c.strip() or '-') for c in cells) \
        and any('-' in c for c in cells)


def alignment(cell):
    c = cell.strip()
    left, right = c.startswith(':'), c.endswith(':')
    if left and right:
        return 'center'
    if right:
        return 'right'
    return 'left'


def justify(text, width, align):
    if align == 'right':
        return text.rjust(width)
    if align == 'center':
        return text.center(width)
    return text.ljust(width)


def sep_cell(width, align):
    # width is >= 3, so there is room for the colons
    if align == 'center':
        return ':' + '-' * (width - 2) + ':'
    if align == 'right':
        return '-' * (width - 1) + ':'
    return '-' * width


def align_block(lines):
    rows = [split_row(l) for l in lines]
    sep_idx = next((i for i, r in enumerate(rows) if is_sep(r)), None)

    ncol = max(len(r) for r in rows)
    rows = [r + [''] * (ncol - len(r)) for r in rows]

    aligns = ['left'] * ncol
    if sep_idx is not None:
        aligns = [alignment(rows[sep_idx][c]) for c in range(ncol)]

    widths = []
    for c in range(ncol):
        w = max((len(rows[i][c]) for i in range(len(rows)) if i != sep_idx), default=3)
        widths.append(max(w, 3))

    out = []
    for i, r in enumerate(rows):
        if i == sep_idx:
            cells = [sep_cell(widths[c], aligns[c]) for c in range(ncol)]
        else:
            cells = [justify(r[c], widths[c], aligns[c]) for c in range(ncol)]
        out.append('| ' + ' | '.join(cells) + ' |')
    return out


def process(path):
    lines = open(path).read().split('\n')
    out, i = [], 0
    while i < len(lines):
        if is_pipe_line(lines[i]):
            j = i
            while j < len(lines) and is_pipe_line(lines[j]):
                j += 1
            block = lines[i:j]
            # A real table needs a separator row; otherwise leave it untouched.
            if len(block) >= 2 and any(is_sep(split_row(l)) for l in block):
                out.extend(align_block(block))
            else:
                out.extend(block)
            i = j
        else:
            out.append(lines[i])
            i += 1
    open(path, 'w').write('\n'.join(out))
    print("aligned:", path)


if __name__ == '__main__':
    for p in sys.argv[1:]:
        process(p)
