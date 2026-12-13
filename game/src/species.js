// The cove's fish, fishing spots and tackle shop stock for Tideledger Cove.
// Every species is invented for this game: its own name, colours, pattern,
// favourite water and hours. price is coins per kilogram before the daily
// market swing; fight is how hard it pulls on the line (0 calm .. 1 wild).
export const SPECIES = [
  { id: 'minnow',   name: 'Copper Minnow',   rarity: 0, kg: [0.1, 0.5],  price: 14,  fight: 0.08, spots: ['shallows', 'reeds'], hours: [6, 20], body: [232, 150, 84],  belly: [250, 222, 178], fin: [196, 102, 52],  pattern: 'spots',  blurb: 'Pocket change with fins.' },
  { id: 'perch',    name: 'Lantern Perch',   rarity: 0, kg: [0.4, 1.4],  price: 22,  fight: 0.22, spots: ['shallows', 'reeds'], hours: [6, 18], body: [244, 190, 74],  belly: [252, 238, 196], fin: [222, 128, 44],  pattern: 'bands',  blurb: 'Glows like a dock lamp at dusk.' },
  { id: 'dace',     name: 'Silver Dace',     rarity: 0, kg: [0.3, 1.0],  price: 26,  fight: 0.3,  spots: ['shallows', 'channel'], hours: [7, 17], body: [178, 205, 222], belly: [240, 248, 252], fin: [110, 150, 178], pattern: 'stripe', blurb: 'A coin that learned to swim.' },
  { id: 'bream',    name: 'Mudflat Bream',   rarity: 1, kg: [0.8, 2.6],  price: 30,  fight: 0.34, spots: ['reeds', 'shallows'], hours: [6, 12], body: [150, 160, 110], belly: [226, 228, 196], fin: [104, 116, 72],  pattern: 'scales', blurb: 'Slow, broad, and worth the wait.' },
  { id: 'pikelet',  name: 'Reed Pikelet',    rarity: 1, kg: [0.9, 3.2],  price: 44,  fight: 0.55, spots: ['reeds'], hours: [6, 10], body: [96, 150, 96],   belly: [214, 236, 198], fin: [60, 110, 70],   pattern: 'spots',  blurb: 'Ambushes from the green curtain.' },
  { id: 'trout',    name: 'Ember Trout',     rarity: 1, kg: [0.7, 2.4],  price: 52,  fight: 0.6,  spots: ['channel', 'reeds'], hours: [7, 11], body: [226, 116, 76],  belly: [250, 226, 196], fin: [176, 72, 52],   pattern: 'spots',  blurb: 'Carries sunset in its flanks.' },
  { id: 'catfish',  name: 'Bell Catfish',    rarity: 2, kg: [2.0, 6.5],  price: 58,  fight: 0.72, spots: ['channel'], hours: [16, 20], body: [92, 102, 138],  belly: [196, 206, 226], fin: [62, 72, 104],   pattern: 'plain',  blurb: 'Whiskers first, opinions later.' },
  { id: 'koi',      name: 'Paper Koi',       rarity: 2, kg: [1.2, 3.8],  price: 96,  fight: 0.5,  spots: ['reeds', 'shallows'], hours: [10, 15], body: [248, 240, 226], belly: [255, 252, 244], fin: [238, 120, 84],  pattern: 'patches', blurb: 'Someone\'s escaped garden poem.' },
  { id: 'sturgeon', name: 'Ledger Sturgeon', rarity: 2, kg: [3.5, 9.0],  price: 84,  fight: 0.85, spots: ['channel'], hours: [6, 9], body: [104, 116, 128], belly: [214, 220, 224], fin: [72, 84, 98],    pattern: 'bands',  blurb: 'Old enough to owe the cove money.' },
  { id: 'moonfish', name: 'Moonmoth Fish',   rarity: 3, kg: [0.6, 1.8],  price: 180, fight: 0.66, spots: ['channel', 'reeds'], hours: [18, 20], body: [196, 210, 248], belly: [244, 248, 255], fin: [140, 160, 230], pattern: 'stripe', blurb: 'Only surfaces when the light goes.' },
  { id: 'king',     name: 'Gilt Kingfish',   rarity: 3, kg: [2.5, 7.0],  price: 210, fight: 0.95, spots: ['channel'], hours: [11, 14], body: [250, 196, 60],  belly: [255, 240, 196], fin: [214, 140, 36],  pattern: 'scales', blurb: 'The cove\'s crown, briefly rented.' },
  { id: 'ghost',    name: 'Widow\'s Ghost',  rarity: 3, kg: [1.0, 3.0],  price: 260, fight: 0.8,  spots: ['reeds', 'channel'], hours: [18, 20], body: [226, 232, 240], belly: [250, 252, 255], fin: [168, 184, 206], pattern: 'plain',  blurb: 'Pale as a held breath. Priceless-ish.' },
];

export const RARITY = [
  { label: 'Common', color: '#bfe3f2' },
  { label: 'Fine', color: '#8fe3a8' },
  { label: 'Rare', color: '#7cc4ff' },
  { label: 'Legendary', color: '#ffd76a' },
];

// Three waters, three tempers. depth is where the bobber sits on screen;
// reach is the cast distance (0..1 of the scene) the spot rewards.
export const SPOTS = [
  { id: 'shallows', name: 'Sunny Shallows', depth: 0.32, reach: [0.25, 0.55], note: 'Small fish, fast bites, kind line.' },
  { id: 'reeds',    name: 'Reedbed Shade',  depth: 0.52, reach: [0.45, 0.75], note: 'Ambush fish. Dawn and dusk shine.' },
  { id: 'channel',  name: 'Deep Channel',   depth: 0.78, reach: [0.65, 1.0],  note: 'Heavy fish, hard fights, big coins.' },
];

export const WEATHERS = [
  { id: 'sun',   name: 'Bright sun',   bite: 1.0,  rare: 1.0, note: 'Honest fishing weather.' },
  { id: 'cloud', name: 'Soft cloud',   bite: 1.15, rare: 1.1, note: 'Fish wander further from cover.' },
  { id: 'rain',  name: 'Warm rain',    bite: 1.3,  rare: 1.45, note: 'Rare fish rise to taste the rain.' },
  { id: 'wind',  name: 'Chop & wind',  bite: 0.85, rare: 1.2, note: 'Hard casting, bold fish.' },
];

// Tackle tiers. Rod widens the sweet cast band and calms tension; line raises
// the snap limit; bait speeds bites and tilts the table toward rare fish.
export const TACKLE = {
  rod: [
    { name: 'Hazel Switch', cost: 0,   band: 0.16, calm: 1.0 },
    { name: 'Split-Cane Rod', cost: 120, band: 0.22, calm: 0.85 },
    { name: 'Tideglass Rod', cost: 320, band: 0.3,  calm: 0.68 },
  ],
  line: [
    { name: 'Twine Line', cost: 0,   snap: 100 },
    { name: 'Braided Line', cost: 90,  snap: 125 },
    { name: 'Moonwire Line', cost: 260, snap: 155 },
  ],
  bait: [
    { name: 'Bread Crumb', cost: 0,   bite: 1.0,  rare: 1.0 },
    { name: 'Worm & Glow', cost: 70,  bite: 1.35, rare: 1.25 },
    { name: 'Silver Lure', cost: 220, bite: 1.6,  rare: 1.6 },
  ],
};

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}
