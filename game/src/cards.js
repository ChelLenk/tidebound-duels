// cards.js — the four suits, the 24-card catalogue, deck recipes, the ladder.
//
// Every card is a creature of one suit. Playing cards of the same suit back
// to back in one turn builds a Chain: each link after the first grants the
// card +1 power for good. Each lane also favours one suit (the lane tide),
// rotating every round, worth +1 power in combat.

export const SUITS = [
  { id: 'ember', name: 'Ember', color: '#ff7a3c', deep: '#8a2c10', pale: '#ffd9c2', glyph: 'flame' },
  { id: 'tide',  name: 'Tide',  color: '#2ec5d8', deep: '#0b4a63', pale: '#c8f2f8', glyph: 'wave' },
  { id: 'thorn', name: 'Thorn', color: '#7ed957', deep: '#2c5a18', pale: '#ddf5c8', glyph: 'leaf' },
  { id: 'gale',  name: 'Gale',  color: '#b78cff', deep: '#472a7d', pale: '#e9ddff', glyph: 'swirl' },
];

export const suitById = (id) => SUITS.find((s) => s.id === id);

export const ABILITIES = {
  surge:  { label: 'Surge',  blurb: (n) => `Deal ${n} to the enemy hero.` },
  strike: { label: 'Strike', blurb: (n) => `Deal ${n} to the foe in this lane.` },
  draw:   { label: 'Draw',   blurb: (n) => `Draw ${n} card${n > 1 ? 's' : ''}.` },
  mend:   { label: 'Mend',   blurb: (n) => `Restore ${n} life to your hero.` },
  shield: { label: 'Shield', blurb: () => 'A bubble absorbs the first hit.' },
  freeze: { label: 'Freeze', blurb: () => 'Freeze the foe in this lane: it deals no damage this round.' },
  rally:  { label: 'Rally',  blurb: () => 'Your other creatures gain +1 power.' },
  pierce: { label: 'Pierce', blurb: () => 'Excess combat damage spills onto the enemy hero.' },
  venom:  { label: 'Venom',  blurb: () => 'Deals +2 damage to creatures.' },
};

// id, name, suit, cost, power, health, ability, amount, flavour
const ROWS = [
  ['cinder-imp',    'Cinder Imp',    'ember', 1, 2, 1, 'surge',  1, 'It giggles as it burns.'],
  ['ash-archer',    'Ash Archer',    'ember', 2, 2, 3, 'strike', 2, 'Arrows tipped with yesterday.'],
  ['ember-knight',  'Ember Knight',  'ember', 3, 3, 4, 'shield', 0, 'Her oath still smoulders.'],
  ['pyre-witch',    'Pyre Witch',    'ember', 3, 4, 2, 'strike', 2, 'She reads fortunes in smoke.'],
  ['cinder-herald', 'Cinder Herald', 'ember', 4, 4, 4, 'rally',  0, 'The drumbeat before the blaze.'],
  ['magma-golem',   'Magma Golem',   'ember', 5, 6, 6, 'pierce', 0, 'The mountain, walking.'],

  ['reef-pup',      'Reef Pup',      'tide', 1, 1, 3, 'mend',   2, 'Loyal as the returning tide.'],
  ['tidecaller',    'Tidecaller',    'tide', 2, 2, 2, 'draw',   1, 'She hums, and the sea answers.'],
  ['coral-guard',   'Coral Guard',   'tide', 2, 1, 5, 'shield', 0, 'A reef that decided to stand.'],
  ['mist-oracle',   'Mist Oracle',   'tide', 4, 2, 4, 'draw',   2, 'Tomorrow, faintly visible.'],
  ['wave-serpent',  'Wave Serpent',  'tide', 4, 5, 4, 'pierce', 0, 'The ninth wave has teeth.'],
  ['leviathan-calf','Leviathan Calf','tide', 5, 5, 7, 'mend',   3, 'Gentle, for something that size.'],

  ['bramble-sprite','Bramble Sprite','thorn', 1, 2, 2, 'venom',  0, 'Small thorns, long memories.'],
  ['thorn-archer',  'Thorn Archer',  'thorn', 2, 3, 2, 'strike', 1, 'Every arrow is a seed.'],
  ['root-warden',   'Root Warden',   'thorn', 3, 2, 6, 'shield', 0, 'The forest, holding its ground.'],
  ['venom-adder',   'Venom Adder',   'thorn', 3, 3, 3, 'venom',  0, 'Green lightning, patiently coiled.'],
  ['grove-elder',   'Grove Elder',   'thorn', 4, 3, 5, 'rally',  0, 'His roots remember every duel.'],
  ['briar-titan',   'Briar Titan',   'thorn', 5, 6, 6, 'shield', 0, 'A hedge maze with a temper.'],

  ['gust-finch',    'Gust Finch',    'gale', 1, 1, 1, 'draw',   1, 'Fast enough to outrun weather.'],
  ['sky-dancer',    'Sky Dancer',    'gale', 2, 3, 2, 'surge',  1, 'She duels on updrafts.'],
  ['storm-herald',  'Storm Herald',  'gale', 3, 3, 3, 'freeze', 0, 'Thunder arrives after the chill.'],
  ['cloud-corsair', 'Cloud Corsair', 'gale', 3, 4, 3, 'surge',  2, 'He plunders rain.'],
  ['tempest-djinn', 'Tempest Djinn', 'gale', 4, 4, 4, 'freeze', 0, 'Three wishes, all of them hail.'],
  ['cyclone-roc',   'Cyclone Roc',   'gale', 5, 6, 5, 'pierce', 0, 'Its shadow is a forecast.'],
];

const ART_KINDS = [5, 2, 0, 3, 2, 0, 4, 3, 0, 5, 1, 4, 5, 2, 0, 1, 3, 0, 2, 5, 3, 5, 3, 2];

export const CARDS = ROWS.map(([id, name, suit, cost, power, health, ability, amount, flavour], i) => ({
  id, name, suit, cost, power, health, ability, amount, flavour, art: ART_KINDS[i],
  rarity: cost >= 5 ? 'legendary' : cost === 4 ? 'epic' : cost === 3 ? 'rare' : 'common',
  text: ABILITIES[ability].blurb(amount),
}));

export const cardById = (id) => CARDS.find((c) => c.id === id);

// Deck recipes: [cardId, copies]. 24 cards each, tuned per duellist.
export const PLAYER_DECK = [
  ['cinder-imp', 2], ['ash-archer', 1], ['ember-knight', 1], ['pyre-witch', 1], ['magma-golem', 1],
  ['reef-pup', 2], ['tidecaller', 1], ['coral-guard', 1], ['wave-serpent', 1], ['leviathan-calf', 1],
  ['bramble-sprite', 2], ['thorn-archer', 1], ['root-warden', 1], ['venom-adder', 1], ['grove-elder', 1],
  ['gust-finch', 2], ['sky-dancer', 1], ['storm-herald', 1], ['cloud-corsair', 1], ['cyclone-roc', 1],
];

export const OPPONENTS = [
  {
    id: 'pip', name: 'Pip the Reef Runner', title: 'Duel I · the shallows',
    hp: 18, skill: 0.35, portrait: 'pip', hue: '#2ec5d8',
    heroPower: null,
    taunt: 'Catch me if the tide lets you!',
    deck: [
      ['reef-pup', 3], ['gust-finch', 3], ['tidecaller', 2], ['sky-dancer', 2], ['coral-guard', 2],
      ['bramble-sprite', 2], ['cinder-imp', 2], ['thorn-archer', 2], ['storm-herald', 2],
      ['ash-archer', 2], ['wave-serpent', 1], ['mist-oracle', 1],
    ],
  },
  {
    id: 'sable', name: 'Captain Sable', title: 'Duel II · burning channel',
    hp: 24, skill: 0.7, portrait: 'sable', hue: '#ff7a3c',
    heroPower: { name: 'Iron Aegis', cost: 2, text: 'Give her weakest creature a Shield.' },
    taunt: 'My cannons speak Ember and Thorn.',
    deck: [
      ['cinder-imp', 2], ['ash-archer', 2], ['ember-knight', 2], ['pyre-witch', 2], ['cinder-herald', 1],
      ['bramble-sprite', 2], ['thorn-archer', 2], ['root-warden', 2], ['venom-adder', 2], ['grove-elder', 1],
      ['coral-guard', 1], ['cloud-corsair', 1], ['magma-golem', 1], ['briar-titan', 1],
      ['tidecaller', 1], ['sky-dancer', 1],
    ],
  },
  {
    id: 'queen', name: 'The Drowned Queen', title: 'Duel III · the deep court',
    hp: 30, skill: 1, portrait: 'queen', hue: '#b78cff',
    heroPower: { name: 'Cold Grasp', cost: 2, text: 'Deal 2 to your weakest creature.' },
    taunt: 'The deep keeps every duellist it beats.',
    deck: [
      ['cinder-imp', 1], ['ash-archer', 2], ['ember-knight', 2], ['pyre-witch', 2], ['cinder-herald', 1], ['magma-golem', 1],
      ['reef-pup', 1], ['tidecaller', 2], ['coral-guard', 1], ['mist-oracle', 1], ['wave-serpent', 2], ['leviathan-calf', 1],
      ['bramble-sprite', 1], ['venom-adder', 2], ['grove-elder', 1], ['briar-titan', 1],
      ['sky-dancer', 1], ['storm-herald', 2], ['tempest-djinn', 1], ['cyclone-roc', 1],
    ],
  },
];

export const PLAYER_HERO = {
  name: 'You · Tidebound Duellist', hp: 26, portrait: 'hero', hue: '#ffd166',
  heroPower: { name: 'Tidecall', cost: 2, text: 'Draw a card and restore 1 life.' },
};

export const LANES = [
  { name: 'West Reef' },
  { name: 'Deep Channel' },
  { name: 'East Shoal' },
];
