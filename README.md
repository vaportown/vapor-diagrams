<p align="center">
  <a href="https://vapor.town">
    <img alt="Vapor" src="https://vapor.town/studio-icons/vapor.svg" width="80" height="80" />
  </a>
</p>

<h1 align="center">Vapor Diagrams</h1>

<p align="center">
  Render matching light and dark SVG architecture diagrams for a README and a website. Edit the labels and connections in one JSON file, then regenerate both diagrams with one command.
  <br /><br />
  <a href="#quickstart">Quickstart</a>
  ·
  <a href="#ask-your-agent">Ask your agent</a>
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

![An agent fixes a failed check locally. When checks pass, the files in the change select the formal jobs.](examples/sketches/loop.svg)

[Draw a sketch for a page, talk, or video](DIAGRAMS.md) · [Edit the loop](examples/sketches/loop.json) · [Browse the architecture diagrams](#built-in-catalog)

## Quickstart

Use Node.js 24 or later and Git. The CLI runs from the checkout without a package install.

<!-- watch[diagrams.commands] -->
```sh
git clone https://github.com/vaportown/vapor-diagrams.git &&
  cd vapor-diagrams &&
  node src/cli.ts render vapor --out dist --name architecture --icon-mode vector
```

Open `dist/architecture-dark.svg` and `dist/architecture-light.svg`. They should match the [dark](docs/vapor-dark.svg) and [light](docs/vapor-light.svg) diagrams in the catalog. From the repository root, repeat the `node` command to replace both previews.

### Ask your agent

<!-- watch[diagrams.commands] -->
```text
Try Vapor Diagrams (https://github.com/vaportown/vapor-diagrams).
Check for Git. Reuse a local checkout or clone into a new folder.
Check that Node meets the engines.node requirement in package.json.
If I need to install or update either tool, tell me why and stop.
From the repository root, run the quickstart’s node command.
Use a new output folder if either preview already exists.
Compare the dark and light SVGs with docs/vapor-dark.svg and
docs/vapor-light.svg.
Show me both paths, the result, and the command to run again.
Do not install packages, replace files, commit, or publish.
```

### List the built-in diagrams

`node src/cli.ts list` prints the available IDs and titles.

```text
vapor	VAPOR ARCHITECTURE  ·  vapor.town
vapor-browser	VAPOR-BROWSER ARCHITECTURE  ·  vapor.town
vapor-mac	VAPOR-MAC & REX DISPATCH  ·  vapor.town
claude-reset	CLAUDE RESET  ·  vapor.town
vaportown-auth	VAPOR.TOWN AUTH & VERIFICATION  ·  vapor.town
```

Render an example with font icons or refresh every built-in diagram.

```bash
# Render a JSON spec for a page that loads OpenMono Nerd
node src/cli.ts render examples/systems/release-guide.json --out dist --icon-mode nerd-font

# Render all five built-in catalog diagrams (dark and light)
node src/cli.ts render-all --out dist/catalog
```

## Work systems

Render a Mission's steps and connections from one diagram spec. Use the SVG pair for documents and apps or the single-column text for a terminal.

```sh
node src/cli.ts render examples/systems/dependency-gate.json --out dist/systems
node src/cli.ts text examples/systems/dependency-gate.json
```

The examples include a review with two independent checks and a batch that collects one result per item. [Work systems and engine replays](examples/systems/README.md)

## How it works

Use a typed diagram spec to share labels, connections, and layout between a README and a web page.

- **Zero runtime dependencies.** The renderer uses standard JavaScript APIs. Run the CLI in Node.js 24 or bundle the library for a browser or worker.
- **Repeatable SVG output.** Identical specs emit identical SVG bytes on every run, so diagrams can be committed to Git and reviewed in pull-request diffs.
- **Two icon modes.** `vector` draws inline 16×16 SVG stroke icons so standalone diagram files render on GitHub, which blocks external web fonts inside `<img>` tags. `nerd-font` emits `OpenMono Nerd` icon characters for web pages that load that font directly.
- **Matched dark and light palettes.** The canvas uses `#121212` in dark mode and `#ededeb` in light mode. Both use `#e85d2a` for the accent.
- **Label widths.** `clippedLabels(spec)` estimates how much text fits in each card. Check both icon modes before publishing a diagram.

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
| `vapor` | [Vapor](https://github.com/vaportown/vapor) runs sessions, ranks harnesses, and can switch harnesses in the same pane at a Claude Code or Codex limit. |
| `vapor-mac` | [Vapor for Mac](https://github.com/vaportown/vapor-mac) sends a prompt from the menu bar to a [Rex](https://www.superlogical.com/rex) pane. |
| `vapor-browser` | [Vapor Browser](https://github.com/vaportown/vapor-browser) lets MCP clients open tabs that share a named WebKit profile. |
| `claude-reset` | The built-in [Claude reset](https://vapor.town/docs/reset-claiming) uses Vapor Browser. Vapor requires a matching email and a single eligible `Reset for free` button. It records the key before clicking. |
| `vaportown-auth` | [vapor.town](https://vapor.town) accepts passkeys and emailed links for web sign-in and stores sessions in Cloudflare D1. |

At a Codex limit, Vapor can redeem a banked reset before switching harnesses. If the reset restores quota, you can continue the same session. If you remove the harness and enroll it again, Vapor won’t apply a late confirmation to the new enrollment.

Run `vapor harness claim-reset <harness-id>` outside a Vapor session to request a reset yourself. Vapor treats a request that names a session as automatic.

A runnable `claim_reset:claude` plugin takes precedence over the built-in path. On Mac, both **Claim reset** and **Check for reset** can redeem an offer.

On the built-in path, Vapor pairs the harness ID with the weekly reset time, or the UTC day if that time is missing. A failed click can leave that key in the local journal. A `submitted` response means the first click succeeded. Check usage to confirm that quota returned.

## Limits

- **CLI support starts at Node.js 24.** Node strips TypeScript types when it runs `src/cli.ts`.
- **Column layout.** Arrange cards, subcards, rows, footers, and orthogonal connectors in a grid.

## Verification & architecture

`test/diagrams.test.ts` and `scripts/check-budgets.mjs` run these checks in CI.

- **Token and dual-mode icon parity** across all 21 icons in `vector` (zero Private Use Area codepoints) and `nerd-font` modes.
- **Byte-for-byte determinism** across dark and light themes for all five catalog specs.
- **Generated inputs.** One seed generates 100 diagrams with XML, Unicode, and quotes in the labels.
- **XML escaping.** Fixtures include HTML tags, event attributes, control characters, and XML delimiters.
- **Geometry and performance budgets.** Every built-in diagram must pass `clippedLabels` in both modes. [The budgets](budgets.json) cap a warm render of all ten SVGs at 8 ms and each SVG at 16 KiB.

## Vapor suite

- [Vapor](https://github.com/vaportown/vapor) can switch harnesses when Claude Code or Codex reaches a usage limit.
- [Vapor for Mac](https://github.com/vaportown/vapor-mac) opens the menu with `⌘⇧V` by default. Press `⌘O` from the menu to open the session window.
- [Vapor Trail](https://github.com/vaportown/vapor-trail) can estimate how long your remaining quota will last.
- [Vapor Browser](https://github.com/vaportown/vapor-browser) keeps WebKit profiles separate and can show a window for sign-in.
- [Reset claiming](https://vapor.town/docs/reset-claiming) covers banked Codex resets and how to request a Claude reset.
- [Vapor Music](https://github.com/vaportown/vapor-music) plays a score encoded in a URL.
- [Vapor Forum](https://github.com/vaportown/vapor-forum) keeps project threads, questions, and decisions together.

## Development

```bash
npm test
node scripts/check-budgets.mjs
npm run render-all
```

## License

[MIT](LICENSE) · [vapor.town](https://vapor.town)
