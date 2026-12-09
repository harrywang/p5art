// Adapts by area: a symmetric chart of block windows that grow away from the centre column cx
// and row cy (4 and 3 on the original 1200 × 850: 9 × 7). The centres follow the canvas, the
// shared grid grows to match, and off the original size the chart is scaled to fill and centred.
const span = (c) => '(20 * ' + c + ' * ' + c + ' + 200 * ' + c + ' + 40)';
export default {
  adapt: 'area',
  patches: [
    ['    generate_grid(xdim, ydim);\n    for (var i = 0; i < 7; i++) {\n      p.push();\n      for (var j = 0; j < 9; j++) {',
     `    const span = (c) => ${span('c')};\n` +
     '    let cx = 0, cy = 0;\n' +
     '    while (span(cx + 1) <= p.width - 20) cx++;\n' +
     '    while (span(cy + 1) <= p.height - 20) cy++;\n' +
     '    if (!(p.width === 1200 && p.height === 850)) {\n' +
     '      const s = Math.min((p.width - 40) / span(cx), (p.height - 40) / span(cy));\n' +
     '      p.translate((p.width - s * span(cx)) / 2 - s * size, (p.height - s * span(cy)) / 2 - s * size);\n' +
     '      p.scale(s);\n' +
     '    }\n' +
     '    generate_grid(2 * cx + 2, 2 * cy + 2);\n' +
     '    for (var i = 0; i < 2 * cy + 1; i++) {\n      p.push();\n      for (var j = 0; j < 2 * cx + 1; j++) {'],
    ['display(p.min(j,4), p.min(i,3), 3 + dist(4,j) , 3 + dist(3,i));', 'display(p.min(j,cx), p.min(i,cy), 3 + dist(cx,j) , 3 + dist(cy,i));', 'all'],
    ['p.translate(90 + (dist(4,j)  * size), 0);', 'p.translate(90 + (dist(cx,j)  * size), 0);'],
    ['p.translate(0, 90 + (dist(3,i)  * size));', 'p.translate(0, 90 + (dist(cy,i)  * size));'],
  ],
};
