// engine.js — match state and rules: play, chain, combat, forecast, fatigue.
//
// Pure logic with no DOM: the browser drives it for animation, and the same
// module runs headless in Node to simulate whole matches for balance checks.
// Every mutation appends to match.events so the renderer can animate and
// narrate exactly what the rules did.

import { CARDS, LANES, OPPONENTS, PLAYER_DECK, PLAYER_HERO, SUITS, cardById } from './cards.js';

let uidCounter = 1;

export function instantiate(defId) {
  const def = cardById(defId);
  return {
    uid: uidCounter++, def, hp: def.health, maxHp: def.health,
    powerMod: 0, shield: def.ability === 'shield', frozen: false, justPlayed: false,
  };
}

export const powerOf = (card) => card.def.power + card.powerMod;

function buildDeck(recipe, rng) {
  const ids = [];
  for (const [id, copies] of recipe) for (let i = 0; i < copies; i++) ids.push(id);
  return rng.shuffle(ids).map(instantiate);
}

function makeSide(name, hp, deck, heroPower) {
  return {
    name, hp, maxHp: hp, energy: 0, maxEnergy: 0,
    deck, hand: [], discard: [], lanes: [null, null, null],
    heroPower, heroPowerUsed: false, fatigue: 0,
  };
}

export const hasRelic = (match, id) => (match.relics || []).includes(id);

export function newMatch(rng, opponentIndex, relics = []) {
  const foe = OPPONENTS[opponentIndex];
  const match = {
    rng, opponentIndex, round: 1, phase: 'play', winner: null, relics: [...relics],
    phoenixUsed: false, playedThisRound: 0,
    player: makeSide(PLAYER_HERO.name, PLAYER_HERO.hp, buildDeck(PLAYER_DECK, rng), PLAYER_HERO.heroPower),
    foe: makeSide(foe.name, foe.hp, buildDeck(foe.deck, rng), foe.heroPower),
    foeInfo: foe,
    chain: { suit: null, count: 0 }, foeChain: { suit: null, count: 0 },
    laneTide: [0, 1, 2], // suit index favoured by each lane this round
    log: [], events: [], stats: { played: 0, damageDealt: 0, chains: 0, bestChain: 0 },
  };
  if (hasRelic(match, 'ember-heart')) { match.player.hp += 4; match.player.maxHp += 4; }
  for (let i = 0; i < 5; i++) { drawCard(match, match.player, true); drawCard(match, match.foe, true); }
  if (hasRelic(match, 'tide-ledger')) drawCard(match, match.player, true);
  startRound(match, true);
  if (match.relics.length) pushLog(match, `Relics carried: ${match.relics.length} drafted.`, 'chain');
  pushLog(match, `${foe.name}: “${foe.taunt}”`);
  pushLog(match, 'Round 1 — play cards, then End Turn. Same-suit plays build a Chain.');
  return match;
}

export function pushLog(match, text, kind = 'info') {
  match.log.push({ text, kind });
  if (match.log.length > 40) match.log.splice(0, match.log.length - 40);
}

function emit(match, event) { match.events.push(event); }
export function drainEvents(match) { const e = match.events; match.events = []; return e; }

export function drawCard(match, side, silent = false) {
  if (side.deck.length === 0) {
    side.fatigue += 1;
    side.hp -= side.fatigue;
    pushLog(match, `${shortName(side)} has no cards left — fatigue ${side.fatigue}!`, 'hurt');
    emit(match, { type: 'fatigue', side: side === match.player ? 'player' : 'foe', amount: side.fatigue });
    checkWinner(match);
    return null;
  }
  const card = side.deck.pop();
  if (side.hand.length >= 7) {
    side.discard.push(card);
    pushLog(match, `${shortName(side)}'s hand is full — ${card.def.name} washes away.`, 'info');
    return null;
  }
  side.hand.push(card);
  if (!silent) emit(match, { type: 'draw', side: side === match.player ? 'player' : 'foe', uid: card.uid });
  return card;
}

export const shortName = (side) => side.name.split(' · ')[0].replace('You', 'You');

function startRound(match, first = false) {
  const cap = Math.min(3 + match.round - 1, 8);
  for (const side of [match.player, match.foe]) {
    side.maxEnergy = cap;
    side.energy = cap;
    side.heroPowerUsed = false;
  }
  if (hasRelic(match, 'gale-feather')) {
    match.player.maxEnergy += 1;
    match.player.energy += 1;
  }
  match.playedThisRound = 0;
  match.chain = { suit: null, count: 0 };
  match.foeChain = { suit: null, count: 0 };
  match.laneTide = LANES.map((_, i) => (i + match.round - 1) % SUITS.length);
  if (!first) {
    drawCard(match, match.player);
    if (hasRelic(match, 'deep-pearl') && match.round % 3 === 0) {
      drawCard(match, match.player);
      pushLog(match, 'Deep Pearl glows — extra card drawn.', 'chain');
    }
    drawCard(match, match.foe);
    pushLog(match, `Round ${match.round} — energy ${cap}. Lane tides shift.`);
  }
}

export function canPlay(match, side, handIndex, lane) {
  if (match.winner) return false;
  const card = side.hand[handIndex];
  return !!card && side.lanes[lane] === null && card.def.cost <= side.energy;
}

// Play hand[handIndex] into a lane. Returns true when the play happened.
export function playCard(match, side, handIndex, lane) {
  if (!canPlay(match, side, handIndex, lane)) return false;
  const isPlayer = side === match.player;
  const foe = isPlayer ? match.foe : match.player;
  const [card] = side.hand.splice(handIndex, 1);
  side.energy -= card.def.cost;
  card.justPlayed = true;

  const chain = isPlayer ? match.chain : match.foeChain;
  if (chain.suit === card.def.suit) chain.count += 1;
  else { chain.suit = card.def.suit; chain.count = 1; }
  let chainBonus = chain.count - 1;
  if (isPlayer && chainBonus > 0 && hasRelic(match, 'chain-anchor')) chainBonus += 1;
  if (chainBonus > 0) {
    card.powerMod += chainBonus;
    if (isPlayer) {
      match.stats.chains += 1;
      match.stats.bestChain = Math.max(match.stats.bestChain, chain.count);
    }
  }
  side.lanes[lane] = card;
  if (isPlayer) {
    match.stats.played += 1;
    if (match.playedThisRound === 0 && hasRelic(match, 'pearl-aegis') && !card.shield) {
      card.shield = true;
      pushLog(match, 'Pearl Aegis wards your first creature with a Shield.', 'chain');
    }
    match.playedThisRound += 1;
  }
  emit(match, {
    type: 'play', side: isPlayer ? 'player' : 'foe', uid: card.uid, lane,
    chain: chain.count, chainBonus,
  });
  pushLog(match,
    `${shortName(side)} plays ${card.def.name} (${powerOf(card)}/${card.hp}) to ${LANES[lane].name}` +
    (chainBonus > 0 ? ` — Chain ×${chain.count}, +${chainBonus} power!` : '.'),
    chainBonus > 0 ? 'chain' : 'play');

  resolveOnPlay(match, side, foe, card, lane);
  checkWinner(match);
  return true;
}

function damageCreature(match, owner, lane, amount, source) {
  const card = owner.lanes[lane];
  if (!card || amount <= 0) return 0;
  if (card.shield) {
    card.shield = false;
    emit(match, { type: 'shieldPop', side: owner === match.player ? 'player' : 'foe', lane, uid: card.uid });
    pushLog(match, `${card.def.name}'s Shield absorbs the hit.`, 'info');
    return 0;
  }
  card.hp -= amount;
  emit(match, { type: 'hit', side: owner === match.player ? 'player' : 'foe', lane, uid: card.uid, amount, source });
  if (card.hp <= 0) {
    owner.lanes[lane] = null;
    owner.discard.push(card);
    emit(match, { type: 'death', side: owner === match.player ? 'player' : 'foe', lane, uid: card.uid, name: card.def.name });
    pushLog(match, `${card.def.name} is swept away.`, 'death');
  }
  return amount;
}

function damageHero(match, side, amount, source) {
  if (amount <= 0) return;
  side.hp -= amount;
  if (side === match.foe) match.stats.damageDealt += amount;
  emit(match, { type: 'heroHit', side: side === match.player ? 'player' : 'foe', amount, source });
  pushLog(match, `${shortName(side)} takes ${amount} damage (${Math.max(side.hp, 0)} life left).`, 'hurt');
  checkWinner(match);
}

function resolveOnPlay(match, side, foe, card, lane) {
  const { ability } = card.def;
  let { amount } = card.def;
  const isPlayer = side === match.player;
  if (isPlayer && hasRelic(match, 'kraken-eye') && (ability === 'surge' || ability === 'strike')) amount += 1;
  const foeCard = foe.lanes[lane];
  switch (ability) {
    case 'echo': {
      const copy = instantiate(card.def.id);
      if (side.hand.length < 7) {
        side.hand.push(copy);
        emit(match, { type: 'draw', side: isPlayer ? 'player' : 'foe', uid: copy.uid });
        pushLog(match, `${card.def.name} echoes — a copy joins the hand.`, 'chain');
      } else {
        side.discard.push(copy);
        pushLog(match, `${card.def.name}'s echo washes away — hand full.`, 'info');
      }
      break;
    }
    case 'overflow':
      side.energy += amount;
      emit(match, { type: 'rally', side: isPlayer ? 'player' : 'foe', lane });
      pushLog(match, `${card.def.name} overflows — +${amount} energy this round.`, 'chain');
      break;
    case 'surge':
      pushLog(match, `${card.def.name} surges for ${amount}.`, 'play');
      damageHero(match, foe, amount, card.def.name);
      break;
    case 'strike':
      if (foeCard) {
        pushLog(match, `${card.def.name} strikes ${foeCard.def.name} for ${amount}.`, 'play');
        damageCreature(match, foe, lane, amount, card.def.name);
      } else pushLog(match, `${card.def.name} strikes at empty water.`, 'info');
      break;
    case 'draw':
      for (let i = 0; i < amount; i++) drawCard(match, side);
      pushLog(match, `${card.def.name} draws ${amount}.`, 'play');
      break;
    case 'mend': {
      const total = amount + (isPlayer && hasRelic(match, 'siphon-chalice') ? 1 : 0);
      const healed = Math.min(total, side.maxHp - side.hp);
      side.hp += healed;
      emit(match, { type: 'mend', side: side === match.player ? 'player' : 'foe', amount: healed });
      pushLog(match, `${card.def.name} mends ${healed} life.`, 'mend');
      break;
    }
    case 'freeze':
      if (foeCard && !foeCard.frozen) {
        foeCard.frozen = true;
        emit(match, { type: 'freeze', side: foe === match.player ? 'player' : 'foe', lane, uid: foeCard.uid });
        pushLog(match, `${foeCard.def.name} is frozen solid.`, 'freeze');
      } else pushLog(match, `${card.def.name}'s chill finds no target.`, 'info');
      break;
    case 'rally': {
      let buffed = 0;
      side.lanes.forEach((ally, i) => {
        if (ally && i !== lane) { ally.powerMod += 1; buffed += 1; }
      });
      if (isPlayer && hasRelic(match, 'thorn-crown')) card.powerMod += 1;
      emit(match, { type: 'rally', side: side === match.player ? 'player' : 'foe', lane });
      pushLog(match, buffed ? `${card.def.name} rallies ${buffed} ${buffed > 1 ? 'allies' : 'ally'} (+1 power).`
                             : `${card.def.name} rallies an empty shore.`, 'play');
      break;
    }
    case 'siphon': {
      if (foeCard) {
        pushLog(match, `${card.def.name} siphons ${foeCard.def.name} for ${amount}.`, 'play');
        damageCreature(match, foe, lane, amount, card.def.name);
      } else pushLog(match, `${card.def.name} siphons at empty water.`, 'info');
      const total = amount + (isPlayer && hasRelic(match, 'siphon-chalice') ? 1 : 0);
      const healed = Math.min(total, side.maxHp - side.hp);
      side.hp += healed;
      emit(match, { type: 'mend', side: side === match.player ? 'player' : 'foe', amount: healed });
      if (healed) pushLog(match, `${card.def.name} restores ${healed} life.`, 'mend');
      break;
    }
    case 'aegis': {
      let warded = 0;
      side.lanes.forEach((ally, i) => {
        if (ally && i !== lane && !ally.shield) { ally.shield = true; warded += 1; }
      });
      if (isPlayer && hasRelic(match, 'thorn-crown')) card.powerMod += 1;
      emit(match, { type: 'rally', side: side === match.player ? 'player' : 'foe', lane });
      pushLog(match, warded ? `${card.def.name} wards ${warded} ${warded > 1 ? 'allies' : 'ally'} with a Shield.`
                            : `${card.def.name}'s aegis finds no ally to ward.`, 'play');
      break;
    }
    default:
      break; // shield / pierce / venom are combat keywords
  }
}

export function useHeroPower(match, side) {
  const power = side.heroPower;
  if (!power || side.heroPowerUsed || side.energy < power.cost || match.winner) return false;
  const isPlayer = side === match.player;
  const foe = isPlayer ? match.foe : match.player;
  side.energy -= power.cost;
  side.heroPowerUsed = true;
  emit(match, { type: 'heroPower', side: isPlayer ? 'player' : 'foe', name: power.name });
  if (isPlayer) {
    drawCard(match, side);
    const healed = Math.min(1, side.maxHp - side.hp);
    side.hp += healed;
    pushLog(match, `Tidecall — draw a card, restore ${healed} life.`, 'mend');
  } else if (power.name === 'Iron Aegis') {
    const weakest = side.lanes.filter(Boolean).sort((a, b) => a.hp - b.hp)[0];
    if (weakest) { weakest.shield = true; pushLog(match, `Iron Aegis shields ${weakest.def.name}.`, 'play'); }
    else pushLog(match, 'Iron Aegis finds no creature to shield.', 'info');
  } else if (power.name === 'Cold Grasp') {
    const lanes = foe.lanes.map((c, i) => [c, i]).filter(([c]) => c);
    if (lanes.length) {
      const [, lane] = lanes.sort((a, b) => a[0].hp - b[0].hp)[0];
      pushLog(match, `Cold Grasp clutches ${foe.lanes[lane].def.name} for 2.`, 'hurt');
      damageCreature(match, foe, lane, 2, 'Cold Grasp');
    } else pushLog(match, 'Cold Grasp closes on empty water.', 'info');
  }
  checkWinner(match);
  return true;
}

// Effective combat power in a lane, including the lane-tide suit bonus.
export function combatPower(match, card, lane) {
  if (!card || card.frozen) return 0;
  const favoured = SUITS[match.laneTide[lane]].id === card.def.suit;
  const isPlayers = match.player.lanes[lane] === card;
  const tideBonus = favoured ? (isPlayers && hasRelic(match, 'storm-compass') ? 2 : 1) : 0;
  return powerOf(card) + tideBonus;
}

function creatureDamage(match, attacker, lane) {
  const venom = attacker.def.ability === 'venom'
    ? (match.player.lanes[lane] === attacker && hasRelic(match, 'venom-vial') ? 4 : 2) : 0;
  return combatPower(match, attacker, lane) + venom;
}

// Resolve all three lanes at once, then advance the round.
export function resolveCombat(match) {
  if (match.winner) return;
  match.phase = 'combat';
  pushLog(match, '— Combat: every lane clashes at once —', 'combat');
  const hits = [];
  for (let lane = 0; lane < 3; lane++) {
    const a = match.player.lanes[lane];
    const b = match.foe.lanes[lane];
    if (a && b) {
      hits.push({ lane, from: 'player', amount: creatureDamage(match, a, lane), pierce: a.def.ability === 'pierce' });
      hits.push({ lane, from: 'foe', amount: creatureDamage(match, b, lane), pierce: b.def.ability === 'pierce' });
    } else if (a) {
      hits.push({ lane, from: 'player', amount: combatPower(match, a, lane), face: true });
    } else if (b) {
      hits.push({ lane, from: 'foe', amount: combatPower(match, b, lane), face: true });
    }
  }
  for (const hit of hits) {
    if (match.winner) break;
    const attackerSide = hit.from === 'player' ? match.player : match.foe;
    const defenderSide = hit.from === 'player' ? match.foe : match.player;
    const attacker = attackerSide.lanes[hit.lane];
    if (!attacker || hit.amount <= 0) continue;
    emit(match, { type: 'lunge', side: hit.from, lane: hit.lane, uid: attacker.uid });
    if (hit.face) {
      pushLog(match, `${attacker.def.name} strikes ${shortName(defenderSide)} for ${hit.amount} in ${LANES[hit.lane].name}.`, 'combat');
      damageHero(match, defenderSide, hit.amount, attacker.def.name);
    } else {
      const defender = defenderSide.lanes[hit.lane];
      if (!defender) continue;
      const excess = hit.pierce && !defender.shield ? Math.max(0, hit.amount - defender.hp) : 0;
      pushLog(match, `${attacker.def.name} hits ${defender.def.name} for ${hit.amount} in ${LANES[hit.lane].name}.`, 'combat');
      damageCreature(match, defenderSide, hit.lane, hit.amount, attacker.def.name);
      if (excess > 0) {
        pushLog(match, `Pierce: ${excess} spills onto ${shortName(defenderSide)}.`, 'combat');
        damageHero(match, defenderSide, excess, attacker.def.name);
      }
    }
  }
  for (const side of [match.player, match.foe]) {
    for (const card of side.lanes) if (card) { card.frozen = false; card.justPlayed = false; }
  }
  if (!match.winner) {
    match.round += 1;
    match.phase = 'play';
    startRound(match);
  }
}

export function checkWinner(match) {
  if (match.winner) return match.winner;
  if (match.player.hp <= 0 && match.foe.hp > 0
      && hasRelic(match, 'phoenix-ash') && !match.phoenixUsed) {
    match.phoenixUsed = true;
    match.player.hp = 1;
    pushLog(match, 'Phoenix Ash flares — you survive at 1 life!', 'chain');
    emit(match, { type: 'mend', side: 'player', amount: 1 });
    return null;
  }
  if (match.foe.hp <= 0 && match.player.hp <= 0) match.winner = 'player'; // challenger wins ties
  else if (match.foe.hp <= 0) match.winner = 'player';
  else if (match.player.hp <= 0) match.winner = 'foe';
  if (match.winner) {
    match.phase = 'over';
    emit(match, { type: 'gameOver', winner: match.winner });
    pushLog(match, match.winner === 'player'
      ? `${match.foeInfo.name} yields to the tide. Victory!`
      : 'Your banner sinks beneath the waves.', 'combat');
  }
  return match.winner;
}

// Human-readable forecast: what happens if `card` is played into `lane`
// (as the player, given the current chain), then combat resolves as-is.
export function forecastPlay(match, card, lane) {
  const lines = [];
  const foeCard = match.foe.lanes[lane];
  const chainCount = match.chain.suit === card.def.suit ? match.chain.count + 1 : 1;
  const chainBonus = (chainCount - 1) + (chainCount > 1 && hasRelic(match, 'chain-anchor') ? 1 : 0);
  const power = card.def.power + chainBonus;
  const tideBonus = SUITS[match.laneTide[lane]].id === card.def.suit ? 1 : 0;
  const combat = power + tideBonus;
  if (chainBonus > 0) lines.push(`Chain ×${chainCount}: +${chainBonus} power`);
  if (tideBonus) lines.push(`${LANES[lane].name} tide favours ${card.def.suit}: +1 in combat`);
  switch (card.def.ability) {
    case 'surge': lines.push(`Surge: ${card.def.amount} to ${match.foeInfo.name}`); break;
    case 'strike':
      lines.push(foeCard
        ? (foeCard.shield ? `Strike pops ${foeCard.def.name}'s Shield`
          : card.def.amount >= foeCard.hp ? `Strike destroys ${foeCard.def.name}`
          : `Strike wounds ${foeCard.def.name} (${foeCard.hp - card.def.amount} left)`)
        : 'Strike finds no target here');
      break;
    case 'draw': lines.push(`Draw ${card.def.amount}`); break;
    case 'mend': lines.push(`Restore up to ${card.def.amount} life`); break;
    case 'freeze': lines.push(foeCard ? `Freeze ${foeCard.def.name}: it deals 0` : 'Freeze finds no target here'); break;
    case 'rally': lines.push('Your other creatures +1 power'); break;
    case 'shield': lines.push('Shield absorbs the first hit'); break;
    case 'pierce': lines.push('Pierce spills excess onto the hero'); break;
    case 'venom': lines.push('Venom: +2 damage to creatures'); break;
    case 'siphon':
      lines.push(foeCard ? `Siphon: ${card.def.amount} to ${foeCard.def.name}, restore ${card.def.amount} life`
                         : `Siphon finds no target here, restore ${card.def.amount} life`);
      break;
    case 'aegis': lines.push('Aegis: your other creatures gain a Shield'); break;
    case 'echo': lines.push('Echo: a copy of this card joins your hand'); break;
    case 'overflow': lines.push(`Overflow: +${card.def.amount} energy this round`); break;
    default: break;
  }
  if (match.relics && match.relics.length) {
    lines.push(`Relics active: ${match.relics.length} drafted`);
  }
  const strikeKills = card.def.ability === 'strike' && foeCard && !foeCard.shield && card.def.amount >= foeCard.hp;
  const frozenFoe = card.def.ability === 'freeze' && foeCard;
  if (!foeCard || strikeKills) {
    lines.push(`Combat: ${combat} straight to ${match.foeInfo.name}`);
  } else {
    const dealt = combat + (card.def.ability === 'venom' ? 2 : 0);
    const taken = frozenFoe ? 0 : combatPower(match, foeCard, lane);
    const kills = !foeCard.shield && dealt >= foeCard.hp;
    const dies = taken > 0 && !(card.def.ability === 'shield') && taken >= card.def.health;
    lines.push(kills ? `Combat: destroys ${foeCard.def.name}` +
        (card.def.ability === 'pierce' && dealt > foeCard.hp ? `, ${dealt - foeCard.hp} pierces through` : '')
      : foeCard.shield ? `Combat: pops ${foeCard.def.name}'s Shield`
      : `Combat: leaves ${foeCard.def.name} at ${foeCard.hp - dealt}`);
    lines.push(dies ? `${card.def.name} falls in the clash`
      : taken > 0 ? `${card.def.name} survives at ${card.def.health - (card.def.ability === 'shield' ? 0 : taken)}`
      : `${card.def.name} takes no damage`);
  }
  return lines;
}

export { CARDS };
