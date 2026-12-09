# P5Art

[![npm](https://img.shields.io/npm/v/p5art)](https://www.npmjs.com/package/p5art) [![licence: MIT](https://img.shields.io/npm/l/p5art)](LICENSE) ![zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)

![60 styles of generative SVG art](https://raw.githubusercontent.com/harrywang/p5art/main/docs/gallery.png)

**[Try it in your browser →](https://harrywang.github.io/p5art/)**

Generative p5.js sketches, recorded as SVG. Every call runs one of 60 sketches by [Kjetil Golid](https://generated.space/) (from [p5ycho](https://github.com/kgolid/p5ycho), MIT) with a fresh seed and returns a new piece of vector art, in Node or the browser, with zero dependencies.

- **No dependencies.** No p5.js, no canvas, no DOM. Runs in Node, the browser and Web Workers.
- **Any shape.** By default a piece is a 1000 px square, and each sketch is drawn for that square: a landscape lays out its hills across it and a grid picks its own rows and columns, with no letterboxing or cropping. Ask for 1920 × 1080 or a phone wallpaper and it draws for that instead.
- **Reproducible.** The same style, seed and size always give the same SVG.
- **Small.** About 70 kB to install. A piece is a few kB to 1.5 MB of SVG, depending on the style.

## Install

Published on npm as [`p5art`](https://www.npmjs.com/package/p5art). Node 18+ or any modern browser (ES modules).

```sh
npm install p5art
npx p5art > art.svg      # or try the CLI without installing
```

## Usage

```js
import { createArt } from 'p5art';

document.querySelector('#art').innerHTML = createArt({ style: 'apparatus' });
```

With no `style` you get a random style; with no `seed` you get a new piece every call.

### Keep a piece

A piece is its style and seed. Keep those two and you can make it again, at any size:

```js
import { generate, createArt } from 'p5art';

const { style, seed, svg } = generate();          // random style, random seed
createArt({ style, seed }) === svg;               // true: the same SVG again
createArt({ style, seed, width: 1920, height: 1080 }); // the same piece, laid out for a wide screen
```

A piece made from a seed stays the same as long as its sketch and the recorder don't change. A release that changes either bumps the minor version (0.1 → 0.2) and says so in its notes.

## How it works

The sketches are Golid's p5.js code, almost unchanged. `scripts/port.mjs` copies each one in, wraps it as a module and applies the few edits listed in `scripts/patches/` (see [What was changed](#what-was-changed)).

They don't run on p5.js. They run on `src/p5.js`, a small p5-compatible context (about 500 lines) that records drawing as SVG instead of painting pixels:

1. **The same API.** It provides the parts of p5 the sketches use, with p5's defaults: `random`, `randomGaussian` and `noise`; `color` in RGB, HSB and HSL; transforms and `push`/`pop`; lines, rects, ellipses, arcs and shapes with contours; `blendMode`; and `p5.Vector`.
2. **Seeded.** Every random call, and `Math.random` while a sketch runs, draws from one seeded stream (sfc32, seeded with a 128-bit hash of style and seed). `noise()` is value noise in p5's shape (4 octaves, falloff 0.5). It is written from scratch, so a piece looks like the original without matching it pixel for pixel.
3. **Drawn for the output's shape.** When a sketch calls `createCanvas(w, h)`, it gets a canvas the shape of the requested output instead. Each sketch keeps the side of its original canvas that suits it (its height, width or area), and its patches make the layout follow `p.width` and `p.height` where the original used fixed numbers. At the sketch's original canvas size, the output is byte for byte the same as the unpatched sketch.
4. **Frames.** The runner calls `setup()`, then `draw()` for a set number of frames per style. It stops early on `noLoop()`, and resets the transform each frame, as p5 does.
5. **Vector output.** Transforms are baked into the coordinates, so the SVG is flat `<path>`s. Paths use relative commands rounded to 0.01. Marks off the canvas are dropped, and neighbouring marks with the same paint merge into one path. Each paint is one CSS class, prefixed per piece, so many pieces can share a page. Blend modes become `mix-blend-mode` inside an isolated group, so inlined art never blends with your page.

## API

```js
import { createArt, generate, renderSketch, styles, STYLES } from 'p5art';

createArt(options)          // → SVG string
generate(options)           // → { style, seed, svg }: what was picked, to make it again
renderSketch(fn, options)   // → SVG string from your own p5-style sketch (see below)
styles()                    // → [{ name, title, source, width, height }, ...]
STYLES                      // → ['apparatus', 'evolving-apparatus', ...]
```

Options:

| option | default | |
|---|---|---|
| `style` | `'random'` | a name from `STYLES`; `'random'` picks one from the seed |
| `seed` | random | any string or number; the same style + seed gives the same SVG |
| `size` | `1000` | output width and height in px. `null` leaves both out, so CSS sizes it |
| `width`, `height` | `size` | set one side or both, for a rectangle |
| `mono` | `false` | black and white: every colour becomes the gray of the same brightness |
| `background` | the sketch's | any CSS colour, or `null` for transparent |
| `fit` | `'contain'` | `'none'` ignores the box's shape and keeps the sketch's original canvas (`width` sets the size). With `adapt: false`, `'contain'` shows the original canvas whole in the box, extending its background, and `'cover'` fills the box and crops the edges |
| `adapt` | `true` | draw the sketch at the box's shape. `false` draws it on its original canvas and fits that into the box |
| `title` | none | accessible `<title>` |
| `idPrefix` | derived | CSS class prefix, if you need a fixed one |

### Your own sketch

The same recorder runs your own p5 instance-mode sketch. It supports the [same subset of p5](#how-it-works): no pixels, filters, text or images.

```js
import { renderSketch } from 'p5art';

const svg = renderSketch((p) => {
  p.setup = () => { p.createCanvas(400, 400); p.background(240); p.noStroke(); };
  p.draw = () => { p.fill(p.random(255), 80, 120); p.circle(p.random(400), p.random(400), 24); };
}, { seed: 'mine', frames: 100 });
```

## CLI

```sh
npx p5art                                        # one random piece to stdout
npx p5art -s topographic-map > map.svg           # a given style
npx p5art -n 20 -o out --print-seed              # 20 random pieces, named <style>-<seed>.svg
npx p5art -s tectonic --seed 42 --size 800       # the same piece every time, as an 800 px square
npx p5art -s apparatus --width 1920 --height 1080   # drawn for a wide screen
npx p5art -s apparatus --fit none                # the sketch's original shape (2970 × 2100 → 1000 × 707)
npx p5art -s apparatus --keep-layout             # the original canvas, letterboxed into the square
npx p5art -s tectonic --seed 42 --mono           # the same piece in black and white
npx p5art --list                                 # every style with its original canvas size
```

## Styles

All 60 styles, named after the titles on [generated.space](http://generated.space/). The canvas column is each sketch's original size, which `fit: 'none'` keeps:

| style | title | canvas | p5ycho |
|---|---|---|---|
| `apparatus` | Apparatus | 2970×2100 | apparat |
| `evolving-apparatus` | Evolving Apparatus | 2970×2100 | apparat2 |
| `apparatus-grid` | Apparatus Grid | 2100×2100 | apparat3 |
| `space-invaders` | Space Invaders | 2100×2100 | apparat4 |
| `hypotrochoids` | Hypotrochoids | 800×800 | hypo |
| `polygonal-hypotrochoids` | Polygonal Hypotrochoids | 800×800 | hypo2 |
| `hypotrochoids-3` | Hypotrochoids 3 | 1400×1000 | hypo3 |
| `hypotrochoids-4` | Hypotrochoids 4 | 1400×1000 | hypo4 |
| `block-layouts` | Block Layouts | 1380×900 | blocks |
| `block-layouts-2` | Block Layouts 2 | 1200×850 | blocks2 |
| `gradient-block-grid` | Gradient Block Grid | 2970×2100 | blocks3 |
| `block-waves` | Block Waves | 1300×1000 | block-waves |
| `space-colonization` | Space Colonization | 1000×1000 | colonization |
| `comic-book-layouts` | Comic Book Layouts | 600×600 | layout |
| `comic-book-layout-grid` | Comic Book Layout Grid | 1400×1400 | layout2 |
| `random-patchwork` | Random Patchwork | 800×800 | patchwork |
| `pattern-patchwork` | Pattern Patchwork | 800×800 | patchwork2 |
| `mixed-patchwork` | Mixed Patchwork | 1200×1200 | patchwork3 |
| `section-patchwork` | Section Patchwork | 1200×1200 | patchwork4 |
| `topographic-map` | Topographic Map | 800×800 | topography |
| `color-interpolation` | Color Interpolation | 1000×1000 | interpolate |
| `perlin-topology` | Perlin Topology | 1400×900 | topology |
| `perlin-tangles` | Perlin Tangles | 1400×900 | topology2 |
| `perlin-topology-2` | Perlin Topology 2 | 1200×1200 | topology3 |
| `perlin-topology-3` | Perlin Topology 3 | 1200×1200 | topology4 |
| `paper-loops` | Paper Loops | 1400×1000 | topology5 |
| `pencil-trace` | Pencil Trace | 1200×1200 | trace |
| `symmetric-trace` | Symmetric Trace | 1200×1200 | trace2 |
| `plain-trace` | Plain Trace | 1500×1000 | trace3 |
| `hill-trace` | Hill Trace | 1400×900 | trace4 |
| `chalk-trace` | Chalk Trace | 1200×1200 | trace5 |
| `weave-pattern` | Weave Pattern | 1200×1200 | weave |
| `weave-pattern-2` | Weave Pattern 2 | 1200×1200 | weave2 |
| `tectonic` | Tectonic | 1200×1800 | tectonic |
| `tectonic-wide` | Tectonic Wide | 1200×1800 | tectonic2 |
| `space-filling-tree` | Space-Filling Tree | 850×850 | growth |
| `depth-first-flower` | Depth-First Flower | 950×950 | growth2 |
| `breadth-first-flower` | Breadth-First Flower | 950×950 | growth3 |
| `flower-grid` | Flower Grid | 1000×1000 | growth4 |
| `gaussian-landslide` | Gaussian Landslide | 1400×900 | horizon |
| `gaussian-watercolor` | Gaussian Watercolor | 1000×1000 | horizon2 |
| `gaussian-landscape` | Gaussian Landscape | 1500×1000 | horizon3 |
| `gaussian-landscape-print` | Gaussian Landscape Print | 2000×1200 | horizon4 |
| `voronoi-dish` | Voronoi Dish | 1000×1000 | voronoi |
| `voronoi-network` | Voronoi Network | 1000×1000 | voronoi2 |
| `revolving-sphere` | Revolving Sphere | 850×850 | stripes |
| `stripe-sphere` | Stripe Sphere | 850×850 | stripes2 |
| `black-sphere` | Black Sphere | 1000×1000 | stripesbw |
| `fractured-square` | Fractured Square | 800×800 | fractured_square |
| `black-squares` | Black Squares | 800×800 | fractured_square2 |
| `noise-blanket` | Noise Blanket | 1200×900 | blanket |
| `radial-blanket` | Radial Blanket | 1000×1000 | blanket2 |
| `color-blanket` | Color Blanket | 1400×1000 | blanket3 |
| `organic-grid` | Organic Grid | 900×900 | grid |
| `melting-trunk` | Melting Trunk | 800×800 | trunk |
| `random-trunk` | Random Trunk | 800×800 | trunk2 |
| `color-rings` | Color Rings | 800×800 | trunk3 |
| `floating-ribbon` | Floating Ribbon | 800×800 | smokerings |
| `random-shapes` | Random Shapes | 900×900 | random_shapes |
| `lindenmayer-systems` | Lindenmayer Systems | 700×700 | lindenmayer |

Most pieces take 5–500 ms in Node; the weave patterns take about 1 s (`npm run bench`). The heaviest files are around 1–1.5 MB: weave-pattern, weave-pattern-2, flower-grid, voronoi-network and organic-grid.

A few sketches draw one fixed figure rather than filling the frame: the hypotrochoids, Block Waves and the Lindenmayer plant. In a wide or tall frame these are centred and sized to fit, with room around them. The trace sketches do the same in a tall frame.

### Not included

| p5ycho sketch | why |
|---|---|
| grid2 (Color Grid) | Its look is a fine soft-light mosaic of about 62k translucent cells: 9–10 MB of SVG. |
| reaction_diffusion, hexagon | They work on pixels (`loadPixels`, `filter()`). |
| gaussian, perlin | They need npm packages and a DOM UI. |
| trace-perspective, trace-perspective-big, trace-print | Print variants of the traces, at 4000–5940 px, built on an npm perspective transform. |
| horizon_generator | An interactive UI around horizon4, which is included. |

## What was changed

Every sketch is Golid's code; `scripts/patches/<sketch>.mjs` holds the edits, each with a one-line reason. They fall into six groups:

- **Strict mode.** Modules are strict, so variables the originals used without `let` are declared.
- **Finished state.** Animated sketches run for a fixed number of frames: hypotrochoids, growth, colonization, stripes and grid.
- **Particle sketches drawn as trails.** The topology and trace families and the blankets step one particle at a time through its whole path, so each trail becomes one polyline instead of thousands of dots. Particle counts drop and alpha rises to keep the density. The traces are the loosest match: sparser and more hatched than the originals' dense dot clouds.
- **Any output shape.** Fixed sizes, centres and grid counts are rewritten in terms of the canvas, so each sketch lays itself out for the requested shape. At the original size these edits change nothing.
- **Size and browsers.** Fewer vertices where the eye can't tell. The watercolour landscapes draw fewer, stronger layers, because browsers composite hundreds of 1% layers in 8-bit colour and wash them out to gray. Color Interpolation fills the whole frame instead of sitting in a 150 px dark border, and draws its cells opaque so no grid lines show between them.
- **Exact rewrites.** voronoi-dish computes the end state of its animation directly; voronoi-network draws every 11th ring of its animation; lindenmayer uses its UI's default rule instead of reading DOM inputs.

## Development

```sh
npm test                                     # node --test: every style well formed, deterministic, within budget
npm --prefix site install && npm run site    # the playground at http://localhost:5175 (Vite, React, shadcn/ui)
npm run gallery                              # docs/gallery.png, rendered in Chromium (needs a global playwright)
npm run bench                                # time and size per style
node scripts/port.mjs ../p5ycho              # re-port every sketch from a p5ycho checkout
node scripts/port.mjs ../p5ycho trunk        # re-port one sketch after editing scripts/patches/trunk.mjs
node scripts/shapes.mjs out.png seed trunk   # one style at square, 16:9 and 9:16, side by side
node scripts/reference.mjs ../p5ycho ref 8 trunk   # screenshot the original p5 sketch (needs a global playwright)
```

The playground in `site/` is a static app that imports the package from `../src`, so it always shows the current code. `.github/workflows/pages.yml` publishes it to GitHub Pages on every push to `main`.

To add a sketch, add a row to `LIST` in `scripts/port.mjs`, port it, add a patch file if it needs one (with its `adapt` mode), check it with `scripts/shapes.mjs` and `scripts/reference.mjs`, then run `npm test`.

The preview scripts rasterise with resvg, which gets `mix-blend-mode` wrong (`plus-lighter` in color-rings, `multiply` in the watercolour landscapes). Judge those in a browser.

## Credits and licence

The sketches are by **Kjetil Midtgarden Golid**, from [p5ycho](https://github.com/kgolid/p5ycho) ([generated.space](https://generated.space/)), MIT licence; see [NOTICE.md](NOTICE.md) for what was changed. The recorder, runner, CLI and playground are MIT too; see [LICENSE](LICENSE). p5.js is not included or required.

Made by [Harry Wang](https://www.harrywang.me/).
