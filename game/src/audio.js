// Synthesized sound: no audio files, everything is oscillators and a little
// filtered noise. A soft music-box loop under the hunt, a chime per find that
// climbs with the combo, and a low wooden knock for a wrong guess.

let ctx = null;
let master = null;
let muted = false;
let musicTimer = null;
let step = 0;

const SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
const TUNE = [0, 2, 4, 3, 2, 1, 2, 0, 1, 2, 4, 5, 4, 2, 1, -1];

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startMusic();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, { type = 'sine', dur = 0.25, vol = 0.16, slide = 0, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function startMusic() {
  if (musicTimer) return;
  musicTimer = setInterval(() => {
    if (!ctx || muted) return;
    const note = TUNE[step % TUNE.length];
    step++;
    if (note < 0) return;
    tone(SCALE[note] / 2, { type: 'triangle', dur: 0.9, vol: 0.045 });
    if (step % 4 === 0) tone(SCALE[note] / 4, { type: 'sine', dur: 1.6, vol: 0.05 });
  }, 420);
}

export function playFind(combo) {
  const base = SCALE[Math.min(combo, SCALE.length - 1)];
  tone(base, { type: 'sine', dur: 0.35, vol: 0.2 });
  tone(base * 1.5, { type: 'sine', dur: 0.45, vol: 0.14, delay: 0.07 });
  tone(base * 2, { type: 'triangle', dur: 0.5, vol: 0.1, delay: 0.14 });
}

export function playMiss() {
  tone(150, { type: 'square', dur: 0.16, vol: 0.06, slide: -60 });
  tone(96, { type: 'sine', dur: 0.22, vol: 0.14, slide: -30 });
}

export function playHint() {
  tone(1318.5, { type: 'sine', dur: 0.6, vol: 0.1 });
  tone(1760, { type: 'sine', dur: 0.8, vol: 0.07, delay: 0.12 });
}

export function playClear(stars) {
  [0, 2, 4, 5].forEach((n, i) => tone(SCALE[n], { type: 'triangle', dur: 0.7, vol: 0.16, delay: i * 0.13 }));
  if (stars >= 3) tone(SCALE[5] * 2, { dur: 1.1, vol: 0.12, delay: 0.55 });
}

export function playTick() { tone(1046.5, { dur: 0.07, vol: 0.05 }); }
export function playClick() { tone(740, { type: 'triangle', dur: 0.09, vol: 0.08 }); }
