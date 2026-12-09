export default {
  adapt: 'area',
  patches: [
    // adapt: the sphere is scaled with the short side (no-op at the original 1000 x 1000)
    ['    p.translate(p.width / 2, p.height / 2);', '    p.translate(p.width / 2, p.height / 2);\n    if (p.width !== 1000 || p.height !== 1000) p.scale(Math.min(p.width, p.height) / 1000);'],
  ],
};
