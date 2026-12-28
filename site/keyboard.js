// A keyboard-operated pointer in the same normalized coordinates as createLive.
export function keyboard(canvas, cursor, live, wake) {
  const { mouse, asp, clamp } = live.L;
  const directions = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  let x = 0, y = 0, held = false, dragging = false;

  function point() {
    Object.assign(mouse, { x, y, want: 1 });
    cursor.hidden = false;
    cursor.style.left = (x + 1) * 50 + '%';
    cursor.style.top = (1 - y) * 50 + '%';
  }
  function release(cancel = false) {
    if (held) live.release(x, y, cancel);
    held = dragging = false;
    cursor.classList.remove('held');
  }
  function reset() {
    release(true);
    cursor.hidden = true;
    mouse.want = 0;
  }
  canvas.addEventListener('blur', reset);
  canvas.addEventListener('pointerdown', reset, { capture: true });
  canvas.addEventListener('pointermove', () => {
    if (!held) cursor.hidden = true;
  });
  canvas.addEventListener('keydown', event => {
    if (event.metaKey || event.altKey || event.ctrlKey) return;
    const key = event.key, direction = directions[key];
    const view = live.view;
    if (direction) {
      const step = event.shiftKey ? .14 : .032;
      x = clamp(x + direction[0] * step / asp, -.99, .99);
      y = clamp(y + direction[1] * step, -.99, .99);
      point();
      if (held) {
        dragging ||= live.begin();
        if (dragging) live.dragTo(x, y);
      }
    } else if (key === ' ' || key === 'Enter') {
      event.preventDefault();
      if (held || event.repeat) return;
      point();
      live.press(x, y);
      held = true;
      cursor.classList.add('held');
    } else if (key === '0') live.resetView();
    else if (key === '+' || key === '=') view.zoom = Math.min(4, view.zoom * 1.15);
    else if (key === '-') view.zoom = Math.max(.7, view.zoom / 1.15);
    else if (key === 'w' || key === 's') view.el = clamp(view.el + (key === 'w' ? 5 : -5), -25, 55);
    else if (key === 'a' || key === 'd') {
      const limit = { caravan: 24, walkup: 42, clockwork: 48, reef: 32, falls: 55 }[live.loop.place.id] ?? Infinity;
      view.az = clamp(view.az + (key === 'a' ? -5 : 5), -limit, limit);
    } else return;
    event.preventDefault();
    wake();
  });
  canvas.addEventListener('keyup', event => {
    if (event.key === ' ' || event.key === 'Enter') release();
  });
}
