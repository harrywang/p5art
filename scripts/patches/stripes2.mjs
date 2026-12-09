export default {
  adapt: 'area',
  patches: [
    // implicit global is an error in strict-mode modules: declare it beside colors
    ['  let colors;', '  let colors;\n  let colors2;'],
    // adapt: the sphere is scaled with the short side (no-op at the original 850 x 850)
    ['    p.translate(p.width / 2, p.height / 2);', '    p.translate(p.width / 2, p.height / 2);\n    if (p.width !== 850 || p.height !== 850) p.scale(Math.min(p.width, p.height) / 850);'],
  ],
};
