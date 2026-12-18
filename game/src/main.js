// main.js — input, turn flow, animation, and the ?shot= screenshot scenes.
//
// Screens: title → table (play → foe plays → combat, per round) → victory /
// defeat, climbing a ladder of three duellists. Shot modes build rich,
// deterministic mid-game states through the real engine for screenshots:
//   ?shot=title | table | win | loss   (with ?seed=N)

import { OPPONENTS, RELICS, SUITS, suitById } from './cards.js';
import {
  drainEvents, instantiate, newMatch, playCard, pushLog, resolveCombat, useHeroPower,
} from './engine.js';
import { aiStep } from './ai.js';
import { ensureAudio, isMuted, setMuted, sfx } from './audio.js';
import { makeRng, seedFromQuery } from './rng.js';
import {
  BUTTONS, RELIC_RECTS, STAGE, drawEndScreen, drawRelicDraft, drawTable, drawTitle,
  foeHandCardRect, handCardRect, laneSlotRect,
} from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = seedFromQuery(location.search);

const view = {
  screen: 'title', // title | table | end
  match: null,
  opponentIndex: 0,
  ladderWins: 0,
  phase: 'play', // play | ai | combat | over
  selectedHand: null,
  hoverHand: null,
  hoverLane: null,
  message: null,
  anim: new Map(),
  particles: [],
  floaters: [],
  time: 0,
  muted: false,
  won: false,
  relics: [], // drafted relic ids, persist up the ladder
  draft: [], // 3 relic ids offered between duels
  hoverRelic: null,
};

let rng = makeRng(seed);
let anims = []; // {uid, start, dur, dx, dy, scale, rot, glow, chainBadge}
let timers = [];

function later(ms, fn) {
  if (shot) return;
  timers.push(setTimeout(fn, ms));
}
function clearTimers() { timers.forEach(clearTimeout); timers = []; }

function startDuel(opponentIndex) {
  clearTimers();
  if (opponentIndex === 0 && view.screen === 'title') view.relics = [];
  view.opponentIndex = opponentIndex;
  view.match = newMatch(rng, opponentIndex, view.relics);
  view.screen = 'table';
  view.phase = 'play';
  view.selectedHand = null;
  view.message = `${OPPONENTS[opponentIndex].name} — your move. Pick a card, then a lane.`;
  anims = [];
  view.particles = [];
  view.floaters = [];
  drainEvents(view.match);
  view.match.player.hand.forEach((card, i) => {
    anims.push({ uid: card.uid, start: performance.now() + i * 90, dur: 380, dx: -420, dy: 60, scale: 0.7, rot: -0.4 });
  });
}

// Between duels: draft 1 of 3 unowned relics, then climb with it equipped.
function openRelicDraft() {
  const pool = RELICS.map((r) => r.id).filter((id) => !view.relics.includes(id));
  view.draft = rng.shuffle(pool).slice(0, 3);
  view.hoverRelic = null;
  view.screen = 'draft';
}

function pickRelic(index) {
  const id = view.draft[index];
  if (!id) return;
  view.relics.push(id);
  view.draft = [];
  sfx.rally();
  startDuel(view.opponentIndex + 1);
}

function advanceAfterEnd() {
  const champion = view.won && view.opponentIndex >= OPPONENTS.length - 1;
  if (view.won && !champion) { openRelicDraft(); return; }
  if (champion) view.relics = [];
  startDuel(champion ? 0 : view.opponentIndex);
}

function burst(x, y, color, count = 16, speed = 130) {
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.9);
    view.particles.push({
      x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v - 40,
      r: 2 + Math.random() * 3.4, color, life: 0.9 + Math.random() * 0.5,
    });
  }
}

function floater(x, y, text, color, size = 27) {
  view.floaters.push({ x, y, text, color, size, life: 1.25, vy: -46 });
}

function slotCentre(side, lane) {
  const r = laneSlotRect(lane, side);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

// Turn engine events into motion, particles, floaters and sound.
function presentEvents(events) {
  const now = performance.now();
  for (const ev of events) {
    if (ev.type === 'play') {
      const slot = slotCentre(ev.side, ev.lane);
      const from = ev.side === 'player' ? { x: 630, y: 620 } : { x: 630, y: 66 };
      anims.push({
        uid: ev.uid, start: now, dur: 420,
        dx: from.x - slot.x, dy: from.y - slot.y, scale: 1.12, rot: ev.side === 'player' ? -0.06 : 0.06,
        glow: true, chainBadge: ev.chain >= 2 ? `CHAIN ×${ev.chain}` : null,
      });
      const card = (ev.side === 'player' ? view.match.player : view.match.foe).lanes[ev.lane];
      if (card) burst(slot.x, slot.y, suitById(card.def.suit).color, ev.chain >= 2 ? 30 : 14);
      sfx.play(ev.chain);
      if (ev.chain >= 2) floater(slot.x, slot.y - 92, `CHAIN ×${ev.chain}!`, '#ffd166', 30);
    } else if (ev.type === 'lunge') {
      anims.push({ uid: ev.uid, start: now, dur: 460, dx: 0, dy: ev.side === 'player' ? -34 : 34, scale: 1.06 });
    } else if (ev.type === 'hit') {
      const c = slotCentre(ev.side, ev.lane);
      floater(c.x, c.y - 30, `-${ev.amount}`, '#ff8a70', 30);
      burst(c.x, c.y, '#ffb02e', 12, 110);
      sfx.hit();
    } else if (ev.type === 'heroHit') {
      const p = ev.side === 'player' ? { x: 64, y: 428 } : { x: 64, y: 62 };
      floater(p.x + 30, p.y - 40, `-${ev.amount}`, '#ff6b57', 34);
      burst(p.x, p.y, '#ff7a3c', 22, 150);
      sfx.heroHit();
    } else if (ev.type === 'death') {
      const c = slotCentre(ev.side, ev.lane);
      burst(c.x, c.y, '#c9a9e8', 26, 160);
      floater(c.x, c.y, 'swept away', '#c9a9e8', 19);
      sfx.death();
    } else if (ev.type === 'shieldPop') {
      const c = slotCentre(ev.side, ev.lane);
      floater(c.x, c.y - 40, 'SHIELD', '#aee6ff', 20);
      burst(c.x, c.y, '#aee6ff', 16, 120);
      sfx.shield();
    } else if (ev.type === 'freeze') {
      const c = slotCentre(ev.side, ev.lane);
      floater(c.x, c.y - 40, 'FROZEN', '#aee6ff', 22);
      burst(c.x, c.y, '#d6f4ff', 18, 90);
      sfx.freeze();
    } else if (ev.type === 'mend') {
      if (ev.amount > 0) {
        const p = ev.side === 'player' ? { x: 64, y: 428 } : { x: 64, y: 62 };
        floater(p.x + 30, p.y - 40, `+${ev.amount}`, '#9be8a8', 28);
        burst(p.x, p.y, '#7ed957', 16, 90);
        sfx.mend();
      }
    } else if (ev.type === 'rally') {
      const c = slotCentre(ev.side, ev.lane);
      floater(c.x, c.y - 92, 'RALLY +1', '#ffd166', 22);
      sfx.rally();
    } else if (ev.type === 'draw') {
      anims.push({ uid: ev.uid, start: now, dur: 340, dx: ev.side === 'player' ? -460 : 460, dy: 0, scale: 0.8, rot: 0.3 });
      sfx.draw();
    } else if (ev.type === 'heroPower') {
      view.message = `${ev.name}!`;
      sfx.rally();
    } else if (ev.type === 'fatigue') {
      view.message = 'The deck is empty — fatigue bites!';
      sfx.error();
    } else if (ev.type === 'gameOver') {
      view.won = ev.winner === 'player';
      if (view.won) view.ladderWins = Math.max(view.ladderWins, view.opponentIndex + 1);
      later(1100, () => {
        view.screen = 'end';
        view.phase = 'over';
        if (view.won) {
          sfx.victory();
          for (let i = 0; i < 5; i++) {
            burst(300 + i * 170, 200 + (i % 2) * 90, SUITS[i % 4].color, 34, 220);
          }
        } else sfx.defeat();
      });
    }
  }
}

function endTurn() {
  if (view.phase !== 'play' || view.screen !== 'table') return;
  view.selectedHand = null;
  view.phase = 'ai';
  view.message = `${view.match.foeInfo.name} is playing…`;
  sfx.turn();
  const step = () => {
    if (view.match.winner) { presentEvents(drainEvents(view.match)); return; }
    const action = aiStep(view.match);
    presentEvents(drainEvents(view.match));
    if (action) {
      view.message = action.kind === 'play'
        ? `${view.match.foeInfo.name} plays ${action.name} to ${action.laneName}.`
        : `${view.match.foeInfo.name} uses ${view.match.foeInfo.heroPower.name}.`;
      later(720, step);
    } else {
      view.phase = 'combat';
      view.message = 'Combat — every lane clashes at once!';
      later(650, () => {
        resolveCombat(view.match);
        presentEvents(drainEvents(view.match));
        if (!view.match.winner) {
          later(950, () => {
            view.phase = 'play';
            view.message = `Round ${view.match.round} — your move.`;
            sfx.turn();
          });
        }
      });
    }
  };
  later(620, step);
}

function tryPlay(handIndex, lane) {
  if (view.phase !== 'play') return false;
  const ok = playCard(view.match, view.match.player, handIndex, lane);
  if (ok) {
    view.selectedHand = null;
    view.message = null;
    presentEvents(drainEvents(view.match));
    if (view.match.winner) view.phase = 'over';
  } else {
    sfx.error();
    const card = view.match.player.hand[handIndex];
    if (card && card.def.cost > view.match.player.energy) {
      view.message = `${card.def.name} costs ${card.def.cost} energy — you have ${view.match.player.energy}.`;
    } else if (view.match.player.lanes[lane]) {
      view.message = 'That lane already holds your creature.';
    }
  }
  return ok;
}

function usePower() {
  if (view.phase !== 'play') return;
  if (useHeroPower(view.match, view.match.player)) presentEvents(drainEvents(view.match));
  else sfx.error();
}

// ---- input ---------------------------------------------------------------

function toStage(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (STAGE.w / rect.width),
    y: (event.clientY - rect.top) * (STAGE.h / rect.height),
  };
}
const inside = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

canvas.addEventListener('pointermove', (event) => {
  const p = toStage(event);
  view.hoverHand = null;
  view.hoverLane = null;
  view.hoverRelic = null;
  if (view.screen === 'draft') {
    RELIC_RECTS.forEach((r, i) => { if (inside(p, r)) view.hoverRelic = i; });
    return;
  }
  if (view.screen !== 'table') return;
  view.match.player.hand.forEach((card, i) => {
    if (inside(p, handCardRect(i, view.match.player.hand.length))) view.hoverHand = i;
  });
  for (let lane = 0; lane < 3; lane++) {
    const r = laneSlotRect(lane, 'player');
    if (p.x >= r.x - 56 && p.x <= r.x + r.w + 56 && p.y >= 126 && p.y <= 478) view.hoverLane = lane;
  }
});

canvas.addEventListener('pointerdown', (event) => {
  ensureAudio();
  const p = toStage(event);
  if (view.screen === 'title') {
    if (inside(p, BUTTONS.play)) startDuel(0);
    return;
  }
  if (view.screen === 'draft') {
    RELIC_RECTS.forEach((r, i) => { if (inside(p, r)) pickRelic(i); });
    return;
  }
  if (view.screen === 'end') {
    if (inside(p, BUTTONS.next)) advanceAfterEnd();
    else if (inside(p, BUTTONS.title)) view.screen = 'title';
    return;
  }
  if (inside(p, BUTTONS.endTurn)) { endTurn(); return; }
  if (inside(p, BUTTONS.heroPower)) { usePower(); return; }
  // hand first (topmost), then lanes
  let picked = null;
  view.match.player.hand.forEach((card, i) => {
    if (inside(p, handCardRect(i, view.match.player.hand.length))) picked = i;
  });
  if (picked !== null) {
    view.selectedHand = view.selectedHand === picked ? null : picked;
    sfx.select();
    return;
  }
  for (let lane = 0; lane < 3; lane++) {
    const r = laneSlotRect(lane, 'player');
    if (p.x >= r.x - 56 && p.x <= r.x + r.w + 56 && p.y >= 126 && p.y <= 478) {
      if (view.selectedHand !== null) tryPlay(view.selectedHand, lane);
      return;
    }
  }
  view.selectedHand = null;
});

window.addEventListener('keydown', (event) => {
  ensureAudio();
  const key = event.key.toLowerCase();
  if (key === 'm') { setMuted(!isMuted()); view.muted = isMuted(); return; }
  if (view.screen === 'title') {
    if (key === 'enter' || key === ' ') startDuel(0);
    return;
  }
  if (view.screen === 'draft') {
    if (/^[1-3]$/.test(key)) pickRelic(Number(key) - 1);
    return;
  }
  if (view.screen === 'end') {
    if (key === 'enter' || key === ' ') advanceAfterEnd();
    return;
  }
  if (key === 'r') { rng = makeRng((Math.random() * 4294967296) >>> 0); startDuel(view.opponentIndex); return; }
  if (view.phase !== 'play') return;
  if (/^[1-7]$/.test(key)) {
    const i = Number(key) - 1;
    if (i < view.match.player.hand.length) {
      view.selectedHand = view.selectedHand === i ? null : i;
      sfx.select();
    }
  } else if (key === 'arrowleft' || key === 'arrowright') {
    const dir = key === 'arrowleft' ? -1 : 1;
    view.hoverLane = ((view.hoverLane ?? 1) + dir + 3) % 3;
  } else if (key === 'enter') {
    if (view.selectedHand !== null) {
      const lane = view.hoverLane !== null && !view.match.player.lanes[view.hoverLane]
        ? view.hoverLane
        : view.match.player.lanes.findIndex((c) => c === null);
      if (lane >= 0) tryPlay(view.selectedHand, lane);
    }
  } else if (key === 'e') endTurn();
  else if (key === 'h') usePower();
  else if (key === 'escape') view.selectedHand = null;
});

// ---- screenshot scenes ---------------------------------------------------
// Rich, honest mid-game states assembled through the engine's own pieces.

function shotCard(id, mods = {}) {
  const card = instantiate(id);
  Object.assign(card, mods);
  return card;
}

function buildShotTable() {
  rng = makeRng(seed);
  view.opponentIndex = 1;
  view.ladderWins = 1;
  view.relics = ['chain-anchor', 'storm-compass'];
  const match = newMatch(rng, 1, view.relics); // Captain Sable, 2 relics drafted
  match.round = 5;
  match.laneTide = [0, 1, 3]; // Ember / Tide / Gale tides
  match.player.hp = 19;
  match.player.energy = 4;
  match.player.maxEnergy = 7;
  match.foe.hp = 14;
  match.foe.energy = 7;
  match.foe.maxEnergy = 7;
  match.player.lanes = [
    shotCard('ember-knight', { hp: 3 }),
    shotCard('wave-serpent', { powerMod: 1 }),
    null,
  ];
  match.foe.lanes = [
    shotCard('venom-adder', { hp: 2 }),
    shotCard('root-warden', { hp: 4, shield: false }),
    shotCard('sky-dancer', { frozen: true }),
  ];
  match.player.hand = [
    shotCard('ember-squire'), shotCard('pyre-witch'), shotCard('soot-alchemist'),
    shotCard('briar-witch'), shotCard('solar-leviathan'),
  ];
  match.foe.hand = [
    shotCard('ash-archer'), shotCard('bramble-sprite'),
    shotCard('cinder-herald'), shotCard('magma-golem'),
  ];
  match.player.deck = match.player.deck.slice(0, 11);
  match.foe.deck = match.foe.deck.slice(0, 12);
  match.player.discard = [shotCard('reef-pup'), shotCard('gust-finch'), shotCard('thorn-archer')];
  match.foe.discard = [shotCard('cinder-imp'), shotCard('coral-guard')];
  match.chain = { suit: 'ember', count: 2 };
  match.log = [];
  pushLog(match, 'Captain Sable: “My cannons speak Ember and Thorn.”');
  pushLog(match, 'Round 4 — energy 6. Lane tides shift.');
  pushLog(match, 'You plays Ember Knight (3/4) to West Reef.');
  pushLog(match, 'Captain Sable plays Venom Adder (3/3) to West Reef.');
  pushLog(match, 'You plays Wave Serpent (6/4) to Deep Channel — Chain ×2, +1 power!', 'chain');
  pushLog(match, 'Captain Sable plays Root Warden (2/6) to Deep Channel.');
  pushLog(match, '— Combat: every lane clashes at once —', 'combat');
  pushLog(match, 'Ember Knight hits Venom Adder for 4 in West Reef.', 'combat');
  pushLog(match, 'Venom Adder hits Ember Knight for 5 in West Reef.', 'combat');
  pushLog(match, "Ember Knight's Shield absorbs the hit.");
  pushLog(match, 'Wave Serpent hits Root Warden for 7 in Deep Channel.', 'combat');
  pushLog(match, "Root Warden's Shield absorbs the hit.");
  pushLog(match, 'Sky Dancer strikes You for 3 in East Shoal.', 'combat');
  pushLog(match, 'You takes 3 damage (19 life left).', 'hurt');
  pushLog(match, 'Round 5 — energy 7. Lane tides shift.');
  pushLog(match, 'You plays Cinder Imp (3/1) to East Shoal — Chain ×2, +1 power!', 'chain');
  view.match = match;
  view.screen = 'table';
  view.phase = 'play';
  view.selectedHand = 1; // Pyre Witch, chain preview up
  view.hoverLane = 2;
  view.message = 'Chain ×3 — pick the glowing lane!';
  // frozen-in-time sparkle around the selected play
  const r = makeRng(99);
  for (let i = 0; i < 46; i++) {
    view.particles.push({
      x: 300 + r.next() * 700, y: 150 + r.next() * 380,
      vx: 0, vy: 0, r: 1.6 + r.next() * 3,
      color: SUITS[i % 4].color, life: 0.55 + r.next() * 0.45,
    });
  }
  view.floaters.push({ x: 892, y: 402, text: 'CHAIN ×2!', color: '#ffd166', size: 30, life: 1, vy: 0 });
}

function buildShotEnd(won) {
  rng = makeRng(seed);
  view.opponentIndex = 2;
  view.ladderWins = won ? 3 : 2;
  const match = newMatch(rng, 2); // The Drowned Queen
  match.round = won ? 9 : 8;
  match.player.hp = won ? 11 : 0;
  match.foe.hp = won ? 0 : 9;
  match.stats = { played: won ? 17 : 15, damageDealt: won ? 38 : 27, chains: 6, bestChain: 4 };
  match.log = [];
  pushLog(match, won ? 'The Drowned Queen yields to the tide. Victory!' : 'Your banner sinks beneath the waves.', 'combat');
  view.match = match;
  view.won = won;
  view.screen = 'end';
  view.phase = 'over';
  const r = makeRng(won ? 7 : 13);
  for (let i = 0; i < (won ? 90 : 30); i++) {
    view.particles.push({
      x: 120 + r.next() * 1040, y: 60 + r.next() * 520,
      vx: 0, vy: 0, r: 1.8 + r.next() * 3.6,
      color: won ? SUITS[i % 4].color : '#7fb6cc', life: 0.5 + r.next() * 0.5,
    });
  }
}

function buildShotDraft() {
  rng = makeRng(seed);
  view.opponentIndex = 0;
  view.ladderWins = 1;
  view.relics = ['tide-ledger'];
  view.draft = ['chain-anchor', 'phoenix-ash', 'kraken-eye'];
  view.hoverRelic = 1;
  view.screen = 'draft';
}

if (shot === 'draft') buildShotDraft();
else if (shot === 'table') buildShotTable();
else if (shot === 'win') buildShotEnd(true);
else if (shot === 'loss') buildShotEnd(false);
else if (shot === 'title') {
  view.screen = 'title';
  const r = makeRng(5);
  for (let i = 0; i < 40; i++) {
    view.particles.push({
      x: 80 + r.next() * 1120, y: 40 + r.next() * 420,
      vx: 0, vy: 0, r: 1.6 + r.next() * 3, color: SUITS[i % 4].color, life: 0.5 + r.next() * 0.5,
    });
  }
}

// ---- frame loop ------------------------------------------------------------

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) {
    view.time += dt;
    // animations → per-card offsets
    view.anim = new Map();
    anims = anims.filter((a) => now - a.start < a.dur + 60);
    for (const a of anims) {
      const t = Math.max(0, Math.min(1, (now - a.start) / a.dur));
      const ease = 1 - Math.pow(1 - t, 3);
      const back = t < 0.7 ? ease : 1 + Math.sin((t - 0.7) / 0.3 * Math.PI) * 0.04;
      view.anim.set(a.uid, {
        dx: (a.dx || 0) * (1 - ease),
        dy: (a.dy || 0) * (1 - ease) - (a.dy && Math.abs(a.dy) < 60 ? Math.sin(t * Math.PI) * Math.abs(a.dy) * 0.4 : 0),
        scale: (a.scale || 1) + (back - (a.scale || 1)) * ease,
        rot: (a.rot || 0) * (1 - ease),
        glow: a.glow && t < 1,
        chainBadge: t < 1 ? a.chainBadge : null,
      });
    }
    for (const p of view.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += 190 * dt; p.vx *= 0.985;
      p.life -= dt * 0.85;
    }
    view.particles = view.particles.filter((p) => p.life > 0);
    for (const f of view.floaters) { f.y += f.vy * dt; f.life -= dt * 0.8; }
    view.floaters = view.floaters.filter((f) => f.life > 0);
  } else {
    view.time = 2.0; // frozen, deterministic screenshot frame
  }
  if (view.screen === 'title') drawTitle(ctx, view);
  else if (view.screen === 'draft') drawRelicDraft(ctx, view);
  else if (view.screen === 'end') drawEndScreen(ctx, view);
  else drawTable(ctx, view);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
