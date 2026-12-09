# Notice

The generative sketches in `src/sketches/` are taken from
**[p5ycho](https://github.com/kgolid/p5ycho)** by **Kjetil Midtgarden Golid**
([generated.space](http://generated.space/)), MIT licence, Copyright (c) 2017
Kjetil Midtgarden Golid. `src/sketches/lib/elements.js` comes from the same
repository (`utils/elementsjs`), and the `*-logic.js` files from its
`apparat2`–`apparat4` folders.

`scripts/port.mjs` copies each sketch in. Every port gets three mechanical
changes:

- The p5 instance function is wrapped as a module (`function sketch(p, p5)`),
  and `new p5(sketch)` is removed.
- Local imports point at `src/sketches/lib/`.
- The number of frames of `draw()` to run is set.

Many sketches are also edited further. Those edits are listed with a reason
for each in `scripts/patches/<sketch>.mjs`, which ships in the package. Some
are substantial:

- **Strict mode.** Variables the originals used without `let` are declared,
  because modules are strict.
- **Particle sketches** (the topology and trace families and the three
  blankets). `draw()` is restructured to step one particle through its whole
  path, so its trail is one polyline. Particle counts are lower, and alpha and
  stroke weight are higher, to keep a similar density. These match their
  originals more loosely than the rest.
- **Translucent line drawings** (the hypotrochoids). Stroke alpha is raised,
  because chained lines no longer darken where they overlap.
- **voronoi.** The animated draw loop is replaced by a direct computation of
  its final picture.
- **voronoi2.** It draws every 11th ring of its animation, so it shows bands
  instead of a smooth glow.
- **Size and speed.** Fewer vertices in a few sketches, no drawing past the
  canvas edge, and faster nearest-neighbour searches in the growth sketches
  (same output).
- **lindenmayer.** The UI's default values are used instead of DOM inputs.
- **Any output shape.** `createCanvas()` returns a canvas the shape of the
  requested output, and fixed sizes, centres and grid counts are rewritten in
  terms of `p.width` and `p.height`, so each sketch lays itself out for that
  shape. At the sketch's original canvas size these edits change nothing.
- **Watercolour landscapes** (horizon2–4). Every third layer is drawn, at three
  times the alpha, because browsers composite hundreds of 1% layers in 8-bit
  colour and wash them out to gray.
- **Color Interpolation** (interpolate). The gradient fills the canvas instead
  of a 150 px border, and each cell is drawn opaque (its colour composited over
  the background), so no seams show between cells.

The sketches were written for p5.js. This package does not include p5.js:
`src/p5.js` is an independent, much smaller implementation of the parts of
the p5 API that the sketches use. It records shapes as SVG paths instead of
painting a canvas. Its noise is value noise written for this package, shaped
like p5's but not identical, so a port looks like its original without
matching it pixel for pixel.
