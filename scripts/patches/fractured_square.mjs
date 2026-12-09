export default {
  adapt: 'area',
  patches: [
    // adapt: subdivide the canvas rectangle instead of a fixed 800 px square, so the quadtree fills any frame
    // (cells take the frame's aspect; identical at the original 800 x 800)
    ['      let cur_size = size / p.pow(2, depth);', '      let cur_w = p.width / p.pow(2, depth), cur_h = p.height / p.pow(2, depth);'],
    ['p.rect(0, 0, cur_size-1, cur_size-1);', 'p.rect(0, 0, cur_w-1, cur_h-1);'],
    ['p.translate(-cur_size, -cur_size);', 'p.translate(-cur_w, -cur_h);'],
    ['p.translate(cur_size, 0);', 'p.translate(cur_w, 0);'],
    ['p.translate(-cur_size, cur_size);', 'p.translate(-cur_w, cur_h);'],
  ],
};
