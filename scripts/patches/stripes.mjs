export default {
  adapt: 'area',
  // clear() + stripes advance each frame; rows fill the sphere by ~1000 frames, 1500 is well into the steady state
  frames: 1500,
  patches: [
    // p5 resets the transform before each draw(); the runner does not yet, so translate() piled up off-canvas
    ['    p.clear();\n', '    p.clear();\n    p.resetMatrix();\n'],
    // adapt: the sphere is scaled with the short side (no-op at the original 850 x 850)
    ['    p.translate(p.width / 2, p.height / 2);', '    p.translate(p.width / 2, p.height / 2);\n    if (p.width !== 850 || p.height !== 850) p.scale(Math.min(p.width, p.height) / 850);'],
  ],
};
