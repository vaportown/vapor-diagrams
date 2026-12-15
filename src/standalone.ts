// Copyright (c) 2026 XTE Industries LLC
// SPDX-License-Identifier: MIT

import { letters as draw } from "./letters/draw.ts";
import { letters as mono } from "./letters/mono.ts";
import { paintSketch, type SketchLine, type SketchSpec } from "./sketch.ts";
import { escapeXml } from "./xml.ts";

const faces = { draw, mono };

/** Emit only the ink on the page. SVG viewers need neither fonts nor remote assets. */
function outlines({ value, font, x, baseline, size, anchor, color, space, left, right, top, bottom }: SketchLine): string {
  const face = faces[font];
  const scale = size / 1000;
  if (scale === 0) throw new Error("Sketch size is too small to draw.");
  let advance = 0;
  let minX = 0;
  let maxX = 0;
  const paths: string[] = [];
  // Each glyph has an advance, an SVG path, and an ink rectangle in font units.
  // Include overhangs so a wide stroke cannot leave the canvas or touch a box.
  for (const char of value) {
    const glyph = face[char];
    if (!glyph) {
      const code = char.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0");
      throw new Error(`No outline for U+${code}. Use render for labels in system fonts.`);
    }
    const [width, path, x0, y0, x1, y1] = glyph;
    minX = Math.min(minX, advance + x0);
    maxX = Math.max(maxX, advance + x1);
    advance += width;
    if (advance * scale > space || baseline - y1 * scale < top || baseline - y0 * scale > bottom) {
      throw new Error("Sketch label exceeds its bounds. Give it more space or reduce its size.");
    }
    if (path) paths.push(`<path d="${path}" transform="translate(${advance - width} 0)"/>`);
  }
  const factor = anchor === "start" ? 0 : anchor === "middle" ? 0.5 : 1;
  const start = x - factor * advance * scale;
  if (start + minX * scale < left || start + maxX * scale > right) {
    throw new Error("Sketch lettering extends beyond its bounds. Allow more room for the strokes.");
  }
  return `<g role="group" aria-label="${escapeXml(value)}" fill="${color}" stroke="none" transform="translate(${start} ${baseline}) scale(${scale} ${-scale})">${paths.join("")}</g>`;
}

/** A single white sketch. Keep the font tables out of the regular renderer. */
export function renderStandaloneSketch(spec: SketchSpec): string {
  return paintSketch(spec, "light", outlines);
}
