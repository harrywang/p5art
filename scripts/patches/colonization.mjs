export default {
  // a tree grown around the centre (sources and roots placed from p.width/2, p.height/2) at a fixed size: keep the area
  adapt: 'area',
  // growth stops (all sources killed) by ~125 frames
  frames: 150,
  patches: [
    // root nodes get a number as parent (no .x/.y): p5's canvas skips the NaN line, the shim would emit "MNaN NaN" and break the path
    ['      p.line(this.parent_pos.x,', '      if (typeof this.parent_pos === "object") p.line(this.parent_pos.x,'],
    // speed only (same result): nearest node by squared distance instead of two Math.hypot calls per comparison
    [
      '    return nodes.reduce((acc, curr) => (acc.pos.dist(source.pos) < curr.pos.dist(source.pos) ? acc : curr));',
      '    const d2 = (n) => (n.pos.x - source.pos.x) ** 2 + (n.pos.y - source.pos.y) ** 2;\n    return nodes.reduce((acc, curr) => (d2(acc) < d2(curr) ? acc : curr));',
    ],
  ],
};
