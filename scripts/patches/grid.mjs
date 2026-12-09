export default {
  // the first cell is the canvas less a 10px margin and every split is relative: keep the area so the cells keep their size
  adapt: 'area',
  // draw() splits and redraws every cell while current_step < 15 (14 frames); stop one split early:
  // the 14th split alone adds ~14k translucent cells (2.7 MB total) for a mesh only slightly finer
  frames: 13,
  patches: [
    // the quad repeated its first two corners to close the stroke; endShape(CLOSE) already does that (-25% bytes)
    ['      p.vertex(shapes[i].nw.x, shapes[i].nw.y);\n      p.vertex(shapes[i].ne.x, shapes[i].ne.y);\n      p.endShape(p.CLOSE);',
     '      p.endShape(p.CLOSE);'],
  ],
};
