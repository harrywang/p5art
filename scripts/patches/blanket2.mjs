// Each point's path depends only on its own state, so the SVG port draws one
// point at a time from the rim to the centre: its segments merge into one polyline.
const EVERY = 2; // draw every EVERY-th of the 1000 points ...
const ALPHA = 12; // ... at EVERY times the original alpha of 6
const K = 12; // a vertex every K steps

export default {
  // rays from beyond the corners in to the centre: keep the area; the angle stays over the original
  // 1000-wide strip of points, and the rays start far enough out to reach the corners
  adapt: 'area',
  frames: 1,
  patches: [
    // the original page is black behind a transparent canvas
    ['p.createCanvas(1000,1000);\n    p.stroke(255,6);', `p.createCanvas(1000,1000);\n    p.background(0);\n    p.stroke(255,${ALPHA});`],
    // one draw: walk each point in to the centre, a vertex every K steps
    [
      `  p.draw = function() {
    if(!terminate) {
      display();
      terminate = step();
    }
  }`,
      `  p.draw = function() {
    p.translate(p.width/2, p.height/2);
    const at = (x, y) => [p.cos(p.TWO_PI * x / n) * y, p.sin(p.TWO_PI * x / n) * y]; // n = 1000 = the original width
    // 700 reaches past the corners of 1000 x 1000 (707 away); grow it with the half-diagonal elsewhere
    const r0 = p.width === 1000 && p.height === 1000 ? 700 : Math.ceil(700 * Math.hypot(p.width, p.height) / Math.hypot(1000, 1000));
    for (let i = 0; i < n; i += ${EVERY}) {
      let x = i, y = -r0, [lx, ly] = at(x, y);
      for (let s = 1; y <= 0; s++) {
        let r = p.TWO_PI * (x / n);
        x += (p.noise(10000 + p.cos(r) * (50 + y) / 500, 10000 + p.sin(r) * (50 + y) / 500)) *2 - 1;
        y++;
        if (s % ${K} === 0 || y > 0) { const [cx, cy] = at(x, y); p.line(lx, ly, cx, cy); lx = cx; ly = cy; }
      }
    }
    p.noLoop();
  }`,
    ],
  ],
};
