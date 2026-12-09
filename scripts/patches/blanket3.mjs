// Each point's path depends only on its own index and row, so the SVG port draws
// one point at a time from top to bottom: its segments merge into polylines.
const EVERY = 2; // draw every EVERY-th of the 1000 points ...
const ALPHA = 0.14; // ... at EVERY times the original alpha of .07
const K = 15; // a vertex every K rows
const Q = 4; // hue in 4° steps, so a line changes paint (and <path>) only a few times

export default {
  // a curtain falling down the canvas: keep the height; the 1000 points fill the middle 5/7 of the width
  // (x = 200 to 1200 of 1400), so on a reshaped canvas keep those margins and add or drop points
  adapt: 'height',
  frames: 1,
  patches: [
    // the original page is black behind a transparent canvas
    ['p.colorMode(p.HSB);', 'p.colorMode(p.HSB);\n    p.background(0);'],
    // one draw: walk each point down to the bottom edge, a vertex every K rows
    [
      `  p.draw = function() {
    if(!terminate) {
      display();
      step();
      display();
      terminate = step();
    }
  }`,
      `  p.draw = function() {
    const m = Math.round(200 * p.width / 1400), N = p.width - 2 * m; // 200 and 1000 (= n) at 1400 wide
    for (let i = 0; i < N; i += ${EVERY}) {
      let x = i + m, y = 1, lx = x, ly = 0;
      while (y <= p.height) {
        x += (p.noise(i/200,y/350)) *2 -1;
        y++;
        if (y % ${K} === 0 || y > p.height) {
          p.stroke(Math.round((((y * .03) + color_offset + (i/N * 120)) % 360) / ${Q}) * ${Q} % 360,80,100,${ALPHA});
          p.line(lx, ly, x, y); lx = x; ly = y;
        }
      }
    }
    p.noLoop();
  }`,
    ],
  ],
};
