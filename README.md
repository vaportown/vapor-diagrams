<p align="center">
  <a href="https://vapor.town">
    <img alt="Vapor" src="https://vapor.town/studio-icons/vapor.svg" width="80" height="80" />
  </a>
</p>

<h1 align="center">Vapor Diagrams</h1>

<p align="center">
  Render matching light and dark SVG architecture diagrams from JSON specs in Node.js 24+, browsers, and Cloudflare Workers, with zero runtime dependencies (MIT).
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
# Render a custom JSON spec using OpenMono Nerd font characters
node src/cli.ts render ./my-diagram.json --out docs --icon-mode nerd-font

# Render all five built-in catalog diagrams (dark and light)
node src/cli.ts render-all --out docs
```

## Work systems

Render a Mission's steps and connections from one diagram spec. Use the SVG pair for documents and apps or the single-column text for a terminal.

```sh
node src/cli.ts render examples/systems/dependency-gate.json --out /tmp/work-systems
node src/cli.ts text examples/systems/dependency-gate.json
```

The examples include a review with two independent checks and a batch that collects one result per item. [Work systems and engine replays](examples/systems/README.md)

## How it works

Each Vapor repository and [vapor.town](https://vapor.town) guide renders its architecture diagrams from typed JSON specifications defined in this package:

- **Zero runtime dependencies.** Pure TypeScript module that executes identically in browsers, Cloudflare Workers, server renderers, and Node.js 24+.
- **Repeatable SVG output.** Identical specs emit identical SVG bytes on every run, so diagrams can be committed to Git and reviewed in pull-request diffs.
- **Two icon modes.** `vector` draws inline 16×16 SVG stroke icons so standalone diagram files render on GitHub, which blocks external web fonts inside `<img>` tags. `nerd-font` emits `OpenMono Nerd` icon characters for web pages that load that font directly.
- **Matched dark and light palettes.** Shares foundation hex tokens (`#121212` dark canvas, `#ededeb` light paper, and `#e85d2a` accent) with `vapor.town`.
- **Verified label geometry.** `clippedLabels(spec)` reports any label that exceeds its card width, and the test suite fails if any built-in catalog diagram clips text.

## Library usage

```ts
import { DIAGRAM_CATALOG, clippedLabels, renderDiagram } from "vapor-diagrams";

// Standalone vector-icon SVG that renders inside GitHub READMEs
const darkSvg = renderDiagram(DIAGRAM_CATALOG["vapor-browser"], {
  theme: "dark",
  iconMode: "vector",
});

// Inline SVG using OpenMono Nerd font characters for web pages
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
| `vapor-mac` | [Vapor for Mac](https://github.com/vaportown/vapor-mac): menu bar and session window, `vapord`, and [Rex](https://www.superlogical.com/rex) programmable terminal panes |
| `vapor-browser` | [Vapor Browser](https://github.com/vaportown/vapor-browser): CLI and MCP clients, local request checks, and isolated WebKit profiles |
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

- **[vapor](https://github.com/vaportown/vapor)**: pools your coding subscriptions and rotates sessions in place at a quota limit
- **[vapor-mac](https://github.com/vaportown/vapor-mac)**: macOS menu bar app (`⌘⇧V`), desktop session window (`⌘O`), and iOS companion
- **[vapor-trail](https://github.com/vaportown/vapor-trail)**: prices local coding transcripts in cents (`fuel`) and forecasts quota runway
- **[vapor-browser](https://github.com/vaportown/vapor-browser)**: shared, isolated WebKit profiles with sign-in handoff and workflows
- **[vapor-plugin-claude-reset](https://github.com/vaportown/vapor-plugin-claude-reset)**: optional helper that claims Claude's free resets
- **[vapor-music](https://github.com/vaportown/vapor-music)**: text music scores that fit in a shareable URL, with a pure-JavaScript synthesizer and composer
- **[vapor-forum](https://github.com/vaportown/vapor-forum)**: architecture blueprints for shared project threads, task claims, and saved decisions

## Development

```bash
npm test
node scripts/check-budgets.mjs
npm run render-all
```

## License

[MIT](LICENSE) · [vapor.town](https://vapor.town)
