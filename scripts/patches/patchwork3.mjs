// Adapts by area: a quilt of 200px squares inside a 100px margin. Its column and row counts
// follow the canvas (5 × 5 on the original) and it is centred, so the margin stays about the same.
export default {
  adapt: 'area',
  patches: [
    ['    p.createCanvas(1200, 1200);',
     '    p.createCanvas(1200, 1200);\n    quilt_width = Math.max(1, Math.round((p.width - 200) / 200));\n    quilt_height = Math.max(1, Math.round((p.height - 200) / 200));'],
    ['    p.translate(100, 100);',
     '    p.translate((p.width - quilt_width * 200) / 2, (p.height - quilt_height * 200) / 2);'],
  ],
};
