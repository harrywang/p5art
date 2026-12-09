#!/usr/bin/env node
// Screenshot the original p5 sketches for comparison (dev only; needs a global
// `playwright` and network for p5 from cdnjs):
//   node scripts/reference.mjs <p5ycho dir> <out dir> [seconds] [source...]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const { chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'));

const [root, out, secs = '6', ...only] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const types = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!fs.existsSync(f)) return res.writeHead(404).end();
  // drop analytics so pages load offline-ish
  let body = fs.readFileSync(f);
  if (f.endsWith('.html')) body = body.toString().replace(/<script async src="https:\/\/www.googletagmanager[^<]*<\/script>/, '');
  res.writeHead(200, { 'content-type': types[path.extname(f)] ?? 'application/octet-stream' }).end(body);
});
await new Promise((r) => server.listen(0, r));
const port = server.address().port;
const browser = await chromium.launch();
const dirs = only.length ? only : fs.readdirSync(root).filter((d) => fs.existsSync(path.join(root, d, 'sketch.js')));
for (const d of dirs) {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1200 } });
  try {
    await page.goto(`http://localhost:${port}/${d}/`, { waitUntil: 'load', timeout: 30000 });
    await page.waitForTimeout(Number(secs) * 1000);
    const canvas = await page.$('canvas');
    if (!canvas) throw new Error('no canvas');
    // read the canvas at full resolution rather than a viewport crop
    const data = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/png'));
    fs.writeFileSync(path.join(out, `${d}.png`), Buffer.from(data.split(',')[1], 'base64'));
    console.log(`ok   ${d}`);
  } catch (e) {
    console.log(`FAIL ${d}: ${e.message.split('\n')[0]}`);
  }
  await page.close();
}
await browser.close();
server.close();
