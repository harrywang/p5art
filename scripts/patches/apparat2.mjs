// Adapts by width: each row is a fixed progression of five growing objects, so the width stays
// and the number of 650px rows follows the height (3 on the original 2100). The per-row change
// in the builder's chances is spread over however many rows there are (0.3 / 0.08 at 3 rows).
export default {
  adapt: 'width',
  patches: [
    ['    p.translate(100, 10);\n    for (let i = 0; i < 3; i++) {',
     '    const rows = Math.max(1, Math.floor((p.height - 150) / 650));\n' +
     '    p.translate(100, 10 + (p.height - rows * 650 - 150) / 2);\n' +
     '    for (let i = 0; i < rows; i++) {'],
    ['      builder.chance_new += 0.3;\n      builder.chance_extend += 0.08;',
     '      builder.chance_new += rows === 3 ? 0.3 : 0.6 / Math.max(1, rows - 1);\n      builder.chance_extend += rows === 3 ? 0.08 : 0.16 / Math.max(1, rows - 1);'],
  ],
};
