// Adapts by area: a 600px grid of apparatus objects (~350px each). The column and row counts
// follow the canvas (keeping at least a 150px margin), and the grid is re-centred the way the
// original 4 × 3 sits on 2970 × 2100. At that size the counts and offsets come out unchanged.
export default {
  adapt: 'area',
  patches: [
    ['    p.translate(250, 120);\n    for (let i = 0; i < 3; i++) {\n      p.push();\n      for (let j = 0; j < 4; j++) {',
     '    const nx = Math.max(1, Math.floor((p.width - 652) / 600) + 1), ny = Math.max(1, Math.floor((p.height - 652) / 600) + 1);\n' +
     '    p.translate(250 + (p.width - 2970 - (nx - 4) * 600) / 2, 120 + (p.height - 2100 - (ny - 3) * 600) / 2);\n' +
     '    for (let i = 0; i < ny; i++) {\n      p.push();\n      for (let j = 0; j < nx; j++) {'],
  ],
};
