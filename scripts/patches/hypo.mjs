export default {
  // ~one full turn of wheel b (2π / (0.007/30) / 80 steps per frame ≈ 337 frames): a closed ring
  frames: 340,
  // a centred figure: keep the area
  adapt: 'area',
  patches: [
    // the figure's coordinates are fixed: on a reshaped canvas, centre the original 800x800 frame and scale it to fit (none of this runs at 800x800)
    ['  p.draw = function() {\n    for (let i = 0; i < 80; i++) {', '  p.draw = function() {\n    if (p.width !== 800 || p.height !== 800) { p.resetMatrix(); const s = Math.min(p.width / 800, p.height / 800); p.translate(p.width / 2, p.height / 2); p.scale(s); p.translate(-400, -400); }\n    for (let i = 0; i < 80; i++) {'],
    // p5 draws each ~0.15px segment as its own round-capped line, so ~8 stack per pixel and the ink reads as
    // solid black; the SVG merges them into one polyline drawn once, so use the stacked colour. (250, not 255:
    // svg.js chains connected translucent lines as one polyline but writes opaque ones as separate M..l pieces, +70% size)
    ['    p.stroke(0, 150);', '    p.stroke(0, 250);'],
  ],
};
