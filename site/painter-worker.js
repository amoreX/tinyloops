import { painter } from './painter.js';

let paint;
try {
  paint = painter(new OffscreenCanvas(1, 1), (id, drawn) => postMessage({ id, drawn }));
  postMessage({ started: true });
} catch (error) {
  postMessage({ started: false, why: error.message });
}
onmessage = ({ data: [name, value] }) => paint?.[name](value);
