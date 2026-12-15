// Scene building and painting. A scene is a list of props placed by a seeded
// RNG; the right panel is the same list with a handful of quiet mutations.
// Both panels are painted by the same code, so the only differences on screen
// are the ones the game intends.

import { WORLDS, LEVELS, DIFF_KINDS } from './worlds.js';

export const PANEL_W = 580;
export const PANEL_H = 500;

// Small deterministic RNG (mulberry32) so a level is identical every visit.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(rng, list) { return list[Math.floor(rng() * list.length)]; }

// Lay out one level: sky props, a mid row, and two ground rows with enough
// spacing that every difference stays findable and clickable.
export function buildScene(levelIndex) {
  const level = LEVELS[levelIndex];
  const world = WORLDS[level.world];
  const rng = makeRng(level.seed);
  const props = [];
  const place = (kind, x, y, s) => {
    props.push({
      kind, x, y, s,
      color: pick(rng, world.colors),
      flip: rng() < 0.5 ? 1 : -1,
      pattern: rng() < 0.5 ? 'dots' : 'stripes',
      wobble: rng() * Math.PI * 2,
    });
  };
  // Sky band.
  for (let i = 0; i < 7; i++) {
    place(pick(rng, world.skyProps), 45 + i * 82 + rng() * 34, 42 + rng() * 96, 0.75 + rng() * 0.55);
  }
  // Far shore / ridge row.
  for (let i = 0; i < 6; i++) {
    place(pick(rng, world.groundProps), 48 + i * 96 + rng() * 36, 252 + rng() * 26, 0.62 + rng() * 0.3);
  }
  // Main ground row — the heroes of the picture.
  for (let i = 0; i < 7; i++) {
    place(pick(rng, world.groundProps), 44 + i * 82 + rng() * 30, 348 + rng() * 34, 1.0 + rng() * 0.45);
  }
  // Foreground row, bigger and lower.
  for (let i = 0; i < 6; i++) {
    place(pick(rng, world.groundProps), 52 + i * 98 + rng() * 34, 448 + rng() * 26, 1.25 + rng() * 0.5);
  }
  // Scatter of small ground detail so the eye has somewhere to wander.
  for (let i = 0; i < 26; i++) {
    place(pick(rng, ['flower', 'mushroom', 'buoy', 'crate']), 26 + rng() * 528, 300 + rng() * 178, 0.42 + rng() * 0.3);
  }

  // Choose difference targets spread across the panel, cycling the 7 kinds.
  const order = props.map((_, i) => i).sort(() => rng() - 0.5);
  const diffs = [];
  const used = [];
  for (const idx of order) {
    if (diffs.length >= level.diffs) break;
    const p = props[idx];
    if (used.some((u) => Math.hypot(u.x - p.x, u.y - p.y) < 108)) continue;
    const kind = DIFF_KINDS[diffs.length % DIFF_KINDS.length];
    diffs.push({ propIndex: idx, kind, x: p.x, y: p.y - 14 * p.s, r: Math.max(30, 34 * p.s), found: false });
    used.push(p);
  }
  // A second pass with looser spacing, in case the first was too strict.
  for (const idx of order) {
    if (diffs.length >= level.diffs) break;
    if (diffs.some((d) => d.propIndex === idx)) continue;
    const p = props[idx];
    if (used.some((u) => Math.hypot(u.x - p.x, u.y - p.y) < 64)) continue;
    const kind = DIFF_KINDS[diffs.length % DIFF_KINDS.length];
    diffs.push({ propIndex: idx, kind, x: p.x, y: p.y - 14 * p.s, r: Math.max(30, 34 * p.s), found: false });
    used.push(p);
  }

  // The right panel: deep copy, then mutate exactly the chosen props.
  const right = props.map((p) => ({ ...p }));
  const rng2 = makeRng(level.seed * 7 + 13);
  for (const d of diffs) {
    const p = right[d.propIndex];
    if (d.kind === 'vanished') p.hidden = true;
    else if (d.kind === 'recolored') {
      const others = world.colors.filter((c) => c !== p.color);
      p.color = others[Math.floor(rng2() * others.length)];
    } else if (d.kind === 'resized') p.s *= rng2() < 0.5 ? 1.38 : 0.68;
    else if (d.kind === 'mirrored') p.flip *= -1;
    else if (d.kind === 'shifted') { p.x += (rng2() < 0.5 ? -1 : 1) * 30; d.x = (d.x + p.x) / 2; }
    else if (d.kind === 'appeared') {
      // The original prop stays; a newcomer stands beside it on the right.
      right.push({ ...p, kind: pick(rng2, world.groundProps), x: p.x + 34, y: p.y + 4, s: p.s * 0.8, color: pick(rng2, world.colors) });
      d.x = p.x + 17;
    } else if (d.kind === 'repatterned') p.pattern = p.pattern === 'dots' ? 'stripes' : 'dots';
  }
  return { level, world, left: props, right, diffs };
}

// ---------- painting ----------

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function patternFill(ctx, p, w, h) {
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  if (p.pattern === 'dots') {
    for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) {
      ctx.beginPath(); ctx.arc(i * w * 0.34, j * h * 0.34, Math.max(2, w * 0.07), 0, 7); ctx.fill();
    }
  } else {
    for (let i = -3; i < 4; i++) ctx.fillRect(i * w * 0.3 - 2, -h, 5, h * 2);
  }
  ctx.restore();
}

// One prop, drawn around its base point. `p.s` is the scale, `p.flip` the
// facing. Every kind is a few honest shapes with a soft shadow.
export function drawProp(ctx, p, t) {
  if (p.hidden) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.flip * p.s, p.s);
  const bob = ['boat', 'buoy', 'balloon', 'kite', 'bird'].includes(p.kind)
    ? Math.sin(t * 1.6 + p.wobble) * 2.2 : 0;
  ctx.translate(0, bob);
  ctx.fillStyle = 'rgba(20,16,40,0.18)';
  ctx.beginPath(); ctx.ellipse(0, 2, 24, 5, 0, 0, 7); ctx.fill();
  const c = p.color;
  const dark = 'rgba(30,24,54,0.85)';
  switch (p.kind) {
    case 'cloud': {
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      for (const [x, y, r] of [[-20, 0, 15], [0, -8, 20], [20, 0, 15], [0, 3, 17]]) {
        ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
      }
      break;
    }
    case 'bird': {
      ctx.strokeStyle = dark; ctx.lineWidth = 3; ctx.lineCap = 'round';
      const flap = Math.sin(t * 6 + p.wobble) * 5;
      ctx.beginPath();
      ctx.moveTo(-16, -flap); ctx.quadraticCurveTo(-6, 4, 0, 0);
      ctx.quadraticCurveTo(6, 4, 16, -flap); ctx.stroke();
      break;
    }
    case 'star': {
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 ? 6 : 15;
        ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r - 8);
      }
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'balloon': {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.ellipse(0, -34, 19, 24, 0, 0, 7); ctx.fill();
      patternFill(ctx, p, 34, 44);
      ctx.strokeStyle = dark; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-8, -14); ctx.lineTo(-5, 0); ctx.moveTo(8, -14); ctx.lineTo(5, 0); ctx.stroke();
      ctx.fillStyle = '#8a5a33'; rr(ctx, -7, 0, 14, 11, 2); ctx.fill();
      break;
    }
    case 'kite': {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(0, -44); ctx.lineTo(17, -24); ctx.lineTo(0, -2); ctx.lineTo(-17, -24);
      ctx.closePath(); ctx.fill(); patternFill(ctx, p, 30, 40);
      ctx.strokeStyle = dark; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(0, -2); ctx.quadraticCurveTo(8, 12, -4, 26); ctx.stroke();
      ctx.fillStyle = '#ffd166';
      for (const [x, y] of [[4, 8], [0, 18], [-4, 26]]) { ctx.beginPath(); ctx.arc(x, y, 3.4, 0, 7); ctx.fill(); }
      break;
    }
    case 'tree': case 'pine': {
      ctx.fillStyle = '#6b4226'; ctx.fillRect(-3, -18, 6, 18);
      if (p.kind === 'pine') {
        ctx.fillStyle = c;
        for (let i = 0; i < 3; i++) {
          const w = 30 - i * 7, y = -16 - i * 17;
          ctx.beginPath(); ctx.moveTo(-w / 2, y); ctx.lineTo(w / 2, y); ctx.lineTo(0, y - 26); ctx.closePath(); ctx.fill();
        }
      } else {
        ctx.fillStyle = c;
        for (const [x, y, r] of [[-14, -30, 16], [13, -32, 17], [0, -46, 20]]) {
          ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
        }
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        for (const [x, y] of [[-10, -40], [8, -52], [14, -28]]) { ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill(); }
      }
      break;
    }
    case 'palm': {
      ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(6, -26, 14, -44); ctx.stroke();
      ctx.strokeStyle = c; ctx.lineWidth = 5;
      for (let i = 0; i < 5; i++) {
        const a = -0.3 - i * 0.55;
        ctx.beginPath(); ctx.moveTo(14, -44);
        ctx.quadraticCurveTo(14 + Math.cos(a) * 22, -44 + Math.sin(a) * 22 - 8, 14 + Math.cos(a) * 36, -44 + Math.sin(a) * 30 + 6);
        ctx.stroke();
      }
      ctx.fillStyle = '#6b4226';
      ctx.beginPath(); ctx.arc(10, -40, 4.5, 0, 7); ctx.arc(18, -39, 4.5, 0, 7); ctx.fill();
      break;
    }
    case 'house': case 'cabin': {
      ctx.fillStyle = '#fff4e0'; rr(ctx, -21, -34, 42, 34, 3); ctx.fill();
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(-27, -32); ctx.lineTo(0, -56); ctx.lineTo(27, -32); ctx.closePath(); ctx.fill();
      patternFill(ctx, p, 46, 30);
      ctx.fillStyle = '#6b4226'; rr(ctx, -6, -20, 12, 20, 5); ctx.fill();
      ctx.fillStyle = '#ffd166'; rr(ctx, -17, -27, 9, 9, 2); ctx.fill(); rr(ctx, 9, -27, 9, 9, 2); ctx.fill();
      if (p.kind === 'cabin') { ctx.fillStyle = '#8a5a33'; ctx.fillRect(11, -52, 7, 14); }
      break;
    }
    case 'boat': {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(-28, -8); ctx.lineTo(28, -8); ctx.lineTo(19, 4); ctx.lineTo(-19, 4); ctx.closePath(); ctx.fill();
      patternFill(ctx, p, 50, 16);
      ctx.strokeStyle = dark; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, -46); ctx.stroke();
      ctx.fillStyle = '#fff8ea';
      ctx.beginPath(); ctx.moveTo(2, -45); ctx.lineTo(2, -12); ctx.lineTo(22, -12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(-2, -40); ctx.lineTo(-2, -14); ctx.lineTo(-16, -14); ctx.closePath(); ctx.fill();
      break;
    }
    case 'lamp': {
      ctx.fillStyle = dark; ctx.fillRect(-2, -40, 4, 40);
      ctx.beginPath(); ctx.moveTo(-9, -40); ctx.lineTo(9, -40); ctx.lineTo(5, -52); ctx.lineTo(-5, -52); ctx.closePath(); ctx.fill();
      const glow = ctx.createRadialGradient(0, -45, 2, 0, -45, 26);
      glow.addColorStop(0, 'rgba(255,209,102,0.85)'); glow.addColorStop(1, 'rgba(255,209,102,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, -45, 26, 0, 7); ctx.fill();
      ctx.fillStyle = c; rr(ctx, -6, -49, 12, 11, 3); ctx.fill();
      break;
    }
    case 'stall': {
      ctx.fillStyle = '#8a5a33'; ctx.fillRect(-24, -22, 48, 22);
      ctx.fillStyle = '#fff4e0'; rr(ctx, -20, -20, 40, 8, 2); ctx.fill();
      ctx.fillStyle = c;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-18 + i * 12, -16, 5, 0, 7); ctx.fill(); }
      ctx.fillStyle = dark; ctx.fillRect(-25, -46, 4, 26); ctx.fillRect(21, -46, 4, 26);
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(-30, -44); ctx.lineTo(30, -44); ctx.lineTo(24, -58); ctx.lineTo(-24, -58); ctx.closePath(); ctx.fill();
      patternFill(ctx, p, 56, 20);
      break;
    }
    case 'tent': {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(0, -48); ctx.lineTo(30, 0); ctx.closePath(); ctx.fill();
      patternFill(ctx, p, 52, 44);
      ctx.fillStyle = 'rgba(30,24,54,0.8)';
      ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(0, -26); ctx.lineTo(10, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(0, -50, 4, 0, 7); ctx.fill();
      break;
    }
    case 'cactus': {
      ctx.fillStyle = c;
      rr(ctx, -8, -52, 16, 52, 8); ctx.fill();
      rr(ctx, -24, -38, 10, 22, 5); ctx.fill(); rr(ctx, -24, -24, 18, 9, 4); ctx.fill();
      rr(ctx, 14, -44, 10, 24, 5); ctx.fill(); rr(ctx, 6, -29, 18, 9, 4); ctx.fill();
      ctx.fillStyle = '#ff8fab'; ctx.beginPath(); ctx.arc(0, -55, 6, 0, 7); ctx.fill();
      break;
    }
    case 'flower': {
      ctx.strokeStyle = '#2f6b45'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(3, -14, 0, -26); ctx.stroke();
      ctx.fillStyle = c;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath(); ctx.arc(Math.cos(a) * 8, -32 + Math.sin(a) * 8, 6.5, 0, 7); ctx.fill();
      }
      ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(0, -32, 5.5, 0, 7); ctx.fill();
      break;
    }
    case 'mushroom': {
      ctx.fillStyle = '#fff4e0'; rr(ctx, -6, -18, 12, 18, 4); ctx.fill();
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.arc(0, -16, 19, Math.PI, 0); ctx.closePath(); ctx.fill();
      patternFill(ctx, p, 34, 22);
      break;
    }
    case 'buoy': {
      ctx.fillStyle = c; rr(ctx, -11, -26, 22, 26, 6); ctx.fill();
      patternFill(ctx, p, 22, 26);
      ctx.fillStyle = '#fff8ea'; ctx.fillRect(-11, -17, 22, 6);
      ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(0, -30, 4, 0, 7); ctx.fill();
      break;
    }
    case 'crate': {
      ctx.fillStyle = '#b07a45'; rr(ctx, -17, -28, 34, 28, 3); ctx.fill();
      ctx.strokeStyle = 'rgba(80,50,20,0.7)'; ctx.lineWidth = 2.4;
      ctx.strokeRect(-17, -28, 34, 28);
      ctx.beginPath(); ctx.moveTo(-17, -28); ctx.lineTo(17, 0); ctx.moveTo(17, -28); ctx.lineTo(-17, 0); ctx.stroke();
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, -33, 8, 0, 7); ctx.fill();
      break;
    }
    case 'flag': {
      ctx.strokeStyle = dark; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -54); ctx.stroke();
      ctx.fillStyle = c;
      const wave = Math.sin(t * 4 + p.wobble) * 3;
      ctx.beginPath();
      ctx.moveTo(0, -54); ctx.quadraticCurveTo(14, -50 + wave, 27, -46 + wave);
      ctx.quadraticCurveTo(14, -41 + wave, 0, -38); ctx.closePath(); ctx.fill();
      patternFill(ctx, p, 26, 16);
      break;
    }
    case 'sign': {
      ctx.fillStyle = '#6b4226'; ctx.fillRect(-2.5, -30, 5, 30);
      ctx.fillStyle = c; rr(ctx, -22, -52, 44, 24, 5); ctx.fill();
      patternFill(ctx, p, 42, 22);
      ctx.fillStyle = 'rgba(255,248,234,0.95)';
      ctx.beginPath(); ctx.arc(0, -40, 6, 0, 7); ctx.fill();
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, -40, 3, 0, 7); ctx.fill();
      break;
    }
    default: {
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, -18, 16, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}

// Paint one whole panel: sky, sun, ridges, ground, then props back-to-front.
export function drawPanel(ctx, scene, side, t) {
  const { world } = scene;
  const sky = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  sky.addColorStop(0, world.sky[0]); sky.addColorStop(0.55, world.sky[1]); sky.addColorStop(1, world.sky[2]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  // Sun / moon with a halo.
  const halo = ctx.createRadialGradient(492, 74, 8, 492, 74, 92);
  halo.addColorStop(0, 'rgba(255,244,200,0.9)'); halo.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = halo; ctx.fillRect(380, 0, 200, 190);
  ctx.fillStyle = world.sun; ctx.beginPath(); ctx.arc(492, 74, 34, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(480, 62, 10, 0, 7); ctx.fill();
  // Ridges.
  const ridge = (base, amp, color, phase) => {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, PANEL_H);
    for (let x = 0; x <= PANEL_W; x += 20) {
      ctx.lineTo(x, base + Math.sin(x * 0.011 + phase) * amp + Math.sin(x * 0.004 + phase * 2) * amp * 0.7);
    }
    ctx.lineTo(PANEL_W, PANEL_H); ctx.closePath(); ctx.fill();
  };
  ridge(238, 26, world.far, 1.3);
  ridge(292, 20, world.mid, 4.1);
  // Ground with a gentle two-tone sweep.
  const g = ctx.createLinearGradient(0, 300, 0, PANEL_H);
  g.addColorStop(0, world.ground); g.addColorStop(1, world.ground2);
  ctx.fillStyle = g; ctx.fillRect(0, 318, PANEL_W, PANEL_H - 318);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.beginPath(); ctx.ellipse(290, 428, 330, 58, 0, 0, 7); ctx.fill();
  const props = [...scene[side]].sort((a, b) => a.y - b.y);
  for (const p of props) drawProp(ctx, p, t);
  // Vignette so the pair reads as two framed paintings.
  const v = ctx.createRadialGradient(290, 250, 240, 290, 250, 430);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(24,16,48,0.20)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, PANEL_W, PANEL_H);
}
