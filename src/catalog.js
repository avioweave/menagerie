// Species catalog, scoped per this repo's README: larger animals for browser flight sims -- SCBI-style
// exotic megafauna AND rural/farm livestock -- distinct from avioweave/wildlife's small-native-species scope
// and avioweave/pets' household-companion-animal scope.
//
// Sources (common-knowledge field-guide / agricultural-breed facts, not single-source citations): Smithsonian
// Conservation Biology Institute's public species overviews for the exotics, and standard livestock-breed
// references (American Quarter Horse Association, Holstein Association USA, American Poultry Association,
// American Dairy Goat Association, American Sheep Industry, National Pork Board, American Donkey and Mule
// Society) for the farm animals. Lengths/heights are typical adult size ranges in meters.

export const CATEGORIES = ['exotic', 'livestock'];

export const CATALOG = {
  'siberian-tiger': {
    name: 'Siberian Tiger', sciName: 'Panthera tigris altaica', category: 'exotic',
    habitat: 'SCBI-style conservation-park enclosure -- the largest living cat subspecies',
    lengthM: [2.7, 3.3], builder: 'quadruped', preset: 'tiger',
    locomotion: ['idle', 'walk', 'run'], notes: 'critically endangered in the wild; a flagship conservation species.',
  },
  'african-lion': {
    name: 'African Lion', sciName: 'Panthera leo', category: 'exotic',
    habitat: 'SCBI-style conservation-park enclosure -- the only social big cat, prides and a maned male',
    lengthM: [2.5, 3.3], builder: 'quadruped', preset: 'lion',
    locomotion: ['idle', 'walk', 'run'], notes: 'vulnerable in the wild; males carry a visible mane this model shows.',
  },
  'quarter-horse': {
    name: 'Quarter Horse', sciName: 'Equus ferus caballus', category: 'livestock',
    habitat: 'rural/farm pasture common to the Front Royal area', lengthM: [1.4, 1.65],
    builder: 'quadruped', preset: 'horse', locomotion: ['idle', 'walk', 'run'],
    notes: 'America\'s most popular horse breed, named for quarter-mile sprint speed.',
  },
  'holstein-cow': {
    name: 'Holstein Cow', sciName: 'Bos taurus', category: 'livestock',
    habitat: 'rural/farm pasture common to the Front Royal area', lengthM: [1.3, 1.5],
    builder: 'quadruped', preset: 'cow', locomotion: ['idle', 'graze', 'walk'],
    notes: 'the classic black-and-white dairy breed; spends most of its day grazing.',
  },
  'rhode-island-red-chicken': {
    name: 'Rhode Island Red (chicken)', sciName: 'Gallus gallus domesticus', category: 'livestock',
    habitat: 'farmyard / coop run', lengthM: [0.35, 0.45],
    builder: 'chicken', preset: 'rhode-island-red', locomotion: ['idle', 'peck', 'walk'],
    notes: 'a hardy dual-purpose heritage breed, one of the most common backyard-flock chickens.',
  },
  'nubian-goat': {
    name: 'Nubian Goat', sciName: 'Capra aegagrus hircus', category: 'livestock',
    habitat: 'rural/farm pasture and browse common to the Front Royal area', lengthM: [0.9, 1.1],
    builder: 'quadruped', preset: 'goat', locomotion: ['idle', 'walk', 'run'],
    notes: 'a dairy breed known for long floppy ears and a Roman nose; browses brush as readily as it grazes.',
  },
  'dorset-sheep': {
    name: 'Dorset Sheep', sciName: 'Ovis aries', category: 'livestock',
    habitat: 'rural/farm pasture common to the Front Royal area', lengthM: [1.2, 1.5],
    builder: 'quadruped', preset: 'sheep', locomotion: ['idle', 'graze', 'walk'],
    notes: 'a hardy white-faced wool-and-meat breed that can lamb out of season.',
  },
  'yorkshire-pig': {
    name: 'Yorkshire Pig', sciName: 'Sus scrofa domesticus', category: 'livestock',
    habitat: 'farmyard / pig pen', lengthM: [1.4, 1.8],
    builder: 'quadruped', preset: 'pig', locomotion: ['idle', 'walk', 'run'],
    notes: 'a large white commercial breed; known for a flat upturned snout and a tightly curled tail.',
  },
  donkey: {
    name: 'Donkey', sciName: 'Equus africanus asinus', category: 'livestock',
    habitat: 'rural/farm pasture common to the Front Royal area', lengthM: [1.1, 1.4],
    builder: 'quadruped', preset: 'donkey', locomotion: ['idle', 'walk', 'run'],
    notes: 'a sure-footed working animal with notably long ears and a stoic temperament.',
  },
  'broad-breasted-white-turkey': {
    name: 'Broad-Breasted White Turkey', sciName: 'Meleagris gallopavo domesticus', category: 'livestock',
    habitat: 'farmyard / coop run', lengthM: [0.9, 1.2],
    builder: 'chicken', preset: 'broad-breasted-white', locomotion: ['idle', 'strut', 'walk'],
    notes: 'the dominant commercial turkey breed; males fan their tail feathers in a display strut.',
  },
  'pekin-duck': {
    name: 'Pekin Duck', sciName: 'Anas platyrhynchos domesticus', category: 'livestock',
    habitat: 'farmyard pond / yard', lengthM: [0.5, 0.65],
    builder: 'chicken', preset: 'pekin', locomotion: ['idle', 'waddle', 'walk'],
    notes: 'a white domestic duck breed with a flat bill and webbed feet; the classic farmyard rocking waddle.',
  },
};

export const SPECIES_KEYS = Object.keys(CATALOG);
