#!/usr/bin/env node
// Draws site/runners.webp, what a tile shows while it waits, with the loader's own shader:
// eight frames of one lap across, one style per row.
//   node bin/runners.mjs
import { writeFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';
import { ROOT, serve } from '../src/server.js';

const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const server = await serve({ port: 0 });
const browser = await puppeteer.launch({ executablePath: chrome, headless: true });
try {
  const page = await browser.newPage();
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]); // the loader itself stays off
  await page.goto(`http://localhost:${server.port}/gallery/render.html`);
  await page.addScriptTag({ url: '/site/loader.js' });
  const sheet = await page.evaluate(() => {
    const W = 320, H = 160, FRAMES = 8, LAP = .4818;
    // How big a drawn pixel is, for the styles that have them, so that it lands on whole ones.
    const units = [4 / 7, .7, 2 / 3, .7, 3 / 5, 2 / 3, .7];
    const sheet = document.createElement('canvas');
    sheet.width = W * FRAMES;
    sheet.height = H * units.length;
    const ink = sheet.getContext('2d');
    window.requestAnimationFrame = () => 0; // one frame at a time, not in flight
    units.forEach((unit, row) => {
      const canvas = document.createElement('canvas');
      const flight = loader.fly(canvas, { width: W, height: H, dpr: 1, least: 1, seed: 1 }, () => {});
      flight.set('bare', row + 2);
      flight.set('unit', unit);
      for (let i = 0; i < FRAMES; i++) {
        flight.show(1 + LAP * i / FRAMES, 1);
        ink.drawImage(canvas, W * i, H * row);
      }
    });
    return sheet.toDataURL('image/webp', .25);
  });
  writeFileSync(ROOT + '/site/runners.webp', Buffer.from(sheet.split(',')[1], 'base64'));
} finally {
  await browser.close();
  server.close();
}
