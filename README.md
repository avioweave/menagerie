# AvioWeave Menagerie

<img src="icon.svg" width="72" height="72" alt="icon" align="right">


Larger animals for browser flight sims: Smithsonian Conservation Biology Institute-style exotics and rural/farm livestock.

Part of the [AvioWeave](https://github.com/avioweave) family.

## Vision
Front Royal is home to the Smithsonian Conservation Biology Institute, so this covers larger animals that
don't fit [Wildlife](https://github.com/avioweave/wildlife)'s small-native-species scope:
- Conservation-park / exotic megafauna (tigers, lions, and whatever the real SCBI collection includes —
  verify against their actual public species list rather than assuming)
- Rural/farm livestock common to the area: horses, cows, chickens, turkeys, goats, etc.

Open question: whether exotics and farm livestock end up as two repos once there's enough content to make
that split worthwhile — starting as one since Lewis described them together.

> **Working codename — not yet confirmed by Lewis.**

## Species (v0.1.0)

Five species, two exotic megafauna and three farm livestock, picked to cover both halves of this repo's
scope (Smithsonian Conservation Biology Institute-style public overviews for the exotics; standard
livestock-breed references -- AQHA, Holstein Association USA, American Poultry Association -- for the
farm animals; common-knowledge facts, not single-source citations):

| Species | Category | Animation | Notes |
| --- | --- | --- | --- |
| Siberian Tiger (*Panthera tigris altaica*) | exotic | idle, walk, run | the largest living cat subspecies; visible stripes |
| African Lion (*Panthera leo*) | exotic | idle, walk, run | the only social big cat; a maned male model |
| Quarter Horse (*Equus ferus caballus*) | livestock | idle, walk, run | America's most popular breed; a neck mane and tail |
| Holstein Cow (*Bos taurus*) | livestock | idle, graze, walk | classic black-and-white dairy breed, horns |
| Rhode Island Red (chicken, *Gallus gallus domesticus*) | livestock | idle, peck, walk | a common heritage backyard-flock breed |

Both the tiger/lion/horse/cow share one articulated quadruped rig (`src/quadruped.js`: body, head/neck
pivot, tail pivot, 4 hinged legs) parameterized per species preset -- stripes, mane, horns and
black-and-white patches are added on top of the shared rig rather than hand-built per animal. The chicken
uses a separate biped poultry rig (`src/chicken.js`) since its body plan (round body, 2 legs, comb/wattle,
peck gait) is genuinely different.

## API

Plain ES modules, `three` peer dependency, no build step.

```js
import { buildSpecies, SPECIES_KEYS, CATALOG } from '@avioweave/menagerie';

const { group, animate } = buildSpecies('siberian-tiger', { seed: 7 });
scene.add(group);
// in the render loop:
animate(elapsedSeconds, 'walk'); // one of CATALOG[key].locomotion
```

- `buildSpecies(key, opts)` -> `{ group, animate(t, mode), species }`.
- `CATALOG`, `SPECIES_KEYS`, `CATEGORIES` -- the species table and metadata.
- `buildQuadruped`, `buildChicken` -- the individual builders, if you want to bypass the catalog lookup.

## Demo

[avioweave.github.io/menagerie](https://avioweave.github.io/menagerie/) -- pick a species, pick its
animation (idle/walk/run/graze/peck per species).

## Tests

`npm test` runs `node --test test/*.test.mjs`: catalog shape/scope checks (stays inside this repo's
larger-animal scope, doesn't drift into Wildlife's small-native-species or Pets' household-companion
territory), determinism, real-geometry checks for every species, every locomotion mode animating without
throwing, and species-specific checks (diagonal gait, run vs. walk speed, grazing pose, peck/walk poses).

`npm run test:browser` drives the live demo headlessly (Playwright) and checks for real rendered pixels,
visibly different frames between animation modes, and a clean console across every species/mode -- see
`test/browser-demo.mjs`.
