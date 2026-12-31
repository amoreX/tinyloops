#!/usr/bin/env node
// Draws site/card.jpg, the picture that comes with a link to the site: the loader's loop, once
// round through all its styles, with a film in each hole. Needs those films' posters in out/.
//   node bin/card.mjs
import { writeFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';
import { ROOT, serve } from '../src/server.js';

const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const server = await serve({ port: 0 });
const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1200, height: 630 });
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]); // the loader itself stays off
  await page.goto(`http://localhost:${server.port}/gallery/render.html`);
  await page.addScriptTag({ url: '/site/loader.js' });
  const card = await page.evaluate(async () => {
    const W = 1200, H = 630, size = 624;
    const films = [['/out/04-walk-up.jpg', 1.9], ['/out/13-let-him-cook.jpg', 1.9]]; // and how wide each is
    const load = src => new Promise((ok, no) => Object.assign(new Image(), { src, onload() { ok(this); }, onerror: no }));
    const sheet = document.createElement('canvas');
    // Everything is drawn at twice the size, then halved.
    sheet.width = W * 2; sheet.height = H * 2;
    const ink = sheet.getContext('2d');
    ink.scale(2, 2);
    ink.fillStyle = '#faf9f6';
    ink.fillRect(0, 0, W, H);
    ink.translate(W / 2, 268);

    // The loader's infinity sign, in its own units: two circles C from the middle, R across.
    const C = 1.42, R = 1, FAT = .33, unit = size * .84 / 2.78;
    const f = Math.asin(R / C), L = Math.sqrt(C * C - R * R), end = Math.PI / 2 + f, whole = 4 * L + 4 * R * end;
    const road = new Path2D();
    road.moveTo(0, 0);
    road.arc(C, 0, R, -end, end);
    road.lineTo(0, 0);
    road.arc(-C, 0, R, Math.PI + end, Math.PI - end, true);
    road.closePath();

    // The films, seen through the holes.
    for (const [side, [src, wide]] of films.entries()) {
      const image = await load(src), way = side ? 1 : -1;
      ink.save();
      ink.scale(unit, unit);
      const hole = new Path2D();
      hole.moveTo(0, 0);
      if (way > 0) hole.arc(C, 0, R, -end, end); else hole.arc(-C, 0, R, Math.PI + end, Math.PI - end, true);
      hole.closePath();
      ink.clip(hole);
      const tall = wide * image.height / image.width;
      ink.drawImage(image, way * C - wide / 2, -tall / 2, wide, tall);
      ink.restore();
    }

    // One stretch of the road in each style. The stretch that crosses on top goes last.
    window.requestAnimationFrame = () => 0;
    const styles = [2, 0, 6, 1, 4, 7, 5, 3], stretch = whole / styles.length, loop = document.createElement('canvas');
    loop.width = size * 4; loop.height = size * 2;
    const all = loop.getContext('2d');
    for (const i of [1, 2, 3, 4, 5, 6, 7, 0]) {
      const canvas = document.createElement('canvas');
      const flight = loader.fly(canvas, { width: size * 2, height: size, dpr: 1, least: 1, seed: 1 }, () => {});
      canvas.width = size * 4; canvas.height = size * 2;
      flight.set('size', canvas.width, canvas.height);
      flight.set('unit', 2);
      flight.set('bare', styles[i] + 1);
      canvas.getContext('webgl').viewport(0, 0, canvas.width, canvas.height);
      flight.show(1.06, 1);
      const part = document.createElement('canvas');
      part.width = canvas.width; part.height = canvas.height;
      const cut = part.getContext('2d');
      cut.translate(size * 2, size);
      cut.scale(unit * 2, unit * 2);
      cut.lineWidth = FAT * 2;
      cut.setLineDash([stretch * 1.002, whole - stretch * 1.002]);
      cut.lineDashOffset = stretch / 2 - i * stretch; // the first is centred on the crossing
      cut.stroke(road);
      cut.setTransform(1, 0, 0, 1, 0, 0);
      cut.globalCompositeOperation = 'source-in';
      cut.drawImage(canvas, 0, 0);
      all.drawImage(part, 0, 0);
    }
    ink.save();
    ink.shadowColor = '#201f1c55'; ink.shadowBlur = 50; ink.shadowOffsetY = 26;
    ink.drawImage(loop, -size, -size / 2, size * 2, size);
    ink.restore();
    ink.setTransform(2, 0, 0, 2, 0, 0);
    ink.drawImage(await load('/site/wordmark.svg'), W / 2 - 120, 556, 240, 240 * 48 / 211);

    const card = document.createElement('canvas');
    card.width = W; card.height = H;
    const last = card.getContext('2d');
    last.imageSmoothingQuality = 'high';
    last.drawImage(sheet, 0, 0, W, H);
    return card.toDataURL('image/jpeg', .9);
  });
  writeFileSync(ROOT + '/site/card.jpg', Buffer.from(card.split(',')[1], 'base64'));
} finally {
  await browser.close();
  server.close();
}
