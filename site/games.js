// Game list. One object per game; order here = order on the page.
// play:   the game's web build page (games/<slug>/index.html)
// color:  folder tab / icon colour (one of the CSS names: yellow, pink, purple, green, lime, sand)
// icon:   icon name drawn by app.js (cat, run, flame, bike)
// meta:   genre name shown next to the icon (genre only, user 2026-12-02)
// closeAt: where the × sits on phones, a corner the game leaves free: tl, tr, tc (default), bl
// landscape: true for games played sideways (portrait phones get a 'rotate' note in the popup)
window.GAMES = [
  {
    title: '쭉쭉냥',
    color: 'yellow',
    icon: 'cat',
    meta: ['퍼즐'],
    play: 'games/zzukzzuk-nyang/index.html',
    closeAt: 'tl',
  },
  {
    title: '니아런',
    color: 'purple',
    icon: 'run',
    meta: ['러너'],
    play: 'games/nia-run/index.html',
    closeAt: 'bl',
  },
  {
    title: '치킨 파이어',
    color: 'pink',
    icon: 'flame',
    meta: ['서바이벌'],
    landscape: true,
    play: 'games/chicken-fire/index.html',
  },
  {
    title: '매그너스 라이더',
    color: 'green',
    icon: 'bike',
    meta: ['레이싱'],
    landscape: true,
    play: 'games/magnus-rider/index.html',
    closeAt: 'tr',
  },
];
