// Copyright (c) 2026 XTE Industries LLC
// SPDX-License-Identifier: MIT

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import { renderStandaloneSketch } from "../src/standalone.ts";
import {
  CATALOG_IDS,
  DIAGRAM_CATALOG,
  ICON_NAMES,
  VAPOR_FONT_FAMILY,
  VAPOR_ICONS,
  VAPOR_THEMES,
  clippedLabels,
  escapeXml,
  renderDiagram,
  renderDiagramText,
  renderIcon,
} from "../src/index.ts";
import type {
  DiagramArrow,
  DiagramCard,
  DiagramColumn,
  DiagramFooterItem,
  DiagramRow,
  DiagramSpec,
  DiagramSubcard,
  IconMode,
  IconName,
  ToneName,
  VaporThemeName,
} from "../src/index.ts";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const CLI_PATH = resolve(__dirname, "../src/cli.ts");

/**
 * Strict, zero-dependency XML well-formedness validator for SVG output.
 * Verifies:
 *  - Single <svg ...>...</svg> root
 *  - Balanced open/close/self-closing tags
 *  - Valid double-quoted attributes with no unescaped `<` or bare `&`
 *  - No unescaped `<` or bare `&` in text nodes
 */
function assertWellFormedSvg(svg: string, context: string): void {
  const trimmed = svg.trim();
  assert.ok(
    trimmed.startsWith("<svg ") && trimmed.endsWith("</svg>"),
    `${context}: must start with <svg and end with </svg>`,
  );

  // Verify no disallowed XML 1.0 control chars
  assert.ok(
    !/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(trimmed),
    `${context}: contains illegal XML 1.0 control characters`,
  );

  const stack: string[] = [];
  const bareAmp = /&(?!amp;|lt;|gt;|quot;|apos;|#39;|#[0-9]+;|#x[0-9a-fA-F]+;)/;

  let i = 0;
  const n = trimmed.length;
  while (i < n) {
    const lt = trimmed.indexOf("<", i);
    if (lt === -1) {
      const trailing = trimmed.slice(i);
      assert.ok(!bareAmp.test(trailing), `${context}: unescaped & in trailing text`);
      break;
    }

    // Text node before tag
    if (lt > i) {
      const text = trimmed.slice(i, lt);
      assert.ok(
        !bareAmp.test(text),
        `${context}: unescaped & in text node: ${text.slice(0, 60)}`,
      );
      assert.ok(
        !text.includes(">"),
        `${context}: unescaped > in text node: ${text.slice(0, 60)}`,
      );
    }

    // Find matching '>' outside quotes
    let gt = -1;
    let inQuote: string | null = null;
    for (let j = lt + 1; j < n; j++) {
      const ch = trimmed[j]!;
      if (inQuote) {
        if (ch === inQuote) inQuote = null;
      } else if (ch === '"' || ch === "'") {
        inQuote = ch;
      } else if (ch === ">") {
        gt = j;
        break;
      } else if (ch === "<") {
        assert.fail(`${context}: unexpected '<' inside tag near offset ${j}`);
      }
    }
    assert.ok(gt !== -1, `${context}: unclosed tag starting at offset ${lt}`);
    assert.equal(inQuote, null, `${context}: unclosed attribute quote inside tag`);

    const tagBody = trimmed.slice(lt + 1, gt);
    if (tagBody.startsWith("/")) {
      const closeName = tagBody.slice(1).trim();
      const openName = stack.pop();
      assert.equal(
        openName,
        closeName,
        `${context}: mismatched closing tag </${closeName}> (expected </${openName ?? "none"}>)`,
      );
    } else {
      const selfClosing = tagBody.endsWith("/");
      const inner = selfClosing ? tagBody.slice(0, -1).trim() : tagBody.trim();
      const nameMatch = /^([a-zA-Z_][\w:-]*)(.*)$/s.exec(inner);
      if (!nameMatch) {
        assert.fail(`${context}: invalid tag syntax <${tagBody.slice(0, 40)}>`);
      }
      const tagName = nameMatch[1]!;
      const attrStr = nameMatch[2]!.trim();

      // Validate attributes strictly
      if (attrStr.length > 0) {
        const attrRe = /([a-zA-Z_][\w:-]*)\s*=\s*"([^"]*)"/g;
        let consumed = "";
        let m: RegExpExecArray | null;
        while ((m = attrRe.exec(attrStr)) !== null) {
          const val = m[2]!;
          assert.ok(
            !val.includes("<"),
            `${context}: unescaped < in attribute ${m[1]}`,
          );
          assert.ok(
            !bareAmp.test(val),
            `${context}: unescaped & in attribute ${m[1]}="${val}"`,
          );
          consumed += m[0];
        }
        assert.equal(
          attrStr.replace(/\s+/g, ""),
          consumed.replace(/\s+/g, ""),
          `${context}: malformed attributes on <${tagName}>: ${attrStr}`,
        );
      }

      if (!selfClosing) {
        stack.push(tagName);
      }
    }

    i = gt + 1;
  }

  assert.deepEqual(stack, [], `${context}: unclosed tags remaining: ${stack.join(", ")}`);
}

describe("Vapor Town tokens & dual-mode icons", () => {
  it("exports exact dark and light theme hex tokens", () => {
    assert.equal(VAPOR_THEMES.dark.canvas, "#121212");
    assert.equal(VAPOR_THEMES.dark.grid, "#1b1b1b");
    assert.equal(VAPOR_THEMES.dark.card, "#1c1c1c");
    assert.equal(VAPOR_THEMES.dark.subcard, "#232323");
    assert.equal(VAPOR_THEMES.dark.border, "#343434");
    assert.equal(VAPOR_THEMES.dark.accent, "#e85d2a");
    assert.equal(VAPOR_THEMES.dark.accentSoft, "#2c1b15");
    assert.equal(VAPOR_THEMES.dark.ok, "#2fa36b");
    assert.equal(VAPOR_THEMES.dark.okSoft, "#162820");
    assert.equal(VAPOR_THEMES.dark.warn, "#d49b27");
    assert.equal(VAPOR_THEMES.dark.warnSoft, "#2b2314");
    assert.equal(VAPOR_THEMES.dark.err, "#d94b3d");
    assert.equal(VAPOR_THEMES.dark.text, "#f2f2f0");
    assert.equal(VAPOR_THEMES.dark.muted, "#a3a39e");

    assert.equal(VAPOR_THEMES.light.canvas, "#ededeb");
    assert.equal(VAPOR_THEMES.light.grid, "#e3e3e0");
    assert.equal(VAPOR_THEMES.light.card, "#ffffff");
    assert.equal(VAPOR_THEMES.light.subcard, "#e2e2df");
    assert.equal(VAPOR_THEMES.light.border, "#cfcfca");
    assert.equal(VAPOR_THEMES.light.accent, "#e85d2a");
    assert.equal(VAPOR_THEMES.light.accentSoft, "#fbe9e2");
    assert.equal(VAPOR_THEMES.light.ok, "#238756");
    assert.equal(VAPOR_THEMES.light.okSoft, "#e1f2e9");
    assert.equal(VAPOR_THEMES.light.warn, "#b88214");
    assert.equal(VAPOR_THEMES.light.warnSoft, "#f6ecd6");
    assert.equal(VAPOR_THEMES.light.err, "#c63c2f");
    assert.equal(VAPOR_THEMES.light.text, "#141414");
    assert.equal(VAPOR_THEMES.light.muted, "#5c5c58");
  });

  it("renders all 21 canonical icons in both vector and nerd-font modes", () => {
    assert.equal(ICON_NAMES.length, 21);
    for (const name of ICON_NAMES) {
      const def = VAPOR_ICONS[name];
      assert.ok(def.nerdGlyph.length > 0, `${name} missing nerdGlyph`);
      assert.ok(def.vectorPaths.length > 0, `${name} missing vectorPaths`);

      const vec = renderIcon(name, 10, 20, 14, "#e85d2a", "vector");
      assert.ok(vec.startsWith("<g ") && vec.includes("<path d="), `${name} vector SVG`);

      const nf = renderIcon(name, 10, 20, 14, "#e85d2a", "nerd-font");
      assert.ok(nf.startsWith("<text ") && nf.includes(def.nerdGlyph), `${name} nerd-font SVG`);
      assert.ok(nf.includes("OpenMono Nerd"), `${name} nerd-font font-family`);
    }
  });
});

describe("Canonical catalog diagrams", () => {
  const themes: readonly VaporThemeName[] = ["dark", "light"];
  const modes: readonly IconMode[] = ["vector", "nerd-font"];

  it("includes all 5 canonical Vapor ecosystem specs", () => {
    assert.deepEqual(
      [...CATALOG_IDS].sort(),
      ["claude-reset", "vapor", "vapor-browser", "vapor-mac", "vaportown-auth"],
    );
  });

  it("shows the built-in Claude reset path and distinguishes a click from quota recovery", () => {
    const spec = DIAGRAM_CATALOG["claude-reset"];
    const text = renderDiagramText(spec);
    assert.match(text, /Claude reset -> Vapor Browser/);
    assert.match(text, /Vapor Browser -> Check quota again/);
    for (const theme of themes) {
      for (const iconMode of modes) {
        const svg = renderDiagram(spec, { theme, iconMode });
        assert.match(svg, /aria-label="[^"]*Vapor Browser unless a runnable plugin[^"]*matching email/);
        const labels = [...svg.matchAll(/<text [^>]*>([^<]+)<\/text>/gu)].map((match) => match[1]);
        for (const label of [
          "Both can redeem", "Claim reset", "Check for reset", "Plugin override",
          "Vapor Browser", "Require a matching email", "Record before clicking",
          "Vapor reports submitted", "Quota can stay unchanged", "The probe can fail",
        ]) {
          assert.ok(labels.includes(label), `${theme}/${iconMode} missing ${label}`);
        }
      }
    }
  });

  for (const id of CATALOG_IDS) {
    for (const theme of themes) {
      for (const iconMode of modes) {
        it(`renders ${id} (${theme}, ${iconMode}) deterministically and validly`, () => {
          const spec = DIAGRAM_CATALOG[id];
          const svg1 = renderDiagram(spec, { theme, iconMode });
          const svg2 = renderDiagram(spec, { theme, iconMode });

          // Deterministic byte-identical output
          assert.equal(svg1, svg2);

          // Strict XML well-formedness
          assertWellFormedSvg(svg1, `${id}/${theme}/${iconMode}`);

          // Font family & exact Vapor Town theme tokens
          const tokens = VAPOR_THEMES[theme];
          assert.ok(svg1.includes("OpenMono Nerd"), "OpenMono Nerd font missing");
          assert.ok(svg1.includes(escapeXml(VAPOR_FONT_FAMILY)), "Full font stack missing");
          assert.ok(svg1.includes(tokens.canvas), "canvas token missing");
          assert.ok(!svg1.includes("<pattern"), "background grid chartjunk should be omitted");
          assert.ok(svg1.includes(tokens.card), "card token missing");
          assert.ok(svg1.includes(tokens.border), "border token missing");
          assert.ok(svg1.includes(tokens.accent), "accent token missing");
          assert.ok(svg1.includes(tokens.text), "text token missing");
          assert.ok(svg1.includes(tokens.muted), "muted token missing");

          if (iconMode === "vector") {
            // No Private Use Area glyphs in vector mode (zero tofu on GitHub)
            assert.ok(
              !/[\uE000-\uF8FF]/.test(svg1),
              `${id} vector mode must not contain PUA Nerd Font codepoints`,
            );
            assert.ok(svg1.includes('stroke-linecap="round"'), "vector paths missing");
          } else {
            // Nerd Font mode emits actual Nerd Font glyphs
            assert.ok(
              /[\uE000-\uF8FF\u26A1]/.test(svg1),
              `${id} nerd-font mode should emit Nerd Font glyphs`,
            );
          }
        });
      }
    }
  }
});

describe("Seeded property-based fuzz tests (100 random specs)", () => {
  function mulberry32(seed: number): () => number {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const tones: readonly ToneName[] = ["accent", "ok", "warn", "err", "muted"];
  const trickySnippets = [
    `<script>alert("xss")</script>`,
    `a & b < c > d "e" 'f'`,
    `⌘⇧V · Résumé & 設定 >= 98% && > 24h`,
    `{"status":"submitted"}`,
    `WKWebsiteDataStore (UUIDv5) & flock()`,
    `A very long title that tests graceful truncation without overflowing the card boundary at all`,
    `\u0000control\u0007chars\u001Fstripped`,
    `plain-text-123`,
  ];

  it("renders 100 seeded random specs cleanly in both themes & icon modes", () => {
    const rand = mulberry32(0x5641504f); // "VAPO"
    const pick = <T>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)]!;
    const pickInt = (min: number, max: number): number =>
      min + Math.floor(rand() * (max - min + 1));

    for (let i = 0; i < 100; i++) {
      const colCount = pickInt(1, 4);
      const columns: DiagramColumn[] = [];
      const cardIds: string[] = [];

      for (let c = 0; c < colCount; c++) {
        const cardCount = pickInt(1, 3);
        const cards: DiagramCard[] = [];
        for (let k = 0; k < cardCount; k++) {
          const cardId = `c${c}-k${k}`;
          cardIds.push(cardId);

          const subCount = pickInt(0, 3);
          const subcards: DiagramSubcard[] = [];
          for (let s = 0; s < subCount; s++) {
            const lineCount = pickInt(0, 3);
            const lines: string[] = [];
            for (let l = 0; l < lineCount; l++) {
              lines.push(pick(trickySnippets));
            }
            subcards.push({
              tone: pick(tones),
              ...(rand() > 0.3 ? { icon: pick(ICON_NAMES) as IconName } : {}),
              ...(rand() > 0.4 ? { badge: pick(trickySnippets) } : {}),
              title: pick(trickySnippets),
              lines,
            });
          }

          const rowCount = pickInt(0, 3);
          const rows: DiagramRow[] = [];
          for (let r = 0; r < rowCount; r++) {
            rows.push({
              tone: pick(tones),
              ...(rand() > 0.3 ? { icon: pick(ICON_NAMES) as IconName } : {}),
              label: pick(trickySnippets),
              ...(rand() > 0.4 ? { meta: pick(trickySnippets) } : {}),
            });
          }

          cards.push({
            id: cardId,
            ...(rand() > 0.3 ? { eyebrow: pick(trickySnippets) } : {}),
            title: pick(trickySnippets),
            ...(rand() > 0.3 ? { subtitle: pick(trickySnippets) } : {}),
            ...(rand() > 0.3 ? { icon: pick(ICON_NAMES) as IconName } : {}),
            accent: rand() > 0.7,
            ...(subcards.length > 0 ? { subcards } : {}),
            ...(rows.length > 0 ? { rows } : {}),
          });
        }

        columns.push({
          id: `col-${c}`,
          flex: 0.8 + rand() * 0.6,
          cards,
        });
      }

      const arrows: DiagramArrow[] = [];
      const arrowCount = pickInt(0, 4);
      for (let a = 0; a < arrowCount && cardIds.length >= 2; a++) {
        const from = pick(cardIds);
        const to = pick(cardIds);
        if (from === to) continue;
        arrows.push({
          from,
          to,
          tone: pick(tones),
          dashed: rand() > 0.6,
          bidirectional: rand() > 0.6,
          ...(rand() > 0.3 ? { label: pick(trickySnippets) } : {}),
          ...(rand() > 0.6 ? { sublabel: pick(trickySnippets) } : {}),
        });
      }

      const footerItems: DiagramFooterItem[] = [];
      if (rand() > 0.4) {
        const fCount = pickInt(1, 4);
        for (let f = 0; f < fCount; f++) {
          footerItems.push({
            tone: pick(tones),
            ...(rand() > 0.3 ? { icon: pick(ICON_NAMES) as IconName } : {}),
            label: pick(trickySnippets),
            ...(rand() > 0.4 ? { detail: pick(trickySnippets) } : {}),
          });
        }
      }

      const spec: DiagramSpec = {
        id: `fuzz-${i}-<&>`,
        eyebrow: pick(trickySnippets),
        ...(rand() > 0.3 ? { headerBadge: pick(trickySnippets) } : {}),
        ariaLabel: pick(trickySnippets),
        width: pickInt(640, 1200),
        height: pickInt(320, 600),
        columns,
        arrows,
        ...(footerItems.length > 0
          ? {
              footer: {
                ...(rand() > 0.4 ? { eyebrow: pick(trickySnippets) } : {}),
                items: footerItems,
              },
            }
          : {}),
      };

      const theme: VaporThemeName = i % 2 === 0 ? "dark" : "light";
      const iconMode: IconMode = i % 3 === 0 ? "nerd-font" : "vector";
      const svg = renderDiagram(spec, { theme, iconMode });
      assertWellFormedSvg(svg, `fuzz-${i} (${theme}/${iconMode})`);
    }
  });
});

describe("CLI smoke tests", () => {
  it("supports list, --version, --help, render, and render-all", () => {
    const listOut = execFileSync(process.execPath, [CLI_PATH, "list"], {
      encoding: "utf8",
    });
    for (const id of CATALOG_IDS) {
      assert.ok(listOut.includes(id), `list output missing ${id}`);
    }

    const versionOut = execFileSync(process.execPath, [CLI_PATH, "--version"], {
      encoding: "utf8",
    });
    assert.match(versionOut.trim(), /^\d+\.\d+\.\d+$/);

    const helpOut = execFileSync(process.execPath, [CLI_PATH, "--help"], {
      encoding: "utf8",
    });
    assert.ok(helpOut.includes("vapor-diagrams"));

    const tmpDir = mkdtempSync(join(tmpdir(), "vapor-diagrams-test-"));
    try {
      // render built-in ID with custom --name
      execFileSync(
        process.execPath,
        [CLI_PATH, "render", "vapor", "--out", tmpDir, "--name", "architecture"],
        { encoding: "utf8" },
      );
      const darkPath = join(tmpDir, "architecture-dark.svg");
      const lightPath = join(tmpDir, "architecture-light.svg");
      assert.ok(existsSync(darkPath), "architecture-dark.svg missing");
      assert.ok(existsSync(lightPath), "architecture-light.svg missing");

      const darkSvg = readFileSync(darkPath, "utf8");
      const lightSvg = readFileSync(lightPath, "utf8");
      assertWellFormedSvg(darkSvg, "cli dark");
      assertWellFormedSvg(lightSvg, "cli light");
      assert.ok(darkSvg.includes(VAPOR_THEMES.dark.canvas));
      assert.ok(lightSvg.includes(VAPOR_THEMES.light.canvas));

      // render from custom JSON file in nerd-font mode
      const customSpecPath = join(tmpDir, "custom.json");
      writeFileSync(
        customSpecPath,
        JSON.stringify(DIAGRAM_CATALOG["claude-reset"], null, 2),
        "utf8",
      );
      execFileSync(
        process.execPath,
        [
          CLI_PATH,
          "render",
          customSpecPath,
          "--out",
          tmpDir,
          "--name",
          "custom-reset",
          "--icon-mode",
          "nerd-font",
        ],
        { encoding: "utf8" },
      );
      const customDark = readFileSync(join(tmpDir, "custom-reset-dark.svg"), "utf8");
      assertWellFormedSvg(customDark, "cli custom json");
      assert.ok(customDark.includes('data-icon-mode="nerd-font"'));

      // render-all
      const allDir = join(tmpDir, "all");
      execFileSync(process.execPath, [CLI_PATH, "render-all", "--out", allDir], {
        encoding: "utf8",
      });
      for (const id of CATALOG_IDS) {
        assert.ok(existsSync(join(allDir, `${id}-dark.svg`)), `${id}-dark.svg missing`);
        assert.ok(existsSync(join(allDir, `${id}-light.svg`)), `${id}-light.svg missing`);
      }
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});

describe("SVG safety & security invariants", () => {
  it("escapes hostile XML/XSS payloads and never emits script or event-handler markup", () => {
    const base = DIAGRAM_CATALOG["vapor"];
    const hostileSpec = {
      ...base,
      id: 'xss"<script>alert(1)</script>',
      eyebrow: 'XSS <script>alert("pwn")</script> & "quotes"',
      headerBadge: "UNTRUSTED < > & ' \"",
      ariaLabel: "javascript:alert(1) <img src=x onerror=alert(1)>",
      columns: base.columns.map((col, idx) =>
        idx === 0
          ? {
              ...col,
              cards: col.cards.map((card, cIdx) =>
                cIdx === 0
                  ? {
                      ...card,
                      eyebrow: "<svg onload=alert(1)>",
                      title: "Node <script>1</script>",
                      subtitle: "sub & 'quote'",
                      subcards: card.subcards?.map((sc, sIdx) =>
                        sIdx === 0
                          ? { ...sc, lines: ["detail <iframe src=javascript:alert(1)>"] }
                          : sc,
                      ),
                    }
                  : card,
              ),
            }
          : col,
      ),
    };

    for (const theme of ["dark", "light"] as const) {
      for (const iconMode of ["vector", "nerd-font"] as const) {
        const svg = renderDiagram(hostileSpec, { theme, iconMode });
        assertWellFormedSvg(svg, `hostile/${theme}/${iconMode}`);
        assert.ok(!/<script\b/i.test(svg), "raw <script> tag must never appear in rendered SVG");
        assert.ok(!/<iframe\b/i.test(svg), "raw <iframe> tag must never appear in rendered SVG");
        const tagsOnly = [...svg.matchAll(/<[a-zA-Z][^>]*>/g)].map((m) =>
          m[0].replace(/"[^"]*"/g, '""'),
        );
        assert.ok(
          tagsOnly.every((tag) => !/\bon[a-z]+\s*=/i.test(tag)),
          "inline event handler attribute must never appear on any SVG tag",
        );
        assert.ok(svg.includes("&lt;script&gt;"), "angle brackets in text must be XML-escaped");
      }
    }
  });
});

describe("built-in diagrams fit their labels", () => {
  for (const id of CATALOG_IDS) {
    it(`${id} shows every label in full`, () => {
      for (const iconMode of ["vector", "nerd-font"] as const) {
        assert.deepEqual(clippedLabels(DIAGRAM_CATALOG[id], { iconMode }), []);
      }
    });
  }

  it("reports a label that is too long for its card", () => {
    const base = DIAGRAM_CATALOG.vapor;
    const title = "A title far too long to fit inside one narrow card";
    const [first, ...rest] = base.columns;
    const [card, ...cards] = first!.cards;
    const spec = { ...base, columns: [{ ...first!, cards: [{ ...card!, title }, ...cards] }, ...rest] };
    const found = clippedLabels(spec);
    assert.equal(found.length, 1);
    assert.equal(found[0]!.text, title);
    assert.ok(found[0]!.maxChars < found[0]!.text.length);
  });
});

describe("Work system diagrams", () => {
  it("renders the dependencies in the review plan from the guide", () => {
    const root = resolve(__dirname, "../examples/systems");
    const guide = readFileSync(join(root, "README.md"), "utf8");
    const plans = guide.split(/\r?\n/).filter(line => line.startsWith('{"tasks":'));
    assert.equal(plans.length, 1);
    const tasks: Record<string, string[]> = JSON.parse(plans[0]!).tasks;
    const diagram: DiagramSpec = JSON.parse(readFileSync(join(root, "dependency-gate.json"), "utf8"));
    const pictures = guide.match(/<picture>[\s\S]*?<\/picture>/g) ?? [];
    const pair = pictures.filter(block => block.includes(`src="${diagram.id}-light.svg"`));
    assert.equal(pair.length, 1);
    const sources = pair[0]!.match(/<source\b[^>]*>/g) ?? [];
    assert.equal(sources.length, 1);
    assert.ok(sources[0]!.includes('media="(prefers-color-scheme: dark)"'));
    assert.ok(sources[0]!.includes(`srcset="${diagram.id}-dark.svg"`));

    const labels = new Map(diagram.columns.flatMap(column => column.cards.map(card => [card.id, card.title] as const)));
    assert.deepEqual([...labels.keys()].sort(), Object.keys(tasks).sort());
    const expected = Object.entries(tasks).flatMap(([to, prerequisites]) =>
      prerequisites.map(from => `${labels.get(from)} -> ${labels.get(to)}`));
    const connections = renderDiagramText(diagram).split("\nConnections\n")[1]?.split("\n\n")[0];
    assert.deepEqual(connections?.split("\n").sort(), expected.sort());
  });

  for (const id of ["release-guide", "dependency-gate", "compare-items", "system-model-work"]) {
    it(`renders ${id} in either theme and as terminal text`, () => {
      const source = resolve(__dirname, `../examples/systems/${id}.json`);
      const spec: DiagramSpec = JSON.parse(readFileSync(source, "utf8"));
      const text = execFileSync(process.execPath, [CLI_PATH, "text", source], { encoding: "utf8" });
      assert.equal(text, renderDiagramText(spec) + "\n");
      assert.ok(text.includes(spec.ariaLabel));
      const cards = new Map(spec.columns.flatMap(col => col.cards.map(card => [card.id, card.title] as const)));
      for (const title of cards.values()) assert.ok(text.includes(title));
      for (const arrow of spec.arrows ?? []) {
        assert.ok(cards.has(arrow.from) && cards.has(arrow.to));
        assert.ok(text.includes(`${cards.get(arrow.from)} -> ${cards.get(arrow.to)}`));
      }
      for (const iconMode of ["vector", "nerd-font"] as const) {
        assert.deepEqual(clippedLabels(spec, { iconMode }), []);
        for (const theme of ["light", "dark"] as const) {
          const svg = renderDiagram(spec, { theme, iconMode });
          assertWellFormedSvg(svg, id);
          if (iconMode === "vector") {
            const path = resolve(__dirname, `../examples/systems/${id}-${theme}.svg`);
            assert.equal(readFileSync(path, "utf8"), svg + "\n");
          }
        }
      }
    });
  }

  it("replays equal family turns, reserves uncertain spend, and preserves pending jobs", () => {
    const script = resolve(__dirname, "../examples/systems/system-model-work.mjs");
    const input = resolve(__dirname, "../examples/systems/system-model-work.fixture.json");
    const data = JSON.parse(readFileSync(input, "utf8"));
    const run = (source = input) => execFileSync(process.execPath, [script, source], { encoding: "utf8" });
    const result = run();
    assert.equal(result, run());
    const output = JSON.parse(result);
    assert.deepEqual(output.receipts.map((row: { family: string }) => row.family), ["sonnet", "terra", "hydrogen"]);
    assert.deepEqual(output.receipts.map((row: { microfuel: number }) => row.microfuel), [3, 2, 4]);
    assert.equal(output.remaining, 3);
    assert.deepEqual(output.pending.map((row: { reason: string }) => row.reason), ["unknown_cap", "no_family"]);

    const dir = mkdtempSync(join(tmpdir(), "system-work-"));
    try {
      const copy = join(dir, "journal.json");
      writeFileSync(copy, JSON.stringify({ ...data, events: data.events.slice(0, 6) }));
      const partial = JSON.parse(run(copy));
      assert.equal(partial.remaining, 4);
      assert.equal(partial.receipts[1].usageReason, "unsettled");
      assert.equal(partial.pending[0].reason, "budget");
      const wrongFamily = { ...data.events[2], family: "hydrogen" };
      writeFileSync(copy, JSON.stringify({ ...data, events: [data.events[0], wrongFamily] }));
      assert.throws(() => run(copy));
    } finally {
      rmSync(dir, { force: true, recursive: true });
    }
  });

  it("identifies each step when cards share a title", () => {
    const spec: DiagramSpec = {
      id: "reviews", eyebrow: "Review twice", ariaLabel: "Two sequential reviews before release.",
      columns: [
        { id: "first", cards: [{ id: "code", title: "Review" }] },
        { id: "second", cards: [{ id: "docs", title: "Review" }] },
        { id: "finish", cards: [{ id: "ship", title: "Release" }] },
      ],
      arrows: [{ from: "first", to: "docs" }, { from: "docs", to: "ship" }],
    };
    const dir = mkdtempSync(join(tmpdir(), "vapor-text-"));
    try {
      const source = join(dir, "reviews.json");
      writeFileSync(source, JSON.stringify(spec));
      const text = execFileSync(process.execPath, [CLI_PATH, "text", source], { encoding: "utf8" });
      assert.equal(text, renderDiagramText(spec) + "\n");
      const lines = text.split("\n");
      for (const part of ["Review [code]", "Review [docs]", "Release", "Review [code] -> Review [docs]", "Review [docs] -> Release"]) {
        assert.ok(lines.includes(part), part);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("keeps text, bidirectional connections and footer accessible without terminal controls", () => {
    const spec: DiagramSpec = {
      id: "text", eyebrow: "Summary", ariaLabel: "One round", headerBadge: "Demo",
      columns: [
        { id: "left", cards: [{ id: "a", title: "A", subcards: [{ title: "Child", lines: ["Detail"] }] }] },
        { id: "right", cards: [{ id: "b", title: "B", rows: [{ label: "Rows", meta: "2" }] }] },
      ],
      arrows: [{ from: "left", to: "b", label: "Ack", sublabel: "per round", bidirectional: true }],
      footer: { eyebrow: "Input", items: [{ label: "Batch\u001b\u009b\n\u202e", detail: "Items" }] },
    };
    const output = renderDiagramText(spec);
    for (const field of ["Summary · Demo", "A <-> B · Ack · per round", "Rows · 2", "Child\n    Detail", "Input", "Items"]) {
      assert.ok(output.includes(field), field);
    }
    assert.doesNotMatch(output, /[\x1b\x9b\u202e]/);
    assert.ok(!output.includes("Batch\n"));
  });
});

describe("Whiteboard sketches", () => {
  const spec = {
    layout: "sketch", id: "jobs", width: 920, height: 460,
    ariaLabel: "Several jobs share a worker. Jobs can retry.",
    items: [
      { kind: "frame", x: 40, y: 40, width: 340, height: 312 },
      { kind: "box", x: 120, y: 100, width: 226, height: 102, text: "Jobs", color: "blue", copies: 3 },
      { kind: "label", x: 210, y: 293, text: "Queue" },
      { kind: "pill", x: 570, y: 84, width: 310, height: 134, text: "One\nworker" },
      { kind: "arrow", points: [[405, 151], [541, 151]] },
      { kind: "arrow", points: [[725, 240], [725, 390], [460, 345], [405, 260]] },
      { kind: "label", x: 659, y: 395, text: "Retry", size: 27 },
    ],
  } as const;

  it("inherits theme and cue values without accepting arbitrary CSS", async () => {
    const { renderAdaptiveSketch } = await import("../src/index.ts");
    const drawing = { ...spec, items: spec.items.map(item => ({ ...item, cue: "retry" })) };
    const svg = renderAdaptiveSketch(drawing);
    assertWellFormedSvg(svg, "adaptive");
    assert.equal(svg, renderAdaptiveSketch(drawing));
    assert.match(svg, /id="drawing"/);
    assert.match(svg, /prefers-color-scheme: dark/);
    assert.match(svg, /var\(--font-mono/);
    assert.equal(svg.match(/var\(--cue-retry, 1\)/g)?.length, 1);
    assert.throws(() => renderAdaptiveSketch({ ...spec, items: [{ ...spec.items[1], cue: 'a)">bad' }] }), /cue/);
    assert.throws(() => renderAdaptiveSketch({ ...spec, items: [{ ...spec.items[1], text: "word ".repeat(50) }] }), /Shorten/);
  });

  it("keeps the stack, label lines, and return arrow in both themes", () => {
    for (const theme of ["light", "dark"] as const) {
      const svg = renderDiagram(spec, { theme });
      assert.equal(renderDiagram(spec, { theme }), svg);
      assertWellFormedSvg(svg, theme);
      assert.match(svg, /viewBox="0 0 920 460"/);
      assert.match(svg, /stroke-dasharray/);
      assert.match(svg, /C725 390 460 345 405 260/);
      assert.match(svg, />One<\/text>/);
      assert.match(svg, />worker<\/text>/);
      assert.equal(svg.match(/data-layer=/g)?.length, 4);
      assert.deepEqual(clippedLabels(spec), []);
    }
    assert.equal(renderDiagramText(spec), [spec.ariaLabel, "Jobs", "Queue", "One worker", "Retry"].join("\n"));
  });

  it("renders both CLI files and leaves good output in place after bad input", () => {
    const dir = mkdtempSync(join(tmpdir(), "sketch-"));
    const input = join(dir, "sketch.json");
    const args = [CLI_PATH, "render", input, "--out", dir];
    try {
      writeFileSync(input, JSON.stringify(spec));
      execFileSync(process.execPath, args);
      const text = execFileSync(process.execPath, [CLI_PATH, "text", input], { encoding: "utf8" });
      assert.equal(text, renderDiagramText(spec) + "\n");
      writeFileSync(input, JSON.stringify({ ...spec, items: [{ kind: "arrow", points: [[1, 2]] }] }));
      assert.throws(() => execFileSync(process.execPath, args, { stdio: "pipe" }), /arrow points/);
      for (const theme of ["light", "dark"] as const) {
        const file = join(dir, `jobs-${theme}.svg`);
        assert.equal(readFileSync(file, "utf8"), renderDiagram(spec, { theme }) + "\n");
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("rejects untrusted geometry, unsupported styles, and labels outside the drawing", () => {
    const box = spec.items[1];
    for (const item of [
      null, { kind: "script" }, { ...box, x: NaN }, { ...box, y: -1 },
      { ...box, width: '1" onload="bad()' }, { ...box, text: 1 },
      { ...box, color: "toString" }, { ...box, copies: 0.5 }, { ...box, copies: 1e50 },
      { ...box, size: 200 }, { ...box, font: "url(bad)" }, { ...box, text: "a\nb\nc\nd" },
      { ...spec.items[2], align: 'middle" onload="bad()' }, { ...spec.items[2], x: 0 },
      { kind: "arrow", points: [[5, 8], [5, 8]] }, { kind: "arrow", points: [[8, 7], [5, Infinity]] },
      { kind: "arrow", points: [[8, 7], [5, 3], ["x", 1]] }, { kind: "arrow", points: [[10, 10], [930, 2]] },
    ]) {
      const bad = { ...spec, items: [item] } as unknown as typeof spec;
      assert.throws(() => renderDiagram(bad), /Invalid sketch/);
      assert.throws(() => renderDiagramText(bad), /Invalid sketch/);
    }
    assert.throws(() => renderDiagram({ ...spec, width: Infinity }), /dimensions/);
  });

  it("escapes attributes, preserves code indentation, and reports shortened labels", () => {
    const label = '  <&"😃\ud800';
    const source = {
      ...spec, id: 'a"><script>', ariaLabel: 'A\u0001\u001b<iframe>',
      items: [
        { ...spec.items[2], text: label, font: "mono" },
        { ...spec.items[1], text: "Queue another job" },
        { kind: "arrow", head: "none", dashed: false, points: [[411, 173], [460, 85], [533, 175]] },
      ],
    } as const;
    const svg = renderDiagram(source);
    assertWellFormedSvg(svg, "sketch");
    assert.doesNotMatch(svg, /<(?:iframe|script|pattern)\b|[\u0001\u001b]/);
    assert.match(svg, /xml:space="preserve"/);
    assert.ok(svg.includes(escapeXml(label)));
    assert.ok(svg.isWellFormed());
    assert.match(svg, /M411 173Q460 85 533 175/);
    assert.doesNotMatch(svg, /stroke-dasharray|rotate\(/);
    assert.deepEqual(clippedLabels(source), [{ text: "Queue another job", maxChars: 9 }]);
    assert.doesNotMatch(renderDiagramText(source), /[\u0001\u001b]/);
  });
});

describe("Sketch label boundaries", () => {
  it("requires space for a character and keeps Unicode intact when abbreviating", () => {
    const spec = {
      layout: "sketch", id: "narrow", ariaLabel: "A label near an edge", width: 320, height: 120,
      items: [{ kind: "label", x: 10, y: 50, size: 90, text: "W" }],
    } as const;
    assert.throws(() => renderDiagram(spec), /label bounds/);
    assert.throws(() => renderDiagramText(spec), /label bounds/);
    for (const [x, text] of [[18, "🙂ABC"], [35, "A🙂BC"], [48, "AB🙂CD"]] as const) {
      const narrow = { ...spec, items: [{ ...spec.items[0], x, size: 34, text }] };
      const svg = renderDiagram(narrow);
      assert.ok(svg.isWellFormed());
      assert.doesNotMatch(svg, /\uFFFD/);
      assert.equal(clippedLabels(narrow)[0]?.text, text);
    }
  });
});

describe("Standalone sketches", () => {
  const line = { kind: "label", x: 290, y: 130, size: 32, text: "Cost < 5 & ≥ 2" } as const;
  const drawing = {
    layout: "sketch", id: "check", width: 580, height: 320, ariaLabel: "Try < then ≥",
    items: [
      { kind: "frame", x: 16, y: 16, width: 548, height: 288 },
      { kind: "box", x: 123, y: 54, width: 350, height: 118, text: line.text, copies: 2 },
      { ...line, font: "mono", y: 240, text: 'x  >  "7"' },
    ],
  } as const;

  it("allows an overhang at an inset anchor but rejects ink outside the drawing", () => {
    const sample = (x: number) => renderStandaloneSketch({
      ...drawing, items: [{ ...line, x, text: "jobs", align: "start" }],
    });
    assert.match(sample(36), /aria-label="jobs"/);
    assert.throws(() => sample(0), /bounds/);
    const right = (x: number) => renderStandaloneSketch({
      ...drawing, items: [{ ...line, x, text: "R", align: "end" }],
    });
    assert.match(right(520), /aria-label="R"/);
    assert.throws(() => right(580), /bounds/);
  });

  it("fits multiline ink inside the curved ends and the edge stroke", () => {
    const sample = (kind: "box" | "pill", text: string) => renderStandaloneSketch({
      ...drawing, items: [{ kind, text, x: 20, y: 20, width: 150, height: 150, font: "mono", size: 40 }],
    });
    const wide = "HELLO\nTEST\nHELLO";
    assert.throws(() => sample("pill", wide), /bounds/);
    assert.match(sample("box", wide), /HELLO/);
    assert.match(sample("pill", "X\nHELLO\nX"), /HELLO/);
  });

  it("compares the same paths it reads and replaces when a symlink precedes ..", () => {
    const dir = mkdtempSync(join(tmpdir(), "alias-"));
    try {
      const nested = join(dir, "nested");
      mkdirSync(join(nested, "child"), { recursive: true });
      symlinkSync(join(nested, "child"), join(dir, "link"), "junction");
      const input = join(dir, "input.json");
      writeFileSync(input, JSON.stringify(drawing));
      writeFileSync(join(nested, "input.json"), "{}");
      const alt = join(dir, "link") + "/../input.json";
      const run = (src: string, dst: string) =>
        execFileSync(process.execPath, [CLI_PATH, "export", src, "--out", dst], { stdio: "pipe" });
      assert.throws(() => run(alt, input));
      assert.throws(() => run(input, alt));
      assert.equal(readFileSync(input, "utf8"), JSON.stringify(drawing));
      assert.equal(readFileSync(join(nested, "input.json"), "utf8"), "{}");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("exports one light SVG with portable lettering and accessible text", () => {
    const dir = mkdtempSync(join(tmpdir(), "portable-"));
    try {
      const input = join(dir, "source.json");
      const output = join(dir, "result.svg");
      const args = [CLI_PATH, "export", input, "--out", output];
      writeFileSync(input, JSON.stringify(drawing));
      execFileSync(process.execPath, args);
      const svg = readFileSync(output, "utf8");
      assertWellFormedSvg(svg, "standalone");
      assert.equal(svg, renderStandaloneSketch(drawing) + "\n");
      assert.throws(() => execFileSync(process.execPath, [...args.slice(0, -1), input], { stdio: "pipe" }));
      assert.equal(readFileSync(input, "utf8"), JSON.stringify(drawing));
      assert.match(svg, /aria-label="Try &lt; then ≥"/);
      assert.match(svg, /aria-label="Cost &lt; 5 &amp; ≥ 2"/);
      assert.match(svg, /aria-label="x  &gt;  &quot;7&quot;"/);
      assert.match(svg, /data-theme="light"/);
      assert.match(svg, /data-layer="1"/);
      assert.doesNotMatch(svg, /<text|<script|<style|font-family|href=|url\(/);
      execFileSync(process.execPath, args);
      assert.equal(readFileSync(output, "utf8"), svg);
      for (const bad of [
        { ...drawing, items: [{ ...line, text: "bad 🧩" }] },
        { ...drawing, items: [{ ...line, x: 28, text: "WWW" }] },
        { ...drawing, items: [{ ...line, font: "mono", text: "x".repeat(100) }] },
        { ...drawing, items: [{ ...line, text: "bad\u0001" }] },
        DIAGRAM_CATALOG.vapor,
      ]) {
        writeFileSync(input, JSON.stringify(bad));
        assert.throws(() => execFileSync(process.execPath, args, { stdio: "pipe" }));
        assert.equal(readFileSync(output, "utf8"), svg);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
