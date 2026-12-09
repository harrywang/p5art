import fs from 'node:fs';
import { Resvg } from '@resvg/resvg-js';
const [dir, out, ...names] = process.argv.slice(2);
const C = 6, W = 260, H = 210;
let body = '';
names.forEach((n, i) => {
  const x = (i % C) * W, y = Math.floor(i / C) * H;
  const b64 = fs.readFileSync(`${dir}/${n}.png`).toString('base64');
  body += `<image x="${x+4}" y="${y+4}" width="${W-8}" height="${H-30}" preserveAspectRatio="xMidYMid meet" href="data:image/png;base64,${b64}"/><text x="${x+W/2}" y="${y+H-10}" font-size="13" font-family="Helvetica" text-anchor="middle">${n}</text>`;
});
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${C*W} ${Math.ceil(names.length/C)*H}"><rect width="100%" height="100%" fill="#fff"/>${body}</svg>`;
fs.writeFileSync(out, new Resvg(svg, { fitTo: { mode: 'width', value: C*W }, font: { loadSystemFonts: true } }).render().asPng());
