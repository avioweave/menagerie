export const VERSION = '0.1.0';

export { CATALOG, CATEGORIES, SPECIES_KEYS } from './catalog.js';
export { makeRng, between } from './rng.js';
export { buildQuadruped, QUADRUPED_PRESETS } from './quadruped.js';
export { buildChicken, CHICKEN_PRESETS } from './chicken.js';

import { CATALOG } from './catalog.js';
import { buildQuadruped } from './quadruped.js';
import { buildChicken } from './chicken.js';

const BUILDERS = { quadruped: buildQuadruped, chicken: buildChicken };

/**
 * Build any cataloged species by its key (e.g. 'siberian-tiger'). Returns { group, animate, species }.
 * `opts` (seed, scale) is passed straight to the underlying builder.
 */
export function buildSpecies(key, opts = {}) {
  const species = CATALOG[key];
  if (!species) throw new Error(`avioweave-menagerie: unknown species key "${key}"`);
  const build = BUILDERS[species.builder];
  if (!build) throw new Error(`avioweave-menagerie: no builder registered for "${species.builder}"`);
  const result = build(species.preset, opts);
  return { ...result, species: { key, ...species } };
}
