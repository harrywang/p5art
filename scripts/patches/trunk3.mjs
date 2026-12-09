export default {
  adapt: 'area',
  patches: [
    // 90 vertices per ring instead of 360 (3.6 MB -> ~0.93 MB); rings are ≤ ~130 px across, so 4° steps look the same at 1:1
    ['for(let angle = 0; angle < 360; angle++){', 'for(let angle = 0; angle < 360; angle += 4){'],
    // adapt: the 5 x 5 grid of 160 px cells becomes as many cells as fit the canvas (5 x 5 at 800 x 800)
    ['    p.translate(-p.width/(grid_size * 2), -p.height/(grid_size * 2));\n    for (var i = 0; i < grid_size; i++) {\n      p.translate(0, p.height / grid_size, 0);\n      p.push()\n      for (var j = 0; j < grid_size; j++) {\n        p.translate(p.width / grid_size, 0);',
     '    let cols = Math.round(p.width / 160), rows = Math.round(p.height / 160);\n    p.translate(-p.width/(cols * 2), -p.height/(rows * 2));\n    for (var i = 0; i < rows; i++) {\n      p.translate(0, p.height / rows, 0);\n      p.push()\n      for (var j = 0; j < cols; j++) {\n        p.translate(p.width / cols, 0);'],
  ],
};
