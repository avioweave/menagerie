import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  VERSION, CATALOG, CATEGORIES, SPECIES_KEYS, buildSpecies,
  buildQuadruped, buildChicken,
} from '../src/index.js';

test('exports a version and a catalog sized to the README\'s 4-5 species scope', () => {
  assert.equal(typeof VERSION, 'string');
  assert.ok(SPECIES_KEYS.length >= 4, 'repo should ship at least 4 species');
  assert.ok(SPECIES_KEYS.length <= 6, 'keep scope tight per the README (4-5 species)');
});

test('every catalog entry has the fields the README/scope promises', () => {
  for (const key of SPECIES_KEYS) {
    const sp = CATALOG[key];
    assert.ok(sp.name && sp.sciName, `${key} needs a common + scientific name`);
    assert.ok(CATEGORIES.includes(sp.category), `${key} category "${sp.category}" must be exotic/livestock`);
    assert.ok(Array.isArray(sp.lengthM) && sp.lengthM.length === 2 && sp.lengthM[0] < sp.lengthM[1]);
    assert.ok(Array.isArray(sp.locomotion) && sp.locomotion.includes('idle'), `${key} needs an idle animation`);
    assert.ok(sp.locomotion.length >= 2, `${key} needs idle + at least one locomotion mode`);
  }
});

test('catalog covers both halves of this repo\'s scope: exotic megafauna AND farm livestock', () => {
  const cats = SPECIES_KEYS.map((k) => CATALOG[k].category);
  assert.ok(cats.includes('exotic'), 'should include at least one SCBI-style exotic');
  assert.ok(cats.includes('livestock'), 'should include at least one farm livestock species');
});

test('README scope: no small-native-wildlife or household-pet species leaked in', () => {
  const forbidden = ['bluebird', 'goose', 'bass', 'turtle', 'frog', 'cat-breed', 'dog-breed', 'k9', 'kennel'];
  for (const key of SPECIES_KEYS) {
    for (const bad of forbidden) {
      assert.ok(!key.includes(bad) && !CATALOG[key].name.toLowerCase().includes(bad),
        `"${key}" looks like it belongs to wildlife's or pets' scope, not Menagerie's`);
    }
  }
});

test('buildSpecies builds every cataloged species without throwing, with real geometry', () => {
  for (const key of SPECIES_KEYS) {
    const { group, animate, species } = buildSpecies(key, { seed: 7 });
    assert.equal(species.key, key);
    assert.ok(group.isObject3D);
    let meshCount = 0;
    group.traverse((o) => { if (o.isMesh) meshCount++; });
    assert.ok(meshCount >= 5, `${key} should be built from several meshes, got ${meshCount}`);
    assert.equal(typeof animate, 'function');
  }
});

test('determinism: same seed produces the same geometry (triangle count, jitter)', () => {
  const a = buildSpecies('quarter-horse', { seed: 42 });
  const b = buildSpecies('quarter-horse', { seed: 42 });
  const count = (g) => { let n = 0; g.traverse((o) => { if (o.isMesh) n += o.geometry.attributes.position.count; }); return n; };
  assert.equal(count(a.group), count(b.group));
  assert.equal(a.group.userData.jitter, b.group.userData.jitter);
  const c = buildSpecies('quarter-horse', { seed: 99 });
  assert.notEqual(a.group.userData.jitter, c.group.userData.jitter);
});

test('animate() runs across a time range for every locomotion mode without throwing', () => {
  for (const key of SPECIES_KEYS) {
    const sp = CATALOG[key];
    const { animate } = buildSpecies(key, { seed: 3 });
    for (const mode of sp.locomotion) {
      for (let t = 0; t < 3; t += 0.1) {
        animate(t, mode);
      }
    }
  }
});

test('quadruped builder: tiger has stripes, lion has a mane, cow has horns and patches', () => {
  const tiger = buildQuadruped('tiger', { seed: 1 });
  const lion = buildQuadruped('lion', { seed: 1 });
  const cow = buildQuadruped('cow', { seed: 1 });
  const horse = buildQuadruped('horse', { seed: 1 });
  assert.ok(tiger.group.userData.parts.stripes.length > 0, 'tiger should have stripe meshes');
  assert.equal(lion.group.userData.parts.stripes.length, 0, 'lion should not have stripes');
  assert.ok(lion.group.userData.parts.maneParts.length > 0, 'lion should have a mane');
  assert.ok(horse.group.userData.parts.maneParts.length > 0, 'horse should have a mane');
  assert.equal(tiger.group.userData.parts.maneParts.length, 0, 'tiger should not have a mane');
  assert.equal(cow.group.userData.parts.horns.length, 2, 'cow should have two horns');
  assert.equal(horse.group.userData.parts.horns.length, 0, 'horse should not have horns');
  assert.ok(cow.group.userData.parts.patches.length > 0, 'cow should have black-and-white patches');
});

test('quadruped builder: all four legs are present and walk drives a diagonal gait', () => {
  const { group, animate } = buildQuadruped('horse', { seed: 2 });
  const legs = group.userData.parts.legs;
  assert.equal(legs.length, 4, 'a quadruped should have exactly 4 legs');
  animate(0.2, 'walk');
  // legs order: [FR, FL, BR, BL]. Diagonal pairs (FR+BL, FL+BR) should move the same direction.
  assert.equal(Math.sign(legs[0].rotation.x), Math.sign(legs[3].rotation.x));
  assert.equal(Math.sign(legs[1].rotation.x), Math.sign(legs[2].rotation.x));
  assert.notEqual(Math.sign(legs[0].rotation.x), Math.sign(legs[1].rotation.x));
});

test('quadruped builder: run gait is faster than walk gait for the same species', () => {
  const { group, animate, config } = buildQuadruped('tiger', { seed: 2 });
  assert.ok(config.runHz > config.gaitHz, 'run stride frequency should exceed walk stride frequency');
  animate(0.1, 'run');
  const runRot = group.userData.parts.legs[0].rotation.x;
  animate(0.1, 'walk');
  const walkRot = group.userData.parts.legs[0].rotation.x;
  assert.notEqual(runRot, walkRot, 'run and walk should pose the leg differently at the same timestamp');
});

test('cow builder: graze mode dips the head and plants all four legs', () => {
  const { group, animate } = buildQuadruped('cow', { seed: 1 });
  animate(0.4, 'graze');
  assert.ok(group.userData.parts.headPivot.rotation.x < -0.5, 'grazing should pitch the head down toward the ground');
  for (const l of group.userData.parts.legs) assert.equal(l.rotation.x, 0, 'legs stay planted while grazing');
});

test('chicken builder: peck lowers the head, walk moves the legs, idle does neither', () => {
  const { group, animate } = buildChicken('rhode-island-red', { seed: 1 });
  animate(0.13, 'peck'); // sin(0.13*4) > 0 -> head pitched forward
  assert.ok(group.userData.parts.headPivot.rotation.x > 0, 'pecking should pitch the head forward/down');
  const legsBefore = group.userData.parts.legs.map((l) => l.rotation.x);
  animate(0.2, 'walk');
  const legsAfter = group.userData.parts.legs.map((l) => l.rotation.x);
  assert.notDeepEqual(legsBefore, legsAfter, 'walking should move the legs from their resting pose');
  animate(0.3, 'idle');
  for (const l of group.userData.parts.legs) assert.equal(l.rotation.x, 0, 'idle should not move the legs');
});
