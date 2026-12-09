export default {
  adapt: 'area',
  patches: [
    // adapt: the 4 x 4 grid of 225 px cells becomes as many cells as fit the canvas (4 x 4 at 900 x 900)
    ['    for (var i = 0; i < dim; i++) {\n      for (var j = 0; j < dim; j++) {', '    let cols = Math.round(p.width / 225), rows = Math.round(p.height / 225);\n    for (var i = 0; i < cols; i++) {\n      for (var j = 0; j < rows; j++) {'],
    ['p.createVector(p.width / dim * (i + 0.5), p.height / dim * (j + 0.5));', 'p.createVector(p.width / cols * (i + 0.5), p.height / rows * (j + 0.5));'],
  ],
};
