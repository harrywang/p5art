// Adapts by area: a grid of small page layouts at ~260px pitch inside a 50px poster padding.
// The column and row counts follow the canvas (5 × 5 on the original 1400 square).
export default {
  adapt: 'area',
  patches: [
    ['    p.translate(\n      poster_padding + (p.width - poster_padding * 2) / 10,\n      poster_padding + (p.height - poster_padding * 2) / 10\n    );\n    for (let i = 0; i < 5; i++) {\n      p.push();\n      for (let j = 0; j < 5; j++) {\n        draw_layout();\n        p.translate((p.width - poster_padding * 2) / 5, 0);\n      }\n      p.pop();\n      p.translate(0, (p.height - poster_padding * 2) / 5);',
     '    const nx = Math.max(1, Math.round((p.width - poster_padding * 2) / 260));\n' +
     '    const ny = Math.max(1, Math.round((p.height - poster_padding * 2) / 260));\n' +
     '    p.translate(\n      poster_padding + (p.width - poster_padding * 2) / (2 * nx),\n      poster_padding + (p.height - poster_padding * 2) / (2 * ny)\n    );\n' +
     '    for (let i = 0; i < ny; i++) {\n      p.push();\n      for (let j = 0; j < nx; j++) {\n        draw_layout();\n        p.translate((p.width - poster_padding * 2) / nx, 0);\n      }\n      p.pop();\n      p.translate(0, (p.height - poster_padding * 2) / ny);'],
  ],
};
