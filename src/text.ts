// Copyright (c) 2026 XTE Industries LLC
// SPDX-License-Identifier: MIT

import { isSketch, validateSketch } from "./sketch.ts";
import type { DiagramCard, DiagramInput } from "./types.ts";

// Keep labels on one line and prevent their control characters from reaching a terminal.
function label(...fields: (string | undefined)[]): string {
  return fields.filter(Boolean).join(" · ").replace(/[\p{Cc}\p{Zl}\p{Zp}\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu, " ").trim();
}

/** A single-column text alternative. The terminal controls line wrapping. */
export function renderDiagramText(spec: DiagramInput): string {
  if (isSketch(spec)) {
    validateSketch(spec);
    const lines = [label(spec.ariaLabel)];
    for (const item of spec.items) {
      if (item.kind !== "arrow" && item.kind !== "frame") lines.push(label(item.text));
    }
    return lines.join("\n");
  }
  const lines = [label(spec.eyebrow, spec.headerBadge), label(spec.ariaLabel)];
  const counts = new Map<string, number>();
  for (const card of spec.columns.flatMap(column => column.cards)) {
    const title = label(card.title);
    counts.set(title, (counts.get(title) ?? 0) + 1);
  }
  function heading(card: DiagramCard): string {
    const title = label(card.title);
    return counts.get(title) === 1 ? title : title + " [" + label(card.id) + "]";
  }
  const names = new Map<string, string>();
  for (const column of spec.columns) {
    names.set(column.id, column.cards.map(heading).join(" / ") || label(column.id));
    for (const card of column.cards) {
      const name = heading(card);
      names.set(card.id, name);
      lines.push("", label(card.eyebrow, name));
      if (card.subtitle) lines.push("  " + label(card.subtitle));
      for (const subcard of card.subcards ?? []) {
        lines.push("  " + label(subcard.badge, subcard.title));
        for (const line of subcard.lines) lines.push("    " + label(line));
      }
      for (const row of card.rows ?? []) lines.push("  " + label(row.label, row.meta));
    }
  }
  if (spec.arrows?.length) {
    lines.push("", "Connections");
    for (const arrow of spec.arrows) {
      const from = names.get(arrow.from);
      const to = names.get(arrow.to);
      if (from === undefined || to === undefined) continue;
      lines.push(label(from + (arrow.bidirectional ? " <-> " : " -> ") + to, arrow.label, arrow.sublabel));
    }
  }
  if (spec.footer) {
    lines.push("");
    if (spec.footer.eyebrow) lines.push(label(spec.footer.eyebrow));
    for (const item of spec.footer.items) lines.push(label(item.label, item.detail));
  }
  return lines.join("\n");
}
