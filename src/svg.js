/**
 * Recorded marks → one SVG string. Neighbouring marks with the same paint
 * are merged into one <path>:
 *  - opaque strokes (overlaps of one colour look the same either way),
 *  - opaque rects and ellipses (same winding, so no holes appear),
 *  - translucent strokes only when each segment continues the last one (a
 *    polyline). Separate strokes still stack their alpha, but a polyline paints
 *    its own overlaps once where p5 would darken them; the sketches that depend
 *    on that raise their alpha in scripts/patches/.
 * Every distinct paint becomes one CSS class.
 */

const num = (n) => String(Math.round(n * 1000) / 1000);

function paint(m, mono) {
  const hex = (c) => (mono ? c.gray() : c).hex();
  const css = [];
  if (m.fill) {
    css.push(`fill:${hex(m.fill)}`);
    if (m.fill.a < 1) css.push(`fill-opacity:${num(m.fill.a)}`);
    if (m.kind === 'holes') css.push('fill-rule:evenodd');
  } else css.push('fill:none');
  if (m.stroke) {
    css.push(`stroke:${hex(m.stroke)}`);
    if (m.stroke.a < 1) css.push(`stroke-opacity:${num(m.stroke.a)}`);
    css.push(`stroke-width:${num(m.weight)}`);
    if (m.cap !== 'butt') css.push(`stroke-linecap:${m.cap}`);
    if (m.join !== 'miter') css.push(`stroke-linejoin:${m.join}`);
  }
  if (m.blend) css.push(`mix-blend-mode:${m.blend}`);
  return css.join(';');
}

function mergeable(m) {
  if (m.kind === 'stroke') return m.stroke && !m.fill;
  if (m.kind === 'rect' || m.kind === 'ellipse') return m.fill && !m.stroke && m.fill.a === 1;
  return false;
}

const r2 = (n) => Math.round(n * 100) / 100;

/**
 * The visible window onto a width × height canvas for an output aspect ratio:
 * 'contain' widens it around the canvas (the background extends into the
 * margin), 'cover' narrows it (the edges are cropped), 'none' is the canvas.
 */
export function frame(width, height, aspect, fit) {
  if (fit === 'none' || !aspect) return { x: 0, y: 0, w: width, h: height };
  const wide = width / height > aspect;
  const [w, h] = (fit === 'cover') === wide ? [height * aspect, height] : [width, width / aspect];
  return { x: r2((width - w) / 2), y: r2((height - h) / 2), w: r2(w), h: r2(h) };
}

export function toSVG(ctx, { width, height, outWidth, outHeight, aspect, fit = 'none', background, title, prefix, mono = false }) {
  const classes = new Map();
  const paths = [];
  let last = null; // { key, d, opaque, end }

  const flush = () => {
    if (!last) return;
    let cls = classes.get(last.key);
    if (cls === undefined) classes.set(last.key, (cls = classes.size));
    paths.push(`<path class="${prefix}${cls}" d="${last.d}"/>`);
    last = null;
  };

  for (const m of ctx.marks) {
    if (!m.fill && !m.stroke) continue;
    const key = paint(m, mono);
    if (last && last.key === key && last.merge && mergeable(m)) {
      const connected = m.start && last.end && m.start[0] === last.end[0] && m.start[1] === last.end[1];
      if (m.kind === 'stroke' && m.stroke.a === 1 && connected) {
        last.d += `L${m.end[0]} ${m.end[1]}`;
        last.end = m.end;
        continue;
      }
      if (m.kind !== 'stroke' || m.stroke.a === 1) {
        last.d += m.d;
        last.end = m.end;
        continue;
      }
      if (m.start && last.end && m.start[0] === last.end[0] && m.start[1] === last.end[1]) {
        last.d += `L${m.end[0]} ${m.end[1]}`;
        last.end = m.end;
        continue;
      }
    }
    flush();
    last = { key, d: m.d, merge: mergeable(m), end: m.end };
  }
  flush();

  const css = [...classes].map(([k, i]) => `.${prefix}${i}{${k}}`).join('');
  // blend modes must mix only with the picture, not with the page or any CSS
  // background on the <svg>: isolate an inner group
  const iso = ctx.marks.some((m) => m.blend);
  const v = frame(width, height, aspect, fit);
  const dims = outWidth && outHeight ? ` width="${outWidth}" height="${outHeight}"` : '';
  const bg = background ? `<rect x="${v.x}" y="${v.y}" width="${v.w}" height="${v.h}" fill="${escape(background)}"/>` : '';
  const t = title ? `<title>${escape(title)}</title>` : '';
  // when the view is larger than the canvas, clip the drawing to the canvas as
  // p5 does: only the background extends into the margin, never overflow
  const grows = v.x < 0 || v.y < 0 || v.x + v.w > width || v.y + v.h > height;
  const clip = grows ? `<clipPath id="${prefix}c"><rect width="${width}" height="${height}"/></clipPath>` : '';
  const body = grows ? `<g clip-path="url(#${prefix}c)">${paths.join('')}</g>` : paths.join('');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${v.x} ${v.y} ${v.w} ${v.h}"${dims}>` +
    `${t}<style>${css}</style>${clip}${iso ? '<g style="isolation:isolate">' : ''}${bg}${body}${iso ? '</g>' : ''}</svg>`
  );
}

function escape(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
}
