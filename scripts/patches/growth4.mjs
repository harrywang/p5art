export default {
  adapt: 'area',
  // the trees stop growing (every node exhausted) after ~700-1000 frames on the seeds tried; later frames draw nothing
  frames: 3000,
  patches: [
    // only draw a tree's newest segment in frames where it grew: the original redraws the same opaque
    // segment of every finished tree each frame, which looks the same but multiplies the SVG paths
    [
      '      terminated = grow_all();\n      trees.forEach(display);',
      '      const done = trees.map(grow);\n      terminated = done.every((x) => x);\n      trees.forEach((tree, i) => { if (!done[i]) display(tree, i); });',
    ],
    // speed only (same result): squared distance instead of Math.hypot + p.max in the O(n) per-candidate check
    [
      '    return p5.Vector.dist(v.pos,u.pos) < p.max(v.boundary,u.boundary);',
      '    const b = Math.max(v.boundary, u.boundary);\n    return (v.pos.x - u.pos.x) ** 2 + (v.pos.y - u.pos.y) ** 2 < b * b;',
    ],
    // speed only (same result): keep each tree's bounding box and skip trees farther away than the largest
    // boundary (10), so a candidate is checked against nearby trees only (49 trees: ~1.4 s -> well under)
    ['            tree.push(new_node);', '            tree.push(new_node);\n            grow_box(tree, new_node.pos);'],
    [
      '    return trees.some(function(tree) {\n      return tree.some(function(t) {',
      '    let v = new_node.pos;\n    return trees.some(function(tree) {\n      if (!tree.box) grow_box(tree, tree[0].pos);\n      let [x0, y0, x1, y1] = tree.box;\n      if (v.x < x0 - 10 || v.x > x1 + 10 || v.y < y0 - 10 || v.y > y1 + 10) return false;\n      return tree.some(function(t) {',
    ],
    [
      '  function too_close_to_trees (new_node) {',
      '  function grow_box (tree, v) {\n    let b = tree.box || [v.x, v.y, v.x, v.y];\n    tree.box = [Math.min(b[0], v.x), Math.min(b[1], v.y), Math.max(b[2], v.x), Math.max(b[3], v.y)];\n  }\n\n  function too_close_to_trees (new_node) {',
    ],
    // adapt: the 7 x 7 grid of 100 px cells becomes as many cells as fit the canvas, centred (7 x 7 at 1000 x 1000)
    ['  let terminated = false;', '  let terminated = false;\n  let cols = 7, rows = 7, x0 = 150, y0 = 150;'],
    ['    p.createCanvas(1000,1000);', '    p.createCanvas(1000,1000);\n    cols = Math.round((p.width - 300) / 100);\n    rows = Math.round((p.height - 300) / 100);\n    x0 = (p.width - cols * 100) / 2;\n    y0 = (p.height - rows * 100) / 2;\n    number_of_trees = cols * rows;'],
    // colour by (row * 7 + col) % 5 as at 7 columns (= i % 5 there), so 5 or 10 columns don't give one colour per column
    ['      trees.push(tree);', '      tree.ci = p.floor(i / cols) * 7 + i % cols;\n      trees.push(tree);'],
    ['display(tree, i); });', 'display(tree, tree.ci); });'],
    ['pos: p.createVector((i % 7 + .5) * 100 + 150,  (p.floor(i / 7) + .5) * 100 + 150),', 'pos: p.createVector((i % cols + .5) * 100 + x0,  (p.floor(i / cols) + .5) * 100 + y0),'],
  ],
};
