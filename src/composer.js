import { parentPort } from 'node:worker_threads';
import { PLACES } from './index.js';
import { soundtrack } from './core/audio.js';

// Composes off the main thread, so the server keeps answering meanwhile.
parentPort.on('message', ({ key, recipe }) => {
  try {
    parentPort.postMessage({ key, wav: soundtrack(PLACES[recipe.place], recipe) });
  } catch (error) {
    parentPort.postMessage({ key, error: error.message });
  }
});
