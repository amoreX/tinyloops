import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { catalog } from '../src/catalog.js';
import { audio, current, preview } from '../src/media.js';
import { forWeb } from '../src/server.js';

const { values: { url } } = parseArgs({ options: { url: { type: 'string' } } });
const site = url === undefined ? null : new URL(url);
if (site && (!['https:', 'http:'].includes(site.protocol) || site.href !== site.origin + '/')) {
  throw new Error('--url must be an HTTP or HTTPS site origin without a path, credentials, query or fragment');
}

const root = fileURLToPath(new URL('../', import.meta.url));
const out = path.join(root, 'out'), dist = path.join(root, 'dist');
const films = catalog(out);
const manifest = path.join(dist, 'films.json');
const previous = existsSync(manifest) ? readFileSync(manifest, 'utf8') : '[]';

function copy(src, dest = src) {
  const from = path.join(root, src), to = path.join(dist, dest);
  if (src.startsWith('src/')) {
    const code = forWeb(readFileSync(from, 'utf8'));
    if (existsSync(to) && readFileSync(to, 'utf8') === code) return;
    mkdirSync(path.dirname(to), { recursive: true });
    writeFileSync(to, code);
    return;
  }
  if (current(from, to)) return;
  mkdirSync(path.dirname(to), { recursive: true });
  copyFileSync(from, to);
}

// A change of public origin only changes the HTML, even when the source is unchanged.
function page(src) {
  const dest = path.relative('site', src);
  const target = path.join(dist, dest);
  const tags = [];
  if (site) {
    const route = dest.replace(/index\.html$/, '');
    tags.push(`<meta property="og:url" content="${new URL(route, site)}">`);
    // What a link looks like when it is shared. X only shows a large picture when it is asked to.
    tags.push(
      `<meta property="og:site_name" content="tinyloops">`,
      `<meta property="og:image" content="${new URL('/site/card.jpg', site)}">`,
      '<meta property="og:image:type" content="image/jpeg">',
      '<meta property="og:image:width" content="1200">',
      '<meta property="og:image:height" content="630">',
      '<meta property="og:image:alt" content="An infinity loop drawn in eight art styles, with a neon hotel and a sushi bar inside it">',
      '<meta name="twitter:card" content="summary_large_image">',
    );
  }
  // Counts visits on Vercel. The script only exists there, so local pages leave it out.
  if (site) tags.push('<script src="/site/visits.js"></script>', '<script defer src="/_vercel/insights/script.js"></script>');
  const html = readFileSync(path.join(root, src), 'utf8')
    .replace('  <!-- For the published site -->\n', tags.map(tag => '  ' + tag + '\n').join(''));
  if (existsSync(target) && readFileSync(target, 'utf8') === html) return;
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, html);
}

for (const file of readdirSync(path.join(root, 'site'), { recursive: true, withFileTypes: true })) {
  if (!file.isFile()) continue;
  const src = path.relative(root, path.join(file.parentPath, file.name));
  if (src.endsWith('.html')) page(src);
  else copy(src);
}
for (const file of ['index.js', 'names.js', 'live.js', 'embed.js', 'play/index.js', 'play/sfx.js']) copy('src/' + file);
for (const dir of ['src/core', 'src/places', 'src/endless']) {
  for (const file of readdirSync(path.join(root, dir))) {
    if (file.endsWith('.js')) copy(dir + '/' + file);
  }
}
for (const file of ['three.module.js', 'three.core.js']) copy('node_modules/three/build/' + file, 'vendor/' + file);
copy('node_modules/three/LICENSE', 'vendor/LICENSE');

for (const { id, poster } of films) {
  copy('out/' + id + '.mp4');
  if (poster) copy('out/' + id + '.jpg');
  await preview(out, dist, id);
  await audio(out, dist, id);
}

// Remove only obsolete assets that belonged to the previous build.
for (const { id } of JSON.parse(previous)) {
  if (!/^[\w-]+$/.test(id) || films.some(f => f.id === id)) continue;
  for (const name of ['out/' + id + '.mp4', 'out/' + id + '.jpg', 'previews/' + id + '.mp4', 'sound/' + id + '.m4a']) {
    const file = path.join(dist, name);
    if (existsSync(file)) unlinkSync(file);
  }
}
const json = JSON.stringify(films, null, 2) + '\n';
if (previous !== json) writeFileSync(manifest, json);
console.log('Built ' + films.length + ' films in dist/');
