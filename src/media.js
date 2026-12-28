import { spawn } from 'node:child_process';
import { mkdirSync, renameSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';

export function current(source, target) {
  const stat = statSync(target, { throwIfNoEntry: false });
  return stat?.size > 0 && stat.mtimeMs >= statSync(source).mtimeMs;
}

// Share completed previews between local browsing and static builds. Never serve
// a partial encode, even when two requests arrive for the same film.
const pending = new Map();
let queue = Promise.resolve();
function convert(source, target, args) {
  if (current(source, target)) return Promise.resolve(target);
  if (pending.has(target)) return pending.get(target);
  const temp = target + '.' + process.pid + path.extname(target);
  const job = queue.then(async () => {
    mkdirSync(path.dirname(target), { recursive: true });
    await new Promise((resolve, reject) => {
      const ff = spawn('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-i', source, ...args, '-movflags', '+faststart', temp],
        { stdio: ['ignore', 'ignore', 'inherit'] });
      ff.on('error', reject);
      ff.on('close', code => code === 0 ? resolve() : reject(new Error('Could not encode ' + target)));
    });
    renameSync(temp, target);
    return target;
  }).finally(() => {
    pending.delete(target);
    rmSync(temp, { force: true });
  });
  pending.set(target, job);
  queue = job.catch(() => {});
  return job;
}

export function preview(out, dist, id) {
  return convert(path.join(out, id + '.mp4'), path.join(dist, 'previews', id + '.mp4'),
    ['-an', '-vf', 'fps=18,scale=480:-2:flags=lanczos,setsar=1', '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p', '-preset', 'fast', '-crf', '24', '-maxrate', '950k', '-bufsize', '1900k']);
}

export function audio(out, dist, id) {
  return convert(path.join(out, id + '.mp4'), path.join(dist, 'sound', id + '.m4a'),
    ['-map', '0:a:0', '-c:a', 'copy']);
}
