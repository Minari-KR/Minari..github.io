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

function openGame({ title, play, landscape, wide, closeAt }) {
  prefetchStop.abort(); // give the whole connection to this game
  gameFrame.title = title;
  gameDialog.classList.toggle('land', !!landscape); // !!: toggle(x, undefined) would flip it // CSS asks portrait phones to rotate
  gameDialog.dataset.close = closeAt || 'tc';
  gameDialog.style.setProperty('--ar', landscape || wide ? '16 / 9' : '9 / 16'); // PC popup takes the game's shape (CSSOM is CSP-safe)
  gameDialog.showModal(); // before loading: Unity sizes its canvas at start, a hidden 0x0 frame would stay wrong
  setFrame(play);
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
  cube: '<path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5"/><path d="M12 12l8 -4.5"/><path d="M12 12l0 9"/><path d="M12 12l-8 -4.5"/>',
  film: '<path d="M4 4m0 2a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z"/><path d="M8 4l0 16"/><path d="M16 4l0 16"/><path d="M4 8l4 0"/><path d="M4 16l4 0"/><path d="M4 12l16 0"/><path d="M16 8l4 0"/><path d="M16 16l4 0"/>',
  sheet: '<path d="M4 4m0 1a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z"/><path d="M14 4m0 1a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z"/><path d="M4 14m0 1a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z"/><path d="M14 14m0 1a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z"/>',
};

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
}

function card(game) {
  const li = el('li', `card c-${game.color || 'sand'}`);
  const verb = game.wide ? '보기' : '플레이'; // works are looked at, games are played
  const a = el('a', 'folder');
  if (game.play) {
    a.href = game.play;
    a.setAttribute('aria-label', `${game.title} ${verb}`);
    a.addEventListener('click', (e) => { e.preventDefault(); openGame(game); });
  } else a.setAttribute('aria-disabled', 'true'); // no href: a click must not jump to the top of the page

  const icon = el('span', 'icon');
  icon.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[game.icon] || ''}</svg>`; // ICONS is ours, not user text
  const meta = el('span', 'meta');
  for (const line of game.meta || []) meta.append(el('span', '', line));
  if (!game.play) meta.append(el('span', 'soon', '준비 중'));
  const title = el('strong', 'title', game.title);
  const play = el('span', 'play', game.play ? `${verb} ▶` : '');
  a.append(el('span', 'tab'), icon, meta, title, play);
  li.append(a);

  li.dataset.name = game.title.toLowerCase();
  return li;
}

grid.append(...window.GAMES.map(card));
document.getElementById('works').append(...window.WORKS.map(card));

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
  const note = el('p', 'notice', '게임과 3D 모델링은 파일로 직접 열면 실행되지 않습니다. https://minari-kr.github.io/ 에서 열어 주세요.');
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
        let res = await get(`${m[1]}.${f}${f === 'loader.js' ? '' : '.unityweb'}`); // gzip builds
        if (res.status === 404) res = await get(`${m[1]}.${f}`);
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
