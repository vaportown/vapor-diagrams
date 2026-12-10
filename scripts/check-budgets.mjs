#!/usr/bin/env node
// Copyright (c) 2026 XTE Industries LLC
// SPDX-License-Identifier: MIT

/**
 * Code-enforced render performance & SVG size budget gate for vaportown/vapor-diagrams.
 */
import { appendFileSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { DIAGRAM_CATALOG, renderDiagram } from '../src/index.ts';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const cfg = JSON.parse(readFileSync(resolve(ROOT, 'budgets.json'), 'utf8'));
const budgets = cfg.budgets;
const ratchetRatio = cfg.ratchetHeadroomRatio ?? 0.2;

const specs = Object.values(DIAGRAM_CATALOG);
// Warmup
for (const spec of specs) renderDiagram(spec, { theme: 'dark' });

const t0 = performance.now();
let maxBytes = 0;
for (const spec of specs) {
  for (const theme of ['dark', 'light']) {
    const svg = renderDiagram(spec, { theme });
    const bytes = Buffer.byteLength(svg, 'utf8');
    if (bytes > maxBytes) maxBytes = bytes;
  }
}
const renderAllMs = Number((performance.now() - t0).toFixed(2));
const maxSvgKb = Number((maxBytes / 1024).toFixed(2));

const measured = { render_all_ms: renderAllMs, max_svg_kb: maxSvgKb };
const rows = [];
const failures = [];
const ratchets = [];

for (const [key, spec] of Object.entries(budgets)) {
  const actual = measured[key];
  const ok = actual <= spec.max;
  const headroom = (spec.max - actual) / spec.max;
  const status = !ok ? 'FAIL' : headroom >= ratchetRatio ? 'RATCHET' : 'OK';
  if (!ok) failures.push(`${key}: ${actual} ${spec.unit} > ${spec.max} ${spec.unit}`);
  else if (headroom >= ratchetRatio) {
    ratchets.push(`${key}: ${actual} ${spec.unit} (${Math.round(headroom * 100)}% below ${spec.max} ${spec.unit})`);
  }
  rows.push(`| \`${key}\` | **${actual} ${spec.unit}** | ${spec.max} ${spec.unit} | ${spec.goal} ${spec.unit} | ${status} |`);
}

const md = [
  '### Performance & SVG Size Budgets (`vapor-diagrams`)',
  '',
  '| Metric | Actual | Max Budget | Burn-Down Goal | Status |',
  '| :--- | ---: | ---: | ---: | :---: |',
  ...rows,
  '',
  ...(ratchets.length ? ['**Ratchet opportunities (>20% headroom):**', ...ratchets.map((r) => `- ${r}`), ''] : []),
].join('\n');

console.log(md);
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${md}\n`, 'utf8');
}
if (failures.length > 0) {
  console.error('BUDGET CHECK FAILED:', failures.join('; '));
  process.exit(1);
}
