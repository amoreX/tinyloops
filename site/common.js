export const $ = id => document.getElementById(id);
export const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export const filmLink = film => '/film/?id=' + encodeURIComponent(film.id);

export function message(text = '', action, callback) {
  $('message').replaceChildren(text);
  if (action) {
    const button = document.createElement('button');
    button.textContent = action;
    button.onclick = callback;
    $('message').append(button);
    window.loader?.done(); // something needs saying
  }
}

export async function loadFilms() {
  try {
    const response = await fetch('/films.json');
    if (!response.ok) throw new Error(response.statusText);
    const films = await response.json();
    if (!Array.isArray(films)) throw new Error('Invalid film library');
    message(films.length ? '' : 'No films yet.');
    return films;
  } catch {
    message('Couldn’t load the films.', 'Try again', () => location.reload());
    return [];
  }
}

/** Copies text and says so on the button. Where that isn't allowed, shows it to copy by hand. */
export async function copy(button, text, ask) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    prompt(ask, text.replace(/\s*\n\s*/g, ' '));
    return;
  }
  const label = button.dataset.label ??= button.textContent;
  button.textContent = 'Copied';
  clearTimeout(button.back);
  button.back = setTimeout(() => { button.textContent = label; }, 2000);
}
