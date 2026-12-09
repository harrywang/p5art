// Adapts by area: a quilt of 60px squares inside a 120px margin. Its column and row counts
// follow the canvas (16 × 16 on the original) and it is centred, so the margin stays about the same.
export default {
  adapt: 'area',
  patches: [
    ['    p.createCanvas(1200, 1200);',
     '    p.createCanvas(1200, 1200);\n    quilt_width = Math.max(1, Math.round((p.width - 240) / 60));\n    quilt_height = Math.max(1, Math.round((p.height - 240) / 60));'],
    ['    p.translate(120, 120);',
     '    p.translate((p.width - quilt_width * 60) / 2, (p.height - quilt_height * 60) / 2);'],
  ],
};
