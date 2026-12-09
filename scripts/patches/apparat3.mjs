// Adapts by area: a 300px grid of small apparatus objects (190px). The column and row counts
// follow the canvas and the grid is centred (6 × 6 at 205px on the original 2100 square).
export default {
  adapt: 'area',
  patches: [
    ['    p.translate(205, 205);\n    for (let i = 0; i < 6; i++) {\n      p.push();\n      for (let j = 0; j < 6; j++) {',
     '    const nx = Math.max(1, Math.floor((p.width - 490) / 300) + 1), ny = Math.max(1, Math.floor((p.height - 490) / 300) + 1);\n' +
     '    p.translate(205 + (p.width - 2100 - (nx - 6) * 300) / 2, 205 + (p.height - 2100 - (ny - 6) * 300) / 2);\n' +
     '    for (let i = 0; i < ny; i++) {\n      p.push();\n      for (let j = 0; j < nx; j++) {'],
  ],
};
