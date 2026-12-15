# Drawing a Vapor diagram

Start with the decision the reader needs to understand. In the [agent loop](examples/sketches/loop.json), a failed check sends the agent back to the edit. A pass sends the change to CI. Follow either path without reading the article.

![A failing local check sends the agent back to the edit. A pass selects CI jobs by the files that changed.](examples/sketches/loop.svg)

## Compose one example

1. Put the starting event in a pill at the left. Give the outcome a short verb, such as “Switch” or “Stay”.
2. Keep a shared beginning on one path. Fork where one observation changes the answer. Put the observation beside the branch it explains.
3. Draw a dashed frame around things that belong together. Label the frame once. Stack two or three outlines when one label stands for several checks or sessions.
4. Use a dashed arrow for direction. Curve a return arrow around the outside. Put the reason for retrying inside the curve. Keep arrowheads clear of the destination.
5. Take out the surrounding paragraph. Ask a reader what happened, what changed, and what happens next. Revise the drawing if they need a legend or narration.

Use a sketch for a decision, comparison, or replay. Use columns when the reader also needs to look up commands, services, or identifiers. Keep the full command and the accessible description in the same source as the drawing.

## Size and color

Start around 1,500 units wide with 32 to 44 unit lettering. Reserve at least 12 units inside a box. Keep a short label on one line and break longer phrases at a word boundary. Leave enough space around a stack for each sheet to shift 19 units left and 16 down. Check the result at its intended reading width.

Use ink for labels and arrows. Give the two sides of a comparison different outlines and name both outcomes in words. In adaptive exports, blue takes the page’s success color, orange takes its accent, and purple takes its warning color. Use the same role for a given concept throughout one example. Check the drawing in grayscale.

## Export and reuse

Run these commands from the repository root with Node.js 24 or later.

```sh
node src/cli.ts export examples/sketches/loop.json --out loop.svg --adaptive
node src/cli.ts export examples/sketches/loop.json --out talk.svg
```

The first file uses live text. Serve it from the same origin as the page. Reference the drawing inside an SVG with the source dimensions so it inherits OpenMono Nerd, the active palette, and the surrounding background.

```html
<svg viewBox="0 0 1464 796" role="img" aria-label="Local checks send failures back to the agent.">
  <use href="/loop.svg#drawing" width="1464" height="796" />
</svg>
```

The host sets `--font-mono`, `--ink-dark`, `--paper`, `--ok`, `--accent`, and `--warn`. Open the SVG directly to check the light and dark fallbacks. On a narrow screen link the drawing to its full-size file. The second export outlines the lettering on white paper for a presentation that needs to look the same on another machine.

## Reveal the drawing in a video

Finish the last frame first. Give related items a cue such as `"cue": "renew"`. Vary `--cue-renew` from 0 to 1 on the host SVG as the narrator says “renews”. Leave earlier labels in place. Inspect a frame on each side of the cue and seek backward through it. Every cue defaults to visible, so the same file works as a static illustration.
