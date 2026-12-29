import { execFileSync } from 'node:child_process';
import { createWriteStream, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

/*
 * The finished films are too big for the repository, so they live in its "films" release.
 *   node bin/films.mjs get    unpacks them into out/ and dist/, so the site builds without rendering
 *   node bin/films.mjs put    uploads the films in the last `npm run site`
 */
const REPO = 'amoreX/tinyloops', TAG = 'films', NAME = 'films.tar';
const root = fileURLToPath(new URL('../', import.meta.url));
const temp = mkdtempSync(path.join(os.tmpdir(), 'tinyloops-')), file = path.join(temp, NAME);
const run = (command, ...args) => execFileSync(command, args,
  { cwd: root, stdio: 'inherit', env: { ...process.env, COPYFILE_DISABLE: '1' } });

try {
  if (process.argv[2] === 'get') {
    const url = `https://github.com/${REPO}/releases/download/${TAG}/${NAME}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Could not get ${url}: ${response.status}`);
    await pipeline(Readable.fromWeb(response.body), createWriteStream(file));
    run('tar', '-xf', file); // keeps file times, so nothing needs encoding again
  } else if (process.argv[2] === 'put') {
    const films = JSON.parse(readFileSync(path.join(root, 'dist/films.json'), 'utf8'));
    const files = films.flatMap(({ id }) => [`out/${id}.json`, `out/${id}.jpg`, `out/${id}.mp4`,
      `dist/previews/${id}.mp4`, `dist/sound/${id}.m4a`]).filter(f => existsSync(path.join(root, f)));
    run('tar', '-cf', file, ...files);
    run('gh', 'release', 'upload', TAG, file, '--clobber', '--repo', REPO);
  } else {
    throw new Error('Use get or put');
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
