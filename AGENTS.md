# Vapor Diagrams (`vapor-diagrams`): agent and engineering guidelines

`vapor-diagrams` (`vaportown/vapor-diagrams`) is the zero-dependency TypeScript library and CLI that renders deterministic light and dark Swiss-grid SVG architecture diagrams across the Vapor repositories and `vapor.town`.

## Verification & architecture

- **Zero runtime dependencies (`src/`)**: `tokens.ts`, `icons.ts`, `catalog.ts`, `render.ts`, and `cli.ts` use standard ECMAScript APIs so the renderer runs identically in Node.js 24+, browsers, and Cloudflare Workers.
- **Deterministic, XML-safe SVG output**: Identical inputs must produce byte-identical SVG strings. Every text node and attribute passes `escapeXml` with control characters stripped, and rendered output must never emit `<script>`, `<iframe>`, `<pattern>` grid clutter, or inline `on*=` event attributes.
- **Dual icon modes**:
  - `vector`: 16×16 stroke paths with zero Private Use Area (`U+E000`..`U+F8FF`) codepoints, safe for GitHub READMEs under strict CSP.
  - `nerd-font`: `OpenMono Nerd` glyphs for inline rendering on `vapor.town` where self-hosted WOFF2 fonts are loaded.
- **Zero clipped labels**: `clippedLabels(spec)` checks every card title, subtitle, eyebrow, badge, row, and footer item against measured column widths. Every built-in `DIAGRAM_CATALOG` entry must return `[]` in both `vector` and `nerd-font` modes.
- **Public repository hygiene**: Keep all specs, examples, and tests free of personal `/Users/` paths, private hostnames, and secrets. Every GitHub Actions workflow in `.github/workflows/` must declare top-level `permissions:` and pin external actions to 40-character commit SHAs.

Run the check suite before committing:

```bash
npm test
node scripts/check-budgets.mjs
npm run render-all
```

When TypeScript `tsc` is installed in the environment, also run `npx tsc --noEmit`. When changing a built-in diagram in `src/catalog.ts` or theme tokens in `src/tokens.ts`, re-render `docs/*.svg` via `npm run render-all` and verify expected SVG diffs alongside `scripts/check-budgets.mjs` (`render_all_ms` and `max_svg_kb` in `budgets.json`).

## Review diagram claims

Run `cumulus check --require-reviews --repo vapor=../vapor` with a sibling checkout of the signed Vapor release pinned in CI. When updating the pin, run `cumulus affected --repo vapor=../vapor --in vapor --since <previous-tag>` against the new checkout with both tags. Follow the review in `cumulus.json` before changing the limit card or its sources.

After comparing the released behavior and both SVGs, run `cumulus record cli.rotation supported --repo vapor=../vapor --evidence "<release, code paths, and rendered labels>" > review.next.json` only if the claim holds. Inspect the result before replacing `cumulus.reviews.json`. Record a new review when an input changes or the review expires.

## Writing and documentation standards (`WRITING.md` & `STYLE.md`)

All coding and writing agents must read and obey synced [`WRITING.md`](WRITING.md) and [`STYLE.md`](STYLE.md) (canonical source in `vaportown/.github`) before touching any copy, `README.md`, diagram labels in `src/catalog.ts`, or CLI help and error text:

- **Builder-to-builder register:** Lead with what the library or diagram shows in concrete developer English, state the mechanism in one sentence, and show a runnable CLI or TypeScript example immediately.
- **Punctuation and casing:** Zero em dashes (`U+2014`) in authored prose, Oxford comma everywhere (`Claude Code, Codex, and Antigravity`), sentence case for headings, diagram card titles where prose-styled, and table headers, and zero exclamation marks or all-caps emphasis.
- **Banned lexicon:** Never use AI-slop vocabulary (*delve, seamless, robust, powerful, unlock, empower, elevate, landscape, harness* as a verb, *battle-tested, first-class*), filler intensifiers (*simply, just, easily, effortlessly, cleanly, genuinely, really*), self-grading adjectives (*calm, honest, plain, clear, real, checked, lightweight, thoughtful*), or PR-diff markers (*now, no longer, still, existing, formerly, v0.2*) outside changelogs.
- **Backstage vs. frontstage:** Keep internal test helpers and XML parser details inside `## Verification & architecture` or `## Development`, never in the README opening.
- **Canonical names and URLs:** Write `Vapor` and `Vapor Diagrams` in prose (`vaportown` is the GitHub org; `vapor.town` is the domain). Point every repository URL to `vaportown/*` (never `hraness/*`).
