export default {
  // the gradient fills the canvas (p.width × p.height), whatever its shape
  adapt: 'area',
  patches: [
    // implicit global is an error in strict-mode modules
    ['      crow = [];', '      let crow = [];'],
    // 80x80 cells instead of 200x200: 6.4k rects instead of 40k (3.4 MB), same smooth gradient
    ['  let dimx = 200;\n  let dimy = 200;', '  let dimx = 80;\n  let dimy = 80;'],
    // full bleed: the original framed the gradient with a 150 px #222 border
    ['  let pad = 150;', '  let pad = 0;'],
    // each cell is its translucent colour already composited over the #222
    // background, drawn opaque and a hair oversized: the same colours, but no
    // dark seams where anti-aliased cell edges let the background through
    [
      '        p.fill(c);',
      '        let [cr, cg, cb, ca] = c.levels;\n        ca /= 255;\n        let under = 0x22 * (1 - ca); // the #222 background\n        p.fill(cr * ca + under, cg * ca + under, cb * ca + under);',
    ],
    ['        p.rect(pad + w * x, pad + h * y, w, h);', '        p.rect(pad + w * x, pad + h * y, w + 0.5, h + 0.5);'],
  ],
};
