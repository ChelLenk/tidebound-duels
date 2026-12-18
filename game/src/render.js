// render.js — draws every screen: title, the duel table, victory, defeat.
//
// Fixed 1280x720 stage. The layout helpers are exported so input handling in
// main.js hit-tests exactly the rectangles drawn here.

import { LANES, OPPONENTS, PLAYER_HERO, RELICS, SUITS, cardById, relicById, suitById } from './cards.js';
import { combatPower, forecastPlay, powerOf } from './engine.js';
import { FONT_BODY, FONT_TITLE, drawCard, drawCardBack, drawPortrait, drawSuitGlyph, roundRect } from './art.js';

export const STAGE = { w: 1280, h: 720 };
export const LANE_X = [368, 630, 892]; // lane centres
export const BOARD_CARD = { w: 104, h: 146 };
export const FOE_SLOT_Y = 136;
export const PLAYER_SLOT_Y = 322;
export const HAND_CARD = { w: 124, h: 174 };
export const FOE_HAND_CARD = { w: 80, h: 112 };

export function handCardRect(index, count) {
  const spread = Math.min(112, 640 / Math.max(count, 1));
  const total = spread * (count - 1);
  const cx = 630 - total / 2 + index * spread;
  return { x: cx - HAND_CARD.w / 2, y: 526, w: HAND_CARD.w, h: HAND_CARD.h, cx };
}

export function foeHandCardRect(index, count) {
  const spread = Math.min(76, 560 / Math.max(count, 1));
  const total = spread * (count - 1);
  const cx = 630 - total / 2 + index * spread;
  return { x: cx - FOE_HAND_CARD.w / 2, y: 10, w: FOE_HAND_CARD.w, h: FOE_HAND_CARD.h, cx };
}

export function laneSlotRect(lane, side) {
  return {
    x: LANE_X[lane] - BOARD_CARD.w / 2,
    y: side === 'foe' ? FOE_SLOT_Y : PLAYER_SLOT_Y,
    w: BOARD_CARD.w, h: BOARD_CARD.h,
  };
}

export const BUTTONS = {
  endTurn: { x: 24, y: 618, w: 188, h: 52 },
  heroPower: { x: 24, y: 552, w: 188, h: 56 },
  play: { x: 490, y: 470, w: 300, h: 62 },
  next: { x: 440, y: 560, w: 400, h: 60 },
  retry: { x: 440, y: 560, w: 400, h: 60 },
  title: { x: 540, y: 634, w: 200, h: 44 },
};

function text(ctx, str, x, y, { font = `16px ${FONT_BODY}`, color = '#eaf4fb', align = 'left', baseline = 'middle' } = {}) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(str, x, y);
}

export function drawBackdrop(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, STAGE.h);
  sky.addColorStop(0, '#0d2c46');
  sky.addColorStop(0.55, '#0a3d57');
  sky.addColorStop(1, '#06222f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, STAGE.w, STAGE.h);
  // stars
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 70; i++) {
    const sx = (i * 173) % STAGE.w;
    const sy = (i * 97) % 300;
    ctx.globalAlpha = 0.25 + ((i * 37) % 10) / 16;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // moon + halo
  const halo = ctx.createRadialGradient(1150, 84, 10, 1150, 84, 150);
  halo.addColorStop(0, 'rgba(255,244,200,0.5)');
  halo.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(980, -60, 340, 300);
  ctx.fillStyle = '#fdf3cf';
  ctx.beginPath(); ctx.arc(1150, 84, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(13,44,70,0.25)';
  ctx.beginPath(); ctx.arc(1138, 74, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(1162, 96, 5, 0, Math.PI * 2); ctx.fill();
  // rolling waves at the foot of the table
  for (let row = 0; row < 3; row++) {
    ctx.strokeStyle = `rgba(120,220,240,${0.16 - row * 0.04})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let px = 0; px <= STAGE.w; px += 8) {
      const py = 668 + row * 18 + Math.sin(px / 90 + time * 0.7 + row * 1.7) * 5;
      if (px === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
}

function panel(ctx, x, y, w, h, fill = 'rgba(6,24,38,0.82)') {
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(217,185,106,0.5)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
}

function lifeBar(ctx, x, y, w, hp, maxHp, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x, y, w, 18, 9); ctx.fill();
  const frac = Math.max(0, Math.min(1, hp / maxHp));
  if (frac > 0) {
    ctx.fillStyle = frac < 0.3 ? '#e74c3c' : color;
    roundRect(ctx, x + 2, y + 2, (w - 4) * frac, 14, 7); ctx.fill();
  }
  text(ctx, `${Math.max(hp, 0)} / ${maxHp} life`, x + w / 2, y + 9.5,
    { font: `800 12.5px ${FONT_BODY}`, color: '#ffffff', align: 'center' });
}

function energyPips(ctx, x, y, energy, maxEnergy) {
  for (let i = 0; i < maxEnergy; i++) {
    ctx.save();
    ctx.translate(x + i * 18, y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = i < energy ? '#35a7ff' : 'rgba(90,120,150,0.35)';
    if (i < energy) { ctx.shadowColor = '#35a7ff'; ctx.shadowBlur = 8; }
    roundRect(ctx, -7, -7, 14, 14, 3);
    ctx.fill();
    ctx.restore();
  }
}

function drawButton(ctx, rect, label, sub, { enabled = true, hot = false } = {}) {
  const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  if (!enabled) { grad.addColorStop(0, '#3c4c5c'); grad.addColorStop(1, '#2a3846'); }
  else if (hot) { grad.addColorStop(0, '#ffb02e'); grad.addColorStop(1, '#e07b1f'); }
  else { grad.addColorStop(0, '#1d7a8c'); grad.addColorStop(1, '#11586b'); }
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = grad;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = enabled ? 'rgba(255,233,176,0.85)' : 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.stroke();
  text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 - (sub ? 10 : 0),
    { font: `800 ${sub ? 19 : 21}px ${FONT_BODY}`, color: enabled ? '#ffffff' : '#9fb2c4', align: 'center' });
  if (sub) text(ctx, sub, rect.x + rect.w / 2, rect.y + rect.h / 2 + 15,
    { font: `600 12px ${FONT_BODY}`, color: enabled ? '#ffe9b0' : '#7e93a8', align: 'center' });
}

function drawLaneMats(ctx, view) {
  const { match, selectedHand, hoverLane } = view;
  for (let lane = 0; lane < 3; lane++) {
    const cx = LANE_X[lane];
    const tide = SUITS[match.laneTide[lane]];
    const canDrop = selectedHand !== null && match.player.lanes[lane] === null &&
      match.player.hand[selectedHand] && match.player.hand[selectedHand].def.cost <= match.player.energy;
    // mat
    const grad = ctx.createLinearGradient(cx, 126, cx, 478);
    grad.addColorStop(0, 'rgba(20,60,86,0.75)');
    grad.addColorStop(1, 'rgba(10,38,58,0.75)');
    ctx.fillStyle = grad;
    roundRect(ctx, cx - 112, 126, 224, 352, 18);
    ctx.fill();
    ctx.strokeStyle = canDrop ? (hoverLane === lane ? '#ffd166' : 'rgba(255,209,102,0.75)') : 'rgba(140,200,230,0.28)';
    ctx.lineWidth = canDrop ? 3 : 1.6;
    if (canDrop) { ctx.shadowColor = '#ffd166'; ctx.shadowBlur = hoverLane === lane ? 18 : 8; }
    roundRect(ctx, cx - 112, 126, 224, 352, 18);
    ctx.stroke();
    ctx.shadowBlur = 0;
    // empty slots
    for (const side of ['foe', 'player']) {
      const r = laneSlotRect(lane, side);
      const occupied = (side === 'foe' ? match.foe : match.player).lanes[lane];
      if (!occupied) {
        ctx.strokeStyle = 'rgba(200,230,250,0.35)';
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 1.8;
        roundRect(ctx, r.x, r.y, r.w, r.h, 10);
        ctx.stroke();
        ctx.setLineDash([]);
        text(ctx, side === 'foe' ? 'foe slot' : 'your slot', cx, r.y + r.h / 2,
          { font: `600 13px ${FONT_BODY}`, color: 'rgba(200,230,250,0.5)', align: 'center' });
      }
    }
    // lane name + tide banner between the slots
    ctx.fillStyle = 'rgba(6,24,38,0.88)';
    roundRect(ctx, cx - 104, 286, 208, 30, 15);
    ctx.fill();
    ctx.strokeStyle = tide.color;
    ctx.lineWidth = 1.6;
    roundRect(ctx, cx - 104, 286, 208, 30, 15);
    ctx.stroke();
    drawSuitGlyph(ctx, tide.id, cx - 88, 301, 9, tide.color);
    text(ctx, `${LANES[lane].name} · ${tide.name} +1`, cx - 74, 301.5,
      { font: `700 13.5px ${FONT_BODY}`, color: '#eaf4fb' });
    // clash arrows when both sides hold the lane
    const a = match.player.lanes[lane];
    const b = match.foe.lanes[lane];
    if (a && b) {
      text(ctx, `⚔${combatPower(match, b, lane)}v${combatPower(match, a, lane)}`, cx + 96, 301.5,
        { font: `800 12px ${FONT_BODY}`, color: '#ffd166', align: 'right' });
    }
  }
}

function drawBoardCards(ctx, view) {
  const { match, anim } = view;
  for (const side of ['foe', 'player']) {
    const state = side === 'foe' ? match.foe : match.player;
    state.lanes.forEach((card, lane) => {
      if (!card) return;
      const r = laneSlotRect(lane, side);
      const a = anim.get(card.uid) || {};
      ctx.save();
      ctx.translate(r.x + r.w / 2 + (a.dx || 0), r.y + r.h / 2 + (a.dy || 0));
      ctx.rotate(a.rot || 0);
      const scale = a.scale || 1;
      ctx.scale(scale, scale);
      if (a.alpha !== undefined) ctx.globalAlpha = a.alpha;
      drawCard(ctx, card, -r.w / 2, -r.h / 2, r.w, r.h, {
        glow: !!a.glow,
        chainBadge: a.chainBadge || null,
      });
      ctx.restore();
    });
  }
}

function drawHands(ctx, view) {
  const { match, selectedHand, hoverHand, anim } = view;
  // foe hand, face-up: their intent is readable, by design
  match.foe.hand.forEach((card, i) => {
    const r = foeHandCardRect(i, match.foe.hand.length);
    const a = anim.get(card.uid) || {};
    ctx.save();
    ctx.translate(r.x + r.w / 2 + (a.dx || 0), r.y + r.h / 2 + (a.dy || 0));
    ctx.rotate((i - (match.foe.hand.length - 1) / 2) * 0.035 + (a.rot || 0));
    drawCard(ctx, card, -r.w / 2, -r.h / 2, r.w, r.h, { dimmed: card.def.cost > match.foe.energy && view.phase === 'ai' });
    ctx.restore();
  });
  ctx.fillStyle = 'rgba(6,24,38,0.92)';
  roundRect(ctx, 630 - 196, 120, 392, 21, 10);
  ctx.fill();
  text(ctx, `${match.foeInfo.name}'s hand — face up, read their plan`, 630, 131,
    { font: `700 12px ${FONT_BODY}`, color: '#ffe9b0', align: 'center' });
  // player hand
  match.player.hand.forEach((card, i) => {
    const r = handCardRect(i, match.player.hand.length);
    const a = anim.get(card.uid) || {};
    const lift = selectedHand === i ? -52 : hoverHand === i ? -18 : 0;
    ctx.save();
    ctx.translate(r.x + r.w / 2 + (a.dx || 0), r.y + r.h / 2 + lift + (a.dy || 0));
    ctx.rotate((i - (match.player.hand.length - 1) / 2) * 0.03 + (a.rot || 0));
    const scale = a.scale || 1;
    ctx.scale(scale, scale);
    drawCard(ctx, card, -r.w / 2, -r.h / 2, r.w, r.h, {
      selected: selectedHand === i,
      dimmed: card.def.cost > match.player.energy,
      chainBadge: selectedHand === i && match.chain.suit === card.def.suit && match.chain.count >= 1
        ? `CHAIN ×${match.chain.count + 1}` : null,
    });
    ctx.restore();
    // hotkey number
    ctx.fillStyle = 'rgba(6,24,38,0.92)';
    ctx.beginPath(); ctx.arc(r.x + 2, 528 + lift, 10.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d9b96a'; ctx.lineWidth = 1.4; ctx.stroke();
    text(ctx, String(i + 1), r.x + 2, 528.5 + lift, { font: `800 12px ${FONT_BODY}`, color: '#ffe9b0', align: 'center' });
  });
}

function drawSidePanel(ctx, view) {
  const { match } = view;
  panel(ctx, 8, 8, 220, 704);
  // foe block
  drawPortrait(ctx, match.foeInfo.portrait, 64, 62, 44, match.foeInfo.hue);
  text(ctx, match.foeInfo.name, 118, 38, { font: `800 16px ${FONT_BODY}`, color: '#ffffff' });
  text(ctx, match.foeInfo.title, 118, 58, { font: `600 11.5px ${FONT_BODY}`, color: '#a9c6da' });
  text(ctx, `⚡ ${match.foe.energy}/${match.foe.maxEnergy} energy`, 118, 78,
    { font: `700 12.5px ${FONT_BODY}`, color: '#8fd0ff' });
  lifeBar(ctx, 20, 118, 196, match.foe.hp, match.foe.maxHp, '#e07b1f');
  text(ctx, `Deck ${match.foe.deck.length} · Discard ${match.foe.discard.length} · Hand ${match.foe.hand.length}`,
    118, 152, { font: `600 12.5px ${FONT_BODY}`, color: '#a9c6da', align: 'center' });
  if (match.foeInfo.heroPower) {
    text(ctx, `${match.foeInfo.heroPower.name} (2⚡)`, 20, 170,
      { font: `800 11.5px ${FONT_BODY}`, color: '#c9a9e8' });
    text(ctx, match.foeInfo.heroPower.text, 20, 186,
      { font: `600 10.5px ${FONT_BODY}`, color: '#a9c6da' });
  }
  // ladder progress
  text(ctx, 'THE LADDER', 118, 212, { font: `800 12px ${FONT_BODY}`, color: '#d9b96a', align: 'center' });
  OPPONENTS.forEach((opp, i) => {
    const y = 236 + i * 34;
    const state = i < view.opponentIndex || (view.ladderWins > i) ? 'beaten'
      : i === view.opponentIndex ? 'current' : 'ahead';
    ctx.fillStyle = state === 'current' ? 'rgba(255,209,102,0.18)' : 'rgba(255,255,255,0.05)';
    roundRect(ctx, 20, y - 14, 196, 28, 8); ctx.fill();
    drawPortrait(ctx, opp.portrait, 38, y, 12, opp.hue);
    text(ctx, ['Pip the Runner', 'Captain Sable', 'Drowned Queen'][i], 56, y, { font: `700 12.5px ${FONT_BODY}`,
      color: state === 'ahead' ? '#7e93a8' : '#ffffff' });
    text(ctx, state === 'beaten' ? '✓ beaten' : state === 'current' ? '⚔ now' : `${opp.hp} life`,
      208, y, { font: `700 11.5px ${FONT_BODY}`, color: state === 'beaten' ? '#7ed957' : '#ffd166', align: 'right' });
  });
  // round + chain
  text(ctx, `ROUND ${match.round}`, 118, 344, { font: `800 20px ${FONT_TITLE}`, color: '#ffffff', align: 'center' });
  const chain = match.chain;
  if (chain.count >= 1 && chain.suit) {
    const suit = suitById(chain.suit);
    drawSuitGlyph(ctx, chain.suit, 34, 374, 13, suit.color);
    text(ctx, `${suit.name} Chain ×${chain.count} · next ${suit.name} +${chain.count}`,
      54, 374, { font: `700 12.5px ${FONT_BODY}`, color: suit.pale });
  } else {
    text(ctx, 'Chain: play same-suit cards back to back', 118, 374,
      { font: `600 12px ${FONT_BODY}`, color: '#a9c6da', align: 'center' });
  }
  // player block
  drawPortrait(ctx, 'hero', 64, 428, 44, PLAYER_HERO.hue);
  text(ctx, 'You', 118, 404, { font: `800 17px ${FONT_BODY}`, color: '#ffffff' });
  text(ctx, 'Tidebound Duellist', 118, 424, { font: `600 11.5px ${FONT_BODY}`, color: '#a9c6da' });
  text(ctx, `Deck ${match.player.deck.length} · Discard ${match.player.discard.length}`,
    118, 444, { font: `600 12.5px ${FONT_BODY}`, color: '#a9c6da' });
  lifeBar(ctx, 20, 484, 196, match.player.hp, match.player.maxHp, '#2ec5d8');
  text(ctx, 'Energy', 20, 522, { font: `800 13px ${FONT_BODY}`, color: '#8fd0ff' });
  energyPips(ctx, 80, 522, match.player.energy, match.player.maxEnergy);
  text(ctx, `${match.player.energy}/${match.player.maxEnergy}`, 208, 522,
    { font: `800 13px ${FONT_BODY}`, color: '#ffffff', align: 'right' });
  const power = PLAYER_HERO.heroPower;
  const powerReady = !match.player.heroPowerUsed && match.player.energy >= power.cost && view.phase === 'play';
  drawButton(ctx, BUTTONS.heroPower, `${power.name} · 2⚡`,
    match.player.heroPowerUsed ? 'used this round' : power.text,
    { enabled: powerReady });
  drawButton(ctx, BUTTONS.endTurn, view.phase === 'play' ? 'END TURN ▸' : '…',
    view.phase === 'play' ? 'foe plays, then combat (E)' : view.phase === 'ai' ? 'foe is playing…' : 'combat!',
    { enabled: view.phase === 'play', hot: view.phase === 'play' });
}

const LOG_COLORS = {
  info: '#a9c6da', play: '#eaf4fb', chain: '#ffd166', hurt: '#ff9d8a',
  death: '#c9a9e8', mend: '#9be8a8', freeze: '#aee6ff', combat: '#ffb02e',
};

function drawLogPanel(ctx, view) {
  const { match, selectedHand, hoverLane } = view;
  panel(ctx, 1032, 8, 240, 704);
  // forecast / help box
  text(ctx, 'FORECAST', 1152, 30, { font: `800 13px ${FONT_BODY}`, color: '#d9b96a', align: 'center' });
  let lines;
  const card = selectedHand !== null ? match.player.hand[selectedHand] : null;
  if (card) {
    const lane = hoverLane !== null && match.player.lanes[hoverLane] === null ? hoverLane
      : match.player.lanes.findIndex((c) => c === null);
    text(ctx, `${card.def.name} → ${lane >= 0 ? LANES[lane].name : 'no open lane'}`, 1152, 54,
      { font: `800 14.5px ${FONT_BODY}`, color: '#ffffff', align: 'center' });
    lines = lane >= 0 ? forecastPlay(match, card, lane) : ['Every lane is full.'];
    lines.push('');
    lines.push(`Energy after: ${match.player.energy - card.def.cost}/${match.player.maxEnergy}`);
    const incoming = match.foe.lanes.reduce((sum, foeCard, i) =>
      sum + (foeCard && !match.player.lanes[i] && i !== lane ? combatPower(match, foeCard, i) : 0), 0);
    lines.push(incoming > 0
      ? `Unblocked foe damage: ${incoming}`
      : 'No unblocked foe damage.');
    if (match.chain.count >= 1) {
      lines.push(`Keep the ${suitById(match.chain.suit).name} chain alive!`);
    }
  } else {
    lines = [
      'Pick a card (click or 1–7),',
      'then click a glowing lane.',
      '',
      'Same-suit plays in a row build',
      'a Chain: +1 power per link.',
      '',
      'Unblocked creatures hit the',
      'hero. Blocked ones clash.',
      '',
      'Lane tides favour one suit',
      'each round: +1 combat power.',
    ];
  }
  lines.slice(0, 9).forEach((line, i) => {
    text(ctx, line, 1048, 82 + i * 21, { font: `600 13px ${FONT_BODY}`, color: '#dceefb' });
  });
  // relics panel: drafted 1 of 3 between duels, 12 in the catalogue
  const relicTop = 82 + 9 * 21 + 12;
  text(ctx, `RELICS ${match.relics ? match.relics.length : 0} / ${RELICS.length}`, 1152, relicTop,
    { font: `800 13px ${FONT_BODY}`, color: '#d9b96a', align: 'center' });
  const owned = (match.relics || []).map(relicById).filter(Boolean);
  if (owned.length) {
    owned.slice(0, 3).forEach((relic, i) => {
      drawSuitGlyph(ctx, relic.glyph, 1058, relicTop + 24 + i * 22, 8, relic.color);
      text(ctx, relic.name, 1074, relicTop + 24 + i * 22,
        { font: `700 12.5px ${FONT_BODY}`, color: '#ffe9b0' });
    });
  } else {
    text(ctx, 'Win a duel to draft 1 of 3 relics.', 1152, relicTop + 24,
      { font: `600 12px ${FONT_BODY}`, color: '#a9c6da', align: 'center' });
    text(ctx, 'They persist up the ladder.', 1152, relicTop + 44,
      { font: `600 12px ${FONT_BODY}`, color: '#a9c6da', align: 'center' });
  }
  const logTop = relicTop + 88;
  text(ctx, 'BATTLE LOG', 1152, logTop, { font: `800 13px ${FONT_BODY}`, color: '#d9b96a', align: 'center' });
  const entries = match.log.slice(-9);
  entries.forEach((entry, i) => {
    const alpha = 0.45 + 0.55 * ((i + 1) / entries.length);
    ctx.globalAlpha = alpha;
    // crude wrap at 34 chars
    const words = entry.text.split(' ');
    const wrapped = [];
    let line = '';
    for (const word of words) {
      if ((line + ' ' + word).trim().length > 34 && line) { wrapped.push(line); line = word; }
      else line = (line + ' ' + word).trim();
    }
    if (line) wrapped.push(line);
    wrapped.slice(0, 2).forEach((w, j) => {
      text(ctx, w, 1046, logTop + 24 + i * 23 + j * 12.5,
        { font: `600 11.5px ${FONT_BODY}`, color: LOG_COLORS[entry.kind] || '#dceefb' });
    });
    ctx.globalAlpha = 1;
  });
}

function drawParticles(ctx, view) {
  for (const p of view.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const f of view.floaters) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    text(ctx, f.text, f.x, f.y, { font: `800 ${f.size || 26}px ${FONT_BODY}`, color: f.color, align: 'center' });
    ctx.restore();
  }
}

export function drawTable(ctx, view) {
  drawBackdrop(ctx, view.time);
  drawLaneMats(ctx, view);
  drawBoardCards(ctx, view);
  drawSidePanel(ctx, view);
  drawLogPanel(ctx, view);
  if (view.message) {
    ctx.font = `700 16px ${FONT_BODY}`;
    const pillW = Math.min(640, ctx.measureText(view.message).width + 52);
    const pillX = Math.max(244, Math.min(1016 - pillW, 750 - pillW / 2));
    ctx.fillStyle = 'rgba(6,24,38,0.9)';
    roundRect(ctx, pillX, 484, pillW, 36, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(217,185,106,0.7)';
    ctx.lineWidth = 1.6;
    roundRect(ctx, pillX, 484, pillW, 36, 18);
    ctx.stroke();
    text(ctx, view.message, pillX + pillW / 2, 502, { font: `700 16px ${FONT_BODY}`, color: '#ffe9b0', align: 'center' });
  }
  drawHands(ctx, view);
  drawParticles(ctx, view);
  text(ctx, view.muted ? 'M: sound off' : 'M: sound on · R: restart duel', 1016, 706,
    { font: `600 11.5px ${FONT_BODY}`, color: 'rgba(200,230,250,0.65)', align: 'right' });
}

const TITLE_FAN = ['magma-golem', 'wave-serpent', 'briar-titan', 'cyclone-roc', 'cinder-herald'];

export function drawTitle(ctx, view) {
  drawBackdrop(ctx, view.time);
  // fanned hero cards behind the title
  TITLE_FAN.forEach((id, i) => {
    const def = cardById(id);
    ctx.save();
    ctx.translate(640 + (i - 2) * 150, 542 + Math.abs(i - 2) * 22);
    ctx.rotate((i - 2) * 0.14);
    drawCard(ctx, def, -75, -106, 150, 212, {});
    ctx.restore();
  });
  // dim veil for text legibility
  const veil = ctx.createLinearGradient(0, 0, 0, 470);
  veil.addColorStop(0, 'rgba(4,16,28,0.72)');
  veil.addColorStop(1, 'rgba(4,16,28,0)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, STAGE.w, 470);
  text(ctx, 'TIDEBOUND', 640, 104, { font: `800 92px ${FONT_TITLE}`, color: '#fdf3cf', align: 'center' });
  text(ctx, 'D U E L S', 640, 176, { font: `800 54px ${FONT_TITLE}`, color: '#7fe3f2', align: 'center' });
  text(ctx, 'A lane card battler of chains, tides and readable intent', 640, 222,
    { font: `italic 600 20px ${FONT_TITLE}`, color: '#dceefb', align: 'center' });
  SUITS.forEach((suit, i) => {
    drawSuitGlyph(ctx, suit.id, 640 + (i - 1.5) * 64, 256, 17, suit.color);
  });
  text(ctx, '64 cards · 4 suits · 13 abilities · 12 relics drafted between duels', 640, 284,
    { font: `800 15px ${FONT_BODY}`, color: '#ffe9b0', align: 'center' });
  // how to play
  panel(ctx, 70, 300, 430, 196);
  text(ctx, 'HOW TO PLAY', 285, 326, { font: `800 16px ${FONT_BODY}`, color: '#d9b96a', align: 'center' });
  const how = [
    'Play creatures into 3 lanes. Your foe\'s',
    'hand is face up — read it, counter it.',
    'Same-suit plays back to back build a',
    'Chain: +1 power per link, kept for good.',
    'End your turn: the foe plays, then every',
    'lane clashes at once. Unblocked creatures',
    'strike the hero. First to 0 life falls.',
    'Win a duel: draft 1 of 3 relics (of 12).',
  ];
  how.forEach((line, i) => text(ctx, line, 94, 350 + i * 19,
    { font: `600 14px ${FONT_BODY}`, color: '#eaf4fb' }));
  // ladder
  panel(ctx, 780, 300, 430, 196);
  text(ctx, 'CLIMB THE LADDER', 995, 326, { font: `800 16px ${FONT_BODY}`, color: '#d9b96a', align: 'center' });
  OPPONENTS.forEach((opp, i) => {
    const y = 366 + i * 44;
    drawPortrait(ctx, opp.portrait, 830, y, 19, opp.hue);
    text(ctx, opp.name, 860, y - 8, { font: `800 16px ${FONT_BODY}`, color: '#ffffff' });
    text(ctx, `${opp.title} · ${opp.hp} life`, 860, y + 12,
      { font: `600 12.5px ${FONT_BODY}`, color: '#a9c6da' });
  });
  drawButton(ctx, BUTTONS.play, '⚔  START THE DUEL', 'click or press Enter', { hot: true });
  ctx.fillStyle = 'rgba(6,24,38,0.9)';
  roundRect(ctx, 640 - 370, 686, 740, 26, 13);
  ctx.fill();
  text(ctx, 'Mouse or keys: 1–7 pick a card · ←/→ lane · Enter play · E end turn · H Tidecall · M mute',
    640, 699.5, { font: `600 14px ${FONT_BODY}`, color: 'rgba(220,240,255,0.92)', align: 'center' });
  drawParticles(ctx, view);
}

export function drawEndScreen(ctx, view) {
  const { match, won } = view;
  drawBackdrop(ctx, view.time);
  // the fallen / triumphant portrait, large
  const opp = match.foeInfo;
  ctx.save();
  ctx.globalAlpha = won ? 0.55 : 0.95;
  drawPortrait(ctx, won ? 'hero' : opp.portrait, 640, 272, 118, won ? PLAYER_HERO.hue : opp.hue);
  ctx.restore();
  const veil = ctx.createLinearGradient(0, 300, 0, 720);
  veil.addColorStop(0, 'rgba(4,16,28,0)');
  veil.addColorStop(1, 'rgba(4,16,28,0.78)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 300, STAGE.w, 420);
  const champion = won && view.opponentIndex >= OPPONENTS.length - 1;
  text(ctx, champion ? 'CHAMPION OF THE TIDES' : won ? 'VICTORY' : 'DEFEAT', 640, 96,
    { font: `800 ${champion ? 62 : 84}px ${FONT_TITLE}`, color: won ? '#ffd166' : '#ff9d8a', align: 'center' });
  text(ctx, won
    ? champion ? 'The Drowned Queen yields her court. The deep is yours.'
      : `${opp.name} yields to the tide.`
    : `${opp.name} keeps the deep… this time.`,
    640, 152, { font: `italic 600 21px ${FONT_TITLE}`, color: '#eaf4fb', align: 'center' });
  if (won && !champion) {
    const next = OPPONENTS[view.opponentIndex + 1];
    drawPortrait(ctx, next.portrait, 640, 452, 40, next.hue);
    text(ctx, `Next: ${next.name} · ${next.hp} life`, 640, 512,
      { font: `800 19px ${FONT_BODY}`, color: '#ffffff', align: 'center' });
  }
  // stats strip
  const stats = [
    [`${match.round}`, 'rounds'],
    [`${match.stats.played}`, 'cards played'],
    [`${match.stats.damageDealt}`, 'damage dealt'],
    [`×${Math.max(match.stats.bestChain, 1)}`, 'best chain'],
    [`${Math.max(match.player.hp, 0)}`, 'life remaining'],
  ];
  panel(ctx, 290, won && !champion ? 402 : 420, 700, 84);
  stats.forEach(([value, label], i) => {
    const x = 290 + 70 + i * 140;
    const y = (won && !champion ? 402 : 420) + 30;
    text(ctx, value, x, y, { font: `800 30px ${FONT_BODY}`, color: '#ffd166', align: 'center' });
    text(ctx, label, x, y + 30, { font: `600 12.5px ${FONT_BODY}`, color: '#a9c6da', align: 'center' });
  });
  if (won && !champion) {
    // next-opponent portrait sits above the stats; shift handled by panel y
  }
  drawButton(ctx, BUTTONS.next,
    champion ? '⚔  DUEL AGAIN' : won ? '⚔  NEXT DUEL' : '↻  REMATCH',
    'click or press Enter', { hot: true });
  drawButton(ctx, BUTTONS.title, 'Title screen', null, {});
  drawParticles(ctx, view);
}

// Relic draft between duels: pick 1 of 3, it persists up the ladder.
export const RELIC_RECTS = [0, 1, 2].map((i) => ({ x: 190 + i * 310, y: 250, w: 280, h: 300 }));

export function drawRelicDraft(ctx, view) {
  drawBackdrop(ctx, view.time);
  text(ctx, 'DRAFT A RELIC', 640, 92, { font: `800 58px ${FONT_TITLE}`, color: '#ffd166', align: 'center' });
  text(ctx, 'Victory earns a relic — choose 1 of 3. It persists for every duel above.',
    640, 142, { font: `italic 600 19px ${FONT_TITLE}`, color: '#eaf4fb', align: 'center' });
  text(ctx, `Owned: ${view.relics.length} of ${RELICS.length} relics · click a relic or press 1–3`,
    640, 182, { font: `700 15px ${FONT_BODY}`, color: '#ffe9b0', align: 'center' });
  (view.draft || []).forEach((id, i) => {
    const relic = relicById(id);
    if (!relic) return;
    const r = RELIC_RECTS[i];
    const hot = view.hoverRelic === i;
    panel(ctx, r.x, r.y, r.w, r.h, hot ? 'rgba(46,52,20,0.94)' : 'rgba(6,24,38,0.9)');
    if (hot) {
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3;
      roundRect(ctx, r.x, r.y, r.w, r.h, 14);
      ctx.stroke();
    }
    drawSuitGlyph(ctx, relic.glyph, r.x + r.w / 2, r.y + 74, 40, relic.color);
    text(ctx, relic.name, r.x + r.w / 2, r.y + 142,
      { font: `800 24px ${FONT_BODY}`, color: '#ffffff', align: 'center' });
    const words = relic.text.split(' ');
    const wrapped = [];
    let line = '';
    for (const word of words) {
      if ((line + ' ' + word).trim().length > 26 && line) { wrapped.push(line); line = word; }
      else line = (line + ' ' + word).trim();
    }
    if (line) wrapped.push(line);
    wrapped.forEach((w, j) => text(ctx, w, r.x + r.w / 2, r.y + 184 + j * 24,
      { font: `600 16px ${FONT_BODY}`, color: '#dceefb', align: 'center' }));
    text(ctx, `press ${i + 1}`, r.x + r.w / 2, r.y + r.h - 30,
      { font: `800 14px ${FONT_BODY}`, color: '#ffd166', align: 'center' });
  });
  drawParticles(ctx, view);
}

export { powerOf };
