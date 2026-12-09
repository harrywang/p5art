// Adapts by area: the 3 × 3 invaders become as many columns and rows (at least 2) as fit at
// about the original 595px pitch; the sketch already spaces them from p.width / p.height.
export default {
  adapt: 'area',
  patches: [
    ['    padding_between_x =',
     '    nx = Math.max(2, Math.round((p.width - 285) / 595));\n    ny = Math.max(2, Math.round((p.height - 285) / 595));\n    padding_between_x ='],
  ],
};
