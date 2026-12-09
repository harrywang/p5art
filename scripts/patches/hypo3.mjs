export default {
  frames: 300,
  // a centred figure: keep the area
  adapt: 'area',
  patches: [
    // p5 draws each ~0.3px segment as its own round-capped line, so ~4 overlap per pixel (effective alpha ~70);
    // the SVG merges them into one polyline drawn once, so raise the alpha to match the look
    ['    p.stroke(0, 0, 255, 20);', '    p.stroke(0, 0, 255, 70);'],
    // p5 resets the transform before every draw(); the shim does not, so the translate would compound.
    // The figure's coordinates are fixed: on a reshaped canvas, centre the original 1400x1000 frame and scale it to fit (none of this runs at 1400x1000)
    ['    p.translate(300, -350);', '    p.resetMatrix();\n    if (p.width !== 1400 || p.height !== 1000) { const s = Math.min(p.width / 1400, p.height / 1000); p.translate(p.width / 2, p.height / 2); p.scale(s); p.translate(-700, -500); }\n    p.translate(300, -350);'],
  ],
};
