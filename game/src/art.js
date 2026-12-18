// art.js — all artwork is drawn in code: suit glyphs, creature silhouettes,
// duellist portraits, and the card frame itself. No image files anywhere.

import { ABILITIES, suitById } from './cards.js';

export const FONT_TITLE = 'Georgia, "Times New Roman", serif';
export const FONT_BODY = '"Segoe UI", Roboto, Helvetica, Arial, sans-serif';

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function drawSuitGlyph(ctx, suitId, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  if (suitId === 'ember') { // flame
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.bezierCurveTo(r * 0.75, -r * 0.25, r * 0.62, r * 0.45, r * 0.3, r * 0.78);
    ctx.bezierCurveTo(r * 0.12, r * 0.95, -r * 0.12, r * 0.95, -r * 0.3, r * 0.78);
    ctx.bezierCurveTo(-r * 0.62, r * 0.45, -r * 0.7, -r * 0.1, -r * 0.28, -r * 0.5);
    ctx.bezierCurveTo(-r * 0.18, -r * 0.28, -r * 0.05, -r * 0.2, 0, -r);
    ctx.fill();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#fff3e0';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.42, r * 0.24, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (suitId === 'tide') { // wave crest
    ctx.lineWidth = r * 0.34;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, r * 0.12, r * 0.72, Math.PI * 0.95, Math.PI * 2.05);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.1, r * 0.42, r * 0.42, Math.PI * 0.95, Math.PI * 2.0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.68, -r * 0.52, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (suitId === 'thorn') { // leaf with thorns
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.bezierCurveTo(r * 0.85, -r * 0.35, r * 0.7, r * 0.55, 0, r);
    ctx.bezierCurveTo(-r * 0.7, r * 0.55, -r * 0.85, -r * 0.35, 0, -r);
    ctx.fill();
    ctx.globalAlpha = 0.6;
    ctx.strokeStyle = '#10240a';
    ctx.lineWidth = r * 0.14;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.8);
    ctx.quadraticCurveTo(r * 0.1, 0, 0, r * 0.85);
    ctx.stroke();
  } else { // gale swirl
    ctx.lineWidth = r * 0.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.74, Math.PI * 0.15, Math.PI * 1.55);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.4, Math.PI * 1.1, Math.PI * 2.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.62, -r * 0.62, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function hashCode(text) {
  let h = 0;
  for (const ch of text) h = (Math.imul(h, 31) + ch.codePointAt(0)) | 0;
  return Math.abs(h);
}

// Six silhouette archetypes, chosen per card, drawn against a suit sky.
function drawCreature(ctx, def, x, y, w, h) {
  const suit = suitById(def.suit);
  const seed = hashCode(def.id);
  const kind = def.art !== undefined ? def.art : seed % 6;
  const cx = x + w / 2;
  const ground = y + h * 0.92;
  const s = Math.min(w, h) / 100;
  ctx.save();
  ctx.fillStyle = 'rgba(6,14,24,0.9)';
  ctx.strokeStyle = 'rgba(6,14,24,0.9)';
  ctx.shadowColor = suit.color;
  ctx.shadowBlur = 7 * s;
  const eye = (ex, ey, r = 2.6 * s) => {
    ctx.save();
    ctx.fillStyle = suit.pale;
    ctx.shadowColor = suit.color;
    ctx.shadowBlur = 6 * s;
    ctx.beginPath(); ctx.arc(ex, ey, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };
  if (kind === 0) { // horned brute
    ctx.beginPath();
    ctx.ellipse(cx, ground - 34 * s, 30 * s, 34 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 26 * s, ground - 62 * s);
    ctx.quadraticCurveTo(cx - 44 * s, ground - 88 * s, cx - 30 * s, ground - 96 * s);
    ctx.quadraticCurveTo(cx - 18 * s, ground - 78 * s, cx - 12 * s, ground - 66 * s);
    ctx.moveTo(cx + 26 * s, ground - 62 * s);
    ctx.quadraticCurveTo(cx + 44 * s, ground - 88 * s, cx + 30 * s, ground - 96 * s);
    ctx.quadraticCurveTo(cx + 18 * s, ground - 78 * s, cx + 12 * s, ground - 66 * s);
    ctx.fill();
    ctx.lineWidth = 11 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 28 * s, ground - 40 * s); ctx.lineTo(cx - 44 * s, ground - 8 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 28 * s, ground - 40 * s); ctx.lineTo(cx + 44 * s, ground - 8 * s); ctx.stroke();
    eye(cx - 10 * s, ground - 58 * s); eye(cx + 10 * s, ground - 58 * s);
  } else if (kind === 1) { // serpent / eel
    ctx.lineWidth = 15 * s; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 38 * s, ground - 4 * s);
    ctx.bezierCurveTo(cx - 10 * s, ground - 34 * s, cx + 30 * s, ground - 22 * s, cx + 16 * s, ground - 56 * s);
    ctx.bezierCurveTo(cx + 8 * s, ground - 76 * s, cx - 12 * s, ground - 80 * s, cx - 6 * s, ground - 94 * s);
    ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx - 4 * s, ground - 96 * s, 13 * s, 9 * s, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); // fin
    ctx.moveTo(cx + 18 * s, ground - 58 * s);
    ctx.quadraticCurveTo(cx + 42 * s, ground - 72 * s, cx + 40 * s, ground - 44 * s);
    ctx.quadraticCurveTo(cx + 28 * s, ground - 48 * s, cx + 18 * s, ground - 58 * s);
    ctx.fill();
    eye(cx - 8 * s, ground - 99 * s);
  } else if (kind === 2) { // winged hunter
    ctx.beginPath(); ctx.ellipse(cx, ground - 42 * s, 15 * s, 26 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, ground - 74 * s, 11 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); // beak
    ctx.moveTo(cx + 9 * s, ground - 76 * s); ctx.lineTo(cx + 24 * s, ground - 70 * s); ctx.lineTo(cx + 8 * s, ground - 66 * s);
    ctx.fill();
    for (const dir of [-1, 1]) { // wings
      ctx.beginPath();
      ctx.moveTo(cx + dir * 10 * s, ground - 58 * s);
      ctx.quadraticCurveTo(cx + dir * 52 * s, ground - 96 * s, cx + dir * 50 * s, ground - 52 * s);
      ctx.quadraticCurveTo(cx + dir * 34 * s, ground - 62 * s, cx + dir * 40 * s, ground - 34 * s);
      ctx.quadraticCurveTo(cx + dir * 22 * s, ground - 44 * s, cx + dir * 10 * s, ground - 40 * s);
      ctx.fill();
    }
    ctx.beginPath(); // tail feathers
    ctx.moveTo(cx - 8 * s, ground - 20 * s); ctx.lineTo(cx - 14 * s, ground + 2 * s);
    ctx.lineTo(cx, ground - 14 * s); ctx.lineTo(cx + 14 * s, ground + 2 * s);
    ctx.lineTo(cx + 8 * s, ground - 20 * s); ctx.fill();
    eye(cx + 4 * s, ground - 77 * s);
  } else if (kind === 3) { // robed caster
    ctx.beginPath();
    ctx.moveTo(cx, ground - 92 * s);
    ctx.bezierCurveTo(cx + 24 * s, ground - 70 * s, cx + 26 * s, ground - 30 * s, cx + 34 * s, ground);
    ctx.lineTo(cx - 34 * s, ground);
    ctx.bezierCurveTo(cx - 26 * s, ground - 30 * s, cx - 24 * s, ground - 70 * s, cx, ground - 92 * s);
    ctx.fill();
    ctx.lineWidth = 5 * s; ctx.lineCap = 'round'; // staff
    ctx.beginPath(); ctx.moveTo(cx + 30 * s, ground); ctx.lineTo(cx + 38 * s, ground - 84 * s); ctx.stroke();
    ctx.save();
    ctx.fillStyle = suit.color; ctx.shadowColor = suit.color; ctx.shadowBlur = 14 * s;
    ctx.beginPath(); ctx.arc(cx + 39 * s, ground - 90 * s, 6 * s, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    eye(cx - 6 * s, ground - 76 * s); eye(cx + 6 * s, ground - 76 * s);
  } else if (kind === 4) { // quadruped beast
    ctx.beginPath(); ctx.ellipse(cx, ground - 34 * s, 38 * s, 20 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 38 * s, ground - 52 * s, 15 * s, 12 * s, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); // ear / horn
    ctx.moveTo(cx + 30 * s, ground - 62 * s); ctx.lineTo(cx + 26 * s, ground - 82 * s); ctx.lineTo(cx + 40 * s, ground - 64 * s);
    ctx.fill();
    ctx.lineWidth = 9 * s; ctx.lineCap = 'round';
    for (const lx of [-26, -12, 16, 30]) {
      ctx.beginPath(); ctx.moveTo(cx + lx * s, ground - 22 * s); ctx.lineTo(cx + lx * s, ground); ctx.stroke();
    }
    ctx.lineWidth = 6 * s; // tail
    ctx.beginPath();
    ctx.moveTo(cx - 36 * s, ground - 44 * s);
    ctx.quadraticCurveTo(cx - 54 * s, ground - 60 * s, cx - 48 * s, ground - 80 * s);
    ctx.stroke();
    eye(cx + 42 * s, ground - 56 * s);
  } else { // sprite / imp
    ctx.beginPath(); ctx.ellipse(cx, ground - 30 * s, 17 * s, 24 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, ground - 66 * s, 15 * s, 0, Math.PI * 2); ctx.fill();
    for (const dir of [-1, 1]) { // pointed ears + wings
      ctx.beginPath();
      ctx.moveTo(cx + dir * 12 * s, ground - 72 * s);
      ctx.lineTo(cx + dir * 30 * s, ground - 84 * s);
      ctx.lineTo(cx + dir * 14 * s, ground - 58 * s);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx + dir * 12 * s, ground - 44 * s);
      ctx.quadraticCurveTo(cx + dir * 46 * s, ground - 66 * s, cx + dir * 42 * s, ground - 30 * s);
      ctx.quadraticCurveTo(cx + dir * 26 * s, ground - 38 * s, cx + dir * 12 * s, ground - 30 * s);
      ctx.fill();
    }
    eye(cx - 6 * s, ground - 68 * s); eye(cx + 6 * s, ground - 68 * s);
  }
  ctx.restore();
}

export function drawCardArt(ctx, def, x, y, w, h) {
  const suit = suitById(def.suit);
  const seed = hashCode(def.id);
  ctx.save();
  roundRect(ctx, x, y, w, h, 6);
  ctx.clip();
  const sky = ctx.createLinearGradient(x, y, x, y + h);
  sky.addColorStop(0, suit.deep);
  sky.addColorStop(0.55, suit.color);
  sky.addColorStop(1, suit.pale);
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  // sun / moon disc
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = '#fff8e6';
  ctx.beginPath();
  ctx.arc(x + w * (0.24 + (seed % 5) * 0.13), y + h * 0.3, Math.min(w, h) * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // distant ridge
  ctx.fillStyle = 'rgba(10,24,38,0.35)';
  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.78);
  for (let i = 0; i <= 4; i++) {
    ctx.lineTo(x + (w / 4) * i, y + h * (0.62 + ((seed >> i) % 3) * 0.07));
  }
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.fill();
  drawCreature(ctx, def, x, y, w, h);
  // foreground waves
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 2; row++) {
    ctx.beginPath();
    for (let px = 0; px <= w; px += 4) {
      const py = y + h * (0.9 + row * 0.055) + Math.sin((px / w) * Math.PI * 3 + seed + row) * 2.2;
      if (px === 0) ctx.moveTo(x + px, py); else ctx.lineTo(x + px, py);
    }
    ctx.stroke();
  }
  drawSuitGlyph(ctx, def.suit, x + w - 13, y + 14, 8, 'rgba(255,255,255,0.75)');
  ctx.restore();
}

const RARITY_COLOR = { common: '#c8d2dc', rare: '#4db2ff', epic: '#c07dff', legendary: '#ffb02e' };

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

// Draw one card. `card` is an instance ({def, hp, powerMod, shield, frozen})
// or a bare def. opts: {selected, dimmed, glow, chainBadge, showText}
export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const def = card.def || card;
  const suit = suitById(def.suit);
  const hp = card.hp !== undefined ? card.hp : def.health;
  const power = def.power + (card.powerMod || 0);
  const u = w / 124; // design unit: hand card is 124 wide
  ctx.save();
  if (opts.dimmed) ctx.globalAlpha = 0.55;
  // drop shadow + frame
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 12 * u;
  ctx.shadowOffsetY = 5 * u;
  const frame = ctx.createLinearGradient(x, y, x, y + h);
  frame.addColorStop(0, '#fdf6e3');
  frame.addColorStop(1, '#e8dcc0');
  ctx.fillStyle = frame;
  roundRect(ctx, x, y, w, h, 10 * u);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = 2.4 * u;
  ctx.strokeStyle = suit.deep;
  roundRect(ctx, x + 1, y + 1, w - 2, h - 2, 9 * u);
  ctx.stroke();
  // suit banner
  ctx.fillStyle = suit.color;
  roundRect(ctx, x + 4 * u, y + 4 * u, w - 8 * u, 24 * u, 6 * u);
  ctx.fill();
  drawSuitGlyph(ctx, def.suit, x + 15 * u, y + 16 * u, 8 * u, '#ffffff');
  ctx.fillStyle = '#10202f';
  ctx.font = `700 ${Math.max(10, 12.5 * u)}px ${FONT_BODY}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const name = def.name;
  ctx.fillText(name, x + 27 * u, y + 16.5 * u, w - 58 * u);
  // cost gem
  ctx.save();
  ctx.translate(x + w - 15 * u, y + 16 * u);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#1b6fd1';
  ctx.strokeStyle = '#d9ecff';
  ctx.lineWidth = 1.6 * u;
  const g = 10.5 * u;
  roundRect(ctx, -g, -g, g * 2, g * 2, 4 * u);
  ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${15 * u}px ${FONT_BODY}`;
  ctx.textAlign = 'center';
  ctx.fillText(String(def.cost), x + w - 15 * u, y + 17 * u);
  // art window
  drawCardArt(ctx, def, x + 6 * u, y + 32 * u, w - 12 * u, h * 0.42);
  ctx.lineWidth = 1.4 * u;
  ctx.strokeStyle = 'rgba(16,32,47,0.45)';
  roundRect(ctx, x + 6 * u, y + 32 * u, w - 12 * u, h * 0.42, 6 * u);
  ctx.stroke();
  // ability text
  const textTop = y + 38 * u + h * 0.42;
  ctx.textAlign = 'left';
  ctx.fillStyle = suit.deep;
  ctx.font = `800 ${11.5 * u}px ${FONT_BODY}`;
  ctx.fillText(`${ABILITIES[def.ability].label}${def.amount ? ' ' + def.amount : ''} · ${suit.name}`, x + 9 * u, textTop);
  ctx.fillStyle = '#26313d';
  ctx.font = `${10.5 * u}px ${FONT_BODY}`;
  const lines = wrapText(ctx, def.text, w - 18 * u).slice(0, 3);
  lines.forEach((line, i) => ctx.fillText(line, x + 9 * u, textTop + (14 + i * 12.5) * u));
  // rarity gem
  ctx.save();
  ctx.translate(x + w / 2, y + h - 13 * u);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = RARITY_COLOR[def.rarity];
  const rg = 4.6 * u;
  ctx.fillRect(-rg, -rg, rg * 2, rg * 2);
  ctx.restore();
  // power / health orbs
  const orb = (ox, value, fill, label) => {
    ctx.beginPath();
    ctx.arc(ox, y + h - 15 * u, 14.5 * u, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 2 * u;
    ctx.strokeStyle = '#fdf6e3';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${16 * u}px ${FONT_BODY}`;
    ctx.textAlign = 'center';
    ctx.fillText(String(value), ox, y + h - 14 * u);
    ctx.font = `700 ${7 * u}px ${FONT_BODY}`;
    ctx.fillText(label, ox, y + h - 3.5 * u);
  };
  orb(x + 16 * u, power, power > def.power ? '#e07b1f' : '#c0392b', 'PWR');
  orb(x + w - 16 * u, hp, hp < def.health ? '#8e2f4f' : '#1e8449', 'HP');
  if (card.shield) {
    ctx.strokeStyle = 'rgba(140,220,255,0.95)';
    ctx.lineWidth = 3 * u;
    ctx.setLineDash([7 * u, 5 * u]);
    roundRect(ctx, x - 3 * u, y - 3 * u, w + 6 * u, h + 6 * u, 12 * u);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (card.frozen) {
    ctx.fillStyle = 'rgba(170,225,255,0.42)';
    roundRect(ctx, x, y, w, h, 10 * u);
    ctx.fill();
    ctx.strokeStyle = 'rgba(230,250,255,0.9)';
    ctx.lineWidth = 2 * u;
    for (const [fx, fy, len, ang] of [[0.25, 0.2, 26, 0.7], [0.7, 0.45, 32, -0.5], [0.4, 0.75, 24, 1.1]]) {
      ctx.beginPath();
      ctx.moveTo(x + w * fx, y + h * fy);
      ctx.lineTo(x + w * fx + Math.cos(ang) * len * u, y + h * fy + Math.sin(ang) * len * u);
      ctx.stroke();
    }
    ctx.fillStyle = '#0b4a63';
    ctx.font = `800 ${12 * u}px ${FONT_BODY}`;
    ctx.textAlign = 'center';
    ctx.fillText('FROZEN', x + w / 2, y + h * 0.52);
  }
  if (opts.chainBadge) {
    ctx.fillStyle = '#ffb02e';
    ctx.strokeStyle = '#7a4a00';
    ctx.lineWidth = 1.6 * u;
    roundRect(ctx, x + w / 2 - 36 * u, y - 26 * u, 72 * u, 21 * u, 10 * u);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4a2a00';
    ctx.font = `800 ${12 * u}px ${FONT_BODY}`;
    ctx.textAlign = 'center';
    ctx.fillText(opts.chainBadge, x + w / 2, y - 15 * u);
  }
  if (opts.selected || opts.glow) {
    ctx.strokeStyle = opts.selected ? '#ffd166' : 'rgba(255,209,102,0.65)';
    ctx.lineWidth = (opts.selected ? 4 : 2.5) * u;
    ctx.shadowColor = '#ffd166';
    ctx.shadowBlur = 16 * u;
    roundRect(ctx, x - 2 * u, y - 2 * u, w + 4 * u, h + 4 * u, 12 * u);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawCardBack(ctx, x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#14486b');
  grad.addColorStop(1, '#0a2a44');
  ctx.fillStyle = grad;
  roundRect(ctx, x, y, w, h, 9);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#d9b96a';
  ctx.lineWidth = 2;
  roundRect(ctx, x + 5, y + 5, w - 10, h - 10, 7);
  ctx.stroke();
  drawSuitGlyph(ctx, 'tide', x + w / 2, y + h / 2 - 6, w * 0.26, '#d9b96a');
  ctx.fillStyle = '#d9b96a';
  ctx.font = `700 ${Math.max(9, w * 0.11)}px ${FONT_TITLE}`;
  ctx.textAlign = 'center';
  ctx.fillText('TIDEBOUND', x + w / 2, y + h - 14);
  ctx.restore();
}

// Silhouette portraits with a coloured rim light, one per duellist.
export function drawPortrait(ctx, kind, x, y, r, hue) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  const bg = ctx.createRadialGradient(x, y - r * 0.4, r * 0.2, x, y, r * 1.3);
  bg.addColorStop(0, hue);
  bg.addColorStop(1, '#0a1c2c');
  ctx.fillStyle = bg;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  // moon
  ctx.fillStyle = 'rgba(255,248,230,0.9)';
  ctx.beginPath(); ctx.arc(x + r * 0.52, y - r * 0.55, r * 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(7,19,31,0.92)';
  ctx.strokeStyle = 'rgba(7,19,31,0.92)';
  const s = r / 50;
  if (kind === 'hero') { // hooded duellist with a lantern
    ctx.beginPath(); // cloak + shoulders
    ctx.moveTo(x - 42 * s, y + 50 * s);
    ctx.quadraticCurveTo(x - 34 * s, y + 16 * s, x - 14 * s, y + 10 * s);
    ctx.lineTo(x + 14 * s, y + 10 * s);
    ctx.quadraticCurveTo(x + 34 * s, y + 16 * s, x + 42 * s, y + 50 * s);
    ctx.fill();
    ctx.beginPath(); // hood
    ctx.moveTo(x, y - 40 * s);
    ctx.bezierCurveTo(x + 24 * s, y - 34 * s, x + 26 * s, y - 2 * s, x + 16 * s, y + 14 * s);
    ctx.lineTo(x - 16 * s, y + 14 * s);
    ctx.bezierCurveTo(x - 26 * s, y - 2 * s, x - 24 * s, y - 34 * s, x, y - 40 * s);
    ctx.fill();
    ctx.strokeStyle = hue; ctx.lineWidth = 3 * s; // hood trim
    ctx.beginPath();
    ctx.moveTo(x - 15 * s, y + 12 * s);
    ctx.bezierCurveTo(x - 22 * s, y - 6 * s, x - 18 * s, y - 30 * s, x, y - 37 * s);
    ctx.bezierCurveTo(x + 18 * s, y - 30 * s, x + 22 * s, y - 6 * s, x + 15 * s, y + 12 * s);
    ctx.stroke();
    ctx.fillStyle = 'rgba(7,19,31,0.92)';
    ctx.save();
    ctx.fillStyle = '#ffd166'; ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 16 * s;
    ctx.beginPath(); ctx.arc(x + 30 * s, y + 22 * s, 6 * s, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath(); ctx.arc(x - 7 * s, y - 14 * s, 2.6 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 7 * s, y - 14 * s, 2.6 * s, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'pip') { // fox-eared reef runner with a scarf
    ctx.beginPath(); ctx.arc(x, y - 8 * s, 20 * s, 0, Math.PI * 2); ctx.fill();
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + dir * 14 * s, y - 22 * s);
      ctx.lineTo(x + dir * 26 * s, y - 48 * s);
      ctx.lineTo(x + dir * 4 * s, y - 30 * s);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(x - 34 * s, y + 50 * s);
    ctx.quadraticCurveTo(x, y + 8 * s, x + 34 * s, y + 50 * s);
    ctx.fill();
    ctx.strokeStyle = hue; ctx.lineWidth = 7 * s; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 16 * s, y + 12 * s);
    ctx.quadraticCurveTo(x + 6 * s, y + 20 * s, x + 34 * s, y + 6 * s);
    ctx.stroke();
    ctx.fillStyle = '#dff8ff';
    ctx.beginPath(); ctx.arc(x - 7 * s, y - 10 * s, 2.8 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 7 * s, y - 10 * s, 2.8 * s, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'sable') { // captain: tricorn, eyepatch, coat
    ctx.beginPath(); ctx.arc(x, y - 4 * s, 19 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); // tricorn hat
    ctx.moveTo(x - 40 * s, y - 18 * s);
    ctx.quadraticCurveTo(x, y - 46 * s, x + 40 * s, y - 18 * s);
    ctx.quadraticCurveTo(x, y - 8 * s, x - 40 * s, y - 18 * s);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 38 * s, y + 50 * s);
    ctx.quadraticCurveTo(x - 30 * s, y + 14 * s, x, y + 16 * s);
    ctx.quadraticCurveTo(x + 30 * s, y + 14 * s, x + 38 * s, y + 50 * s);
    ctx.fill();
    ctx.strokeStyle = '#ffb02e'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.moveTo(x, y + 18 * s); ctx.lineTo(x, y + 50 * s); ctx.stroke();
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath(); ctx.arc(x + 8 * s, y - 6 * s, 2.8 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,233,176,0.8)'; ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.moveTo(x - 16 * s, y - 16 * s); ctx.lineTo(x + 16 * s, y + 4 * s); ctx.stroke();
  } else { // the Drowned Queen: crown and tentacle hair
    ctx.lineWidth = 9 * s; ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 11 * s, y - 16 * s);
      ctx.bezierCurveTo(x + i * 20 * s, y + 8 * s, x + i * 8 * s, y + 26 * s, x + i * 17 * s, y + 48 * s);
      ctx.stroke();
    }
    ctx.beginPath(); ctx.ellipse(x, y - 8 * s, 17 * s, 21 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 36 * s, y + 50 * s);
    ctx.quadraticCurveTo(x, y + 16 * s, x + 36 * s, y + 50 * s);
    ctx.fill();
    ctx.fillStyle = '#ffd166'; // crown
    ctx.beginPath();
    ctx.moveTo(x - 18 * s, y - 26 * s);
    ctx.lineTo(x - 18 * s, y - 42 * s); ctx.lineTo(x - 9 * s, y - 32 * s);
    ctx.lineTo(x, y - 46 * s); ctx.lineTo(x + 9 * s, y - 32 * s);
    ctx.lineTo(x + 18 * s, y - 42 * s); ctx.lineTo(x + 18 * s, y - 26 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e9ddff';
    ctx.beginPath(); ctx.arc(x - 6.5 * s, y - 10 * s, 2.8 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 6.5 * s, y - 10 * s, 2.8 * s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = hue;
  ctx.lineWidth = Math.max(2, r * 0.06);
  ctx.beginPath(); ctx.arc(x, y, r - 1, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}
