// Copyright (c) 2026 XTE Industries LLC
// SPDX-License-Identifier: MIT

import { letters as draw } from "./letters/draw.ts";
import { letters as mono } from "./letters/mono.ts";
import { paintSketch, type SketchLine, type SketchSpec } from "./sketch.ts";
import { escapeXml } from "./xml.ts";

const faces = { draw, mono };

/** Emit only the ink on the page. SVG viewers need neither fonts nor remote assets. */
function outlines(line: SketchLine): string {
  const { font, size, value, anchor, x, baseline, color, radius: r } = line;
  const face = faces[font];
  const scale = size / 1000;
  if (scale === 0) throw new Error("Sketch size is too small to draw.");
  let advance = 0;
  for (const char of value) {
    const glyph = face[char];
    if (!glyph) {
      const code = char.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0");
      throw new Error(`No outline for U+${code}. Use render for labels in system fonts.`);
    }
    advance += glyph[0];
    if (advance * scale > line.space) {
      throw new Error("Sketch label exceeds its bounds. Give it more space or reduce its size.");
    }
  }
  const factor = anchor === "start" ? 0 : anchor === "middle" ? 0.5 : 1;
  const start = x - factor * advance * scale;
  const paths: string[] = [];
  let offset = 0;
  for (const char of value) {
    const [width, path, x0, y0, x1, y1] = face[char]!;
    if (path) {
      // A rounded rectangle is a smaller rectangle expanded by the corner
      // radius. Test the farthest ink corner against its inside edge.
      const dx = Math.max(0, line.left + r - (start + (offset + x0) * scale),
        start + (offset + x1) * scale - (line.right - r));
      const dy = Math.max(0, line.top + r - (baseline - y1 * scale),
        baseline - y0 * scale - (line.bottom - r));
      if (Math.hypot(dx, dy) > r) {
        throw new Error("Sketch lettering extends beyond its bounds. Allow more room for the strokes.");
      }
      paths.push(`<path d="${path}" transform="translate(${offset} 0)"/>`);
    }
    offset += width;
  }
  return `<g role="group" aria-label="${escapeXml(value)}" fill="${color}" stroke="none" transform="translate(${start} ${baseline}) scale(${scale} ${-scale})">${paths.join("")}</g>`;
}

/** A single white sketch. Keep the font tables out of the regular renderer. */
export function renderStandaloneSketch(spec: SketchSpec): string {
  return paintSketch(spec, "light", outlines);
}
