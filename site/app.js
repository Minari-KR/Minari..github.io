const grid = document.getElementById('grid');
const gameDialog = document.getElementById('game');
const gameFrame = gameDialog.querySelector('iframe');

// --- Game popup -----------------------------------------------------------------------------------------------

// Back closes the popup instead of leaving the site (on a phone the popup is the whole screen).
let backCloses = false;
addEventListener('popstate', () => {
  backCloses = false;
  if (gameDialog.open) gameDialog.close();
  setFrame('about:blank'); // Forward must not bring a closed game back to life behind the page
});

// location.replace keeps the frame's pages out of browser history: with a plain .src, Back after closing
// reloaded the closed game inside the hidden frame, sound included.
function setFrame(src) {
  gameFrame.contentWindow.location.replace(new URL(src, location.href).href);
}

function openGame(title, src, landscape, closeAt) {
  prefetchStop.abort(); // give the whole connection to this game
  gameFrame.title = title;
  gameDialog.classList.toggle('land', !!landscape); // !!: toggle(x, undefined) would flip it // CSS asks portrait phones to rotate
  gameDialog.dataset.close = closeAt || 'tc';
  gameDialog.style.setProperty('--ar', landscape ? '16 / 9' : '9 / 16'); // PC popup takes the game's shape (CSSOM is CSP-safe)
  gameDialog.showModal(); // before loading: Unity sizes its canvas at start, a hidden 0x0 frame would stay wrong
  setFrame(src);
  history.pushState(null, '');
  backCloses = true;
}

// Close: × button, a click outside, Back, or Esc (built into <dialog>).
gameDialog.querySelector('.close').addEventListener('click', () => gameDialog.close());
gameDialog.addEventListener('click', (e) => { if (e.target === gameDialog) gameDialog.close(); });
gameDialog.addEventListener('close', () => {
  setFrame('about:blank'); // stop the game and its sound
  if (backCloses) { backCloses = false; history.back(); } // drop the entry openGame() added
});
gameFrame.addEventListener('load', () => gameFrame.focus()); // keys go to the game right away

// --- Cards ----------------------------------------------------------------------------------------------------

// Line icons in the reference's style: black 2px strokes on the coloured square.
const ICONS = {
  cat: '<path d="M5 20v-9l-1-6 5 3h6l5-3-1 6v9z"/><circle cx="9.5" cy="13" r=".6"/><circle cx="14.5" cy="13" r=".6"/><path d="M11 16.5h2"/>',
  run: '<circle cx="14" cy="4.5" r="2"/><path d="M9 21l3-6 3 2v4M6 12l3-4h5l3 4 3 1M12 15l-1-7"/>',
  flame: '<path d="M12 21c-4 0-7-2.6-7-6.5 0-4 3.5-6 4-10 2.5 1.5 4 4 4 6 1-1 1.5-2.5 1.5-3.5 2.5 2 4.5 4.5 4.5 7.5 0 3.9-3 6.5-7 6.5z"/>',
  bike: '<circle cx="5.5" cy="16.5" r="3.5"/><circle cx="18.5" cy="16.5" r="3.5"/><path d="M5.5 16.5 9 9h5l4.5 7.5M9 9 7.5 6H5M14 9l2-3h2.5M12 16.5l2-7.5"/>',
};

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

function card(game) {
  const li = el('li', `card c-${game.color || 'sand'}`);
  const a = el('a', 'folder');
  a.href = game.play || '#';
  a.setAttribute('aria-label', `${game.title} 플레이`);
  if (game.play) a.addEventListener('click', (e) => { e.preventDefault(); openGame(game.title, game.play, game.landscape, game.closeAt); });
  else a.setAttribute('aria-disabled', 'true');

  const icon = el('span', 'icon');
  icon.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[game.icon] || ''}</svg>`; // ICONS is ours, not user text
  const meta = el('span', 'meta');
  for (const line of game.meta || []) meta.append(el('span', '', line));
  if (!game.play) meta.append(el('span', 'soon', '준비 중'));
  const title = el('strong', 'title', game.title);
  const play = el('span', 'play', game.play ? '플레이 ▶' : '');
  a.append(el('span', 'tab'), icon, meta, title, play);
  li.append(a);

  li.dataset.name = game.title.toLowerCase();
  return li;
}

grid.append(...window.GAMES.map(card));
document.getElementById('count').textContent = window.GAMES.length;

// --- Search ---------------------------------------------------------------------------------------------------

const q = document.getElementById('q');
const none = document.getElementById('none');
document.querySelector('.search').addEventListener('submit', (e) => { e.preventDefault(); q.focus(); });
q.addEventListener('input', () => {
  const s = q.value.trim().toLowerCase().replace(/\s+/g, '');
  let shown = 0;
  for (const li of grid.children) {
    const hit = li.dataset.name.replace(/\s+/g, '').includes(s);
    li.hidden = !hit;
    shown += hit;
  }
  none.hidden = shown > 0;
});

// Unity web builds cannot load from file:// — send the visitor to the published site.
if (location.protocol === 'file:') {
  const note = el('p', 'notice', '게임은 파일로 직접 열면 실행되지 않습니다. https://minari-kr.github.io/ 에서 열어 주세요.');
  document.querySelector('main').prepend(note);
}

// --- Prefetch -------------------------------------------------------------------------------------------------

// Warm the browser cache with each web build while the visitor browses, so 플레이 loads from disk.
// One file at a time, in list order; it stops as soon as a game is opened.
const prefetchStop = new AbortController();
async function prefetchBuilds() {
  for (const game of window.GAMES) {
    const m = /^games\/([\w-]+)\/index\.html$/.exec(game.play || '');
    if (!m) continue;
    for (const f of ['loader.js', 'framework.js', 'wasm', 'data']) { // uncompressed build names: games/<slug>/Build/<slug>.*
      try {
        const get = (name) => fetch(`games/${m[1]}/Build/${name}`, { signal: prefetchStop.signal, priority: 'low' });
        let res = await get(`${m[1]}.${f}`);
        if (res.status === 404 && f !== 'loader.js') res = await get(`${m[1]}.${f}.unityweb`); // gzip builds
        const reader = res.body.getReader();
        while (!(await reader.read()).done); // read to the end so the browser caches it, without keeping it in memory
      } catch {
        return; // stopped, or offline: the game simply loads when opened
      }
    }
  }
}
// Skip on phones/tablets and data-saver connections.
const skipPrefetch = navigator.connection?.saveData || matchMedia('(pointer: coarse)').matches;
if (!skipPrefetch) addEventListener('load', prefetchBuilds);
