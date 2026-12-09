// Adapts by area: a quilt of 100px squares inside a 150px margin. Its column and row counts
// follow the canvas (5 × 5 on the original) and it is centred, so the margin stays about the same.
export default {
  adapt: 'area',
  patches: [
    ['    p.createCanvas(800, 800);',
     '    p.createCanvas(800, 800);\n    quilt_width = Math.max(1, Math.round((p.width - 300) / 100));\n    quilt_height = Math.max(1, Math.round((p.height - 300) / 100));'],
    ['    p.translate(150, 150);',
     '    p.translate((p.width - quilt_width * 100) / 2, (p.height - quilt_height * 100) / 2);'],
  ],
};
