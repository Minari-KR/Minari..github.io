// Game list. One object per game; order here = order on the page.
// play:   the game's web build page (games/<slug>/index.html)
// color:  folder tab / icon colour (one of the CSS names: yellow, pink, purple, green, lime, sand)
// icon:   icon name drawn by app.js (cat, run, flame, bike)
// meta:   short lines under the icon (genre, screen orientation)
// closeAt: where the × sits on phones, a corner the game leaves free: tl, tr, tc (default), bl
// landscape: true for games played sideways (portrait phones get a 'rotate' note in the popup)
window.GAMES = [
  {
    title: '쭉쭉냥',
    color: 'yellow',
    icon: 'cat',
    meta: ['고양이 퍼즐', '세로 화면'],
    play: 'games/zzukzzuk-nyang/index.html',
    closeAt: 'tl',
  },
  {
    title: '니아런',
    color: 'purple',
    icon: 'run',
    meta: ['3줄 달리기', '세로 화면'],
    play: 'games/nia-run/index.html',
    closeAt: 'bl',
  },
  {
    title: '치킨 파이어',
    color: 'pink',
    icon: 'flame',
    meta: ['아레나 생존', '가로 화면'],
    landscape: true,
    play: 'games/chicken-fire/index.html',
  },
  {
    title: '매그너스 라이더',
    color: 'green',
    icon: 'bike',
    meta: ['1:1 레이스', '가로 화면'],
    landscape: true,
    play: 'games/magnus-rider/index.html',
    closeAt: 'tr',
  },
];
