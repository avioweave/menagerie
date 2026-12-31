// AvioWeave Menagerie demo. window.demo exposes a small API for the headless tests and screenshots.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import { CATALOG, SPECIES_KEYS, buildSpecies } from './src/index.js';

const $ = (id) => document.getElementById(id);
const canvas = $('scene');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
} catch (e) { canvas.hidden = true; document.querySelector('.nogl').hidden = false; throw e; }
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0d12);
scene.fog = new THREE.Fog(0x0a0d12, 5, 20);

const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 80);
camera.position.set(2.5, 1.6, 3.2);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 0.6, 0);
controls.enableDamping = true;
controls.minDistance = 0.5;
controls.maxDistance = 20;

scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x30291c, 1.1));
const sun = new THREE.DirectionalLight(0xffffff, 1.4);
sun.position.set(3, 5, 2.5);
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(10, 48),
  new THREE.MeshStandardMaterial({ color: 0x1d2a1a, roughness: 1 }),
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

let current = null; // { group, animate, species }
let clock = new THREE.Clock();
let paused = false;
let elapsed = 0;

function clearCurrent() {
  if (current) { scene.remove(current.group); }
  current = null;
}

function setSpecies(key) {
  clearCurrent();
  const built = buildSpecies(key, { seed: 7, scale: 1 });
  scene.add(built.group);
  current = built;
  elapsed = 0;

  const modeSel = $('mode');
  modeSel.innerHTML = '';
  for (const m of built.species.locomotion) {
    const opt = document.createElement('option');
    opt.value = m; opt.textContent = m[0].toUpperCase() + m.slice(1);
    modeSel.appendChild(opt);
  }

  const info = $('info');
  const sp = built.species;
  // sp fields come only from this repo's own static CATALOG (src/catalog.js), never user input -- safe to inject.
  info.innerHTML = `<dt>${sp.name}</dt><dd><em>${sp.sciName}</em></dd>` +
    `<dt>Habitat</dt><dd>${sp.habitat}</dd>` +
    `<dt>Adult length</dt><dd>${sp.lengthM[0]}-${sp.lengthM[1]} m</dd>` +
    `<dt>Notes</dt><dd>${sp.notes}</dd>`;

  // fit camera roughly to the model's size
  const box = new THREE.Box3().setFromObject(built.group);
  const size = box.getSize(new THREE.Vector3());
  const r = Math.max(size.x, size.y, size.z, 0.1);
  camera.position.set(r * 1.9, r * 1.3, r * 2.3);
  controls.target.set(0, size.y * 0.4, 0);
  controls.update();
}

function populateSpeciesSelect() {
  const sel = $('species');
  for (const key of SPECIES_KEYS) {
    const opt = document.createElement('option');
    opt.value = key; opt.textContent = CATALOG[key].name;
    sel.appendChild(opt);
  }
  sel.addEventListener('change', () => setSpecies(sel.value));
}

function resize() {
  const rect = canvas.parentElement.getBoundingClientRect();
  const w = rect.width, h = rect.height || 540;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(canvas.parentElement);

// `tick` always advances the animation state and renders -- used by the real-time rAF loop AND by the test API's
// step()/advance(). `frame` (the rAF loop body) is the only thing `paused` gates: pausing stops the automatic
// real-time ticking so a test can drive time deterministically via advance() instead, which must still work
// while paused -- gating tick() itself on `paused` would make advance() silently no-op after pause().
function tick(dt) {
  if (current) {
    elapsed += dt;
    current.animate(elapsed, $('mode').value || current.species.locomotion[0]);
  }
  controls.update();
  renderer.render(scene, camera);
  $('stats').textContent = `${renderer.info.render.triangles} triangles`;
}

function loop() {
  const dt = Math.min(0.1, clock.getDelta());
  if (!paused) tick(dt);
  requestAnimationFrame(loop);
}

populateSpeciesSelect();
$('species').value = SPECIES_KEYS[0];
setSpecies(SPECIES_KEYS[0]);
resize();
requestAnimationFrame(loop);

// Test/automation API: pause/resume the rAF-driven clock, step a fixed dt, or advance N seconds of simulation.
window.demo = {
  setSpecies, SPECIES_KEYS,
  pause() { paused = true; },
  resume() { paused = false; },
  step(dt = 1 / 60) { tick(dt); },
  advance(seconds, dt = 1 / 30) { for (let t = 0; t < seconds; t += dt) tick(dt); },
  setMode(mode) { $('mode').value = mode; },
  getSpecies: () => current && current.species.key,
};
