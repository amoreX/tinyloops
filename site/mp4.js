import { createLoop } from '/src/index.js';

/*
 * Makes the MP4 of a generated film in the browser: draws every frame at full size, encodes
 * it with WebCodecs, and writes the file. H.264 with AAC, or Opus where a browser has no AAC.
 */
export const canMake = 'VideoEncoder' in window && 'AudioEncoder' in window;

export async function makeMp4(recipe, wav, progress) {
  const audio = await encodeAudio(recipe, wav);
  const video = await encodeVideo(recipe, progress);
  return new Blob([write(video, audio)], { type: 'video/mp4' });
}

// ---- encoding ---------------------------------------------------------------

function collector(Encoder) {
  const track = { samples: [], config: null };
  let failed;
  const encoder = new Encoder({
    output(chunk, meta) {
      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      track.samples.push({ data, key: chunk.type === 'key', time: chunk.timestamp, length: chunk.duration });
      if (meta?.decoderConfig) track.config = meta.decoderConfig;
    },
    error(error) { failed = error; },
  });
  return { encoder, track, check() { if (failed) throw failed; } };
}

async function encodeVideo(recipe, progress) {
  const canvas = document.createElement('canvas'), loop = createLoop(canvas, recipe);
  try {
    const { width, height } = loop, { fps } = recipe, count = Math.round(recipe.seconds * fps);
    const settings = { width, height, framerate: fps, bitrate: 12e6, avc: { format: 'avc' } };
    let config;
    for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42e028']) {
      const answer = await VideoEncoder.isConfigSupported({ ...settings, codec }).catch(() => null);
      if (answer?.supported) { config = answer.config; break; }
    }
    if (!config) throw new Error('This browser can’t make MP4 files.');
    const { encoder, track, check } = collector(VideoEncoder);
    encoder.configure(config);
    loop.draw(0);
    for (let i = 0; i < count; i++) {
      loop.draw(i / count);
      const frame = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
      encoder.encode(frame, { keyFrame: i % (fps * 2) === 0 });
      frame.close();
      progress((i + 1) / count);
      do await new Promise(ok => setTimeout(ok)); while (encoder.encodeQueueSize > 4 && encoder.state === 'configured');
      check();
    }
    await encoder.flush();
    check();
    encoder.close();
    if (track.samples.length !== count) throw new Error('Some frames went missing.');
    return { ...track, width, height, fps };
  } finally {
    loop.dispose();
  }
}

async function encodeAudio({ seconds }, wav) {
  for (const [codec, rate] of [['mp4a.40.2', 44100], ['opus', 48000]]) {
    const config = { codec, sampleRate: rate, numberOfChannels: 2, bitrate: 192000 };
    if (!(await AudioEncoder.isConfigSupported(config).catch(() => null))?.supported) continue;
    const sound = await new OfflineAudioContext(2, Math.round(seconds * rate), rate).decodeAudioData(wav.slice(0));
    const { encoder, track, check } = collector(AudioEncoder);
    encoder.configure(config);
    for (let at = 0; at < sound.length; at += 4096) {
      const count = Math.min(4096, sound.length - at), data = new Float32Array(count * 2);
      for (const c of [0, 1]) data.set(sound.getChannelData(c).subarray(at, at + count), c * count);
      const part = new AudioData({ format: 'f32-planar', sampleRate: rate, numberOfFrames: count, numberOfChannels: 2, timestamp: Math.round(at * 1e6 / rate), data });
      encoder.encode(part);
      part.close();
    }
    await encoder.flush();
    check();
    encoder.close();
    return { ...track, codec, rate };
  }
  return null; // a silent file is better than none
}

// ---- the file: https://en.wikipedia.org/wiki/ISO_base_media_file_format -----

const bytes = value => value instanceof Uint8Array ? value : typeof value === 'string'
  ? Uint8Array.from(value, c => c.charCodeAt(0)) : value instanceof ArrayBuffer ? new Uint8Array(value)
  : ArrayBuffer.isView(value) ? new Uint8Array(value.buffer, value.byteOffset, value.byteLength) : Uint8Array.from(value);
function join(parts) {
  const all = parts.map(bytes), out = new Uint8Array(all.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const part of all) { out.set(part, at); at += part.length; }
  return out;
}
const u16 = n => [n >> 8 & 255, n & 255];
const u32 = n => [n >>> 24, n >> 16 & 255, n >> 8 & 255, n & 255];
const zeros = n => new Uint8Array(n);
const box = (type, ...parts) => { const body = join(parts); return join([u32(body.length + 8), type, body]); };
const full = (type, flags, ...parts) => box(type, u32(flags), ...parts); // version 0
const list = (type, rows) => full(type, 0, u32(rows.length), rows.flat());
const MATRIX = [0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].flatMap(u32);

function runs(values) {
  const out = [];
  for (const v of values) {
    if (out.length && out.at(-1)[1] === v) out.at(-1)[0]++;
    else out.push([1, v]);
  }
  return out;
}

function write(video, audio) {
  const tracks = [videoTrack(video)];
  if (audio) tracks.push(audioTrack(audio));
  const head = box('ftyp', 'isom', u32(512), 'isomiso2avc1mp41');
  // The index comes first and holds file positions, so it is measured before it is filled in.
  const index = start => {
    let at = start;
    const traks = tracks.map((t, i) => { const trak = trackBox(t, i + 1, at); at += t.size; return trak; });
    const ms = Math.round(video.samples.length / video.fps * 1000);
    return box('moov', full('mvhd', 0, zeros(8), u32(1000), u32(ms), u32(0x10000), u16(0x100), zeros(10), MATRIX, zeros(24), u32(tracks.length + 1)), ...traks);
  };
  const moov = index(head.length + index(0).length + 8);
  return join([head, moov, u32(tracks.reduce((n, t) => n + t.size, 8)), 'mdat', ...tracks.flatMap(t => t.samples.map(s => s.data))]);
}

const sizeOf = samples => samples.reduce((n, s) => n + s.data.length, 0);

function videoTrack({ samples, config, width, height, fps }) {
  // Frames are stored in decoding order; `shift` says when each one is shown.
  const scale = fps * 1000, order = samples.map(s => Math.round(s.time * fps / 1e6));
  const late = Math.max(0, ...order.map((shown, i) => i - shown));
  const entry = box('avc1', zeros(6), u16(1), zeros(16), u16(width), u16(height), u32(0x480000), u32(0x480000), u32(0), u16(1), zeros(32), u16(24), u16(0xffff), box('avcC', config.description));
  return {
    samples, size: sizeOf(samples), scale, lengths: samples.map(() => 1000), width, height, entry, late: late * 1000,
    shift: order.some((shown, i) => shown !== i) ? order.map((shown, i) => (shown - i + late) * 1000) : null,
    media: full('vmhd', 1, zeros(8)), kind: 'vide',
  };
}

function audioTrack({ samples, config, codec, rate }) {
  const aac = codec !== 'opus', part = (tag, ...body) => { const b = join(body); return join([[tag, b.length], b]); };
  const setup = aac
    ? full('esds', 0, part(3, u16(2), [0], part(4, [0x40, 0x15], zeros(3), u32(192000), u32(192000), part(5, config.description)), part(6, [2])))
    : box('dOps', [0, 2], u16(312), u32(rate), u16(0), [0]);
  const entry = box(aac ? 'mp4a' : 'Opus', zeros(6), u16(1), zeros(8), u16(2), u16(16), zeros(4), u32(rate * 65536), setup);
  return { samples, size: sizeOf(samples), scale: rate, lengths: samples.map(s => aac ? 1024 : Math.round(s.length * rate / 1e6)), entry, media: full('smhd', 0, zeros(4)), kind: 'soun' };
}

function trackBox(t, id, start) {
  const length = t.lengths.reduce((a, b) => a + b, 0), ms = Math.round(length / t.scale * 1000), picture = t.kind === 'vide';
  const tables = [
    full('stsd', 0, u32(1), t.entry),
    list('stts', runs(t.lengths).map(([n, v]) => [...u32(n), ...u32(v)])),
    ...(t.shift ? [list('ctts', runs(t.shift).map(([n, v]) => [...u32(n), ...u32(v)]))] : []),
    ...(picture ? [list('stss', t.samples.flatMap((s, i) => s.key ? [u32(i + 1)] : []))] : []),
    full('stsc', 0, u32(1), u32(1), u32(t.samples.length), u32(1)),
    full('stsz', 0, u32(0), u32(t.samples.length), t.samples.flatMap(s => u32(s.data.length))),
    full('stco', 0, u32(1), u32(start)),
  ];
  return box('trak',
    full('tkhd', 3, zeros(8), u32(id), zeros(4), u32(ms), zeros(12), u16(picture ? 0 : 0x100), zeros(2), MATRIX, u32((t.width ?? 0) * 65536), u32((t.height ?? 0) * 65536)),
    ...(t.late ? [box('edts', full('elst', 0, u32(1), u32(ms), u32(t.late), u32(0x10000)))] : []),
    box('mdia',
      full('mdhd', 0, zeros(8), u32(t.scale), u32(length), u16(0x55c4), zeros(2)),
      full('hdlr', 0, zeros(4), t.kind, zeros(12), 'tinyloops\0'),
      box('minf', t.media, box('dinf', full('dref', 0, u32(1), full('url ', 1))), box('stbl', ...tables))));
}
