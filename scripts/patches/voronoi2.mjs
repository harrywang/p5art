// The original draws 1000 shrinking circles per tick for ~190 ticks, recolouring every tick, so the result is a
// smooth distance-field glow (~190 layers, ~15 MB as SVG). Here it is terraced into 18 bands, one every 11 ticks.
const STEP = 11;
export default {
  // the points scatter around the centre with spread width/2.5 x height/3 and grow with distance from it: keep the area
  adapt: 'area',
  // brightness reaches 0 at tick 190: with mid-tick colour the last band (tick 187) is black
  frames: Math.floor(190 / STEP) + 1,
  patches: [
    // size only: skip circles that lie wholly outside the canvas (about a fifth of the points do)
    [
      '      if(tick < pnt.dim) {',
      '      let r = (pnt.dim - tick) / 2;\n      if(tick < pnt.dim && pnt.pos.x + r > 0 && pnt.pos.x - r < p.width && pnt.pos.y + r > 0 && pnt.pos.y - r < p.height) {',
    ],
    // each band stands for ticks [tick, tick + STEP): colour it by the middle tick, not the first
    [
      '        p.fill((160 + tick/ 1.8) % 360, 90, 100 - tick / 1.9);',
      `        p.fill((160 + (tick + ${STEP / 2}) / 1.8) % 360, 90, Math.max(0, 100 - (tick + ${STEP / 2}) / 1.9));`,
    ],
    // draw every STEP-th tick only
    ['    tick++;', `    tick += ${STEP};`],
  ],
};
