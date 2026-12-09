// Adapts by area: like block-layouts-2, a symmetric chart of block windows around centre column
// cx and row cy (4 and 3 on the original 2970 × 2100). xdim / ydim follow them (the colour
// gradient spans whatever count there is); off the original size the chart is scaled to fill
// and centred.
const span = (c) => '(40 * ' + c + ' * ' + c + ' + 470 * ' + c + ' + 80)';
export default {
  patches: [
    // implicit global is an error in strict-mode modules
    ['      crow = [];', '      let crow = [];'],
    ['    p.translate(85, 85);\n    generate_grid(xdim, ydim);',
     `    const span = (c) => ${span('c')};\n` +
     '    let cx = 0, cy = 0;\n' +
     '    while (span(cx + 1) <= p.width - 200) cx++;\n' +
     '    while (span(cy + 1) <= p.height - 200) cy++;\n' +
     '    xdim = 2 * cx + 2;\n' +
     '    ydim = 2 * cy + 2;\n' +
     '    if (p.width === 2970 && p.height === 2100) p.translate(85, 85);\n' +
     '    else {\n' +
     '      const s = Math.min((p.width - 250) / span(cx), (p.height - 250) / span(cy));\n' +
     '      p.translate((p.width - s * span(cx)) / 2 - s * size, (p.height - s * span(cy)) / 2 - s * size);\n' +
     '      p.scale(s);\n' +
     '    }\n' +
     '    generate_grid(xdim, ydim);'],
    ['display(p.min(j, 4), p.min(i, 3), 3 + dist(4, j), 3 + dist(3, i));', 'display(p.min(j, cx), p.min(i, cy), 3 + dist(cx, j), 3 + dist(cy, i));', 'all'],
    ['p.translate(215 + dist(4, j) * size, 0);', 'p.translate(215 + dist(cx, j) * size, 0);'],
    ['p.translate(0, 215 + dist(3, i) * size);', 'p.translate(0, 215 + dist(cy, i) * size);'],
  ],
  adapt: 'area',
};
