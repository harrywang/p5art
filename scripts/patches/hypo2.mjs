export default {
  frames: 480,
  // a centred figure: keep the area
  adapt: 'area',
  patches: [
    // the figure's coordinates are fixed: on a reshaped canvas, centre the original 800x800 frame and scale it to fit (none of this runs at 800x800)
    ['  p.draw = function() {\n    for (let i = 0; i < 50; i++) {', '  p.draw = function() {\n    if (p.width !== 800 || p.height !== 800) { p.resetMatrix(); const s = Math.min(p.width / 800, p.height / 800); p.translate(p.width / 2, p.height / 2); p.scale(s); p.translate(-400, -400); }\n    for (let i = 0; i < 50; i++) {'],
    // p5 draws each ~1.8px segment as its own round-capped line, so ~1.5 stack per pixel (effective alpha ~190);
    // the SVG merges them into one polyline drawn once, so raise the alpha to match the look
    ['    p.stroke(0, 150);', '    p.stroke(0, 190);'],
  ],
};
