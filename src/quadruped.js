// Quadrupeds: one shared articulated builder parameterized per species preset. Covers both halves of this
// repo's scope -- exotic SCBI-style megafauna (tiger, lion) and farm livestock (horse, cow) -- since all four
// share the same basic body plan: torso + 4 hinged legs + head + tail. Species-specific detail (big-cat
// stripes/mane, a horse's long neck+mane+tail, a cow's udder+horns) is added on top of the shared rig.
import * as THREE from 'three';
import { makeRng, between } from './rng.js';

export const QUADRUPED_PRESETS = {
  tiger: {
    bodyColor: 0xd98a35, bellyColor: 0xf2e4c8, bodyLen: 1.5, bodyRad: 0.34, legLen: 0.62, legRad: 0.1,
    headRad: 0.3, neckLen: 0.22, tailLen: 0.75, earRad: 0.08, stripes: true, mane: false, horns: false,
    gaitHz: 1.4, runHz: 2.6,
  },
  lion: {
    bodyColor: 0xc9A25A, bellyColor: 0xe9d7a8, bodyLen: 1.5, bodyRad: 0.35, legLen: 0.64, legRad: 0.1,
    headRad: 0.3, neckLen: 0.22, tailLen: 0.7, earRad: 0.08, stripes: false, mane: true, horns: false,
    gaitHz: 1.4, runHz: 2.6,
  },
  horse: {
    bodyColor: 0x6b4631, bellyColor: 0x8a5f42, bodyLen: 1.35, bodyRad: 0.32, legLen: 0.95, legRad: 0.08,
    headRad: 0.17, neckLen: 0.55, tailLen: 0.7, earRad: 0.06, stripes: false, mane: true, maneOnNeck: true,
    horns: false, gaitHz: 1.6, runHz: 3.2,
  },
  cow: {
    bodyColor: 0xede6da, bellyColor: 0xfbf8f1, patchColor: 0x24211d, bodyLen: 1.5, bodyRad: 0.42, legLen: 0.62,
    legRad: 0.1, headRad: 0.24, neckLen: 0.3, tailLen: 0.65, earRad: 0.09, stripes: false, mane: false,
    horns: true, patches: true, gaitHz: 1.1, runHz: 1.9,
  },
};

function addStripes(group, mat, cfg) {
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0x2a1b0f, roughness: 0.75 });
  const n = 6;
  const stripes = [];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.03, cfg.bodyRad * 1.9, 0.14), stripeMat);
    s.position.set(-cfg.bodyLen / 2 + (i + 0.5) * (cfg.bodyLen / n), cfg.legLen + cfg.bodyRad, 0);
    s.rotation.x = Math.PI / 2;
    group.add(s);
    stripes.push(s);
  }
  return stripes;
}

function addPatches(group, cfg) {
  const patchMat = new THREE.MeshStandardMaterial({ color: cfg.patchColor, roughness: 0.85 });
  const patches = [];
  // Positioned on the flank/back surface (outward along z, near/above the capsule's top), not buried inside it.
  const offsets = [
    [-0.45, 1, cfg.bodyRad * 0.75],
    [0.05, -1, cfg.bodyRad * 0.8],
    [0.5, 1, cfg.bodyRad * 0.55],
    [-0.1, 1, -cfg.bodyRad * 0.7],
  ];
  const hipY = cfg.legLen + cfg.bodyRad;
  for (const [x, zSide, zMag] of offsets) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(cfg.bodyRad * 0.5, 8, 6), patchMat);
    p.position.set(x, hipY + cfg.bodyRad * 0.3, zSide * zMag);
    p.scale.set(1.1, 0.6, 1);
    group.add(p);
    patches.push(p);
  }
  return patches;
}

export function buildQuadruped(preset = 'horse', opts = {}) {
  const cfg = QUADRUPED_PRESETS[preset] || QUADRUPED_PRESETS.horse;
  const rng = makeRng(opts.seed ?? 1);
  const scale = opts.scale ?? 1;
  const group = new THREE.Group();
  group.name = `quadruped-${preset}`;

  const bodyMat = new THREE.MeshStandardMaterial({ color: cfg.bodyColor, roughness: 0.8 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: cfg.bellyColor, roughness: 0.85 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0xe9e3d3, roughness: 0.4 });

  const hipY = cfg.legLen + cfg.bodyRad;
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(cfg.bodyRad, cfg.bodyLen, 4, 8), bodyMat);
  body.rotation.z = Math.PI / 2;
  body.position.y = hipY;
  group.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(cfg.bodyRad * 0.85, 8, 6), bellyMat);
  belly.position.set(0, hipY - cfg.bodyRad * 0.55, 0);
  belly.scale.set(1, 0.6, 0.95);
  group.add(belly);

  const stripes = cfg.stripes ? addStripes(group, bodyMat, cfg) : [];
  const patches = cfg.patches ? addPatches(group, cfg) : [];

  // Neck + head pivot, mounted at the front of the body.
  const headPivot = new THREE.Group();
  headPivot.position.set(cfg.bodyLen / 2 + cfg.bodyRad * 0.1, hipY + cfg.neckLen * 0.5, 0);
  group.add(headPivot);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(cfg.headRad * 0.7, cfg.bodyRad * 0.6, cfg.neckLen, 8), bodyMat);
  neck.rotation.z = -Math.PI / 2.6;
  neck.position.set(cfg.neckLen * 0.35, cfg.neckLen * 0.1, 0);
  headPivot.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(cfg.headRad, 10, 8), bodyMat);
  head.position.set(cfg.neckLen * 0.75, cfg.neckLen * 0.45, 0);
  headPivot.add(head);
  const snout = new THREE.Mesh(new THREE.CapsuleGeometry(cfg.headRad * 0.4, cfg.headRad * 0.6, 4, 6), bodyMat);
  snout.rotation.z = Math.PI / 2;
  snout.position.set(cfg.neckLen * 0.75 + cfg.headRad * 0.75, cfg.neckLen * 0.4, 0);
  headPivot.add(snout);
  const ears = [-1, 1].map((side) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(cfg.earRad, cfg.earRad * 1.6, 5), bodyMat);
    ear.position.set(cfg.neckLen * 0.7, cfg.neckLen * 0.45 + cfg.headRad * 0.9, side * cfg.headRad * 0.55);
    headPivot.add(ear);
    return ear;
  });
  const horns = cfg.horns ? [-1, 1].map((side) => {
    const h = new THREE.Mesh(new THREE.ConeGeometry(cfg.earRad * 0.6, cfg.earRad * 2.2, 6), hornMat);
    h.rotation.z = side * 0.5;
    h.position.set(cfg.neckLen * 0.55, cfg.neckLen * 0.6 + cfg.headRad * 0.8, side * cfg.headRad * 0.7);
    headPivot.add(h);
    return h;
  }) : [];

  // Mane: a row of small wedges either along the neck (horse) or around the head (lion).
  const maneParts = [];
  if (cfg.mane) {
    const maneMat = new THREE.MeshStandardMaterial({ color: cfg.preset === 'lion' ? 0x7a5a2a : 0x2b2420, roughness: 0.9 });
    if (cfg.maneOnNeck) {
      const n = 7;
      for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(new THREE.ConeGeometry(cfg.headRad * 0.25, cfg.headRad * 0.6, 5), maneMat);
        m.rotation.x = Math.PI;
        m.position.set((i / (n - 1)) * cfg.neckLen * 0.7, cfg.neckLen * 0.2 + (i / (n - 1)) * cfg.neckLen * 0.35, 0);
        headPivot.add(m);
        maneParts.push(m);
      }
    } else {
      const n = 10;
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2;
        const m = new THREE.Mesh(new THREE.ConeGeometry(cfg.headRad * 0.3, cfg.headRad * 1.1, 5), maneMat);
        m.position.set(
          cfg.neckLen * 0.75 + Math.cos(ang) * cfg.headRad * 0.9,
          cfg.neckLen * 0.45 + Math.sin(ang) * cfg.headRad * 0.9,
          0,
        );
        m.lookAt(headPivot.position.clone().add(head.position));
        headPivot.add(m);
        maneParts.push(m);
      }
    }
  }

  // Tail: a pivot at the rear so it can swish.
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-cfg.bodyLen / 2 - cfg.bodyRad * 0.1, hipY + cfg.bodyRad * 0.25, 0);
  group.add(tailPivot);
  const tail = new THREE.Mesh(new THREE.CylinderGeometry(cfg.bodyRad * 0.12, cfg.bodyRad * 0.04, cfg.tailLen, 6), bodyMat);
  tail.rotation.z = Math.PI / 2 + 0.3;
  tail.position.set(-cfg.tailLen * 0.42, -cfg.tailLen * 0.18, 0);
  tailPivot.add(tail);
  const tailTuft = new THREE.Mesh(new THREE.SphereGeometry(cfg.bodyRad * 0.16, 6, 5), bodyMat);
  tailTuft.position.set(-cfg.tailLen * 0.85, -cfg.tailLen * 0.35, 0);
  tailPivot.add(tailTuft);

  // Four legs: pivot at the shoulder/hip, lower leg + hoof/paw, so walk/run can hinge each one.
  const legMat = bodyMat;
  const hoofMat = new THREE.MeshStandardMaterial({ color: 0x1c1712, roughness: 0.5 });
  const legXs = [cfg.bodyLen / 2 - cfg.bodyRad * 0.3, -cfg.bodyLen / 2 + cfg.bodyRad * 0.3];
  const legZs = [cfg.bodyRad * 0.55, -cfg.bodyRad * 0.55];
  const legs = [];
  for (const x of legXs) {
    for (const z of legZs) {
      const pivot = new THREE.Group();
      pivot.position.set(x, hipY - cfg.bodyRad * 0.2, z);
      group.add(pivot);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(cfg.legRad, cfg.legRad * 0.75, cfg.legLen, 6), legMat);
      leg.position.y = -cfg.legLen / 2;
      pivot.add(leg);
      const hoof = new THREE.Mesh(new THREE.CylinderGeometry(cfg.legRad * 0.9, cfg.legRad, cfg.legRad * 0.6, 6), hoofMat);
      hoof.position.y = -cfg.legLen;
      pivot.add(hoof);
      legs.push(pivot);
    }
  }
  // legs[] order: [FR, FL, BR, BL] (x outer loop front/back, z inner loop right/left)

  group.scale.setScalar(scale);
  group.userData.jitter = between(rng, 0.9, 1.1);
  group.userData.parts = { body, belly, headPivot, tailPivot, legs, ears, horns, maneParts, stripes, patches };

  function animate(t, mode = 'idle') {
    const j = group.userData.jitter;
    const breathe = 1 + Math.sin(t * 1.3 * j) * 0.018;
    body.scale.set(1, breathe, breathe);
    headPivot.rotation.y = Math.sin(t * 0.5 * j) * 0.18;
    ears.forEach((e, i) => { e.rotation.z = Math.sin(t * 1.7 * j + i) * 0.1; });
    tailPivot.rotation.y = Math.sin(t * 1.2 * j) * 0.35;

    if (mode === 'graze') {
      headPivot.rotation.x = -0.9 + Math.sin(t * 0.8 * j) * 0.05;
      legs.forEach((l) => { l.rotation.x = 0; });
      group.position.y = 0;
      return;
    }
    headPivot.rotation.x = 0;

    if (mode === 'walk' || mode === 'run') {
      const hz = mode === 'run' ? cfg.runHz : cfg.gaitHz;
      const phase = t * Math.PI * 2 * hz * j;
      // diagonal gait: FR+BL together, FL+BR together (opposite phase)
      const strideA = Math.sin(phase);
      const strideB = Math.sin(phase + Math.PI);
      legs[0].rotation.x = strideA * 0.6; // FR
      legs[3].rotation.x = strideA * 0.6; // BL
      legs[1].rotation.x = strideB * 0.6; // FL
      legs[2].rotation.x = strideB * 0.6; // BR
      const bounce = Math.abs(Math.sin(phase)) * (mode === 'run' ? 0.05 : 0.02) * scale;
      group.position.y = bounce;
      tailPivot.rotation.x = mode === 'run' ? 0.3 : 0;
    } else {
      legs.forEach((l) => { l.rotation.x = 0; });
      group.position.y = 0;
      tailPivot.rotation.x = 0;
    }
  }

  animate(0, 'idle');
  return { group, animate, config: cfg };
}
