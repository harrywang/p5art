// The animation draws ~87k shrinking circles (9 MB of SVG); striding the ticks leaves saw-toothed edges.
// Its finished picture is simple and exact to compute: each point ends up owning the pixels where
// (dim - 2 * distance) is largest, an additively weighted Voronoi cell, star-shaped around the point.
// Draw those cells as polygons in one frame instead (same colours, same order).
const RAYS = 720; // samples per cell; vertices that add < 0.3px are then dropped
export default {
  // the points scatter around the centre with spread width/4 x height/4 and grow with distance from it: keep the area
  adapt: 'area',
  frames: 1,
  patches: [
    [
      `    points.forEach(function(pnt) {
      if(tick < pnt.dim) {
        p.fill((hue_offset + pnt.hue) % 360, 75, 90);
        p.ellipse(pnt.pos.x, pnt.pos.y, pnt.dim - tick);
      }
    }, this);
    tick++;`,
      `    points.forEach(function(pnt) {
      // distance from pnt to its cell edge along each ray (capped by its first, largest circle);
      // +1px overlap so neighbouring cells leave no hairline gaps
      let cell = [];
      for (let a = 0; a < ${RAYS}; a++) {
        let ux = Math.cos((a / ${RAYS}) * p.TWO_PI), uy = Math.sin((a / ${RAYS}) * p.TWO_PI);
        let s = pnt.dim / 2;
        for (let q of points) {
          if (q === pnt) continue;
          let dx = q.pos.x - pnt.pos.x, dy = q.pos.y - pnt.pos.y, c = (q.dim - pnt.dim) / 2;
          let den = dx * ux + dy * uy + c;
          if (den > 0) s = Math.min(s, (dx * dx + dy * dy - c * c) / (2 * den));
        }
        if (s <= 0) return; // swallowed by a bigger neighbour's circles
        cell.push([pnt.pos.x + ux * (s + 1), pnt.pos.y + uy * (s + 1)]);
      }
      // keep only the vertices needed to stay within 0.3px of every ray sample
      let kept = [cell[0]], anchor = 0;
      for (let e = 2; e <= cell.length; e++) {
        let [ax, ay] = cell[anchor], [bx, by] = cell[e % cell.length], tol = 0.3 * Math.hypot(bx - ax, by - ay);
        for (let m = anchor + 1; m < e; m++) {
          if (Math.abs((bx - ax) * (ay - cell[m][1]) - (ax - cell[m][0]) * (by - ay)) > tol) { anchor = e - 1; kept.push(cell[anchor]); break; }
        }
      }
      p.fill((hue_offset + pnt.hue) % 360, 75, 90);
      p.beginShape();
      kept.forEach((v) => p.vertex(v[0], v[1]));
      p.endShape(p.CLOSE);
    }, this);
    p.noLoop();`,
    ],
  ],
};
