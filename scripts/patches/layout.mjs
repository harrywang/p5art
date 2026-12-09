// Adapts by area: one page split into panels, centred. Its random width and height scale with
// the canvas's (×1 on the original 600 square), so the page takes the frame's shape.
export default {
  adapt: 'area',
  patches: [
    ['    let w = p.random(250, 400);\n    let h = p.random(250, 400);',
     '    let w = p.random(250, 400) * (p.width / 600);\n    let h = p.random(250, 400) * (p.height / 600);'],
  ],
};
