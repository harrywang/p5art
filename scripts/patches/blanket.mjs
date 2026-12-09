// Each point's path depends only on its own index and row, so the SVG port draws
// one point at a time from top to bottom: its segments merge into one polyline.
const EVERY = 2; // draw every EVERY-th of the 1400 points ...
const ALPHA = 12; // ... at EVERY times the original alpha of 6
const K = 15; // a vertex every K rows

export default {
  // a curtain falling down the canvas: keep the height; the points span the width (the original 1400 points
  // ran from x = -100 to 1300 on a 1200-wide canvas, so add or drop points as the width changes)
  adapt: 'height',
  frames: 1,
  patches: [
    // the original page is black behind a transparent canvas
    ['p.createCanvas(1200,900);\n    p.stroke(255,6);', `p.createCanvas(1200,900);\n    p.background(0);\n    p.stroke(255,${ALPHA});`],
    // one draw: walk each point down to the bottom edge, a vertex every K rows
    [
      `  p.draw = function() {
    if(!terminate) {
      display();
      terminate = step();
    }
  }`,
      `  p.draw = function() {
    const N = n + p.width - 1200;
    for (let i = 0; i < N; i += ${EVERY}) {
      let x = i - 100, y = 1, lx = x, ly = 0;
      while (y <= p.height) {
        x += (p.noise(i/250,y/250)) *2 -1;
        y++;
        if (y % ${K} === 0 || y > p.height) { p.line(lx, ly, x, y); lx = x; ly = y; }
      }
    }
    p.noLoop();
  }`,
    ],
  ],
};
