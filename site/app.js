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

// Icons: Tabler Icons outline (https://tabler.io/icons, MIT License, (c) 2020-2024 Pawel Kuna), v3.24.0.
const ICONS = {
  cat: '<path d="M20 3v10a8 8 0 1 1 -16 0v-10l3.432 3.432a7.963 7.963 0 0 1 4.568 -1.432c1.769 0 3.403 .574 4.728 1.546l3.272 -3.546z"/><path d="M2 16h5l-4 4"/><path d="M22 16h-5l4 4"/><path d="M12 16m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/><path d="M9 11v.01"/><path d="M15 11v.01"/>',
  run: '<path d="M13 4m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/><path d="M4 17l5 1l.75 -1.5"/><path d="M15 21l0 -4l-4 -3l1 -6"/><path d="M7 12l0 -3l5 -1l3 3l3 1"/>',
  flame: '<path d="M12 10.941c2.333 -3.308 .167 -7.823 -1 -8.941c0 3.395 -2.235 5.299 -3.667 6.706c-1.43 1.408 -2.333 3.621 -2.333 5.588c0 3.704 3.134 6.706 7 6.706s7 -3.002 7 -6.706c0 -1.712 -1.232 -4.403 -2.333 -5.588c-2.084 3.353 -3.257 3.353 -4.667 2.235"/>',
  bike: '<path d="M5 16m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"/><path d="M19 16m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"/><path d="M7.5 14h5l4 -4h-10.5m1.5 4l4 -4"/><path d="M13 6h2l1.5 3l2 4"/>',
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
