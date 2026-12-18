// audio.js — every sound is synthesised with WebAudio; no audio files.
//
// Short plucked notes for card play, a low thud for combat, chimes for
// chains and mends, and two little jingles for victory and defeat.

let ctx = null;
let muted = false;
let master = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, { at = 0, dur = 0.18, type = 'sine', gain = 0.2, slideTo = null } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(slideTo, 1), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst({ at = 0, dur = 0.15, gain = 0.18, lowpass = 900 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + at;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

const NOTE = { C4: 261.63, D4: 293.66, E4: 329.63, G4: 392, A4: 440, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5 };

export const sfx = {
  select() { tone(NOTE.E5, { dur: 0.07, type: 'triangle', gain: 0.08 }); },
  draw() { noiseBurst({ dur: 0.09, gain: 0.06, lowpass: 2400 }); tone(NOTE.G4, { dur: 0.09, type: 'triangle', gain: 0.06 }); },
  play(chain = 1) {
    noiseBurst({ dur: 0.1, gain: 0.12, lowpass: 1600 });
    tone(NOTE.C4, { dur: 0.16, type: 'triangle', gain: 0.16 });
    if (chain >= 2) {
      const steps = [NOTE.E4, NOTE.G4, NOTE.C5, NOTE.E5, NOTE.G5];
      for (let i = 0; i < Math.min(chain, 5); i++) {
        tone(steps[i], { at: 0.05 + i * 0.07, dur: 0.22, type: 'sine', gain: 0.14 });
      }
    }
  },
  hit() { noiseBurst({ dur: 0.16, gain: 0.22, lowpass: 700 }); tone(110, { dur: 0.2, type: 'sine', gain: 0.24, slideTo: 55 }); },
  heroHit() { noiseBurst({ dur: 0.25, gain: 0.26, lowpass: 500 }); tone(82, { dur: 0.35, type: 'sine', gain: 0.3, slideTo: 41 }); },
  death() { tone(NOTE.A4, { dur: 0.3, type: 'triangle', gain: 0.12, slideTo: 110 }); noiseBurst({ at: 0.05, dur: 0.2, gain: 0.1, lowpass: 900 }); },
  shield() { tone(1318, { dur: 0.18, type: 'sine', gain: 0.1 }); tone(1760, { at: 0.04, dur: 0.2, type: 'sine', gain: 0.08 }); },
  freeze() { tone(1568, { dur: 0.35, type: 'sine', gain: 0.1, slideTo: 2093 }); noiseBurst({ dur: 0.2, gain: 0.05, lowpass: 6000 }); },
  mend() { [NOTE.C5, NOTE.E5, NOTE.G5].forEach((f, i) => tone(f, { at: i * 0.09, dur: 0.3, type: 'sine', gain: 0.11 })); },
  rally() { [NOTE.G4, NOTE.C5].forEach((f, i) => tone(f, { at: i * 0.08, dur: 0.25, type: 'triangle', gain: 0.14 })); },
  turn() { tone(NOTE.D4, { dur: 0.14, type: 'triangle', gain: 0.1 }); tone(NOTE.A4, { at: 0.09, dur: 0.18, type: 'triangle', gain: 0.1 }); },
  error() { tone(196, { dur: 0.16, type: 'square', gain: 0.05 }); },
  victory() {
    [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6, NOTE.G5, NOTE.C6].forEach((f, i) =>
      tone(f, { at: i * 0.16, dur: 0.5, type: 'triangle', gain: 0.16 }));
    noiseBurst({ at: 0.5, dur: 0.5, gain: 0.05, lowpass: 5000 });
  },
  defeat() {
    [NOTE.A4, NOTE.G4, NOTE.E4, NOTE.C4].forEach((f, i) =>
      tone(f, { at: i * 0.28, dur: 0.6, type: 'sine', gain: 0.16 }));
    tone(65, { at: 0.8, dur: 1.1, type: 'sine', gain: 0.2, slideTo: 49 });
  },
};
