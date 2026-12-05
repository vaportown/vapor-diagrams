<p align="center">
  <a href="https://vapor.town">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://vapor.town/brand/vapor-mark-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="https://vapor.town/brand/vapor-mark-light.svg" />
      <img alt="Vapor" src="https://vapor.town/brand/vapor-mark-dark.svg" width="80" height="80" />
    </picture>
  </a>
</p>

<h1 align="center">vapor-diagrams</h1>

<p align="center">
  Draws the architecture diagrams in the <a href="https://github.com/vaportown/vapor">Vapor</a> READMEs and on vapor.town.
  <br />
  A small TypeScript library and CLI: a JSON spec in, matching light and dark SVGs out, no dependencies.
  <br />
  <a href="#about">About</a>
  ·
  <a href="#cli-usage">CLI</a>
  ·
  <a href="#library-usage">Library</a>
  ·
  <a href="#built-in-catalog">Catalog</a>
  ·
  <a href="https://vapor.town">vapor.town</a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/vapor-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./docs/vapor-light.svg" />
  <img alt="Vapor architecture diagram" src="./docs/vapor-dark.svg" width="100%" />
</picture>

## About

Vapor is a menu bar app and CLI for sending tasks to coding agents and using several AI subscriptions. Its repos each carry an architecture diagram, and the site draws the same ones inline. This repo is the one place those diagrams are defined, so they stay consistent.

- **No runtime dependencies.** Runs the same in a browser, a Cloudflare Worker, server rendering and Node 24+.
- **Same input, same bytes.** Output is deterministic and XML-escaped, so a diagram can be checked in and diffed.
- **Two icon modes.** `vector` draws 16×16 paths for standalone files such as a README. `nerd-font` uses `OpenMono Nerd` glyphs for pages that load the font.
- **Light and dark** themes that match vapor.town.
- **Labels must fit.** `clippedLabels(spec)` lists any text a diagram is too narrow to show in full, and the tests fail if a built-in diagram clips one.

## CLI Usage

Requires Node 24+:

```bash
# List built-in canonical Vapor ecosystem diagrams
npx vapor-diagrams list

# Render a built-in diagram to <name>-dark.svg and <name>-light.svg
npx vapor-diagrams render vapor --out docs --name architecture

# Render a custom JSON spec with Nerd Font glyphs
npx vapor-diagrams render ./my-diagram.json --out docs --icon-mode nerd-font

# Render all built-in catalog diagrams
npx vapor-diagrams render-all --out docs
```

## Library Usage

```ts
import { DIAGRAM_CATALOG, renderDiagram } from "vapor-diagrams";

// Standalone vector SVG for GitHub READMEs
const darkSvg = renderDiagram(DIAGRAM_CATALOG["vapor-browser"], {
  theme: "dark",
  iconMode: "vector",
});

// Inline SVG with OpenMono Nerd Font glyphs for vapor.town
const inlineSvg = renderDiagram(DIAGRAM_CATALOG.vapor, {
  theme: "light",
  iconMode: "nerd-font",
});
```

## Built-in Catalog

| ID | Shows |
| --- | --- |
| `vapor` | [Vapor](https://github.com/vaportown/vapor): a terminal or the menu bar, the local service that chooses accounts, your signed-in accounts, and plugins |
| `vapor-mac` | [Vapor for Mac](https://github.com/vaportown/vapor-mac): the menu bar app, the local service, and the Rex panes or terminals where agents run |
| `vapor-browser` | [Vapor Browser](https://github.com/vaportown/vapor-browser): agents on one side, separate browser profiles on the other |
| `claude-reset` | The [Claude reset helper](https://github.com/vaportown/vapor-plugin-claude-reset): the three steps of a claim |
| `vaportown-auth` | [vapor.town](https://vapor.town) sign-in and how it is checked |

## Development

```bash
node --test test/diagrams.test.ts
node src/cli.ts list
node src/cli.ts render-all --out docs
```

## License

MIT © 2026 Hraness · [vapor.town](https://vapor.town)
