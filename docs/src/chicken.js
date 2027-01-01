// Poultry: a shared biped builder distinct from the quadruped rig -- round body, small head, legs that
// peck-walk rather than stride. Covers the farm-poultry half of this repo's livestock scope (chicken,
// turkey, duck). Presets vary comb/wattle presence, beak shape (pointed vs. a duck's flat wide bill),
// tail shape (plain vs. a turkey's fanned display tail) and foot shape (toed vs. a duck's webbed foot).
import * as THREE from 'three';
import { makeRng, between } from './rng.js';

export const CHICKEN_PRESETS = {
  'rhode-island-red': {
    bodyColor: 0x8a3b1f, tailColor: 0x2b1a12, combColor: 0xc23b3b, legColor: 0xd9a33f,
    bodyRad: 0.14, headRad: 0.055, legLen: 0.11, wingLen: 0.1,
  },
  'broad-breasted-white': {
    bodyColor: 0xe8e4da, tailColor: 0x4a3526, combColor: 0xc23b3b, legColor: 0xc7793a,
    bodyRad: 0.24, headRad: 0.075, legLen: 0.16, wingLen: 0.16, fanTail: true, hasWattle: true,
  },
  pekin: {
    bodyColor: 0xf3ecd6, tailColor: 0xd8cfaf, combColor: 0xe0a438, legColor: 0xe0a438,
    bodyRad: 0.15, headRad: 0.06, legLen: 0.07, wingLen: 0.09, hasComb: false, hasWattle: false,
    beakWide: true, webbedFeet: true,
  },
};

export function buildChicken(preset = 'rhode-island-red', opts = {}) {
  const cfg = CHICKEN_PRESETS[preset] || CHICKEN_PRESETS['rhode-island-red'];
  const hasComb = cfg.hasComb !== false; // default true unless explicitly disabled
  const hasWattle = cfg.hasWattle !== false;
  const rng = makeRng(opts.seed ?? 1);
  const scale = opts.scale ?? 1;
  const group = new THREE.Group();
  group.name = `chicken-${preset}`;

  const bodyMat = new THREE.MeshStandardMaterial({ color: cfg.bodyColor, roughness: 0.85 });
  const tailMat = new THREE.MeshStandardMaterial({ color: cfg.tailColor, roughness: 0.85 });
  const combMat = new THREE.MeshStandardMaterial({ color: cfg.combColor, roughness: 0.5 });
  const beakMat = new THREE.MeshStandardMaterial({ color: cfg.beakWide ? 0xe8a438 : 0xe0a438, roughness: 0.5 });
  const legMat = new THREE.MeshStandardMaterial({ color: cfg.legColor, roughness: 0.6 });

  const hipY = cfg.legLen + cfg.bodyRad * 0.9;
  const body = new THREE.Mesh(new THREE.SphereGeometry(cfg.bodyRad, 10, 8), bodyMat);
  body.scale.set(0.95, 1.1, 1.3);
  body.position.y = hipY;
  group.add(body);

  // Tail: a plain cone, or (turkey) a fanned arrangement of flat wedges that reads as a display fan.
  const tailFanParts = [];
  let tail;
  if (cfg.fanTail) {
    const n = 7;
    for (let i = 0; i < n; i++) {
      const spread = (i - (n - 1) / 2) / ((n - 1) / 2); // -1..1
      const feather = new THREE.Mesh(new THREE.ConeGeometry(cfg.bodyRad * 0.28, cfg.bodyRad * 1.6, 5), tailMat);
      feather.rotation.x = Math.PI / 2 + 0.75;
      feather.rotation.z = spread * 0.9;
      feather.position.set(
        Math.sin(spread * 0.9) * cfg.bodyRad * 0.5,
        hipY + cfg.bodyRad * 0.5 + Math.abs(spread) * cfg.bodyRad * 0.1,
        -cfg.bodyRad * 1.1 - Math.cos(spread * 0.9) * cfg.bodyRad * 0.3,
      );
      group.add(feather);
      tailFanParts.push(feather);
    }
    tail = tailFanParts[Math.floor(tailFanParts.length / 2)];
  } else {
    tail = new THREE.Mesh(new THREE.ConeGeometry(cfg.bodyRad * 0.6, cfg.bodyRad * 1.3, 6), tailMat);
    tail.rotation.x = Math.PI / 2 + 0.6;
    tail.position.set(0, hipY + cfg.bodyRad * 0.5, -cfg.bodyRad * 1.1);
    group.add(tail);
  }

  const headPivot = new THREE.Group();
  headPivot.position.set(0, hipY + cfg.bodyRad * 0.95, cfg.bodyRad * 1.0);
  group.add(headPivot);
  const head = new THREE.Mesh(new THREE.SphereGeometry(cfg.headRad, 8, 6), bodyMat);
  headPivot.add(head);
  // Beak: a pointed cone, or (duck) a flat wide paddle-shaped bill.
  let beak;
  if (cfg.beakWide) {
    beak = new THREE.Mesh(new THREE.BoxGeometry(cfg.headRad * 0.9, cfg.headRad * 0.35, cfg.headRad * 1.0), beakMat);
    beak.position.set(0, -cfg.headRad * 0.15, cfg.headRad * 0.9);
  } else {
    beak = new THREE.Mesh(new THREE.ConeGeometry(cfg.headRad * 0.4, cfg.headRad * 0.9, 5), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, -cfg.headRad * 0.1, cfg.headRad * 0.85);
  }
  headPivot.add(beak);
  const comb = hasComb ? (() => {
    const c = new THREE.Mesh(new THREE.ConeGeometry(cfg.headRad * 0.35, cfg.headRad * 0.9, 4), combMat);
    c.position.set(0, cfg.headRad * 0.9, 0);
    headPivot.add(c);
    return c;
  })() : null;
  const wattle = hasWattle ? (() => {
    const w = new THREE.Mesh(new THREE.SphereGeometry(cfg.headRad * 0.3, 6, 5), combMat);
    w.position.set(0, -cfg.headRad * 0.6, cfg.headRad * 0.5);
    headPivot.add(w);
    return w;
  })() : null;

  const wings = [-1, 1].map((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * cfg.bodyRad * 0.95, hipY + cfg.bodyRad * 0.1, 0);
    group.add(pivot);
    const wing = new THREE.Mesh(new THREE.ConeGeometry(cfg.wingLen * 0.4, cfg.wingLen, 6), tailMat);
    wing.rotation.z = side * Math.PI / 2;
    wing.position.x = side * cfg.wingLen * 0.45;
    pivot.add(wing);
    return pivot;
  });

  const legs = [-1, 1].map((side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * cfg.bodyRad * 0.4, cfg.legLen, 0);
    group.add(pivot);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(cfg.bodyRad * 0.1, cfg.bodyRad * 0.08, cfg.legLen, 6), legMat);
    leg.position.y = -cfg.legLen / 2;
    pivot.add(leg);
    const toesPivot = new THREE.Group();
    toesPivot.position.y = -cfg.legLen;
    pivot.add(toesPivot);
    if (cfg.webbedFeet) {
      // A duck's webbed foot: one flat paddle instead of three separate toe cones.
      const web = new THREE.Mesh(new THREE.SphereGeometry(cfg.bodyRad * 0.4, 8, 5), legMat);
      web.scale.set(1, 0.15, 1.3);
      web.position.z = cfg.bodyRad * 0.15;
      toesPivot.add(web);
    } else {
      for (const a of [-0.4, 0, 0.4]) {
        const toe = new THREE.Mesh(new THREE.ConeGeometry(cfg.bodyRad * 0.06, cfg.bodyRad * 0.3, 4), legMat);
        toe.rotation.x = Math.PI / 2;
        toe.position.set(Math.sin(a) * cfg.bodyRad * 0.18, 0, Math.cos(a) * cfg.bodyRad * 0.18);
        toesPivot.add(toe);
      }
    }
    return pivot;
  });

  group.scale.setScalar(scale);
  group.userData.jitter = between(rng, 0.9, 1.1);
  group.userData.parts = { body, head, headPivot, tail, tailFanParts, wings, legs, comb, wattle };

  function animate(t, mode = 'idle') {
    const j = group.userData.jitter;
    const bob = Math.sin(t * 1.4 * j) * 0.03;
    body.position.y = hipY + bob;
    headPivot.position.y = hipY + cfg.bodyRad * 0.95 + bob;
    wings.forEach((w) => { w.rotation.z = Math.sin(t * 2.0 * j) * 0.04; });

    if (mode === 'peck') {
      const peck = Math.max(0, Math.sin(t * 4.0 * j));
      headPivot.rotation.x = peck * 0.9;
      group.position.y = 0;
      group.rotation.z = 0;
      legs.forEach((l) => { l.rotation.x = 0; });
    } else if (mode === 'strut') {
      // Turkey display strut: tail feathers spread wider and the body rocks side to side while walking slowly.
      const stride = Math.sin(t * 2.2 * j);
      legs.forEach((l, i) => { l.rotation.x = (i === 0 ? 1 : -1) * stride * 0.4; });
      const spread = 1 + Math.sin(t * 0.6 * j) * 0.25;
      tailFanParts.forEach((f, i) => {
        const n = tailFanParts.length;
        const base = (i - (n - 1) / 2) / ((n - 1) / 2);
        f.rotation.z = base * 0.9 * spread;
      });
      headPivot.rotation.x = 0;
      group.position.y = Math.abs(Math.cos(t * 2.2 * j)) * 0.015 * scale;
      group.rotation.z = 0;
    } else if (mode === 'walk' || mode === 'waddle') {
      headPivot.rotation.x = 0;
      const hz = mode === 'waddle' ? 4.0 : 5.2;
      const stride = Math.sin(t * hz * j);
      legs.forEach((l, i) => { l.rotation.x = (i === 0 ? 1 : -1) * stride * 0.6; });
      group.position.y = Math.abs(Math.cos(t * hz * j)) * 0.015 * scale;
      headPivot.rotation.z = Math.sin(t * hz * j) * 0.08; // head bob typical of a walking bird
      // Waddle: an exaggerated side-to-side body roll typical of a duck's gait.
      group.rotation.z = mode === 'waddle' ? Math.sin(t * hz * j) * 0.12 : 0;
    } else {
      headPivot.rotation.x = 0;
      headPivot.rotation.z = 0;
      group.rotation.z = 0;
      legs.forEach((l) => { l.rotation.x = 0; });
      group.position.y = 0;
    }
  }

  animate(0, 'idle');
  return { group, animate, config: cfg };
}
