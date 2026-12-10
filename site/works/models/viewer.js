import * as THREE from '../../vendor/three/three.module.js';
import { GLTFLoader } from '../../vendor/three/GLTFLoader.js';
import { OrbitControls } from '../../vendor/three/OrbitControls.js';

const canvas = document.querySelector('canvas');
const stage = canvas.parentElement;
const nameLine = document.querySelector('.name');
const hint = document.querySelector('.hint');
const buttons = [...document.querySelectorAll('.pick button')];

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
const scene = new THREE.Scene(); // no lights: the models carry their shading in the texture (KHR_materials_unlit)
const camera = new THREE.PerspectiveCamera(28, 1, 0.01, 100);
const controls = new OrbitControls(camera, canvas);
controls.enablePan = false;
controls.enableDamping = true;
controls.autoRotate = !matchMedia('(prefers-reduced-motion: reduce)').matches;
controls.autoRotateSpeed = 1.6;

let model = null;

// Whole character in view at any stage shape, seen from the front.
function frame() {
  const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3());
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const wide = Math.hypot(size.x, size.z); // the widest it gets while turning
  const dist = Math.max(size.y / 2 / t, wide / 2 / t / camera.aspect) * 1.12 + size.z / 2;
  controls.minDistance = dist * 0.35;
  controls.maxDistance = dist * 1.4;
  camera.position.set(0, size.y * 0.08, dist);
  controls.target.set(0, 0, 0);
  controls.update();
}

function dispose(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.dispose();
    for (const m of [o.material].flat()) { m.map?.dispose(); m.dispose(); }
  });
}

let wanted = '';
async function show(button) {
  const id = wanted = button.dataset.id;
  for (const b of buttons) b.setAttribute('aria-pressed', b === button);
  nameLine.textContent = button.textContent;
  hint.textContent = '불러오는 중…';
  try {
    const next = (await new GLTFLoader().loadAsync(`${id}.glb`)).scene;
    if (id !== wanted) return dispose(next); // another character was picked meanwhile
    if (model) { scene.remove(model); dispose(model); }
    model = next;
    model.position.sub(new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3()));
    scene.add(model);
    frame();
    hint.textContent = '끌어서 돌려 보세요';
  } catch {
    if (id === wanted) hint.textContent = '불러오지 못했어요. 다시 눌러 주세요.';
  }
}
for (const b of buttons) b.addEventListener('click', () => show(b));

new ResizeObserver(() => {
  const { clientWidth: w, clientHeight: h } = stage;
  if (!w || !h) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (model) frame();
}).observe(stage);

let last = 0;
renderer.setAnimationLoop((now) => {
  controls.update(Math.min((now - last) / 1000, 0.1)); // seconds: same turning speed on 60 and 144 Hz screens
  last = now;
  renderer.render(scene, camera);
});
show(buttons[0]);
