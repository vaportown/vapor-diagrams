# Copyright (c) 2026 XTE Industries LLC
# SPDX-License-Identifier: MIT

"""Rebuild the optional SVG outlines. Only font updates need fonttools[woff]==4.69.1.

Run python3 scripts/sketch-letters.py PATH_TO_FONTS with assets/fonts from
https://github.com/tldraw/tldraw/tree/4ef85f2787670b6eaaf5e4f94786dac1bac9bd93/assets/fonts
"""

import hashlib
import json
from pathlib import Path
import sys

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib import TTFont

FACES = [
    ("draw", "Shantell_Sans-Informal_Regular", "2022 The Shantell Sans Project Authors",
     "071f39874fcae274e7096eb85a5ac43975ba3dcdc2aa4929d734a13b31cffbba"),
    ("mono", "IBMPlexMono-Medium", '2017 IBM Corp. with Reserved Font Name "Plex"',
     "8c2c290cbd998fa1f647e4572aca6ebbd72589551b0f3f9f8bb8628fbb8219d5"),
]
CHARACTERS = "".join(chr(i) for i in range(32, 127)) + "’“”×·≈→←≥≤…"
DEST = Path(__file__).resolve().parents[1] / "src" / "letters"


def extract(kind, name, owner, digest):
    path = Path(sys.argv[1]) / (name + ".woff2")
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f"Unexpected font bytes for {name}")
    font = TTFont(path)
    if font["head"].unitsPerEm != 1000:
        raise ValueError("The exporter uses 1000 units per em")
    glyphs, cmap = font.getGlyphSet(), font.getBestCmap()
    lines = [
        f"// Copyright {owner}",
        f"// SPDX-License-Identifier: OFL-1.1",
        f"// Generated from {name}.woff2 by scripts/sketch-letters.py.",
        "",
        "export const letters: Readonly<Record<string, readonly [number, string, number, number, number, number]>> = {",
    ]
    for char in CHARACTERS:
        glyph = glyphs[cmap[ord(char)]]
        pen = SVGPathPen(glyphs)
        glyph.draw(pen)
        bounds = BoundsPen(glyphs)
        glyph.draw(bounds)
        data = [glyph.width, pen.getCommands(), *(bounds.bounds or (0, 0, 0, 0))]
        lines.append(f"  {json.dumps(char)}: {json.dumps(data)},")
    (DEST / (kind + ".ts")).write_text("\n".join(lines + ["};", ""]), encoding="utf8")


for face in FACES:
    extract(*face)
