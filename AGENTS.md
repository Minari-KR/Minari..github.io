# Dev Game Site 관리 안내

이 저장소(GitHub `Minari-KR/minari-kr.github.io`)는 2026-12-01부터 **Dev Game Site**입니다. 사용자가 만든 Unity 게임을 브라우저(PC·휴대폰)에서 바로 플레이하는 사이트예요. 공개 주소는 `https://minari-kr.github.io/`, 변경 이력은 `CHANGELOG.md`, 사용자 결정은 `의사결정.md`에 둡니다.

## 예전 모습

- 2026-11-14 ~ 11-30: AI Game Gallery(게임 카드 + 수상 + AI Workflow + 게임 문서). 2026-12-01 사용자 요청("다 빼고 게임만")으로 수상·워크플로우·문서(`site/docs`, `site/awards`, `workflow.*`, `wf-icons`, `thumbs`)와 수상 상세에서만 열던 게임 `reflectory`·`barrel-good-barrel`을 지웠습니다. 되살리려면 이 변경 바로 앞 커밋(`aee7970`)에서 가져옵니다.
- 그 전 포트폴리오는 바탕화면 `Minari-포트폴리오`와 커밋 `98ed65a`까지입니다.

## 구성

| 경로 | 내용 |
|---|---|
| `site/` | 공개되는 파일 전부. 빌드 없이 그대로 올라갑니다 |
| `site/index.html` | 페이지 틀(제목, 검색칸, 카드 자리, 게임 팝업). CSP가 있어 인라인 스크립트·핸들러를 쓰지 않음 |
| `site/style.css` | 네오 브루탈 디자인(레퍼런스 `D:\06_GPT_생성물\이미지\2026-12-01_DevGameSite_레퍼런스\ref.png`, 사용자가 준 Pinterest 핀): 크림 판, 검은 3~4px 테두리, 딱 떨어지는 검은 그림자, 색 탭 폴더 카드. PC는 노란 바탕 + 분홍 원 + 보라 사선 위에 판이 떠 있고, 640px 아래(휴대폰)는 판이 화면 전체 |
| `site/app.js` | 카드 만들기(아이콘은 코드 안 선 그림), 게임 팝업(뒤로 가기는 팝업 닫기, 프레임 주소는 `location.replace`), 검색, PC에서 게임 파일 미리 받기 |
| `site/games.js` | **게임 목록**(`GAMES`)과 그 아래 **AI 작업물 목록**(`WORKS`, 게임 아님). 넣고 빼고 고치는 곳은 여기 하나 |
| `site/games/<slug>/` | Unity 웹 빌드: `zzukzzuk-nyang`(쭉쭉냥, 세로), `nia-run`(니아런, 세로, 원본 `C:\Unity Project\ER_Runner`), `chicken-fire`(치킨 파이어, 가로, 원본 `D:\05_Archive\ChickenFire`), `magnus-rider`(매그너스 라이더, 가로, AI 상대 1인용, 원본 `D:\05_Archive\MagnusRider`) |
| `site/works/` | `WORKS`가 여는 페이지: `models`(3D 캐릭터 10종, `viewer.js`), `sprites`(움직이는 WebP 10개), `star-reader`(별을 읽는 소녀 타이틀 화면, 원본 `D:\06_GPT_생성물\이미지\ComfyUI\2026-12-08_flat_한장\타이틀화면`). 앞의 둘은 `works.css`를 같이 씀 |
| `site/vendor/three/` | three.js r187(MIT), 주석만 뺀 것(원본은 커밋 `7267427`), `models`만 씀. import가 바뀌면 `models/index.html`의 `modulepreload`도 맞춤 |
| `tools/build-works.py` | `D:\06_GPT_생성물`의 원본에서 `works`의 GLB·썸네일·WebP를 만듦 |
| `site/volume.js` | 게임 기본 볼륨 40%(값 `VOLUME` 하나) |
| `site/ai-games/` | 예전 주소 `/ai-games/`를 첫 화면으로 넘김 |
| `tools/add-game.py` | 빌드를 사이트에 넣는 도구(아래) |
| `tools/check-links.py` | 끊긴 로컬 링크와, `games.js`의 게임마다 빌드 파일이 있는지 검사(배포 때 Actions가 실행) |
| `.github/workflows/check.yml` | `main`에 올리면 스크립트 문법·링크 검사 후 `site/`를 GitHub Pages에 배포 |

## 게임 넣기

1. 원본 Unity 프로젝트에서 웹 빌드(각 프로젝트의 `WebGLSiteBuild`/`NiaSetup.BuildWebGLSite` 메뉴 또는 batchmode)를 `Builds/WebGL_site/`로 만듭니다.
2. `python -I tools/add-game.py <빌드 폴더> <slug>` — `site/games/<slug>/`로 복사하고 파일 이름을 `<slug>.*`로 바꾸고, 창 맞춤 스타일과 `volume.js`를 넣습니다.
3. `games.js`에 항목: `title`, `color`(yellow·pink·purple·green·lime·sand), `icon`(cat·run·flame·bike, 새 아이콘은 `app.js`의 `ICONS`에 선 그림 추가), `meta`(장르, 화면 방향), `play`(`games/<slug>/index.html`, 비우면 '준비 중').
4. `python -I tools/check-links.py`가 `links ok`여야 올립니다.

## 게임 빌드 기준(휴대폰 우선)

- 휴대폰 터치 조작(엄지 크기 48 CSS px 이상), PC 키보드·마우스도 그대로. 보통 휴대폰에서 30fps 목표.
- 압축 없음(GitHub Pages는 압축 표시를 못 보냄), 파일 하나 95MB 아래(GitHub 한도 100MB), 스플래시 끔, 데이터 캐시 켬, 엔진 코드 제거. 다운로드는 게임마다 70MB 안쪽을 목표로 웹 빌드에서만 음악·텍스처를 줄임(원본 에셋은 그대로).
- 시험·확인은 소리를 끄고 함(Chrome `--mute-audio`, Unity batchmode). 사용자가 시험 소리에 귀가 아프다고 함(2026-12-01).
- 이터널 리턴 팬게임(니아런, 매그너스 라이더)의 추출 리소스도 그대로 올리기로 사용자가 정함(2026-12-01, `의사결정.md`). 웹 게임은 브라우저가 파일을 받아야 돌아가서 다운로드를 막을 수 없음.

## 지킬 것

- 사용자에게 보이는 글은 쉬운 한국어로 씁니다.
- 화면을 바꾸면 PC(1440)와 휴대폰(390) 너비 캡처를 레퍼런스와 나란히 봅니다. 휴대폰도 확인합니다(예전의 'PC만' 기준은 2026-12-01부터 바뀜).
- `style.css`·`games.js`·`app.js` 주소 끝 `?v=`는 배포할 때 Actions가 붙입니다.
- 파일을 직접 열면(`file://`) 게임이 실행되지 않습니다. 확인은 공개 주소나 로컬 미리보기(`preview.bat` 두 번 누르기)로 합니다. `python -m http.server`는 이 PC에서 `.js`를 글자 파일로 보내 3D 뷰어가 안 뜹니다.
- 이 저장소에서 역슬래시가 든 줄은 셸 heredoc이 아니라 Edit 도구로 고칩니다(`배운점.md`).
