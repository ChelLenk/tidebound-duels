// cards.js — the four suits, the 64-card catalogue, 12 relics, decks, ladder.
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
  siphon: { label: 'Siphon', blurb: (n) => `Deal ${n} to the foe in this lane and restore ${n} life.` },
  aegis:  { label: 'Aegis',  blurb: () => 'Your other creatures gain a Shield.' },
  echo:   { label: 'Echo',   blurb: () => 'Add a copy of this card to your hand.' },
  overflow: { label: 'Overflow', blurb: (n) => `Gain ${n} energy this round.` },
};

// id, name, suit, cost, power, health, ability, amount, flavour
const ROWS = [
  ['cinder-imp',    'Cinder Imp',    'ember', 1, 2, 1, 'surge',  1, 'It giggles as it burns.'],
  ['ash-archer',    'Ash Archer',    'ember', 2, 2, 3, 'strike', 2, 'Arrows tipped with yesterday.'],
  ['ember-knight',  'Ember Knight',  'ember', 3, 3, 4, 'shield', 0, 'Her oath still smoulders.'],
  ['pyre-witch',    'Pyre Witch',    'ember', 3, 4, 2, 'strike', 2, 'She reads fortunes in smoke.'],
  ['cinder-herald', 'Cinder Herald', 'ember', 4, 4, 4, 'rally',  0, 'The drumbeat before the blaze.'],
  ['magma-golem',   'Magma Golem',   'ember', 5, 6, 6, 'pierce', 0, 'The mountain, walking.'],
  ['spark-moth',    'Spark Moth',    'ember', 1, 2, 2, 'surge',  1, 'Drawn to every lantern duel.'],
  ['kiln-priest',   'Kiln Priest',   'ember', 2, 2, 3, 'mend',   2, 'He fires clay and courage alike.'],
  ['ashfall-duelist','Ashfall Duellist','ember', 4, 5, 3, 'siphon', 2, 'She drinks the warmth she takes.'],
  ['phoenix-matron','Phoenix Matron','ember', 6, 7, 6, 'rally',  0, 'Every ending is a beginning, burning.'],
  ['ember-squire',  'Ember Squire',  'ember', 1, 1, 2, 'overflow', 1, 'He carries coals and spare sparks.'],
  ['soot-alchemist','Soot Alchemist','ember', 2, 2, 2, 'echo',   0, 'Every flask, twice.'],
  ['flare-lancer',  'Flare Lancer',  'ember', 3, 4, 3, 'surge',  2, 'Her lance arrives before the light.'],
  ['cinder-abbot',  'Cinder Abbot',  'ember', 4, 3, 6, 'aegis',  0, 'His monastery is a held breath.'],
  ['obsidian-warden','Obsidian Warden','ember', 5, 5, 7, 'shield', 0, 'Black glass, unbroken.'],
  ['solar-leviathan','Solar Leviathan','ember', 7, 9, 8, 'surge', 3, 'It surfaces only at noon, briefly.'],

  ['reef-pup',      'Reef Pup',      'tide', 1, 1, 3, 'mend',   2, 'Loyal as the returning tide.'],
  ['tidecaller',    'Tidecaller',    'tide', 2, 2, 2, 'draw',   1, 'She hums, and the sea answers.'],
  ['coral-guard',   'Coral Guard',   'tide', 2, 1, 5, 'shield', 0, 'A reef that decided to stand.'],
  ['mist-oracle',   'Mist Oracle',   'tide', 4, 2, 4, 'draw',   2, 'Tomorrow, faintly visible.'],
  ['wave-serpent',  'Wave Serpent',  'tide', 4, 5, 4, 'pierce', 0, 'The ninth wave has teeth.'],
  ['leviathan-calf','Leviathan Calf','tide', 5, 5, 7, 'mend',   3, 'Gentle, for something that size.'],
  ['lantern-eel',   'Lantern Eel',   'tide', 1, 2, 2, 'draw',   1, 'Its light shows the next card.'],
  ['pearl-warden',  'Pearl Warden',  'tide', 3, 2, 5, 'aegis',  0, 'She armours the whole reef.'],
  ['undertow-witch','Undertow Witch','tide', 4, 4, 4, 'siphon', 2, 'The current gives, then collects.'],
  ['tidebound-kraken','Tidebound Kraken','tide', 6, 7, 7, 'freeze', 0, 'Eight arms, one held breath.'],
  ['foam-messenger','Foam Messenger','tide', 1, 1, 2, 'echo',   0, 'The message repeats itself.'],
  ['brine-seer',    'Brine Seer',    'tide', 2, 1, 4, 'draw',   1, 'She tastes tomorrow in the spray.'],
  ['current-rider', 'Current Rider', 'tide', 3, 3, 4, 'overflow', 1, 'He surfs the turn itself.'],
  ['abyssal-priest','Abyssal Priest','tide', 4, 3, 5, 'siphon', 3, 'His tithe is warmth.'],
  ['glacier-warden','Glacier Warden','tide', 5, 4, 8, 'freeze', 0, 'Slow, cold, and absolutely certain.'],
  ['moon-tide-leviathan','Moon-Tide Leviathan','tide', 7, 8, 9, 'mend', 4, 'The moon pulls; it answers.'],

  ['bramble-sprite','Bramble Sprite','thorn', 1, 2, 2, 'venom',  0, 'Small thorns, long memories.'],
  ['thorn-archer',  'Thorn Archer',  'thorn', 2, 3, 2, 'strike', 1, 'Every arrow is a seed.'],
  ['root-warden',   'Root Warden',   'thorn', 3, 2, 6, 'shield', 0, 'The forest, holding its ground.'],
  ['venom-adder',   'Venom Adder',   'thorn', 3, 3, 3, 'venom',  0, 'Green lightning, patiently coiled.'],
  ['grove-elder',   'Grove Elder',   'thorn', 4, 3, 5, 'rally',  0, 'His roots remember every duel.'],
  ['briar-titan',   'Briar Titan',   'thorn', 5, 6, 6, 'shield', 0, 'A hedge maze with a temper.'],
  ['seedling-scout','Seedling Scout','thorn', 1, 1, 2, 'draw',   1, 'It maps the shore by sprouting.'],
  ['moss-apothecary','Moss Apothecary','thorn', 2, 2, 4, 'mend',  3, 'Every poultice smells of rain.'],
  ['thornbound-stag','Thornbound Stag','thorn', 4, 5, 5, 'pierce', 0, 'Its antlers part the tide.'],
  ['worldroot-keeper','Worldroot Keeper','thorn', 6, 6, 8, 'aegis', 0, 'The oldest root holds every lane.'],
  ['acorn-scout',   'Acorn Scout',   'thorn', 1, 1, 3, 'mend',   1, 'Small hat, big map.'],
  ['fern-duellist', 'Fern Duellist', 'thorn', 2, 3, 3, 'venom',  0, 'He fences with fronds.'],
  ['sap-runner',    'Sap Runner',    'thorn', 3, 2, 4, 'overflow', 1, 'Spring, delivered early.'],
  ['briar-witch',   'Briar Witch',   'thorn', 4, 4, 4, 'echo',   0, 'Her curse says itself twice.'],
  ['elder-treant',  'Elder Treant',  'thorn', 5, 5, 8, 'rally',  0, 'The grove walks when he does.'],
  ['thorn-crown-titan','Thorn-Crown Titan','thorn', 7, 8, 9, 'pierce', 0, 'A crown no head survives wearing.'],

  ['gust-finch',    'Gust Finch',    'gale', 1, 1, 1, 'draw',   1, 'Fast enough to outrun weather.'],
  ['sky-dancer',    'Sky Dancer',    'gale', 2, 3, 2, 'surge',  1, 'She duels on updrafts.'],
  ['storm-herald',  'Storm Herald',  'gale', 3, 3, 3, 'freeze', 0, 'Thunder arrives after the chill.'],
  ['cloud-corsair', 'Cloud Corsair', 'gale', 3, 4, 3, 'surge',  2, 'He plunders rain.'],
  ['tempest-djinn', 'Tempest Djinn', 'gale', 4, 4, 4, 'freeze', 0, 'Three wishes, all of them hail.'],
  ['cyclone-roc',   'Cyclone Roc',   'gale', 5, 6, 5, 'pierce', 0, 'Its shadow is a forecast.'],
  ['kite-sprite',   'Kite Sprite',   'gale', 1, 2, 1, 'surge',  1, 'It duels on a string.'],
  ['gale-librarian','Gale Librarian','gale', 3, 3, 3, 'draw',   2, 'She shelves storms alphabetically.'],
  ['monsoon-rider', 'Monsoon Rider', 'gale', 4, 5, 3, 'strike', 3, 'He arrives with the weather.'],
  ['aurora-sovereign','Aurora Sovereign','gale', 6, 7, 6, 'freeze', 0, 'The sky kneels in colours.'],
  ['zephyr-page',   'Zephyr Page',   'gale', 1, 2, 1, 'overflow', 1, 'Errands at wind speed.'],
  ['cloud-scribe',  'Cloud Scribe',  'gale', 2, 1, 3, 'echo',   0, 'She copies the sky verbatim.'],
  ['gale-duellist', 'Gale Duellist', 'gale', 3, 4, 2, 'strike', 2, 'His riposte is weather.'],
  ['storm-cartographer','Storm Cartographer','gale', 4, 3, 5, 'draw', 2, 'Every gust, charted.'],
  ['thunder-roc',   'Thunder Roc',   'gale', 5, 7, 5, 'surge',  2, 'Its cry arrives a round later.'],
  ['tempest-sovereign','Tempest Sovereign','gale', 7, 9, 7, 'freeze', 0, 'All winds report to her.'],
];

const ART_KINDS = [
  5, 2, 0, 3, 2, 0, 4, 3, 5, 1, 2, 3, 5, 3, 0, 1,
  4, 3, 0, 5, 1, 4, 5, 2, 3, 1, 4, 5, 2, 3, 0, 1,
  5, 2, 0, 1, 3, 0, 2, 3, 1, 0, 2, 5, 4, 3, 0, 1,
  2, 5, 3, 5, 3, 2, 4, 3, 5, 1, 4, 3, 5, 3, 2, 1,
];

export const CARDS = ROWS.map(([id, name, suit, cost, power, health, ability, amount, flavour], i) => ({
  id, name, suit, cost, power, health, ability, amount, flavour, art: ART_KINDS[i],
  rarity: cost >= 5 ? 'legendary' : cost === 4 ? 'epic' : cost === 3 ? 'rare' : 'common',
  text: ABILITIES[ability].blurb(amount),
}));

export const cardById = (id) => CARDS.find((c) => c.id === id);

// 12 relics: after each duel you win, draft 1 of 3. Effects are real engine
// rules (see engine.js hasRelic checks) and persist for the rest of the ladder.
export const RELICS = [
  { id: 'ember-heart', name: 'Ember Heart', glyph: 'ember', color: '#ff7a3c', text: '+4 hero life at duel start.' },
  { id: 'tide-ledger', name: 'Tide Ledger', glyph: 'tide', color: '#2ec5d8', text: 'Draw an extra opening card.' },
  { id: 'chain-anchor', name: 'Chain Anchor', glyph: 'thorn', color: '#7ed957', text: 'Chain links grant +1 extra power.' },
  { id: 'pearl-aegis', name: 'Pearl Aegis', glyph: 'tide', color: '#aee6ff', text: 'Your first creature each round gains a Shield.' },
  { id: 'storm-compass', name: 'Storm Compass', glyph: 'gale', color: '#b78cff', text: 'Lane tides favour you for +2 instead of +1.' },
  { id: 'venom-vial', name: 'Venom Vial', glyph: 'thorn', color: '#a8e063', text: 'Your Venom deals +4 to creatures instead of +2.' },
  { id: 'siphon-chalice', name: 'Siphon Chalice', glyph: 'ember', color: '#ffb02e', text: 'Your Mend and Siphon restore +1 extra life.' },
  { id: 'gale-feather', name: 'Gale Feather', glyph: 'gale', color: '#d6c2ff', text: '+1 energy every round.' },
  { id: 'thorn-crown', name: 'Thorn Crown', glyph: 'thorn', color: '#7ed957', text: 'Rally and Aegis also give the played creature +1 power.' },
  { id: 'deep-pearl', name: 'Deep Pearl', glyph: 'tide', color: '#2ec5d8', text: 'Draw an extra card every 3rd round.' },
  { id: 'phoenix-ash', name: 'Phoenix Ash', glyph: 'ember', color: '#ff9d5c', text: 'The first time you would fall, survive at 1 life.' },
  { id: 'kraken-eye', name: 'Kraken Eye', glyph: 'tide', color: '#5ce1e6', text: 'Your Surge and Strike deal +1 damage.' },
];

export const relicById = (id) => RELICS.find((r) => r.id === id);

// Deck recipes: [cardId, copies]. 44-card player deck, tuned per duellist.
export const PLAYER_DECK = [
  ['cinder-imp', 2], ['ash-archer', 1], ['ember-knight', 1], ['pyre-witch', 1], ['magma-golem', 1],
  ['spark-moth', 1], ['ashfall-duelist', 1], ['ember-squire', 1], ['soot-alchemist', 1],
  ['flare-lancer', 1], ['solar-leviathan', 1],
  ['reef-pup', 2], ['tidecaller', 1], ['coral-guard', 1], ['wave-serpent', 1], ['leviathan-calf', 1],
  ['lantern-eel', 1], ['pearl-warden', 1], ['foam-messenger', 1], ['current-rider', 1],
  ['abyssal-priest', 1],
  ['bramble-sprite', 2], ['thorn-archer', 1], ['root-warden', 1], ['venom-adder', 1], ['grove-elder', 1],
  ['moss-apothecary', 1], ['fern-duellist', 1], ['briar-witch', 1], ['elder-treant', 1],
  ['gust-finch', 2], ['sky-dancer', 1], ['storm-herald', 1], ['cloud-corsair', 1], ['cyclone-roc', 1],
  ['kite-sprite', 1], ['monsoon-rider', 1], ['zephyr-page', 1], ['cloud-scribe', 1],
  ['thunder-roc', 1],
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
      ['lantern-eel', 2], ['kite-sprite', 2], ['seedling-scout', 1], ['spark-moth', 1],
      ['foam-messenger', 2], ['zephyr-page', 2], ['acorn-scout', 2], ['ember-squire', 1],
      ['brine-seer', 1], ['cloud-scribe', 1],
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
      ['kiln-priest', 1], ['moss-apothecary', 1], ['ashfall-duelist', 1], ['thornbound-stag', 1],
      ['flare-lancer', 1], ['fern-duellist', 1], ['obsidian-warden', 1], ['elder-treant', 1],
      ['soot-alchemist', 1], ['sap-runner', 1],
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
      ['undertow-witch', 1], ['pearl-warden', 1], ['gale-librarian', 1], ['monsoon-rider', 1],
      ['phoenix-matron', 1], ['tidebound-kraken', 1], ['worldroot-keeper', 1], ['aurora-sovereign', 1],
      ['abyssal-priest', 1], ['glacier-warden', 1], ['briar-witch', 1], ['gale-duellist', 1],
      ['storm-cartographer', 1], ['cinder-abbot', 1],
      ['solar-leviathan', 1], ['moon-tide-leviathan', 1],
      ['thorn-crown-titan', 1], ['tempest-sovereign', 1],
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
