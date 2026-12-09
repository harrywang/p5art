export default {
  // a landscape running along x (every position already follows p.width / p.height): keep the height, widen or narrow it
  adapt: 'height',
  patches: [
    // 6 midpoint passes (257 points per edge) instead of 8 (1025): 3.2 MB -> ~0.8 MB; 45 stacked 1.2% layers blur the edge detail anyway
    ['  let number_of_interpolations = 8;', '  let number_of_interpolations = 6;'],
    // 8-bit browser compositing (GPU) loses hue over hundreds of ~1% layers and turns them gray: draw every 3rd layer at 3x the alpha (same random steps, same density)
    ['p.fill(hue, 100, 95, 0.012);', 'p.fill(hue, 100, 95, 0.036);'],
    ['        display_row();', '        if (i % 3 === 2) display_row();'],
  ],
};
