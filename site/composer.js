import { soundtrack } from '/src/core/audio.js';

// Composes in the background, so the scene keeps moving meanwhile.
onmessage = ({ data: { score, recipe } }) => {
  const wav = soundtrack(score, recipe);
  postMessage(wav, [wav.buffer]);
};
