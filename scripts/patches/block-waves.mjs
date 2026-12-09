// Adapts by area: one perspective slab, transparent around it (~926 × 600 px, centred at x 650,
// y ~535 of the original 1300 × 1000). Off the original size it is centred and scaled to take
// about 80% of the width or 75% of the height, whichever binds.
export default {
  adapt: 'area',
  patches: [
    ['    p.translate(p.width / 2, 0);',
     '    if (p.width === 1300 && p.height === 1000) p.translate(p.width / 2, 0);\n' +
     '    else {\n' +
     '      const s = Math.min((p.width * 0.8) / 926, (p.height * 0.75) / 600);\n' +
     '      p.translate(p.width / 2, p.height / 2 - 535 * s);\n' +
     '      p.scale(s);\n' +
     '    }'],
  ],
};
