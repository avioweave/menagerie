# Cross-audit with avioweave/wildlife (2027-01-01)

Scope: verify live demo renders all 11 species with no console errors, check for rig-code
duplication that should share a common helper, and check species accuracy against real
reference. Done alongside the same audit of [avioweave/wildlife](https://github.com/avioweave/wildlife)
-- see that repo's own AUDIT.md for the copperhead-specific findings and the full
cross-repo rig-duplication writeup.

## Live demo: verified clean

Drove the real live demo (`https://avioweave.github.io/menagerie/`) in headless Chromium
(Playwright): set every one of the 11 species, cycled every listed animation mode
(idle/walk/run/graze/peck/strut/waddle), watched `console.error` and uncaught page errors the
whole time. Zero errors. Also ran the repo's own `test/browser-demo.mjs` suite against a local
static server -- 46/46 checks pass (real pixel variety and visibly different frames between
modes for every species/mode combo, no console errors).

**Fixed**: same bug as wildlife -- `test:browser` required `playwright` in
`test/browser-demo.mjs` but it was never listed in `devDependencies`, so a fresh `npm install
&& npm run test:browser` failed before launching a browser. Added `playwright` as a
devDependency (checked against the real npm registry).

## Rig duplication: a real, org-wide pattern -- flagged for your decision

This repo's `src/quadruped.js` (tiger, lion, horse, cow, goat, sheep, pig, donkey -- 8 of the
11 species) is independently very similar to `avioweave/wildlife`'s `src/mammal.js` (raccoon,
opossum) AND `avioweave/pets`' `src/dog.js` / `src/cat.js`: all four files separately
re-implement a capsule-body + belly-sphere + head-pivot (with idle sway) + ear-twitch +
diagonal-gait 4-leg walk + seeded jitter rig, each with its own preset table and slightly
different API shape. That's a genuine third/fourth-independent-copy situation -- exactly the
pattern the org's own workflow calls out as the signal to extract a shared helper (the same
way `@avioweave/growth` exists because plant phenology hit this same pattern first).

I did **not** unilaterally create a shared package or migrate this repo onto one -- that's a
real architectural change across three+ shipped repos and is your call, not something to land
inside an audit pass. I checked `avioweave/rigging` first in case it already solved this: it
doesn't -- it's explicitly scoped to **vehicle** joints (hinges, trailer fifth-wheels, linked
axles) with zero three.js dependency, not an animal body-plan rig, so adopting it as-is isn't
an option; a new shared module would be needed. Full writeup (with a concrete proposed shape
for what a shared `@avioweave/animal-rig` could expose) is in `avioweave/wildlife`'s AUDIT.md
-- not duplicating it here to avoid the two docs drifting out of sync with each other.

## Species accuracy spot-check

Quadruped species (tiger stripes, lion mane, cow horns+black/white patches, goat horns+beard,
sheep wool, donkey long ears+mane, pig flat snout+curled tail) and poultry (turkey strut-fan
tail, duck wide bill/webbed feet/no comb) all carry their real distinguishing field marks per
the existing test suite, and I didn't find a genuine accuracy gap to fix here comparable to
wildlife's copperhead-pupil miss -- these are all non-dangerous, non-safety-relevant species
where a stylized presentation is a reasonable/expected simplification, not a misleading one.
One open, lower-priority note: the README's species table credits SCBI "public overviews" for
the exotics' general picture (tiger/lion body plan, markings) but the repo doesn't cite which
specific SCBI-published fact underlies any one detail -- reasonable for common-knowledge
physical traits (stripes, mane) as the README itself says, but worth a second look if you ever
want to add species SCBI doesn't actually hold (the README already flags this as an open
question for itself: "verify against their actual public species list rather than assuming").

## Demo/library drift risk (structural, not a bug found yet)

Same structural risk as wildlife: this repo ships "no build step" and hand-mirrors
`docs/src/*.js` from `src/*.js` for the live Pages demo. Byte-identical at audit time, but
nothing previously caught future drift. **Added** a test (`docs/src/*.js mirrors src/*.js
exactly`) so a fix landed in only one of the two copies fails `npm test` immediately instead
of silently shipping a stale demo.

## Not done

- Did not create the shared animal-rig helper described above -- flagged for your decision.
- Did not touch `avioweave/pets` in this pass (out of scope for this audit, though it's the
  third data point for the rig-duplication finding above).
