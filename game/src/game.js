// Twinlight Atelier — a spot-the-difference hunt across six painted worlds.
// Two near-identical paintings hang side by side; click either one where they
// disagree. Find them all before the lamp burns down.

import { WORLDS, LEVELS, DIFF_LABELS } from './worlds.js';
import { buildScene, drawPanel, PANEL_W, PANEL_H } from './scenes.js';
import * as sfx from './audio.js';

const W = 1280, H = 760;
const LEFT_X = 36, RIGHT_X = 664, PANEL_Y = 118;
const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

const save = loadSave();
function loadSave() {
  try { return JSON.parse(localStorage.getItem('twinlight-atelier') || '{}'); } catch { return {}; }
}
function persist() {
  try { localStorage.setItem('twinlight-atelier', JSON.stringify(save)); } catch { /* private mode */ }
}
save.stars = save.stars || {};
save.unlocked = save.unlocked || 1;

const state = {
  screen: 'title',        // title | play | clear | over
  levelIndex: 0,
  scene: null,
  found: 0,
  score: 0,
  combo: 0,
  bestCombo: 0,
  mistakes: 0,
  hints: 3,
  timeLeft: 0,
  paused: false,
  hintPulse: null,        // {x, y, until}
  marks: [],              // {x, y, at} ring animations
  particles: [],
  floaters: [],           // {x, y, text, at, color}
  shake: 0,
  cursor: { x: PANEL_W / 2, y: PANEL_H / 2, side: 'left', keyboard: false },
  mouse: { x: -99, y: -99 },
  message: '',
  messageUntil: 0,
  lastTickSecond: -1,
  startedAt: 0,
};

function startLevel(index) {
  state.levelIndex = index;
  state.scene = buildScene(index);
  state.found = 0;
  state.combo = 0;
  state.bestCombo = 0;
  state.mistakes = 0;
  state.hints = 3;
  state.timeLeft = state.scene.level.seconds;
  state.paused = false;
  state.hintPulse = null;
  state.marks = [];
  state.particles = [];
  state.floaters = [];
  state.screen = 'play';
  state.startedAt = performance.now();
  say(`${state.scene.world.name} — find ${state.scene.diffs.length} differences`, 2600);
}

function say(text, ms = 2000) {
  state.message = text;
  state.messageUntil = performance.now() + ms;
}

function remaining() { return state.scene.diffs.length - state.found; }

function guess(panelX, panelY) {
  if (state.screen !== 'play' || state.paused) return;
  const hit = state.scene.diffs.find(
    (d) => !d.found && Math.hypot(d.x - panelX, d.y - panelY) <= d.r + 8,
  );
  if (hit) {
    hit.found = true;
    state.found++;
    state.combo++;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    const gained = 100 + (state.combo - 1) * 25;
    state.score += gained;
    state.marks.push({ x: hit.x, y: hit.y, at: performance.now() });
    burst(LEFT_X + hit.x, PANEL_Y + hit.y);
    burst(RIGHT_X + hit.x, PANEL_Y + hit.y);
    state.floaters.push({ x: LEFT_X + hit.x, y: PANEL_Y + hit.y - 44, text: `+${gained}`, at: performance.now(), color: '#ffd166' });
    sfx.playFind(state.combo - 1);
    say(`Found — ${DIFF_LABELS[hit.kind]}. ${remaining()} to go.`, 1800);
    if (remaining() === 0) finishLevel(true);
  } else {
    state.combo = 0;
    state.mistakes++;
    state.timeLeft = Math.max(0, state.timeLeft - 5);
    state.shake = performance.now();
    state.floaters.push({ x: LEFT_X + panelX, y: PANEL_Y + panelY - 30, text: '−5s', at: performance.now(), color: '#ff8fab' });
    sfx.playMiss();
    say('Not there — the lamp dims by five seconds.', 1500);
  }
}

function useHint() {
  if (state.screen !== 'play' || state.paused || state.hints <= 0) return;
  const open = state.scene.diffs.filter((d) => !d.found);
  if (!open.length) return;
  const d = open[Math.floor(Math.random() * open.length)];
  state.hints--;
  state.combo = 0;
  state.score = Math.max(0, state.score - 40);
  // The hint only names a quadrant and pulses a wide ring — it never points.
  state.hintPulse = { x: d.x, y: d.y, until: performance.now() + 2400 };
  const where = `${d.y < PANEL_H / 2 ? 'upper' : 'lower'} ${d.x < PANEL_W / 2 ? 'left' : 'right'}`;
  say(`The atelier cat stares at the ${where} quarter…`, 2400);
  sfx.playHint();
}

function finishLevel(won) {
  const level = state.scene.level;
  if (won) {
    const timeBonus = Math.round(state.timeLeft) * 4;
    state.score += timeBonus;
    const stars = state.mistakes === 0 && state.hints === 3 ? 3
      : state.mistakes <= 2 ? 2 : 1;
    state.earnedStars = stars;
    state.timeBonus = timeBonus;
    const prev = save.stars[state.levelIndex] || 0;
    if (stars > prev) save.stars[state.levelIndex] = stars;
    save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, state.levelIndex + 2));
    save.best = Math.max(save.best || 0, state.score);
    persist();
    state.screen = 'clear';
    sfx.playClear(stars);
    for (let i = 0; i < 90; i++) {
      state.particles.push({
        x: Math.random() * W, y: -20 - Math.random() * 200,
        vx: (Math.random() - 0.5) * 60, vy: 90 + Math.random() * 140,
        r: 3 + Math.random() * 5, color: ['#ffd166', '#ff5d8f', '#4cc9f0', '#8ac926'][i % 4],
        at: performance.now(), life: 2600,
      });
    }
  } else {
    state.screen = 'over';
    sfx.playMiss();
  }
  void level;
}

function burst(x, y) {
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    const sp = 60 + Math.random() * 130;
    state.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
      r: 2.5 + Math.random() * 3.5,
      color: ['#ffd166', '#fff3c4', '#ff8fab', '#8ac926'][i % 4],
      at: performance.now(), life: 750,
    });
  }
}

// ---------- input ----------

function toStage(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((evt.clientX - rect.left) / rect.width) * W,
    y: ((evt.clientY - rect.top) / rect.height) * H,
  };
}

const buttons = [];
function button(id, x, y, w, h, label, opts = {}) {
  buttons.push({ id, x, y, w, h, label, ...opts });
}

canvas.addEventListener('pointermove', (evt) => {
  const p = toStage(evt);
  state.mouse = p;
  state.cursor.keyboard = false;
});
canvas.addEventListener('pointerdown', (evt) => {
  sfx.ensureAudio();
  const p = toStage(evt);
  const hitBtn = buttons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (hitBtn) { pressButton(hitBtn.id); return; }
  if (state.screen !== 'play') return;
  for (const baseX of [LEFT_X, RIGHT_X]) {
    const px = p.x - baseX, py = p.y - PANEL_Y;
    if (px >= 0 && px <= PANEL_W && py >= 0 && py <= PANEL_H) { guess(px, py); return; }
  }
});

function pressButton(id) {
  sfx.playClick();
  if (id.startsWith('level:')) startLevel(Number(id.slice(6)));
  else if (id === 'hint') useHint();
  else if (id === 'pause') state.paused = !state.paused;
  else if (id === 'mute') sfx.toggleMute();
  else if (id === 'restart') startLevel(state.levelIndex);
  else if (id === 'next') startLevel(Math.min(LEVELS.length - 1, state.levelIndex + 1));
  else if (id === 'title') state.screen = 'title';
  else if (id === 'play') startLevel(Math.min(save.unlocked - 1, LEVELS.length - 1));
}

window.addEventListener('keydown', (evt) => {
  const k = evt.key.toLowerCase();
  sfx.ensureAudio();
  if (state.screen === 'title') {
    if (k === 'enter' || k === ' ') pressButton('play');
    const n = Number(k);
    if (n >= 1 && n <= 9 && n <= save.unlocked) startLevel(n - 1);
    return;
  }
  if (k === 'h') useHint();
  else if (k === 'p' || k === 'escape') state.paused = !state.paused;
  else if (k === 'm') sfx.toggleMute();
  else if (k === 'r') startLevel(state.levelIndex);
  else if (k === 'q') state.screen = 'title';
  else if (k === 'enter' && state.screen === 'clear') pressButton('next');
  else if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)) {
    evt.preventDefault();
    state.cursor.keyboard = true;
    const step = evt.shiftKey ? 6 : 22;
    if (k === 'arrowleft') state.cursor.x -= step;
    if (k === 'arrowright') state.cursor.x += step;
    if (k === 'arrowup') state.cursor.y -= step;
    if (k === 'arrowdown') state.cursor.y += step;
    state.cursor.x = Math.max(8, Math.min(PANEL_W - 8, state.cursor.x));
    state.cursor.y = Math.max(8, Math.min(PANEL_H - 8, state.cursor.y));
  } else if ((k === ' ' || k === 'enter') && state.screen === 'play') {
    evt.preventDefault();
    guess(state.cursor.x, state.cursor.y);
  }
});

// ---------- drawing helpers ----------

function text(str, x, y, { size = 20, color = '#fff8ea', align = 'left', weight = 700, font = 'Georgia, serif' } = {}) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function panelFrame(x, label) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#3a2a1e';
  ctx.beginPath(); ctx.roundRect(x - 10, PANEL_Y - 10, PANEL_W + 20, PANEL_H + 20, 14); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#c9a35c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x - 10, PANEL_Y - 10, PANEL_W + 20, PANEL_H + 20, 14); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,243,196,0.5)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x - 4, PANEL_Y - 4, PANEL_W + 8, PANEL_H + 8, 10); ctx.stroke();
  text(label, x + PANEL_W / 2, PANEL_Y + PANEL_H + 30, { size: 17, color: '#e8d9b8', align: 'center', weight: 600 });
}

function drawMarker(x, y, r, now, fresh) {
  const pulse = fresh ? 1 + Math.sin(now / 90) * 0.06 : 1;
  ctx.save();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4.5;
  ctx.shadowColor = 'rgba(255,180,40,0.9)'; ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.arc(x, y, r * pulse, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,248,234,0.95)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(x, y, r * pulse - 5, 0, 7); ctx.stroke();
  // A small wax-seal tick at the top of the ring.
  ctx.fillStyle = '#d1495b';
  ctx.beginPath(); ctx.arc(x, y - r * pulse, 9, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fff8ea'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 4, y - r * pulse); ctx.lineTo(x - 1, y - r * pulse + 3.4); ctx.lineTo(x + 4.4, y - r * pulse - 3.4);
  ctx.stroke();
  ctx.restore();
}

function drawButton(b) {
  const hover = state.mouse.x >= b.x && state.mouse.x <= b.x + b.w
    && state.mouse.y >= b.y && state.mouse.y <= b.y + b.h;
  ctx.save();
  ctx.fillStyle = b.primary ? (hover ? '#e4572e' : '#c94a26') : (hover ? 'rgba(255,243,196,0.28)' : 'rgba(255,243,196,0.14)');
  ctx.strokeStyle = b.primary ? '#ffd166' : 'rgba(255,243,196,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 12); ctx.fill(); ctx.stroke();
  text(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, {
    size: b.size || 19, color: '#fff8ea', align: 'center', weight: 700,
  });
  ctx.restore();
}

// ---------- screens ----------

function drawBackdrop(now) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#241a3d'); g.addColorStop(0.6, '#31204d'); g.addColorStop(1, '#1b1230');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // Wallpaper diamonds, faint.
  ctx.fillStyle = 'rgba(255,209,102,0.05)';
  for (let x = 30; x < W; x += 64) for (let y = 26; y < H; y += 64) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.fillRect(-5, -5, 10, 10); ctx.restore();
  }
  void now;
}

function drawTitle(now) {
  drawBackdrop(now);
  text('TWINLIGHT ATELIER', W / 2, 74, { size: 58, align: 'center', color: '#ffe9a8', weight: 800 });
  text('two paintings, one quiet lie in each — spot every difference', W / 2, 122,
    { size: 21, align: 'center', color: '#e8d9b8', weight: 500 });
  // Six world cards, each a real miniature of its first scene.
  WORLDS.forEach((world, i) => {
    const x = 56 + i * 198, y = 158, w = 182, h = 196;
    const scene = buildScene(i); // first visit to each world
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.clip();
    ctx.translate(x, y); ctx.scale(w / PANEL_W, h / PANEL_H);
    drawPanel(ctx, scene, 'left', now / 1000);
    ctx.restore();
    ctx.strokeStyle = '#c9a35c'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.stroke();
    text(world.name, x + w / 2, y + h + 26, { size: 19, align: 'center', color: '#ffe9a8' });
    text(world.tag, x + w / 2, y + h + 50, { size: 13.5, align: 'center', color: '#cbbd97', weight: 500 });
  });
  // Level ladder.
  LEVELS.forEach((level, i) => {
    const x = 96 + i * 92, y = 486;
    const locked = i + 1 > save.unlocked;
    const stars = save.stars[i] || 0;
    if (!locked) button(`level:${i}`, x, y, 76, 76, '');
    ctx.save();
    ctx.fillStyle = locked ? 'rgba(255,255,255,0.06)' : 'rgba(255,209,102,0.16)';
    ctx.strokeStyle = locked ? 'rgba(255,255,255,0.2)' : '#c9a35c';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x, y, 76, 76, 14); ctx.fill(); ctx.stroke();
    text(locked ? '🔒' : String(i + 1), x + 38, y + 30, { size: 27, align: 'center', color: locked ? '#8d82a8' : '#fff8ea' });
    text(locked ? '' : '★'.repeat(stars) + '☆'.repeat(3 - stars), x + 38, y + 58,
      { size: 16, align: 'center', color: '#ffd166' });
    ctx.restore();
  });
  text('12 levels · 6 worlds · 7 kinds of difference · hints cost 40 · a wrong guess costs 5 seconds',
    W / 2, 606, { size: 18, align: 'center', color: '#e8d9b8', weight: 500 });
  button('play', W / 2 - 150, 636, 300, 58, save.unlocked > 1 ? '▶  Continue the hunt' : '▶  Begin the hunt', { primary: true, size: 23 });
  text('click either painting · H hint · arrows + space to mark · P pause · M mute',
    W / 2, 728, { size: 16, align: 'center', color: '#a99cc4', weight: 500 });
}

function drawHud(now) {
  const { level, world } = state.scene;
  text('TWINLIGHT ATELIER', 36, 34, { size: 25, color: '#ffe9a8', weight: 800 });
  text(`Level ${state.levelIndex + 1} · ${world.name} — “${level.title}”`, 36, 68,
    { size: 19, color: '#e8d9b8', weight: 600 });
  // Remaining counter — the number the whole game turns on.
  const left = remaining();
  ctx.save();
  ctx.fillStyle = 'rgba(255,209,102,0.16)';
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(520, 18, 240, 62, 16); ctx.fill(); ctx.stroke();
  ctx.restore();
  text(`${left} left to find`, 640, 42, { size: 27, align: 'center', color: '#ffe9a8', weight: 800 });
  // Found pips.
  state.scene.diffs.forEach((d, i) => {
    const x = 640 - (state.scene.diffs.length - 1) * 13 + i * 26;
    ctx.fillStyle = d.found ? '#ffd166' : 'rgba(255,248,234,0.25)';
    ctx.beginPath(); ctx.arc(x, 68, 7, 0, 7); ctx.fill();
    if (d.found) {
      ctx.strokeStyle = '#7c4a12'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - 3.4, 68); ctx.lineTo(x - 0.8, 70.6); ctx.lineTo(x + 3.8, 65); ctx.stroke();
    }
  });
  // Score, combo, clock.
  text(`Score ${state.score}`, 1010, 32, { size: 23, align: 'right', color: '#fff8ea', weight: 800 });
  text(state.combo > 1 ? `combo ×${state.combo}` : `best combo ×${Math.max(1, state.bestCombo)}`,
    1010, 62, { size: 17, align: 'right', color: '#ff8fab', weight: 700 });
  const secs = Math.max(0, Math.ceil(state.timeLeft));
  const danger = state.timeLeft < 20 && state.screen === 'play';
  text(`${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`, 1244, 38,
    { size: 34, align: 'right', color: danger && Math.floor(now / 400) % 2 ? '#ff5d5d' : '#fff8ea', weight: 800 });
  // Lamp-oil timer bar across the top of the frames.
  const frac = Math.max(0, state.timeLeft / level.seconds);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(36, 94, W - 72, 10, 5); ctx.fill();
  const bar = ctx.createLinearGradient(36, 0, W - 36, 0);
  bar.addColorStop(0, danger ? '#ff5d5d' : '#ffd166');
  bar.addColorStop(1, danger ? '#d1495b' : '#f2a03d');
  ctx.fillStyle = bar;
  ctx.beginPath(); ctx.roundRect(36, 94, (W - 72) * frac, 10, 5); ctx.fill();
}

function drawPlay(now) {
  drawBackdrop(now);
  const shakeAge = now - state.shake;
  ctx.save();
  if (shakeAge < 260) ctx.translate(Math.sin(shakeAge / 22) * 5 * (1 - shakeAge / 260), 0);
  drawHud(now);
  panelFrame(LEFT_X, 'the original');
  panelFrame(RIGHT_X, 'the copy — spot what changed');
  for (const [baseX, side] of [[LEFT_X, 'left'], [RIGHT_X, 'right']]) {
    ctx.save();
    ctx.beginPath(); ctx.roundRect(baseX, PANEL_Y, PANEL_W, PANEL_H, 6); ctx.clip();
    ctx.translate(baseX, PANEL_Y);
    drawPanel(ctx, state.scene, side, now / 1000);
    ctx.restore();
  }
  // Hint pulse: a wide, honest ring around the right quarter.
  if (state.hintPulse && now < state.hintPulse.until) {
    const a = 0.35 + Math.sin(now / 160) * 0.25;
    for (const baseX of [LEFT_X, RIGHT_X]) {
      ctx.save();
      ctx.strokeStyle = `rgba(76,201,240,${a})`; ctx.lineWidth = 4;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.arc(baseX + state.hintPulse.x, PANEL_Y + state.hintPulse.y, 118, 0, 7);
      ctx.stroke();
      ctx.restore();
    }
  }
  // Found markers on both paintings.
  for (const d of state.scene.diffs) {
    if (!d.found) continue;
    const fresh = state.marks.some((m) => m.x === d.x && now - m.at < 900);
    drawMarker(LEFT_X + d.x, PANEL_Y + d.y, 36, now, fresh);
    drawMarker(RIGHT_X + d.x, PANEL_Y + d.y, 36, now, fresh);
  }
  // Keyboard cursor: a brass magnifier ring mirrored on both panels.
  if (state.cursor.keyboard && state.screen === 'play') {
    for (const baseX of [LEFT_X, RIGHT_X]) {
      ctx.save();
      ctx.strokeStyle = '#4cc9f0'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(baseX + state.cursor.x, PANEL_Y + state.cursor.y, 26, 0, 7); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(baseX + state.cursor.x - 36, PANEL_Y + state.cursor.y);
      ctx.lineTo(baseX + state.cursor.x - 16, PANEL_Y + state.cursor.y);
      ctx.moveTo(baseX + state.cursor.x + 16, PANEL_Y + state.cursor.y);
      ctx.lineTo(baseX + state.cursor.x + 36, PANEL_Y + state.cursor.y);
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();

  // Footer controls.
  button('hint', 36, 692, 210, 48, `🐾 Hint (${state.hints})`, { size: 19 });
  button('pause', 262, 692, 150, 48, state.paused ? '▶ Resume' : '⏸ Pause', { size: 19 });
  button('restart', 428, 692, 150, 48, '↻ Restart', { size: 19 });
  button('title', 594, 692, 150, 48, '⌂ Gallery', { size: 19 });
  button('mute', 760, 692, 150, 48, sfx.isMuted() ? '🔇 Sound' : '🔊 Sound', { size: 19 });
  if (now < state.messageUntil) {
    text(state.message, 1244, 716, { size: 19, align: 'right', color: '#ffe9a8', weight: 600 });
  } else {
    text('click either painting where they disagree', 1244, 716,
      { size: 17, align: 'right', color: '#a99cc4', weight: 500 });
  }
  if (state.paused) overlay('Paused', 'the paintings wait, politely', [['pause', '▶ Resume']]);
  if (state.screen === 'clear') drawClear(now);
  if (state.screen === 'over') {
    overlay('The lamp went out', `${remaining()} difference${remaining() === 1 ? '' : 's'} stayed hidden in ${state.scene.world.name}`,
      [['restart', '↻ Try again'], ['title', '⌂ Gallery']]);
  }
}

function overlay(title, sub, btns) {
  ctx.fillStyle = 'rgba(20,13,38,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.fillStyle = '#2e2150';
  ctx.strokeStyle = '#c9a35c'; ctx.lineWidth = 3;
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 30;
  ctx.beginPath(); ctx.roundRect(W / 2 - 330, 210, 660, 320, 22); ctx.fill(); ctx.stroke();
  ctx.restore();
  text(title, W / 2, 292, { size: 48, align: 'center', color: '#ffe9a8', weight: 800 });
  text(sub, W / 2, 346, { size: 21, align: 'center', color: '#e8d9b8', weight: 500 });
  btns.forEach(([id, label], i) => {
    button(id, W / 2 - btns.length * 115 + i * 230, 420, 210, 58, label, { primary: i === 0, size: 21 });
  });
}

function drawClear(now) {
  const last = state.levelIndex === LEVELS.length - 1;
  overlay(last ? 'The atelier is yours' : 'Every lie found',
    `score ${state.score} · time bonus +${state.timeBonus || 0} · mistakes ${state.mistakes} · best combo ×${Math.max(1, state.bestCombo)}`,
    last ? [['restart', '↻ Replay'], ['title', '⌂ Gallery']]
      : [['next', '▶ Next painting'], ['title', '⌂ Gallery']]);
  // Stars, big and gold.
  for (let i = 0; i < 3; i++) {
    const x = W / 2 + (i - 1) * 92;
    const earned = i < (state.earnedStars || 1);
    text(earned ? '★' : '☆', x, 392, { size: 64, align: 'center', color: earned ? '#ffd166' : '#6d5f8f' });
  }
  void now;
}

function drawParticles(now, dt) {
  state.particles = state.particles.filter((p) => now - p.at < p.life);
  for (const p of state.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
    const a = 1 - (now - p.at) / p.life;
    ctx.save();
    ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    ctx.restore();
  }
  state.floaters = state.floaters.filter((f) => now - f.at < 1100);
  for (const f of state.floaters) {
    const age = (now - f.at) / 1100;
    ctx.save();
    ctx.globalAlpha = 1 - age;
    text(f.text, f.x, f.y - age * 46, { size: 26, align: 'center', color: f.color, weight: 800 });
    ctx.restore();
  }
}

// ---------- loop ----------

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  buttons.length = 0;
  if (state.screen === 'play' && !state.paused) {
    state.timeLeft -= dt;
    const secs = Math.ceil(state.timeLeft);
    if (secs <= 10 && secs !== state.lastTickSecond && secs > 0) {
      state.lastTickSecond = secs;
      sfx.playTick();
    }
    if (state.timeLeft <= 0) { state.timeLeft = 0; finishLevel(false); }
  }
  if (state.screen === 'title') drawTitle(now);
  else drawPlay(now);
  // Buttons registered during drawing get painted last, on top.
  for (const b of buttons) if (b.label) drawButton(b);
  drawParticles(now, dt);
  requestAnimationFrame(frame);
}

// Screenshot staging: ?shot=cover|title|hard|clear renders a real mid-game
// moment (found markers, several still hidden, the counter) for the cover.
function stageShot(kind) {
  if (kind === 'title') { state.screen = 'title'; return; }
  if (kind === 'hard') {
    startLevel(9);
    state.scene.diffs.slice(0, 4).forEach((d) => { d.found = true; });
    state.found = 4; state.score = 475; state.combo = 4; state.bestCombo = 4;
    state.timeLeft = 74;
    say('Found — the pattern changed. 5 to go.', 60000);
  } else if (kind === 'clear') {
    startLevel(5);
    state.scene.diffs.forEach((d) => { d.found = true; });
    state.found = state.scene.diffs.length;
    state.score = 1180; state.mistakes = 1; state.timeLeft = 74; state.bestCombo = 5;
    state.earnedStars = 3; state.timeBonus = 296;
    state.screen = 'clear';
  } else {
    startLevel(2);
    state.scene.diffs.slice(0, 3).forEach((d) => { d.found = true; });
    state.found = 3; state.score = 350; state.combo = 3; state.bestCombo = 3;
    state.timeLeft = 108;
    say('Found — something vanished. 3 to go.', 60000);
  }
  state.messageUntil = performance.now() + 60000;
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);
requestAnimationFrame(frame);
