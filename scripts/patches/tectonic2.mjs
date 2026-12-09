// Adapts by width: two columns of 500px blocks at a 570px pitch, as tall as the canvas allows
// (the sketch already uses p.height); the column count follows the width and the columns are
// centred (2 at x 65 on the original 1200 wide).
// The 70 blocks fill ~8 columns but the canvas only shows the first ones; p5 clips the rest,
// the SVG would carry them (1.4 MB) outside the viewBox. Count columns and skip off-canvas ones.
const NCOLS = 'Math.max(1, Math.floor((p.width - 60) / 570))';
export default {
  adapt: 'width',
  patches: [
    // column counter, and centre the columns
    ['    let current_height = 0;\n    p.translate(65, p.height - 65);\n',
     `    let current_height = 0;\n    const ncols = ${NCOLS};\n    let col = 0;\n    p.translate((p.width - (ncols * 570 - 70)) / 2, p.height - 65);\n`],
    // draw a block in the current column only while that column is on the canvas
    ['        display_block(block, index);\n        p.translate(0, -block_height);\n        current_height += block_height;',
     '        if (col < ncols) display_block(block, index);\n        p.translate(0, -block_height);\n        current_height += block_height;'],
    // same for the first block of a new column
    ['        p.translate(570, current_height);\n        display_block(block, index);',
     '        p.translate(570, current_height);\n        col++;\n        if (col < ncols) display_block(block, index);'],
  ],
};
