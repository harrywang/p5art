export default {
  // draw() splits and redraws every cell while current_step < 16 (15 frames, ~62k translucent soft-light cells, 9-10 MB);
  // 12 frames is ~1.2 MB / 8.2k paths but loses the fine mosaic grain of splits 13-15 (delete `exclude` to ship it anyway)
  frames: 12,
  patches: [
    // the quad repeated its first two corners (a stroke trick); it is fill-only here, so drop them
    ['      p.vertex(shapes[i].nw.x, shapes[i].nw.y);\n      p.vertex(shapes[i].ne.x, shapes[i].ne.y);\n      p.endShape(p.CLOSE);',
     '      p.endShape(p.CLOSE);'],
  ],
  exclude: 'its look is the fine soft-light mosaic of 15 nested splits: ~62k translucent cells, 9-10 MB of SVG',
};
