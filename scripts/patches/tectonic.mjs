// Adapts by area: columns of stacked blocks, 120px wide at a 190px pitch, each column as tall as
// the canvas allows (the sketch already uses p.height). The column count follows the width and
// the columns are centred (6 at x 65 on the original 1200 × 1800). Off the original size more
// blocks are made (after the original 70, so those stay the same) to fill the extra columns,
// and blocks past the last column are skipped.
const ORIG = 'p.width === 1200 && p.height === 1800';
const NCOLS = 'Math.max(1, Math.floor((p.width - 60) / 190))';
export default {
  adapt: 'area',
  patches: [
    ['    for (var i = 0; i < number_of_blocks; i++) {',
     `    if (!(${ORIG})) number_of_blocks = Math.ceil(70 * 1.3 * (${NCOLS} / 6) * ((p.height - 200) / 1600));\n` +
     '    for (var i = 0; i < number_of_blocks; i++) {'],
    ['    let current_height = 0;\n    p.translate(65, p.height - 65);',
     `    let current_height = 0;\n    const ncols = ${NCOLS}, orig = ${ORIG};\n    let col = 0;\n` +
     '    p.translate((p.width - (ncols * 190 - 70)) / 2, p.height - 65);'],
    ['        display_block(block, index);\n        p.translate(0, -block_height);\n        current_height += block_height;',
     '        if (orig || col < ncols) display_block(block, index);\n        p.translate(0, -block_height);\n        current_height += block_height;'],
    ['        p.translate(190, current_height);\n        display_block(block, index);',
     '        p.translate(190, current_height);\n        col++;\n        if (orig || col < ncols) display_block(block, index);'],
  ],
};
