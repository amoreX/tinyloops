/** The soundtrack of a generated film, as the bytes of a WAV file. */
export function compose({ score, recipe }) {
  return new Promise((ok, no) => {
    const worker = new Worker('/site/composer.js', { type: 'module' });
    worker.onmessage = ({ data }) => {
      worker.terminate();
      ok(data.buffer);
    };
    worker.onerror = event => {
      worker.terminate();
      no(new Error(event.message || 'Could not compose'));
    };
    worker.postMessage({ score, recipe: { seed: recipe.seed, seconds: recipe.seconds } });
  });
}
