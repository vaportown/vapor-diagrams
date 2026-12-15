#!/usr/bin/env node
// Copyright (c) 2026 XTE Industries LLC
// SPDX-License-Identifier: MIT

import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmdirSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import process from "node:process";

import { CATALOG_IDS, DIAGRAM_CATALOG } from "./catalog.ts";
import type { CatalogDiagramId } from "./catalog.ts";
import type { IconMode } from "./icons.ts";
import { renderDiagram } from "./render.ts";
import { renderDiagramText } from "./text.ts";
import type { DiagramInput } from "./types.ts";
import { renderStandaloneSketch } from "./standalone.ts";
import { renderAdaptiveSketch, isSketch, validateSketch, type SketchSpec } from "./sketch.ts";

const VERSION = "0.1.0";

const HELP_TEXT = `vapor-diagrams v${VERSION}
Zero-dependency SVG sketch and architecture diagram renderer for the Vapor ecosystem.

Usage:
  vapor-diagrams list
  vapor-diagrams text <id|spec.json>
  vapor-diagrams export <sketch.json> --out <file.svg> [--adaptive]
  vapor-diagrams render <id|spec.json> --out <dir> [--name <stem>] [--icon-mode vector|nerd-font]
  vapor-diagrams render-all --out <dir> [--icon-mode vector|nerd-font]
  vapor-diagrams --help | --version

Commands:
  list         List built-in canonical Vapor diagram IDs
  text         Print the diagram as a single-column outline with its connections
  export       Write one light sketch with outlined lettering for slides or a README
  render       Render a built-in diagram ID or JSON spec file to <stem>-dark.svg & <stem>-light.svg
  render-all   Render all built-in catalog diagrams to <dir>/<id>-dark.svg & <dir>/<id>-light.svg

Options:
  --adaptive                   Inherit the page palette, font, and video cues
  --out <file.svg>             Output file for export
  --out <dir>                  Output directory (required for render / render-all)
  --name <stem>                Output filename stem (default: diagram id)
  --icon-mode <vector|nerd-font>  Icon rendering mode (default: vector)
  -h, --help                   Show this help message
  -v, --version                Show version
`;

function isCatalogId(id: string): id is CatalogDiagramId {
  return Object.prototype.hasOwnProperty.call(DIAGRAM_CATALOG, id);
}

function parseIconMode(raw: string): IconMode {
  if (raw === "vector" || raw === "nerd-font") return raw;
  throw new Error(`Invalid --icon-mode "${raw}". Expected "vector" or "nerd-font".`);
}

function loadSpec(target: string): DiagramInput {
  if (isCatalogId(target)) {
    return DIAGRAM_CATALOG[target];
  }
  const fullPath = resolve(target);
  let raw: string;
  try {
    raw = readFileSync(fullPath, "utf8");
  } catch {
    throw new Error(
      `Unknown diagram ID or unreadable JSON spec "${target}". Available IDs: ${CATALOG_IDS.join(", ")}`,
    );
  }
  const parsed: unknown = JSON.parse(raw);
  if (parsed && typeof parsed === "object" && "layout" in parsed && parsed.layout === "sketch") {
    const sketch = parsed as SketchSpec;
    validateSketch(sketch);
    return sketch;
  }
  if (
    typeof parsed !== "object" ||
    parsed === null ||
    typeof (parsed as Record<string, unknown>).id !== "string" ||
    typeof (parsed as Record<string, unknown>).eyebrow !== "string" ||
    typeof (parsed as Record<string, unknown>).ariaLabel !== "string" ||
    !Array.isArray((parsed as Record<string, unknown>).columns)
  ) {
    throw new Error(`Invalid DiagramSpec JSON in "${target}".`);
  }
  return parsed as DiagramInput;
}

function writeDiagramPair(
  spec: DiagramInput,
  outDir: string,
  stem: string,
  iconMode: IconMode,
): { readonly darkPath: string; readonly lightPath: string } {
  mkdirSync(outDir, { recursive: true });
  const darkPath = resolve(outDir, `${stem}-dark.svg`);
  const lightPath = resolve(outDir, `${stem}-light.svg`);
  writeFileSync(
    darkPath,
    `${renderDiagram(spec, { theme: "dark", iconMode })}\n`,
    "utf8",
  );
  writeFileSync(
    lightPath,
    `${renderDiagram(spec, { theme: "light", iconMode })}\n`,
    "utf8",
  );
  return { darkPath, lightPath };
}

function parseFlags(args: readonly string[]): {
  readonly positionals: readonly string[];
  readonly out?: string;
  readonly name?: string;
  readonly iconMode: IconMode;
} {
  const positionals: string[] = [];
  let out: string | undefined;
  let name: string | undefined;
  let iconMode: IconMode = "vector";

  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    if (arg === "--out") {
      const val = args[++i];
      if (!val) throw new Error("Missing value for --out");
      out = val;
    } else if (arg.startsWith("--out=")) {
      out = arg.slice("--out=".length);
    } else if (arg === "--name") {
      const val = args[++i];
      if (!val) throw new Error("Missing value for --name");
      name = val;
    } else if (arg.startsWith("--name=")) {
      name = arg.slice("--name=".length);
    } else if (arg === "--icon-mode") {
      const val = args[++i];
      if (!val) throw new Error("Missing value for --icon-mode");
      iconMode = parseIconMode(val);
    } else if (arg.startsWith("--icon-mode=")) {
      iconMode = parseIconMode(arg.slice("--icon-mode=".length));
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown option: ${arg}`);
    } else {
      positionals.push(arg);
    }
  }

  return {
    positionals,
    ...(out !== undefined ? { out } : {}),
    ...(name !== undefined ? { name } : {}),
    iconMode,
  };
}

function main(argv: readonly string[]): number {
  const args = argv.slice(2);
  if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
    process.stdout.write(HELP_TEXT);
    return 0;
  }
  if (args.includes("--version") || args.includes("-v")) {
    process.stdout.write(`${VERSION}\n`);
    return 0;
  }

  const command = args[0];
  const rest = args.slice(1);

  if (command === "list") {
    for (const id of CATALOG_IDS) {
      const spec = DIAGRAM_CATALOG[id];
      process.stdout.write(`${id}\t${spec.eyebrow}\n`);
    }
    return 0;
  }

  if (command === "text") {
    const [target] = rest;
    if (!target || rest.length !== 1) throw new Error("text requires one <id|spec.json>.");
    process.stdout.write(renderDiagramText(loadSpec(target)) + "\n");
    return 0;
  }

  if (command === "export") {
    const [target, flag, file, mode] = rest;
    if (!target || flag !== "--out" || !file || rest.length > 4 || (mode !== undefined && mode !== "--adaptive")) {
      throw new Error("export requires <sketch.json> --out <file.svg> [--adaptive].");
    }
    const spec = loadSpec(target);
    if (!isSketch(spec)) throw new Error("export requires a sketch. Use render for other diagrams.");
    const svg = mode === "--adaptive" ? renderAdaptiveSketch(spec) : renderStandaloneSketch(spec);
    // loadSpec resolves the input before reading it. Normalize both names once,
    // including .. after a symlink, before comparing and writing the files.
    const output = resolve(file);
    const source = statSync(resolve(target));
    const destination = statSync(output, { throwIfNoEntry: false });
    if (destination?.dev === source.dev && destination.ino === source.ino) {
      throw new Error("Choose a different file for the SVG to preserve the sketch JSON.");
    }
    const parent = dirname(output);
    mkdirSync(parent, { recursive: true });
    const staging = mkdtempSync(resolve(parent, ".sketch-"));
    const temp = resolve(staging, "drawing.svg");
    try {
      writeFileSync(temp, svg + "\n", "utf8");
      renameSync(temp, output);
    } finally {
      if (statSync(temp, { throwIfNoEntry: false })) unlinkSync(temp);
      rmdirSync(staging);
    }
    process.stdout.write(`wrote ${output}\n`);
    return 0;
  }

  if (command === "render") {
    const parsed = parseFlags(rest);
    const target = parsed.positionals[0];
    if (!target) {
      throw new Error("render requires <id|spec.json>.");
    }
    if (!parsed.out) {
      throw new Error("render requires --out <dir>.");
    }
    const spec = loadSpec(target);
    const stem = parsed.name ?? spec.id;
    const { darkPath, lightPath } = writeDiagramPair(
      spec,
      resolve(parsed.out),
      stem,
      parsed.iconMode,
    );
    process.stdout.write(`wrote ${darkPath}\nwrote ${lightPath}\n`);
    return 0;
  }

  if (command === "render-all") {
    const parsed = parseFlags(rest);
    if (!parsed.out) {
      throw new Error("render-all requires --out <dir>.");
    }
    const outDir = resolve(parsed.out);
    for (const id of CATALOG_IDS) {
      const spec = DIAGRAM_CATALOG[id];
      const { darkPath, lightPath } = writeDiagramPair(
        spec,
        outDir,
        id,
        parsed.iconMode,
      );
      process.stdout.write(`wrote ${darkPath}\nwrote ${lightPath}\n`);
    }
    return 0;
  }

  throw new Error(`Unknown command "${command}". Run with --help for usage.`);
}

try {
  process.exitCode = main(process.argv);
} catch (err) {
  const message = err instanceof Error ? err.message : String(err);
  process.stderr.write(`vapor-diagrams: ${message}\n`);
  process.exitCode = 1;
}
