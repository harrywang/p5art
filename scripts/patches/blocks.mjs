// Adapts by area: a chart of block layouts, column j being j+1 cells wide and row i i+1 cells
// tall. The chart takes as many columns and rows as fit inside a 40px margin (7 × 5 on the
// original 1380 × 900, drawn at 40,40 as before) and is centred on any other canvas.
const span = (n) => '(120 * (' + n + ' - 1) + 25 * (' + n + ' - 1) * (' + n + ' - 2) / 2 + 25 * ' + n + ')';
export default {
  adapt: 'area',
  patches: [
    ['    p.translate(40,40);\n    for (var i = 0; i < 5; i++) {\n      p.push();\n      for (var j = 0; j < 7; j++) {',
     `    const span = (n) => ${span('n')};\n` +
     '    let nx = 1, ny = 1;\n' +
     '    while (span(nx + 1) <= p.width - 80) nx++;\n' +
     '    while (span(ny + 1) <= p.height - 80) ny++;\n' +
     '    if (p.width === 1380 && p.height === 900) p.translate(40,40);\n' +
     '    else p.translate((p.width - span(nx)) / 2, (p.height - span(ny)) / 2);\n' +
     '    for (var i = 0; i < ny; i++) {\n      p.push();\n      for (var j = 0; j < nx; j++) {'],
  ],
};
