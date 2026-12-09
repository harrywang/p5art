export default {
  // three washes from the centre (positions follow p.width / p.height) at a fixed deviation: keep the area
  adapt: 'area',
  patches: [
    // 8-bit browser compositing (GPU) loses hue over hundreds of ~1% layers and turns them gray: draw every 3rd layer at 3x the alpha (same random steps, same density)
    ['p.fill(p.random(360),80,60, .01);', 'p.fill(p.random(360),80,60, .03);', 'all'],
    ['      display();', '      if (i % 3 === 2) display();', 'all'],
    // the third wash is turned a quarter: its x runs along the canvas height and it fills to width/2, so on a
    // non-square canvas swap the sides it spans (the same numbers on a square one)
    ['  let current;', '  let current;\n  let swap = false;\n  const span = () => (swap ? p.height : p.width), reach = () => (swap ? p.width : p.height);'],
    ['    init(); \n    p.rotate(p.PI / 2);', '    swap = true;\n    init(); \n    p.rotate(p.PI / 2);'],
    ['(i / (initial_size - 1)) * p.width - (p.width/2)', '(i / (initial_size - 1)) * span() - (span()/2)'],
    ['    p.vertex(p.width/2,p.height/2);\n    p.vertex(-p.width/2,p.height/2);', '    p.vertex(span()/2,reach()/2);\n    p.vertex(-span()/2,reach()/2);'],
  ],
};
