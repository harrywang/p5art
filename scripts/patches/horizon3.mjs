export default {
  // a landscape running along x (every position already follows p.width / p.height): keep the height, widen or narrow it
  adapt: 'height',
  patches: [
    // 8-bit browser compositing (GPU) loses hue over hundreds of ~1% layers and turns them gray: draw every 3rd layer at 3x the alpha (same random steps, same density)
    ['p.fill(p.random(360),100,80, .01);', 'p.fill(p.random(360),100,80, .03);'],
    ['        display();', '        if (i % 3 === 2) display();'],
  ],
};
