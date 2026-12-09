export default {
  adapt: 'area',
  patches: [
    // adapt: the ribbon is scaled with the short side (no-op at the original 800 x 800)
    ['    p.translate(p.width / 2, p.height / 2);', '    p.translate(p.width / 2, p.height / 2);\n    if (p.width !== 800 || p.height !== 800) p.scale(Math.min(p.width, p.height) / 800);'],
  ],
};
