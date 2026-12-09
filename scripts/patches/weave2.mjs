export default {
  // a fixed 8 px flow grid (3 × 6 blocks) with a 100 px margin: the grid takes its size from the canvas
  adapt: 'area',
  patches: [
    ['p.createCanvas(width, height);', 'p.createCanvas(width, height);\n    width = p.width; height = p.height;\n    flow_width = (width + offset * 2) / flow_cell_size;\n    flow_height = (height + offset * 2) / flow_cell_size;'],
  ],
};
