// Copyright (c) 2026 XTE Industries LLC
// SPDX-License-Identifier: MIT

import { VAPOR_FONT_FAMILY, VAPOR_THEMES } from "./tokens.ts";
import type { VaporThemeName } from "./tokens.ts";
import type { DiagramInput } from "./types.ts";
import { escapeXml } from "./xml.ts";

type Point = readonly [number, number];
type Position = { readonly x: number; readonly y: number };
type Bounds = Position & { readonly width: number; readonly height: number };
type Caption = {
  /** One line per newline. Text is centered vertically. */
  readonly text: string;
  readonly size?: number;
  readonly font?: "draw" | "mono";
};

const BORDER = 6;
const STACK_X = 19;
const STACK_Y = 16;
const LINE_HEIGHT = 1.26;
const TEXT_INSET = 12;

const pens = {
  light: { ink: "#1d1d1d", blue: "#4465e9", orange: "#e16919", purple: "#ae3ec9" },
  dark: { ink: "#f2f2f0", blue: "#91a5ff", orange: "#ffa16c", purple: "#da97fa" },
} as const;

// A named cue lets a video reveal a group without moving the remaining items.
export type SketchItem = { readonly cue?: string } & (
  | (Position & Caption & { readonly kind: "label"; readonly align?: "start" | "middle" | "end" })
  | (Bounds & { readonly kind: "frame" })
  | (Bounds & Caption & {
      readonly kind: "box" | "pill";
      readonly color?: keyof typeof pens.light;
      /** Number of sheets, including the labeled front one (1 to 32). */
      readonly copies?: number;
    })
  | {
      readonly kind: "arrow";
      /** Start, up to two Bézier control points, and end. */
      readonly points: readonly [Point, Point] | readonly [Point, Point, Point] | readonly [Point, Point, Point, Point];
      readonly head?: "arrow" | "none";
      readonly dashed?: boolean;
    });

/** A fixed canvas with explicit coordinates. Items paint in the supplied order. */
export interface SketchSpec {
  readonly layout: "sketch";
  readonly id: string;
  /** Describe the relationships for readers of the text outline. */
  readonly ariaLabel: string;
  readonly width: number;
  readonly height: number;
  readonly items: readonly SketchItem[];
}

export function isSketch(spec: DiagramInput): spec is SketchSpec {
  return "layout" in spec && spec.layout === "sketch";
}

function check(valid: boolean, field: string): asserts valid {
  if (!valid) throw new Error(`Invalid sketch ${field}.`);
}

function coordinate(n: number): boolean {
  return Number.isFinite(n) && Math.abs(n) <= Number.MAX_SAFE_INTEGER;
}

/** The CLI accepts JSON, so check every value used to build geometry or SVG attributes. */
export function validateSketch(s: SketchSpec): void {
  check(s.layout === "sketch" && typeof s.id === "string" && s.id.trim().length > 0 &&
    typeof s.ariaLabel === "string" &&
    s.ariaLabel.trim().length > 0 && Array.isArray(s.items) && s.items.length > 0, "description or items");
  check(coordinate(s.width) && s.width > 0 && coordinate(s.height) && s.height > 0, "dimensions");

  for (const item of s.items) {
    check(item !== null && typeof item === "object", "item");
    check(item.cue === undefined || (typeof item.cue === "string" && /^[a-z][a-z0-9-]{0,47}$/.test(item.cue)), "cue");
    if (item.kind === "arrow") {
      const pts = item.points;
      check(Array.isArray(pts) && pts.length >= 2 && pts.length <= 4 &&
        pts.every(p => Array.isArray(p) && p.length === 2 && coordinate(p[0]) && coordinate(p[1])), "arrow points");
      check(item.head === undefined || item.head === "arrow" || item.head === "none", "arrow head");
      check(item.dashed === undefined || typeof item.dashed === "boolean", "arrow stroke");
      for (const [x, y] of [pts[0]!, pts.at(-1)!]) {
        check(x >= 0 && y >= 0 && x <= s.width && y <= s.height, "arrow endpoint");
      }
      const a = pts.at(-2)!;
      const b = pts.at(-1)!;
      check(a[0] !== b[0] || a[1] !== b[1], "arrow direction");
      continue;
    }
    check(coordinate(item.x) && coordinate(item.y) && item.x >= 0 && item.y >= 0 &&
      item.x <= s.width && item.y <= s.height, "position");
    if (item.kind !== "label") {
      check(item.kind === "frame" || item.kind === "box" || item.kind === "pill", "shape");
      check(coordinate(item.width) && item.width > 0 && coordinate(item.height) && item.height > 0 &&
        item.x + item.width <= s.width && item.y + item.height <= s.height, "bounds");
      if (item.kind === "frame") continue;
      check(item.color === undefined || (typeof item.color === "string" && Object.hasOwn(pens.light, item.color)), "pen");
      const count = item.copies === undefined ? 1 : item.copies;
      check(Number.isInteger(count) && count >= 1 && count <= 32 &&
        item.x >= (count - 1) * STACK_X && item.y + item.height + (count - 1) * STACK_Y <= s.height, "stack");
    } else {
      check(item.align === undefined || item.align === "start" || item.align === "middle" || item.align === "end", "alignment");
    }
    check(typeof item.text === "string" && item.text.trim().length > 0, "text");
    check(item.font === undefined || item.font === "draw" || item.font === "mono", "font");
    check(item.size === undefined || (coordinate(item.size) && item.size > 0), "text size");
    const { space, height } = labelSpace(item, s);
    const rows = item.text.split(/\r?\n/).length;
    const size = item.size ?? 36;
    // Even a single wide character needs room. Reject a label we cannot draw.
    check(space > 12 && space >= size && (1 + (rows - 1) * LINE_HEIGHT) * size <= height, "label bounds");
  }
}

function labelSpace(item: Extract<SketchItem, Caption>, spec: SketchSpec) {
  if (item.kind !== "label") {
    return {
      x: item.x + item.width / 2, y: item.y + item.height / 2,
      space: item.width - 2 * TEXT_INSET, height: item.height, anchor: "middle" as const,
    };
  }
  const { x, y, align: anchor = "middle" } = item;
  const space = anchor === "start" ? spec.width - x : anchor === "end" ? x : 2 * Math.min(x, spec.width - x);
  return { x, y, space, height: 2 * Math.min(y, spec.height - y), anchor };
}

const DASH = ' stroke-dasharray="11 12"';

function connector(item: Extract<SketchItem, { kind: "arrow" }>): string {
  const [start, ...rest] = item.points;
  const cmd = rest.length === 1 ? "L" : rest.length === 2 ? "Q" : "C";
  const d = `M${start.join(" ")}${cmd}${rest.flat().join(" ")}`;
  const line = `<path d="${d}"${item.dashed === false ? "" : DASH}/>`;
  if (item.head === "none") return line;
  const [x, y] = item.points.at(-1)!;
  const [u, v] = item.points.at(-2)!;
  const angle = Math.atan2(y - v, x - u) * 180 / Math.PI;
  return line + `<path transform="translate(${x} ${y}) rotate(${angle.toFixed(3)})" d="M-15 -9L0 0 -15 9"/>`;
}

function radius(item: Pick<Bounds, "width" | "height"> & { readonly kind: "box" | "pill" }): number {
  return Math.min(item.kind === "pill" ? Infinity : 12, item.width / 2, item.height / 2);
}

export function outline(item: Pick<Bounds, "width" | "height"> & { readonly kind: "box" | "pill" }): string {
  const { width: w, height: h } = item;
  const r = radius(item);
  // Shallow curves keep the pen stroke repeatable without a random seed.
  const corner = `a${r} ${r} 0 0 1`;
  return [
    `M${r} 0Q${w / 2} -1.5 ${w - r} 0`,
    `${corner} ${r} ${r}V${h - r}${corner} ${-r} ${r}`,
    `Q${w / 2} ${h + 1.5} ${r} ${h}`,
    `${corner} ${-r} ${-r}V${r}${corner} ${r} ${-r}Z`,
  ].join("");
}

export interface SketchLine {
  readonly value: string;
  readonly font: "draw" | "mono";
  readonly color: string;
  readonly x: number;
  readonly baseline: number;
  readonly size: number;
  readonly anchor: "start" | "middle" | "end";
  readonly space: number;
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
  readonly radius: number;
}

export function renderSketch(
  spec: SketchSpec, theme: VaporThemeName,
  fit: (value: string, width: number, size: number) => string,
): string {
  return paintSketch(spec, theme, ({ font, value, x, baseline, space, size, color, anchor }) => {
    const family = font === "mono" ? VAPOR_FONT_FAMILY : "'Shantell Sans', 'Chalkboard SE', 'Comic Sans MS', cursive";
    const text = fit(value, space, size);
    return `<text x="${x}" y="${baseline}" fill="${color}" stroke="none" xml:space="preserve" text-anchor="${anchor}" font-family="${escapeXml(family)}" font-size="${size}">${escapeXml(text)}</text>`;
  });
}

/** A linked SVG inherits the host's palette, type, and timed cue opacities through <use>. */
export function renderAdaptiveSketch(spec: SketchSpec): string {
  return paintSketch(spec, "adaptive", ({ value, x, baseline, space, size, color, anchor }) => {
    const cells = [...value].length || 1;
    const fitted = Math.min(size, Math.floor(space / (0.62 * cells)));
    if (fitted < size * 0.8) throw new Error("Shorten this sketch label: " + value);
    return `<text x="${x}" y="${baseline}" fill="${color}" stroke="none" text-anchor="${anchor}" font-size="${fitted}">${escapeXml(value)}</text>`;
  });
}

const adaptivePens = {
  ink: "var(--ink-dark, #171614)",
  blue: "var(--ok, #16643d)",
  orange: "var(--accent, #aa3910)",
  purple: "var(--warn, #7e4f00)",
};

// Only the standalone document owns the background. A host referencing #drawing
// supplies its own paper, including a transparent stage for video.
const standaloneStyle = `<style>
@media (prefers-color-scheme: dark) {
  :root { --ink-dark:#efede8; --paper:#23221f; --accent:#f2784b; --ok:#4cc38a; --warn:#e6b34b }
}
</style>`;

export function paintSketch(
  spec: SketchSpec, theme: VaporThemeName | "adaptive", letter: (line: SketchLine) => string,
): string {
  validateSketch(spec);
  const { width, height } = spec;
  const adaptive = theme === "adaptive";
  const palette = adaptive ? adaptivePens : pens[theme];
  const paper = adaptive ? "var(--paper, #f3f2ee)" : theme === "light" ? VAPOR_THEMES.light.card : VAPOR_THEMES.dark.canvas;
  const svg = adaptive ? [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${escapeXml(spec.ariaLabel)}">`,
    standaloneStyle,
    `<rect width="100%" height="100%" fill="${paper}"/>`,
    `<svg id="drawing" viewBox="0 0 ${width} ${height}" fill="none" stroke="${palette.ink}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" font-family="var(--font-mono, ${escapeXml(VAPOR_FONT_FAMILY)})" font-weight="700">`,
  ] : [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(spec.ariaLabel)}" data-vapor-diagram="${escapeXml(spec.id)}" data-theme="${escapeXml(theme)}" fill="none" stroke="${palette.ink}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">`,
    `<rect width="100%" height="100%" stroke="none" fill="${paper}"/>`,
  ];
  let cue: string | undefined;
  for (const item of spec.items) {
    if (adaptive && item.cue !== cue) {
      if (cue) svg.push("</g>");
      cue = item.cue;
      if (cue) svg.push(`<g opacity="var(--cue-${cue}, 1)">`);
    }
    if (item.kind === "arrow") {
      svg.push(connector(item));
      continue;
    }
    if (item.kind === "frame") {
      svg.push(`<rect x="${item.x}" y="${item.y}" width="${item.width}" height="${item.height}"${DASH}/>`);
      continue;
    }
    if (item.kind !== "label") {
      const d = outline(item);
      const color = palette[item.color ?? "ink"];
      for (let i = (item.copies ?? 1) - 1; i >= 0; i--) {
        svg.push(`<path data-layer="${i}" transform="translate(${item.x - STACK_X * i} ${item.y + STACK_Y * i})" d="${d}" stroke="${color}" stroke-width="${BORDER}" fill="${paper}"/>`);
      }
    }
    const { x, y, anchor, space } = labelSpace(item, spec);
    const lines = item.text.split(/\r?\n/);
    const size = item.size ?? 36;
    for (const [i, line] of lines.entries()) {
      const baseline = y + size * (0.302 + (i - (lines.length - 1) / 2) * LINE_HEIGHT);
      svg.push(letter({
        value: line, font: item.font ?? "draw", color: palette.ink, x, baseline, space, size, anchor,
        left: item.kind === "label" ? 0 : item.x + BORDER / 2,
        right: item.kind === "label" ? width : item.x + item.width - BORDER / 2,
        top: item.kind === "label" ? 0 : item.y + BORDER / 2,
        bottom: item.kind === "label" ? height : item.y + item.height - BORDER / 2,
        radius: item.kind === "label" ? 0 : Math.max(0, radius(item) - BORDER / 2),
      }));
    }
  }
  if (cue) svg.push("</g>");
  if (adaptive) svg.push("</svg>");
  return svg.join("\n") + "\n</svg>";
}
