// Quadrupeds: one shared articulated builder parameterized per species preset. Covers both halves of this
// repo's scope -- exotic SCBI-style megafauna (tiger, lion) and farm livestock (horse, cow, goat, sheep,
// pig, donkey) -- since all share the same basic body plan: torso + 4 hinged legs + head + tail.
// Species-specific detail (big-cat stripes/mane, a horse's long neck+mane+tail, a cow's udder+horns, a
// goat's horns+beard, a sheep's wool, a pig's flat snout+curly tail, a donkey's long ears+mane) is added
// on top of the shared rig.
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
  goat: {
    bodyColor: 0xcfc9b8, bellyColor: 0xe9e4d6, bodyLen: 0.85, bodyRad: 0.22, legLen: 0.5, legRad: 0.055,
    headRad: 0.14, neckLen: 0.18, tailLen: 0.22, earRad: 0.09, stripes: false, mane: false, horns: true,
    hornLen: 0.55, hornCurve: true, beard: true, gaitHz: 1.8, runHz: 3.4,
  },
  sheep: {
    bodyColor: 0xe8e4d8, bellyColor: 0xf2efe6, bodyLen: 0.95, bodyRad: 0.3, legLen: 0.42, legRad: 0.055,
    headRad: 0.14, neckLen: 0.14, tailLen: 0.18, earRad: 0.06, stripes: false, mane: false, horns: false,
    wool: true, gaitHz: 1.5, runHz: 2.8,
  },
  pig: {
    bodyColor: 0xe8a8ab, bellyColor: 0xf3c9cb, bodyLen: 1.0, bodyRad: 0.32, legLen: 0.32, legRad: 0.08,
    headRad: 0.2, neckLen: 0.1, tailLen: 0.22, earRad: 0.11, stripes: false, mane: false, horns: false,
    snoutFlat: true, tailCurl: true, gaitHz: 1.6, runHz: 2.9,
  },
  donkey: {
    bodyColor: 0x7d746a, bellyColor: 0xcdc6bb, bodyLen: 1.2, bodyRad: 0.28, legLen: 0.78, legRad: 0.07,
    headRad: 0.16, neckLen: 0.4, tailLen: 0.5, earRad: 0.16, stripes: false, mane: true, maneOnNeck: true,
    horns: false, gaitHz: 1.5, runHz: 2.9,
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

// Wool: a scatter of small bump spheres over the body surface, reading as a fluffy fleece coat (sheep).
function addWool(group, bodyMat, cfg, rng) {
  const hipY = cfg.legLen + cfg.bodyRad;
  const wool = [];
  const rows = 5, cols = 8;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const u = (c + 0.5) / cols;
      const x = -cfg.bodyLen / 2 + u * cfg.bodyLen;
      const ang = (r / rows) * Math.PI - Math.PI / 2;
      const y = hipY + Math.cos(ang) * cfg.bodyRad * 0.95;
      const z = Math.sin(ang) * cfg.bodyRad * 0.95;
      const tuft = new THREE.Mesh(new THREE.SphereGeometry(cfg.bodyRad * (0.3 + between(rng, 0, 0.08)), 6, 5), bodyMat);
      tuft.position.set(x, y, z);
      group.add(tuft);
      wool.push(tuft);
    }
  }
  return wool;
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
  const wool = cfg.wool ? addWool(group, bodyMat, cfg, rng) : [];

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
  // Snout: a normal tapered capsule, or a flattened pig-style disc for a flat, upturned nose.
  let snout;
  if (cfg.snoutFlat) {
    snout = new THREE.Mesh(new THREE.CylinderGeometry(cfg.headRad * 0.55, cfg.headRad * 0.5, cfg.headRad * 0.35, 10), bodyMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(cfg.neckLen * 0.75 + cfg.headRad * 0.55, cfg.neckLen * 0.35, 0);
  } else {
    snout = new THREE.Mesh(new THREE.CapsuleGeometry(cfg.headRad * 0.4, cfg.headRad * 0.6, 4, 6), bodyMat);
    snout.rotation.z = Math.PI / 2;
    snout.position.set(cfg.neckLen * 0.75 + cfg.headRad * 0.75, cfg.neckLen * 0.4, 0);
  }
  headPivot.add(snout);
  const ears = [-1, 1].map((side) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(cfg.earRad, cfg.earRad * 1.6, 5), bodyMat);
    ear.position.set(cfg.neckLen * 0.7, cfg.neckLen * 0.45 + cfg.headRad * 0.9, side * cfg.headRad * 0.55);
    headPivot.add(ear);
    return ear;
  });
  const horns = cfg.horns ? [-1, 1].map((side) => {
    const hornLen = cfg.hornLen ?? (cfg.earRad * 2.2);
    const h = new THREE.Mesh(new THREE.ConeGeometry(cfg.earRad * 0.6, hornLen, 6), hornMat);
    h.rotation.z = side * (cfg.hornCurve ? 0.75 : 0.5);
    h.position.set(cfg.neckLen * 0.55, cfg.neckLen * 0.6 + cfg.headRad * 0.8, side * cfg.headRad * 0.7);
    headPivot.add(h);
    return h;
  }) : [];
  const beard = cfg.beard ? (() => {
    const b = new THREE.Mesh(new THREE.ConeGeometry(cfg.headRad * 0.22, cfg.headRad * 0.7, 5), bodyMat);
    b.rotation.x = Math.PI;
    b.position.set(cfg.neckLen * 0.85, cfg.neckLen * 0.05, cfg.headRad * 0.35);
    headPivot.add(b);
    return b;
  })() : null;

  // Mane: a row of small wedges either along the neck (horse/donkey) or around the head (lion).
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

  // Tail: a pivot at the rear so it can swish. A curly-tail preset (pig) gets a coiled partial torus
  // instead of the straight cylinder + tuft every other quadruped uses.
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-cfg.bodyLen / 2 - cfg.bodyRad * 0.1, hipY + cfg.bodyRad * 0.25, 0);
  group.add(tailPivot);
  let tail, tailTuft = null;
  if (cfg.tailCurl) {
    tail = new THREE.Mesh(
      new THREE.TorusGeometry(cfg.bodyRad * 0.28, cfg.bodyRad * 0.06, 6, 10, Math.PI * 1.6),
      bodyMat,
    );
    tail.rotation.y = Math.PI / 2;
    tail.position.set(-cfg.bodyRad * 0.25, 0, 0);
    tailPivot.add(tail);
  } else {
    tail = new THREE.Mesh(new THREE.CylinderGeometry(cfg.bodyRad * 0.12, cfg.bodyRad * 0.04, cfg.tailLen, 6), bodyMat);
    tail.rotation.z = Math.PI / 2 + 0.3;
    tail.position.set(-cfg.tailLen * 0.42, -cfg.tailLen * 0.18, 0);
    tailPivot.add(tail);
    tailTuft = new THREE.Mesh(new THREE.SphereGeometry(cfg.bodyRad * 0.16, 6, 5), bodyMat);
    tailTuft.position.set(-cfg.tailLen * 0.85, -cfg.tailLen * 0.35, 0);
    tailPivot.add(tailTuft);
  }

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
  group.userData.parts = { body, belly, headPivot, tailPivot, legs, ears, horns, beard, maneParts, stripes, patches, wool };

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
