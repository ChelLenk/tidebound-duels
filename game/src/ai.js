// ai.js — the opponent's brain: a readable, counterable planner.
//
// The foe's hand is face-up, so its plan should be legible: it hunts lethal,
// takes winning trades, blocks face damage, builds same-suit Chains, and
// spends its hero power when it matters. Skill scales how sharply it picks:
// Pip grabs a near-random decent play, the Queen always takes the best line
// and plans around the lane tides.

import { LANES, SUITS } from './cards.js';
import { canPlay, combatPower, playCard, powerOf, useHeroPower } from './engine.js';

function scorePlay(match, side, foe, handIndex, lane, sharp) {
  const card = side.hand[handIndex];
  const chain = side === match.player ? match.chain : match.foeChain;
  const chainBonus = chain.suit === card.def.suit ? chain.count : 0;
  const power = card.def.power + chainBonus;
  const tideBonus = SUITS[match.laneTide[lane]].id === card.def.suit ? 1 : 0;
  const combat = power + tideBonus;
  const foeCard = foe.lanes[lane];
  let score = power * 1.1 + card.def.health * 0.8 - card.def.cost * 0.35;

  if (sharp) score += chainBonus * 2.2 + tideBonus * 0.9;
  else score += chainBonus * 0.8;

  switch (card.def.ability) {
    case 'surge': score += card.def.amount * 1.6; break;
    case 'strike':
      if (foeCard && !foeCard.shield) {
        score += card.def.amount >= foeCard.hp ? 4 + powerOf(foeCard) : card.def.amount * 0.9;
      }
      break;
    case 'draw': score += card.def.amount * 1.7; break;
    case 'mend': score += Math.min(card.def.amount, side.maxHp - side.hp) * 0.9; break;
    case 'freeze': if (foeCard) score += combatPower(match, foeCard, lane) * 0.9; break;
    case 'rally': score += side.lanes.filter(Boolean).length * 1.4; break;
    case 'shield': score += 1.2; break;
    case 'venom': if (foeCard) score += 1.6; break;
    case 'pierce': score += 0.8; break;
    case 'siphon': score += (foeCard ? card.def.amount * 0.9 : 0) + Math.min(card.def.amount, side.maxHp - side.hp) * 0.7; break;
    case 'aegis': score += side.lanes.filter((c) => c && !c.shield).length * 1.1; break;
    case 'echo': score += 1.8 + power * 0.25; break;
    case 'overflow': score += card.def.amount * 1.5; break;
    default: break;
  }

  if (!foeCard) {
    score += combat * 1.35; // unblocked face damage
    if (combat + (card.def.ability === 'surge' ? card.def.amount : 0) >= foe.hp) score += 60; // lethal
  } else {
    const dealt = combat + (card.def.ability === 'venom' ? 2 : 0);
    const taken = card.def.ability === 'freeze' ? 0 : combatPower(match, foeCard, lane);
    const kills = !foeCard.shield && dealt >= foeCard.hp;
    const dies = taken >= card.def.health && card.def.ability !== 'shield';
    if (kills && !dies) score += 5 + powerOf(foeCard);       // clean winning trade
    else if (kills && dies) score += 1.5;                     // even trade
    else if (dies) score -= 3.5;                              // feeding a creature away
    if (combatPower(match, foeCard, lane) >= side.hp) score += 7; // must block lethal
    else score += combatPower(match, foeCard, lane) * 0.55;   // blocking face damage
  }
  // Prefer keeping a same-suit card for next link when energy is tight.
  if (sharp && chain.suit === card.def.suit && side.energy - card.def.cost >= 2) score += 0.6;
  return score;
}

// All legal plays for a side, best first.
export function rankedPlays(match, side) {
  const foe = side === match.player ? match.foe : match.player;
  const sharp = side === match.player ? true : match.foeInfo.skill >= 0.65;
  const plays = [];
  side.hand.forEach((card, handIndex) => {
    for (let lane = 0; lane < 3; lane++) {
      if (canPlay(match, side, handIndex, lane)) {
        plays.push({ handIndex, lane, score: scorePlay(match, side, foe, handIndex, lane, sharp), name: card.def.name });
      }
    }
  });
  return plays.sort((a, b) => b.score - a.score);
}

function maybeHeroPower(match, side) {
  const power = side.heroPower;
  if (!power || side.heroPowerUsed || side.energy < power.cost) return false;
  if (power.name === 'Iron Aegis') {
    const hurt = side.lanes.filter((c) => c && !c.shield);
    if (hurt.length && (side.energy <= power.cost + 1 || hurt.some((c) => c.hp <= 3))) {
      return useHeroPower(match, side);
    }
  }
  if (power.name === 'Cold Grasp') {
    const targets = match.player.lanes.filter(Boolean);
    if (targets.some((c) => c.hp <= 2) || (targets.length && side.energy <= power.cost)) {
      return useHeroPower(match, side);
    }
  }
  return false;
}

// One AI decision: play the chosen card (or hero power), or null when done.
// The caller animates between decisions so the plan reads on screen.
export function aiStep(match) {
  const side = match.foe;
  if (match.winner) return null;
  const plays = rankedPlays(match, side);
  const skill = match.foeInfo.skill;
  const affordable = plays.filter((p) => p.score > 1.2);
  if (!affordable.length) {
    return maybeHeroPower(match, side) ? { kind: 'heroPower' } : null;
  }
  let choice = affordable[0];
  if (skill < 0.5) {
    const pool = affordable.slice(0, Math.min(3, affordable.length));
    choice = pool[match.rng.int(pool.length)];
  } else if (skill < 0.85 && affordable.length > 1 && match.rng.next() < 0.18) {
    choice = affordable[1];
  }
  const card = side.hand[choice.handIndex];
  const ok = playCard(match, side, choice.handIndex, choice.lane);
  if (!ok) return null;
  return { kind: 'play', name: card.def.name, lane: choice.lane, laneName: LANES[choice.lane].name };
}

export function aiTakeWholeTurn(match) {
  let guard = 0;
  while (!match.winner && guard++ < 12) {
    if (!aiStep(match)) break;
  }
}
