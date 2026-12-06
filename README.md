<p align="center">
  <a href="https://vapor.town">
    <img alt="Vapor" src="https://vapor.town/studio-icons/vapor.svg" width="80" height="80" />
  </a>
</p>

<h1 align="center">Vapor Diagrams</h1>

<p align="center">
  Zero-dependency TypeScript library and CLI that renders light and dark SVG architecture diagrams for the Vapor repositories and vapor.town.
  <br />
  Runs in Node.js 24+, browsers, and Cloudflare Workers under the MIT License.
  <br /><br />
  <a href="#quickstart">Quickstart</a>
  ·
  <a href="#how-it-works">How it works</a>
  ·
  <a href="#library-usage">Library</a>
  ·
  <a href="#built-in-catalog">Catalog</a>
  ·
  <a href="#limits">Limits</a>
  ·
  <a href="#vapor-suite">Suite</a>
  ·
  <a href="https://vapor.town">vapor.town</a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/vapor-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./docs/vapor-light.svg" />
  <img alt="Vapor architecture diagram" src="./docs/vapor-dark.svg" width="100%" />
</picture>

## Quickstart

Requires Node.js 24 or later (native TypeScript execution):

1. Clone the repository and enter the directory.
2. List the built-in catalog diagram IDs.
3. Render dark and light vector SVGs for `vapor`.

```bash
git clone https://github.com/vaportown/vapor-diagrams.git && cd vapor-diagrams
node src/cli.ts list
node src/cli.ts render vapor --out docs --name architecture --icon-mode vector
```

Output from `node src/cli.ts list`:

```text
vapor	VAPOR ARCHITECTURE  ·  vapor.town
vapor-browser	VAPOR-BROWSER ARCHITECTURE  ·  vapor.town
vapor-mac	VAPOR-MAC & REX DISPATCH  ·  vapor.town
claude-reset	VAPOR-PLUGIN-CLAUDE-RESET  ·  vapor.town
vaportown-auth	VAPOR.TOWN AUTH & VERIFICATION  ·  vapor.town
```

Additional CLI commands:

```bash
# Render a custom JSON spec with OpenMono Nerd glyphs
node src/cli.ts render ./my-diagram.json --out docs --icon-mode nerd-font

# Render all five built-in catalog diagrams (dark and light)
node src/cli.ts render-all --out docs
```

## How it works

Each Vapor repository and [vapor.town](https://vapor.town) guide renders its architecture diagrams from typed JSON specifications defined in this package:

- **Zero runtime dependencies.** Pure TypeScript module that executes identically in browsers, Cloudflare Workers, server renderers, and Node.js 24+.
- **Deterministic XML output.** Identical specs emit byte-identical, XML-escaped SVGs that diff predictably in Git.
- **Two icon modes.** `vector` draws 16×16 stroke paths for standalone README files under GitHub's image CSP; `nerd-font` emits `OpenMono Nerd` glyphs for pages that load the font.
- **Matched dark and light palettes.** Shares foundation hex tokens (`#121212` dark canvas, `#ededeb` light paper, and `#e85d2a` accent) with `vapor.town`.
- **Verified label geometry.** `clippedLabels(spec)` reports any label that exceeds its card width, and the test suite fails if any built-in catalog diagram clips text.

## Library usage

```ts
import { DIAGRAM_CATALOG, clippedLabels, renderDiagram } from "vapor-diagrams";

// Standalone vector SVG for GitHub READMEs
const darkSvg = renderDiagram(DIAGRAM_CATALOG["vapor-browser"], {
  theme: "dark",
  iconMode: "vector",
});

// Inline SVG with OpenMono Nerd glyphs for vapor.town
const inlineSvg = renderDiagram(DIAGRAM_CATALOG.vapor, {
  theme: "light",
  iconMode: "nerd-font",
});

// Confirm no card titles or rows overflow their column width
const clipped = clippedLabels(DIAGRAM_CATALOG.vapor, { iconMode: "vector" });
```

## Built-in catalog

| ID | Diagram subject |
| --- | --- |
| `vapor` | [Vapor](https://github.com/vaportown/vapor): terminal wrapper, `vapord` coordinator, local provider sign-ins, and plugins |
| `vapor-mac` | [Vapor for Mac](https://github.com/vaportown/vapor-mac): menu bar and session window, `vapord`, and Rex task panes |
| `vapor-browser` | [Vapor Browser](https://github.com/vaportown/vapor-browser): CLI and MCP clients, request admission, and isolated WebKit profiles |
| `claude-reset` | [Claude reset helper](https://github.com/vaportown/vapor-plugin-claude-reset): isolated WebKit store, journal lock, and `Reset for free` click |
| `vaportown-auth` | [vapor.town](https://vapor.town): magic-link sign-in, device pairing, and Cloud Relay session verification |

## Limits

- **Node.js 24+ required for direct CLI execution.** `src/cli.ts` runs TypeScript directly under Node.js 24's built-in type stripper without a pre-compiled JavaScript build step.
- **Columnar Swiss-grid layout only.** Renders multi-column architecture cards, subcards, rows, footers, and orthogonal connectors; it is not a general-purpose force-directed graph layout engine.

## Verification & architecture

`test/diagrams.test.ts` and `scripts/check-budgets.mjs` enforce five invariants on every commit:

- **Token and dual-mode icon parity** across all 21 icons in `vector` (zero Private Use Area codepoints) and `nerd-font` modes.
- **Byte-for-byte determinism** across dark and light themes for all five catalog specs.
- **100-seed property-based fuzzing** generating random multi-column specs with adversarial XML, Unicode, and quote payloads.
- **Strict XML and XSS safety** rejecting raw `<script>`, `<iframe>`, unescaped `&` or `<`, and inline `on*=` attributes.
- **Geometry and performance budgets** requiring `clippedLabels(spec)` to return `[]` and enforcing `render_all_ms <= 8 ms` and `max_svg_kb <= 16 kB` (`budgets.json`).

## Vapor suite

- **[vapor](https://github.com/vaportown/vapor)**: CLI wrapper (`vapor claude`, `vapor codex`, `vapor agy`) and local `vapord` service
- **[vapor-mac](https://github.com/vaportown/vapor-mac)**: macOS menu bar app (`⌘⇧V`), session browser window (`⌘O`), and iOS companion
- **[vapor-browser](https://github.com/vaportown/vapor-browser)**: isolated WebKit browser with named profiles, sign-in handoff, and workflows
- **[vapor-plugin-claude-reset](https://github.com/vaportown/vapor-plugin-claude-reset)**: optional helper that claims Claude's free resets
- **[vapor-music](https://github.com/vaportown/vapor-music)**: URL-encoded ASCII score language, pure-JavaScript synthesizer, and generative composer
- **[vapor-forum](https://github.com/vaportown/vapor-forum)**: planned architecture of local-first SQLite channels, task claims, and decisions for agents

## Development

```bash
npm test
node scripts/check-budgets.mjs
npm run render-all
```

## License

[MIT](LICENSE) · [vapor.town](https://vapor.town)
