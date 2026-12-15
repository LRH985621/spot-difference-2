// Twinlight Atelier — the six painted worlds and the twelve-level ladder.
// Every scene is drawn from these palettes at runtime; there are no image
// assets, so a level is fully described by its seed plus its world.

export const WORLDS = [
  {
    id: 'harbor', name: 'Lantern Harbor', tag: 'boats & a lighthouse',
    sky: ['#ffe3b3', '#ffb27d', '#ff8e7a'], far: '#c96f5e', mid: '#8a4b4f', ground: '#2e5f6e', ground2: '#24505e',
    sun: '#fff3c4', accent: '#ffd166',
    skyProps: ['cloud', 'bird', 'balloon', 'kite'],
    groundProps: ['boat', 'lamp', 'house', 'buoy', 'crate', 'flag'],
    colors: ['#e4572e', '#f2a03d', '#2a9d8f', '#e9c46a', '#d1495b', '#457b9d'],
  },
  {
    id: 'garden', name: 'Moth Garden', tag: 'topiary & smug snails',
    sky: ['#dff6d8', '#a8e6b0', '#6fc98f'], far: '#5da873', mid: '#3e7d54', ground: '#2f6b45', ground2: '#27593a',
    sun: '#fffbe0', accent: '#ff8fab',
    skyProps: ['cloud', 'bird', 'balloon', 'kite'],
    groundProps: ['tree', 'flower', 'mushroom', 'lamp', 'house', 'sign'],
    colors: ['#ff5d8f', '#ffb703', '#8ac926', '#ff7b54', '#c77dff', '#4cc9f0'],
  },
  {
    id: 'market', name: 'Saffron Market', tag: 'awnings & spice sacks',
    sky: ['#fff1c9', '#ffd29d', '#ffb37a'], far: '#d98a5b', mid: '#a95f43', ground: '#7c4a35', ground2: '#6b3f2d',
    sun: '#fff8dc', accent: '#e4572e',
    skyProps: ['cloud', 'bird', 'kite', 'balloon'],
    groundProps: ['stall', 'lamp', 'crate', 'flag', 'sign', 'house'],
    colors: ['#d1495b', '#f2a03d', '#2a9d8f', '#e9c46a', '#9b5de5', '#ef476f'],
  },
  {
    id: 'alpine', name: 'Pineglass Alps', tag: 'cabins in blue ice',
    sky: ['#d9f2ff', '#a5d8ff', '#74c0fc'], far: '#7fb3d5', mid: '#4a7ca5', ground: '#eef6fb', ground2: '#dbeaf4',
    sun: '#ffffff', accent: '#e4572e',
    skyProps: ['cloud', 'bird', 'kite', 'star'],
    groundProps: ['pine', 'cabin', 'lamp', 'sign', 'flag', 'crate'],
    colors: ['#e4572e', '#2a9d8f', '#f2a03d', '#4361ee', '#d1495b', '#7209b7'],
  },
  {
    id: 'oasis', name: 'Amber Oasis', tag: 'palms & an early moon',
    sky: ['#ffe8c2', '#ffc98b', '#f4a261'], far: '#d98e5f', mid: '#b06a3b', ground: '#e9c46a', ground2: '#ddb356',
    sun: '#fff3c4', accent: '#2a9d8f',
    skyProps: ['cloud', 'bird', 'balloon', 'star'],
    groundProps: ['palm', 'tent', 'cactus', 'lamp', 'crate', 'flag'],
    colors: ['#2a9d8f', '#e4572e', '#9b5de5', '#d1495b', '#457b9d', '#f2a03d'],
  },
  {
    id: 'festival', name: 'Firefly Festival', tag: 'paper moons at dusk',
    sky: ['#2b2d5c', '#43356e', '#6d3b7a'], far: '#3a2d5e', mid: '#2c2149', ground: '#1f1838', ground2: '#191230',
    sun: '#ffe9a8', accent: '#ffd166',
    skyProps: ['star', 'balloon', 'kite', 'bird'],
    groundProps: ['stall', 'lamp', 'tree', 'flag', 'sign', 'mushroom'],
    colors: ['#ffd166', '#ff5d8f', '#4cc9f0', '#8ac926', '#ff7b54', '#c77dff'],
  },
];

// Twelve levels: two visits per world. Differences climb 5 -> 10 while the
// clock tightens; the second visit to a world hides its changes smaller.
export const LEVELS = [
  { world: 0, diffs: 5, seconds: 150, seed: 1103, title: 'First Light at the Quay' },
  { world: 1, diffs: 5, seconds: 145, seed: 2207, title: 'Snails on Parade' },
  { world: 2, diffs: 6, seconds: 145, seed: 3311, title: 'The Honest Scale' },
  { world: 3, diffs: 6, seconds: 140, seed: 4417, title: 'Cabins in the Blue' },
  { world: 4, diffs: 7, seconds: 140, seed: 5521, title: 'The Early Moon' },
  { world: 5, diffs: 7, seconds: 135, seed: 6637, title: 'Paper Moons' },
  { world: 0, diffs: 8, seconds: 130, seed: 7741, title: 'Harbor, After the Bell' },
  { world: 1, diffs: 8, seconds: 125, seed: 8849, title: 'The Topiary Argument' },
  { world: 2, diffs: 9, seconds: 125, seed: 9953, title: 'Saffron, Counted Twice' },
  { world: 3, diffs: 9, seconds: 120, seed: 10657, title: 'Pineglass, Thin Air' },
  { world: 4, diffs: 10, seconds: 120, seed: 11761, title: 'Amber, Almost Night' },
  { world: 5, diffs: 10, seconds: 115, seed: 12863, title: 'The Last Fair' },
];

// The seven ways the right-hand painting can quietly disagree with the left.
export const DIFF_KINDS = [
  'vanished',   // a prop is simply gone
  'recolored',  // same prop, new coat of paint
  'resized',    // grown or shrunk
  'mirrored',   // flipped left-to-right
  'shifted',    // nudged sideways
  'appeared',   // something new stands there
  'repatterned',// stripes where dots used to be (or the reverse)
];

export const DIFF_LABELS = {
  vanished: 'something vanished',
  recolored: 'a new coat of paint',
  resized: 'it grew (or shrank)',
  mirrored: 'mirrored',
  shifted: 'nudged sideways',
  appeared: 'something appeared',
  repatterned: 'the pattern changed',
};
