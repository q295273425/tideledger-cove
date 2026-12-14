// Painter for Tideledger Cove: sky, mountains, lighthouse, dock, angler,
// water above and below the surface, and every fish. All shapes are drawn
// with canvas paths at runtime; there are no image files.
import { clamp, lerp, mixColor, rgb, smooth } from './rng.js';

export const VIEW = {
  W: 1280, H: 720, topBar: 58, panelX: 924, waterY: 356,
  dockEnd: 312, deckY: 342, castMinX: 356, castMaxX: 884, stripY: 642,
};

// Daylight keyframes: [hour, skyTop, skyLow, sun, waterTop, waterDeep, hillFar, hillNear]
const SKY = [
  [6,  [58, 78, 128],  [250, 178, 120], [255, 190, 110], [86, 140, 168], [18, 62, 96],  [86, 104, 140], [52, 84, 96]],
  [9,  [86, 160, 220], [196, 232, 246], [255, 240, 190], [64, 164, 196], [16, 84, 122], [104, 152, 168], [62, 118, 104]],
  [13, [64, 150, 226], [186, 230, 250], [255, 248, 214], [46, 168, 202], [12, 88, 132], [96, 150, 172], [54, 120, 104]],
  [17, [92, 140, 208], [252, 206, 150], [255, 214, 140], [62, 152, 186], [16, 78, 118], [104, 128, 156], [58, 104, 96]],
  [19, [72, 70, 140],  [252, 150, 96],  [255, 158, 92],  [84, 118, 168], [18, 58, 102], [84, 84, 128],  [48, 74, 88]],
  [20, [34, 44, 96],   [214, 110, 110], [255, 130, 96],  [52, 92, 140],  [12, 44, 84],  [56, 64, 104],  [36, 58, 76]],
];

export function paletteAt(hour) {
  const h = clamp(hour, 6, 20);
  let a = SKY[0], b = SKY[SKY.length - 1];
  for (let i = 0; i < SKY.length - 1; i++) {
    if (h >= SKY[i][0] && h <= SKY[i + 1][0]) { a = SKY[i]; b = SKY[i + 1]; break; }
  }
  const t = smooth(clamp((h - a[0]) / Math.max(0.001, b[0] - a[0]), 0, 1));
  const mix = (i) => mixColor(a[i], b[i], t);
  return { skyTop: mix(1), skyLow: mix(2), sun: mix(3), waterTop: mix(4), waterDeep: mix(5), hillFar: mix(6), hillNear: mix(7) };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export { rr };

export function text(ctx, str, x, y, size, color, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function outlinedText(ctx, str, x, y, size, fill, align = 'center') {
  ctx.font = `800 ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 7);
  ctx.strokeStyle = 'rgba(8,34,52,0.85)';
  ctx.lineJoin = 'round';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(str, x, y);
}

// One fish, drawn nose toward +x when dir=1. len is nose-to-tail pixels.
export function drawFish(ctx, x, y, len, dir, sp, t, opts = {}) {
  const h = len * 0.42;
  const wag = Math.sin(t * (opts.wagSpeed || 6) + (opts.phase || 0)) * len * 0.06;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  if (opts.angle) ctx.rotate(opts.angle);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  const body = sp.body, belly = sp.belly, fin = sp.fin;
  // Tail fin
  ctx.fillStyle = rgb(fin, 0.95);
  ctx.beginPath();
  ctx.moveTo(-len * 0.34, 0);
  ctx.quadraticCurveTo(-len * 0.52, -h * 0.62 + wag, -len * 0.58, -h * 0.58 + wag);
  ctx.quadraticCurveTo(-len * 0.48, wag * 0.4, -len * 0.58, h * 0.58 + wag);
  ctx.quadraticCurveTo(-len * 0.52, h * 0.6 + wag, -len * 0.34, 0);
  ctx.fill();
  // Dorsal fin
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -h * 0.4);
  ctx.quadraticCurveTo(len * 0.02, -h * 0.78, len * 0.16, -h * 0.38);
  ctx.quadraticCurveTo(-len * 0.02, -h * 0.3, -len * 0.18, -h * 0.4);
  ctx.fill();
  // Body
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, rgb(body));
  grad.addColorStop(0.62, rgb(mixColor(body, belly, 0.55)));
  grad.addColorStop(1, rgb(belly));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.3, -h * 0.52, -len * 0.05, -h * 0.5);
  ctx.quadraticCurveTo(-len * 0.36, -h * 0.42, -len * 0.4, 0);
  ctx.quadraticCurveTo(-len * 0.36, h * 0.42, -len * 0.05, h * 0.5);
  ctx.quadraticCurveTo(len * 0.3, h * 0.52, len * 0.5, 0);
  ctx.fill();
  // Pattern, clipped to the body
  ctx.save();
  ctx.clip();
  if (sp.pattern === 'bands') {
    ctx.fillStyle = rgb(mixColor(body, [40, 40, 60], 0.35), 0.55);
    for (let i = 0; i < 4; i++) {
      const bx = len * (0.22 - i * 0.16);
      ctx.beginPath();
      ctx.ellipse(bx, 0, len * 0.045, h * 0.55, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'stripe') {
    ctx.fillStyle = rgb(mixColor(body, [255, 255, 255], 0.45), 0.8);
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.05, len * 0.46, h * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rgb(fin, 0.7);
    ctx.beginPath();
    ctx.ellipse(0, h * 0.16, len * 0.44, h * 0.07, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (sp.pattern === 'spots' || sp.pattern === 'scales') {
    ctx.fillStyle = rgb(mixColor(body, sp.pattern === 'spots' ? [60, 40, 30] : [255, 255, 255], 0.4), 0.65);
    const rows = 3, cols = 6;
    for (let rI = 0; rI < rows; rI++) {
      for (let cI = 0; cI < cols; cI++) {
        const px = len * (0.3 - cI * 0.11) + (rI % 2) * len * 0.04;
        const py = -h * 0.26 + rI * h * 0.24;
        ctx.beginPath();
        ctx.arc(px, py, len * (sp.pattern === 'spots' ? 0.028 : 0.04), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (sp.pattern === 'patches') {
    ctx.fillStyle = rgb(fin, 0.85);
    const blobs = [[0.24, -0.18, 0.16], [-0.02, 0.14, 0.2], [-0.26, -0.1, 0.13], [0.06, -0.3, 0.11]];
    for (const [bx, by, br] of blobs) {
      ctx.beginPath();
      ctx.ellipse(len * bx, h * by, len * br, h * br * 1.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Scale arcs catching the light, row over row
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = Math.max(1, len * 0.008);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 7; col++) {
      const sx = len * (0.26 - col * 0.09) + (row % 2) * len * 0.045;
      const sy = -h * 0.32 + row * h * 0.2;
      ctx.beginPath();
      ctx.arc(sx, sy, len * 0.045, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  }
  // Shine along the back
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(len * 0.08, -h * 0.3, len * 0.3, h * 0.1, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Lateral line and a soft ink outline so the fish reads at any size
  ctx.strokeStyle = rgb(mixColor(body, [24, 40, 56], 0.45), 0.55);
  ctx.lineWidth = Math.max(1.2, len * 0.01);
  ctx.beginPath();
  ctx.moveTo(len * 0.42, -h * 0.04);
  ctx.quadraticCurveTo(0, h * 0.06, -len * 0.38, 0);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(16,36,52,0.4)';
  ctx.lineWidth = Math.max(1.4, len * 0.012);
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.3, -h * 0.52, -len * 0.05, -h * 0.5);
  ctx.quadraticCurveTo(-len * 0.36, -h * 0.42, -len * 0.4, 0);
  ctx.quadraticCurveTo(-len * 0.36, h * 0.42, -len * 0.05, h * 0.5);
  ctx.quadraticCurveTo(len * 0.3, h * 0.52, len * 0.5, 0);
  ctx.stroke();
  // Gill curve and pectoral fin
  ctx.strokeStyle = rgb(mixColor(body, [30, 30, 40], 0.4), 0.7);
  ctx.lineWidth = Math.max(1.5, len * 0.014);
  ctx.beginPath();
  ctx.arc(len * 0.24, 0, h * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = rgb(fin, 0.9);
  ctx.beginPath();
  ctx.moveTo(len * 0.14, h * 0.14);
  ctx.quadraticCurveTo(len * 0.0, h * 0.52, -len * 0.1, h * 0.44);
  ctx.quadraticCurveTo(len * 0.02, h * 0.24, len * 0.14, h * 0.14);
  ctx.fill();
  // Eye and mouth
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(len * 0.36, -h * 0.14, len * 0.045, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14222e';
  ctx.beginPath(); ctx.arc(len * 0.375, -h * 0.14, len * 0.026, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(len * 0.385, -h * 0.17, len * 0.01, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,34,46,0.75)';
  ctx.lineWidth = Math.max(1.5, len * 0.013);
  ctx.beginPath();
  ctx.arc(len * 0.47, h * 0.05, len * 0.045, 0.4, 2.4);
  ctx.stroke();
  ctx.restore();
}

function cloud(ctx, x, y, s, color, alpha, warm) {
  const puffs = [[0, 0, 46], [42, 8, 34], [-44, 10, 32], [14, -16, 34], [-16, -12, 28]];
  // Shaded belly first, then the lit tops, then a warm rim at golden hour
  ctx.fillStyle = rgb(mixColor(color, [96, 120, 160], 0.42), alpha * 0.85);
  for (const [px, py, pr] of puffs) {
    ctx.beginPath();
    ctx.ellipse(x + px * s, y + (py + 9) * s, pr * s, pr * 0.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = rgb(color, alpha);
  for (const [px, py, pr] of puffs) {
    ctx.beginPath();
    ctx.ellipse(x + px * s, y + py * s, pr * s, pr * 0.52 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (warm > 0.05) {
    ctx.fillStyle = `rgba(255,190,130,${0.4 * warm * alpha})`;
    for (const [px, py, pr] of puffs) {
      ctx.beginPath();
      ctx.ellipse(x + px * s, y + (py + 13) * s, pr * 0.92 * s, pr * 0.3 * s, 0, 0, Math.PI);
      ctx.fill();
    }
  }
}

function pine(ctx, x, y, s, color) {
  ctx.fillStyle = rgb(color);
  for (let i = 0; i < 3; i++) {
    const w = (30 - i * 7) * s, top = y - (34 + i * 22) * s;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, top + 30 * s);
    ctx.lineTo(x, top);
    ctx.lineTo(x + w / 2, top + 30 * s);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillRect(x - 2.5 * s, y - 8 * s, 5 * s, 10 * s);
}

function lighthouse(ctx, x, y, t, dusk) {
  // Rocky point, striped tower, lamp that wakes at dusk.
  ctx.fillStyle = '#5a6a72';
  ctx.beginPath();
  ctx.moveTo(x - 58, y); ctx.lineTo(x - 30, y - 26); ctx.lineTo(x + 34, y - 22); ctx.lineTo(x + 62, y);
  ctx.closePath(); ctx.fill();
  const tw = 30, th = 118;
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#e8e2d4' : '#c94f42';
    const yy = y - 20 - (i + 1) * (th / 5);
    const wTop = tw - i * 1.6, wBot = tw - (i - 1) * 1.6;
    ctx.beginPath();
    ctx.moveTo(x - wBot / 2, yy + th / 5); ctx.lineTo(x - wTop / 2, yy);
    ctx.lineTo(x + wTop / 2, yy); ctx.lineTo(x + wBot / 2, yy + th / 5);
    ctx.closePath(); ctx.fill();
  }
  const lampY = y - 20 - th;
  ctx.fillStyle = '#2c3e4a';
  ctx.fillRect(x - 13, lampY - 16, 26, 18);
  ctx.beginPath();
  ctx.moveTo(x - 17, lampY - 16); ctx.lineTo(x, lampY - 34); ctx.lineTo(x + 17, lampY - 16);
  ctx.closePath(); ctx.fill();
  const glow = clamp((dusk - 0.45) * 2.2, 0, 1);
  ctx.fillStyle = glow > 0.05 ? '#ffe9a3' : '#bcd6e2';
  ctx.fillRect(x - 8, lampY - 13, 16, 12);
  if (glow > 0.05) {
    const sweep = Math.sin(t * 0.5) * 0.5;
    const grad = ctx.createRadialGradient(x, lampY - 7, 4, x, lampY - 7, 190);
    grad.addColorStop(0, `rgba(255,233,163,${0.5 * glow})`);
    grad.addColorStop(1, 'rgba(255,233,163,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, lampY - 7);
    ctx.lineTo(x - 210, lampY - 60 + sweep * 90);
    ctx.lineTo(x - 210, lampY + 46 + sweep * 90);
    ctx.closePath(); ctx.fill();
  }
}

function angler(ctx, g, t) {
  // The fisher on the dock: straw hat, teal jacket, orange scarf, both hands
  // on the rod. Lean and rod bend follow the fight.
  const feetX = 168, feetY = VIEW.deckY;
  const lean = g.lean || 0;
  const hipX = feetX + lean * 10, hipY = feetY - 74;
  const shX = hipX + 8 + lean * 16, shY = hipY - 52;
  const headX = shX + 6, headY = shY - 26;
  ctx.lineCap = 'round';
  // Contact shadow grounding the angler on the deck
  ctx.fillStyle = 'rgba(40,26,16,0.4)';
  ctx.beginPath();
  ctx.ellipse(feetX + 4, feetY + 3, 46, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs and boots
  ctx.strokeStyle = '#3d4a63'; ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(hipX - 4, hipY); ctx.lineTo(feetX - 16, feetY - 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hipX + 6, hipY); ctx.lineTo(feetX + 22, feetY - 12); ctx.stroke();
  ctx.fillStyle = '#5a3d28';
  rr(ctx, feetX - 30, feetY - 13, 30, 12, 5); ctx.fill();
  rr(ctx, feetX + 10, feetY - 13, 32, 12, 5); ctx.fill();
  // Jacket torso
  ctx.fillStyle = '#177e89';
  ctx.beginPath();
  ctx.moveTo(hipX - 17, hipY + 6);
  ctx.quadraticCurveTo(shX - 20, shY + 6, shX - 12, shY - 8);
  ctx.quadraticCurveTo(shX + 14, shY - 14, shX + 18, shY + 2);
  ctx.quadraticCurveTo(hipX + 20, hipY - 8, hipX + 16, hipY + 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#0f5f68';
  ctx.fillRect(hipX - 17, hipY - 2, 34, 9);
  // Scarf tails fluttering
  const flut = Math.sin(t * 5) * 4;
  ctx.fillStyle = '#f08c3c';
  ctx.beginPath();
  ctx.moveTo(shX - 8, shY - 6);
  ctx.quadraticCurveTo(shX - 34, shY + 2 + flut, shX - 40, shY + 22 + flut);
  ctx.quadraticCurveTo(shX - 22, shY + 18, shX - 6, shY + 8);
  ctx.closePath(); ctx.fill();
  // Head, hair, straw hat
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(headX, headY, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6b4632';
  ctx.beginPath(); ctx.arc(headX - 8, headY + 2, 12, Math.PI * 0.5, Math.PI * 1.65); ctx.fill();
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath(); ctx.ellipse(headX + 2, headY - 12, 30, 8, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(headX + 1, headY - 17, 17, 11, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c94f42';
  ctx.fillRect(headX - 16, headY - 15, 34, 5);
  // Face: eye, smile, cheek
  ctx.fillStyle = '#26313a';
  ctx.beginPath(); ctx.arc(headX + 9, headY - 1, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a3b'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(headX + 8, headY + 5, 6, 0.15, 1.7); ctx.stroke();
  ctx.fillStyle = 'rgba(240,140,110,0.55)';
  ctx.beginPath(); ctx.ellipse(headX + 13, headY + 6, 5, 3.4, 0, 0, Math.PI * 2); ctx.fill();
  // Arms to the rod grip; grip point is shared with the rod painter.
  const grip = g.grip;
  ctx.strokeStyle = '#177e89'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(shX + 8, shY + 4); ctx.quadraticCurveTo(shX + 34, shY + 22, grip.x - 8, grip.y + 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(shX + 2, shY + 10); ctx.quadraticCurveTo(shX + 26, shY + 36, grip.x - 26, grip.y + 12); ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(grip.x - 8, grip.y + 4, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(grip.x - 26, grip.y + 12, 7, 0, Math.PI * 2); ctx.fill();
  return { headX, headY };
}

function dock(ctx, g, t, pal) {
  const y = VIEW.deckY;
  // Posts going into the water
  ctx.fillStyle = '#4c3a2a';
  for (const px of [36, 128, 224, 292]) ctx.fillRect(px, y + 8, 16, 128);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  for (const px of [36, 128, 224, 292]) ctx.fillRect(px, y + 30, 16, 5);
  // Deck planks with grain lines and nail heads
  for (let i = 0; i < 9; i++) {
    const px = i * 36;
    ctx.fillStyle = i % 2 ? '#8a6544' : '#966f4a';
    ctx.fillRect(px, y, 34, 15);
    ctx.strokeStyle = 'rgba(70,46,28,0.5)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(px + 4, y + 8); ctx.lineTo(px + 30, y + 7); ctx.stroke();
    ctx.fillStyle = '#4c3a2a';
    ctx.beginPath(); ctx.arc(px + 6, y + 4, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(px + 28, y + 11, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#6e4f33';
  ctx.fillRect(0, y + 15, VIEW.dockEnd, 8);
  // Lantern post at the dock end, lit at dusk
  const lx = 296;
  ctx.fillStyle = '#4c3a2a';
  ctx.fillRect(lx, y - 92, 8, 92);
  ctx.fillRect(lx - 4, y - 100, 26, 8);
  const dusk = clamp((g.hour - 17.4) / 2.2, 0, 1) + clamp((7.2 - g.hour) / 1.2, 0, 1);
  const lit = clamp(dusk, 0, 1);
  if (lit > 0.03) {
    const grad = ctx.createRadialGradient(lx + 12, y - 82, 3, lx + 12, y - 82, 86);
    grad.addColorStop(0, `rgba(255,214,130,${0.55 * lit})`);
    grad.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(lx + 12, y - 82, 86, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = lit > 0.03 ? '#ffd682' : '#cfe4ee';
  rr(ctx, lx + 2, y - 92, 20, 24, 4); ctx.fill();
  ctx.strokeStyle = '#3a2c1e'; ctx.lineWidth = 2.4;
  rr(ctx, lx + 2, y - 92, 20, 24, 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(lx + 12, y - 92); ctx.lineTo(lx + 12, y - 68); ctx.stroke();
  // Creel basket beside the angler, fish tails poking out as it fills
  const bx = 84, by = y;
  ctx.fillStyle = '#b07f45';
  ctx.beginPath();
  ctx.moveTo(bx - 30, by - 34); ctx.lineTo(bx + 30, by - 34);
  ctx.lineTo(bx + 23, by); ctx.lineTo(bx - 23, by);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,58,30,0.65)'; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(bx - 29 + i * 2, by - 26 + i * 8); ctx.lineTo(bx + 29 - i * 2, by - 26 + i * 8); ctx.stroke();
  }
  ctx.strokeStyle = '#8a5f33'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(bx, by - 34, 24, Math.PI, Math.PI * 2); ctx.stroke();
  const tails = Math.min(4, g.creel.length);
  for (let i = 0; i < tails; i++) {
    const sp = g.creel[i].species;
    drawFish(ctx, bx - 14 + i * 10, by - 40 - (i % 2) * 5, 44, i % 2 ? -1 : 1, sp, t + i, { angle: i % 2 ? 0.7 : -0.7, wagSpeed: 2 });
  }
  // Tackle box and a mug of tea
  ctx.fillStyle = '#c94f42';
  rr(ctx, 226, y - 26, 52, 26, 5); ctx.fill();
  ctx.fillStyle = '#a53e33';
  rr(ctx, 226, y - 26, 52, 9, 4); ctx.fill();
  ctx.strokeStyle = '#7c2d24'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(252, y - 26, 13, Math.PI, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#f4ead8';
  rr(ctx, 132, y - 16, 16, 16, 3); ctx.fill();
  ctx.strokeStyle = '#c9b896'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(150, y - 8, 5, -1.2, 1.2); ctx.stroke();
  const steam = (t * 0.7) % 1;
  ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - steam)})`; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(140, y - 20 - steam * 14);
  ctx.quadraticCurveTo(136, y - 28 - steam * 14, 141, y - 36 - steam * 14);
  ctx.stroke();
}

// The whole cove behind the HUD. g carries the live game state.
export function paintCove(ctx, g, t) {
  const pal = paletteAt(g.hour);
  const W = VIEW.panelX, waterY = VIEW.waterY;
  // Sky
  const sky = ctx.createLinearGradient(0, VIEW.topBar, 0, waterY);
  sky.addColorStop(0, rgb(pal.skyTop));
  sky.addColorStop(1, rgb(pal.skyLow));
  ctx.fillStyle = sky;
  ctx.fillRect(0, VIEW.topBar, W, waterY - VIEW.topBar);
  // Sun travelling the day arc, with a soft halo
  const dayT = clamp((g.hour - 6) / 14, 0, 1);
  const sunX = lerp(120, W - 140, dayT);
  const sunY = waterY - 34 - Math.sin(dayT * Math.PI) * 168;
  const halo = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 130);
  halo.addColorStop(0, rgb(pal.sun, 0.85));
  halo.addColorStop(0.35, rgb(pal.sun, 0.32));
  halo.addColorStop(1, rgb(pal.sun, 0));
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(sunX, sunY, 130, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = rgb(pal.sun);
  ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.arc(sunX - 8, sunY - 8, 17, 0, Math.PI * 2); ctx.fill();
  // Clouds drifting; rain weather greys them
  const grey = g.weather.id === 'rain' ? [118, 130, 146] : [255, 255, 255];
  const cloudAlpha = g.weather.id === 'sun' ? 0.85 : 0.95;
  const golden = clamp(1 - Math.abs(g.hour - 18.1) / 2.6, 0, 1) + clamp(1 - Math.abs(g.hour - 6.8) / 1.8, 0, 1);
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 260 + t * (6 + i * 2.2)) % (W + 260)) - 130;
    cloud(ctx, cx, 108 + (i % 3) * 44, 0.8 + (i % 2) * 0.35, grey, cloudAlpha, clamp(golden, 0, 1));
  }
  // Birds
  ctx.strokeStyle = 'rgba(30,48,66,0.75)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const bx = ((i * 300 + t * 26) % (W + 120)) - 60;
    const by = 118 + i * 26 + Math.sin(t * 2 + i * 2) * 5;
    const flap = Math.sin(t * 7 + i * 1.7) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 11, by + flap);
    ctx.stroke();
  }
  // Far mountains with snow caps, near pine hills
  ctx.fillStyle = rgb(pal.hillFar);
  ctx.beginPath();
  ctx.moveTo(0, waterY);
  const peaks = [[0, 268], [110, 196], [210, 252], [330, 172], [450, 244], [560, 188], [680, 256], [790, 206], [W, 262], [W, waterY]];
  for (const [px, py] of peaks) ctx.lineTo(px, py);
  ctx.closePath(); ctx.fill();
  // Shaded east faces and lit west faces give the range its facets
  const facet = (px, py, vx, vy, shade) => {
    ctx.fillStyle = rgb(mixColor(pal.hillFar, shade, 0.38), 0.9);
    ctx.beginPath();
    ctx.moveTo(px, py); ctx.lineTo(vx, vy); ctx.lineTo(vx, waterY); ctx.lineTo(px, waterY);
    ctx.closePath(); ctx.fill();
  };
  facet(110, 196, 210, 252, [30, 44, 78]);
  facet(330, 172, 450, 244, [30, 44, 78]);
  facet(560, 188, 680, 256, [30, 44, 78]);
  facet(790, 206, W, 262, [30, 44, 78]);
  facet(0, 268, 110, 196, [255, 226, 190]);
  facet(210, 252, 330, 172, [255, 226, 190]);
  facet(450, 244, 560, 188, [255, 226, 190]);
  facet(680, 256, 790, 206, [255, 226, 190]);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [px, py] of [[110, 196], [330, 172], [560, 188], [790, 206]]) {
    ctx.beginPath();
    ctx.moveTo(px - 20, py + 22); ctx.lineTo(px, py); ctx.lineTo(px + 20, py + 22);
    ctx.lineTo(px + 8, py + 15); ctx.lineTo(px, py + 22); ctx.lineTo(px - 9, py + 14);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(160,190,225,0.55)';
    ctx.beginPath();
    ctx.moveTo(px, py); ctx.lineTo(px + 20, py + 22); ctx.lineTo(px + 8, py + 15); ctx.lineTo(px, py + 22);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
  }
  // Atmospheric haze where the range meets the water
  const haze = ctx.createLinearGradient(0, waterY - 74, 0, waterY);
  haze.addColorStop(0, rgb(pal.skyLow, 0));
  haze.addColorStop(1, rgb(pal.skyLow, 0.42));
  ctx.fillStyle = haze;
  ctx.fillRect(0, waterY - 74, W, 74);
  ctx.fillStyle = rgb(pal.hillNear);
  ctx.beginPath();
  ctx.moveTo(0, waterY);
  ctx.quadraticCurveTo(180, 282, 380, 322);
  ctx.quadraticCurveTo(580, 356, 760, 318);
  ctx.quadraticCurveTo(860, 300, W, 326);
  ctx.lineTo(W, waterY);
  ctx.closePath(); ctx.fill();
  for (let i = 0; i < 16; i++) {
    const px = 30 + i * 56 + ((i * 37) % 23);
    const py = 330 - Math.sin(i * 1.3) * 12 - (i % 3) * 4;
    if (px < 330) continue; // keep the dock sightline open
    pine(ctx, px, py, 0.62 + (i % 3) * 0.16, mixColor(pal.hillNear, [16, 52, 44], 0.45));
  }
  lighthouse(ctx, 856, waterY + 2, t, clamp((g.hour - 17.2) / 2.4, 0, 1));
  // Water body: bright skin, deep belly, sun glitter path
  const water = ctx.createLinearGradient(0, waterY, 0, VIEW.H);
  water.addColorStop(0, rgb(pal.waterTop));
  water.addColorStop(0.24, rgb(mixColor(pal.waterTop, pal.waterDeep, 0.55)));
  water.addColorStop(1, rgb(pal.waterDeep));
  ctx.fillStyle = water;
  ctx.fillRect(0, waterY, W, VIEW.H - waterY);
  // Light rays slanting under the surface
  ctx.fillStyle = 'rgba(255,240,200,0.07)';
  for (let i = 0; i < 5; i++) {
    const rx = 360 + i * 130 + Math.sin(t * 0.4 + i) * 14;
    ctx.beginPath();
    ctx.moveTo(rx, waterY);
    ctx.lineTo(rx + 44, waterY);
    ctx.lineTo(rx + 110, VIEW.stripY);
    ctx.lineTo(rx + 40, VIEW.stripY);
    ctx.closePath(); ctx.fill();
  }
  // Distant fish silhouettes drifting deep, for depth behind the locals
  ctx.fillStyle = 'rgba(10,44,70,0.34)';
  for (let i = 0; i < 7; i++) {
    const fx = 360 + ((i * 173 + t * (7 + i * 1.6)) % 560);
    const fy = 452 + (i % 4) * 46 + Math.sin(t * 0.8 + i * 2.1) * 6;
    const fl = 34 + (i % 3) * 13;
    ctx.beginPath();
    ctx.ellipse(fx, fy, fl / 2, fl * 0.19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(fx - fl / 2, fy);
    ctx.lineTo(fx - fl * 0.78, fy - fl * 0.24);
    ctx.lineTo(fx - fl * 0.78, fy + fl * 0.24);
    ctx.closePath(); ctx.fill();
  }
  // Caustic light webbing on the upper water, shimmering with the clock
  ctx.strokeStyle = 'rgba(190,240,255,0.16)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row++) {
    const cy = waterY + 30 + row * 34;
    ctx.beginPath();
    for (let x = 330; x <= W - 10; x += 18) {
      const yy = cy + Math.sin(x * 0.045 + t * 1.7 + row * 1.9) * 5;
      if (x === 330) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Sandy bed, rocks, weed, shells
  ctx.fillStyle = rgb(mixColor(pal.waterDeep, [196, 172, 120], 0.5));
  ctx.beginPath();
  ctx.moveTo(0, VIEW.stripY + 6);
  for (let x = 0; x <= W; x += 60) ctx.lineTo(x, VIEW.stripY + 2 + Math.sin(x * 0.02) * 7);
  ctx.lineTo(W, VIEW.H); ctx.lineTo(0, VIEW.H);
  ctx.closePath(); ctx.fill();
  for (const [rx, ry, rs] of [[420, 628, 34], [640, 636, 46], [820, 624, 30], [520, 640, 24]]) {
    ctx.fillStyle = '#5d707c';
    ctx.beginPath(); ctx.ellipse(rx, ry, rs, rs * 0.52, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.ellipse(rx - rs * 0.3, ry - rs * 0.24, rs * 0.42, rs * 0.18, -0.3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(46,140,96,0.85)'; ctx.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const wx = 340 + i * 27 + ((i * 53) % 17);
    const sway = Math.sin(t * 1.4 + i * 1.3) * 7;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(wx, VIEW.stripY + 8);
    ctx.quadraticCurveTo(wx + sway * 0.4, VIEW.stripY - 34, wx + sway, VIEW.stripY - 58 - (i % 4) * 12);
    ctx.stroke();
  }
  // Ambient fish cruising the cove (the hooked one is drawn separately)
  for (const f of g.ambient) {
    const fy = f.y + Math.sin(t * 1.6 + f.phase) * 4;
    // Soft shadow on the bed and depth haze: deeper fish read further away
    ctx.fillStyle = 'rgba(8,36,58,0.28)';
    ctx.beginPath();
    ctx.ellipse(f.x + 6, VIEW.stripY - 2, f.len * 0.42, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    const depth = clamp((f.y - 410) / 210, 0, 1);
    drawFish(ctx, f.x, fy, f.len, f.dir, f.species, t,
      { phase: f.phase, wagSpeed: 5, alpha: 0.95 - depth * 0.3 });
    if (depth > 0.25) {
      ctx.fillStyle = rgb(pal.waterDeep, depth * 0.32);
      ctx.beginPath();
      ctx.ellipse(f.x, fy, f.len * 0.52, f.len * 0.23, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Bubbles rising
  ctx.fillStyle = 'rgba(230,248,255,0.5)';
  for (const b of g.bubbles) {
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
  }
  // Surface skin: wavelets and sun glitter
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2.2;
  for (let i = 0; i < 26; i++) {
    const wx = ((i * 97 + t * 34) % (W + 60)) - 30;
    const wy = waterY + 4 + (i % 4) * 7;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.quadraticCurveTo(wx + 13, wy - 3.4, wx + 26, wy);
    ctx.stroke();
  }
  ctx.fillStyle = rgb(pal.sun, 0.5);
  for (let i = 0; i < 30; i++) {
    const gx = sunX + Math.sin(i * 12.9898) * (26 + (i % 6) * 15);
    const gy = waterY + 8 + (i % 7) * 11 + Math.sin(t * 3 + i * 2.4) * 2;
    if (gx < 320 || gx > W - 8) continue;
    ctx.beginPath(); ctx.ellipse(gx, gy, 9 + (i % 4) * 4, 2.2, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Lily pads and reeds at the reedbed edge
  for (const [px, py, pr] of [[452, 366, 21], [492, 376, 15], [706, 368, 18], [742, 378, 13]]) {
    ctx.fillStyle = '#3f9e63';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.arc(px, py, pr, 0.5, Math.PI * 2 - 0.4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.ellipse(px - pr * 0.3, py - pr * 0.3, pr * 0.4, pr * 0.18, -0.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#f6b8d0';
  ctx.beginPath(); ctx.arc(452, 358, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(452, 358, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2e7d4f'; ctx.lineWidth = 3.4;
  for (let i = 0; i < 12; i++) {
    const rx = 596 + i * 11;
    const sway = Math.sin(t * 1.8 + i) * 4;
    ctx.beginPath();
    ctx.moveTo(rx, waterY + 14);
    ctx.quadraticCurveTo(rx + sway * 0.4, waterY - 30, rx + sway, waterY - 52 - (i % 4) * 13);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = '#7a5230';
      ctx.beginPath(); ctx.ellipse(rx + sway, waterY - 58 - (i % 4) * 13, 3.6, 10, sway * 0.02, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Rain streaks
  if (g.weather.id === 'rain') {
    ctx.strokeStyle = 'rgba(220,240,255,0.45)'; ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < 70; i++) {
      const rx = (i * 61 + t * 420) % W;
      const ry = VIEW.topBar + ((i * 97 + t * 620) % (waterY - VIEW.topBar + 60));
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 15);
    }
    ctx.stroke();
  }
  // Wobbling reflections: lighthouse stripes and dock posts on the skin
  for (let i = 0; i < 6; i++) {
    const ry = waterY + 12 + i * 13;
    const wob = Math.sin(t * 2.2 + i * 1.6) * 5;
    ctx.fillStyle = i % 2 ? 'rgba(232,226,212,0.3)' : 'rgba(201,79,66,0.32)';
    ctx.beginPath();
    ctx.ellipse(856 + wob, ry, 17 - i * 1.6, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(60,44,30,0.35)';
  for (const px of [36, 128, 224, 292]) {
    for (let i = 0; i < 5; i++) {
      const wob = Math.sin(t * 2.6 + i * 1.4 + px) * 3;
      ctx.fillRect(px + 2 + wob, waterY + 16 + i * 17, 12, 9);
    }
  }
  dock(ctx, g, t, pal);
  // Foreground reed silhouettes framing the cove, near corners only
  ctx.strokeStyle = 'rgba(10,42,44,0.82)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const rx = 8 + i * 15;
    const sway = Math.sin(t * 1.5 + i * 1.2) * 6;
    ctx.lineWidth = 5.5 - (i % 3);
    ctx.beginPath();
    ctx.moveTo(rx, VIEW.stripY + 10);
    ctx.quadraticCurveTo(rx + sway * 0.4, VIEW.stripY - 62, rx + sway + 8, VIEW.stripY - 112 - (i % 4) * 22);
    ctx.stroke();
  }
  for (let i = 0; i < 7; i++) {
    const rx = W - 10 - i * 14;
    const sway = Math.sin(t * 1.4 + i * 1.5) * 6;
    ctx.lineWidth = 5.5 - (i % 3);
    ctx.beginPath();
    ctx.moveTo(rx, VIEW.stripY + 10);
    ctx.quadraticCurveTo(rx + sway * 0.4, VIEW.stripY - 54, rx + sway - 8, VIEW.stripY - 96 - (i % 4) * 20);
    ctx.stroke();
  }
  // Gentle vignette to seat the scene
  const vig = ctx.createRadialGradient(W / 2, 360, 300, W / 2, 360, 760);
  vig.addColorStop(0, 'rgba(6,24,40,0)');
  vig.addColorStop(1, 'rgba(6,24,40,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, VIEW.topBar, W, VIEW.stripY - VIEW.topBar);
  return pal;
}

// Rod and line. The rod bends with tension; the line sags when slack and
// sings straight (and red) when the fish is winning.
export function paintRodAndLine(ctx, g, t) {
  const grip = g.grip;
  const bend = g.rodBend || 0;
  const aim = g.aimAngle; // radians above horizontal
  const rodLen = 196;
  const tipX = grip.x + Math.cos(aim) * rodLen - bend * 34;
  const tipY = grip.y - Math.sin(aim) * rodLen + bend * 52;
  g.rodTip = { x: tipX, y: tipY };
  // Butt and handle
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#5a3d28'; ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(grip.x - Math.cos(aim) * 44, grip.y + Math.sin(aim) * 44);
  ctx.lineTo(grip.x + Math.cos(aim) * 26, grip.y - Math.sin(aim) * 26);
  ctx.stroke();
  // Reel spool
  ctx.fillStyle = '#c9a24b';
  ctx.beginPath(); ctx.arc(grip.x - 4, grip.y + 15, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6d2f';
  ctx.beginPath(); ctx.arc(grip.x - 4, grip.y + 15, 4.5, 0, Math.PI * 2); ctx.fill();
  // Blank, tapering, with guide rings
  const ctrlX = grip.x + Math.cos(aim) * rodLen * 0.55;
  const ctrlY = grip.y - Math.sin(aim) * rodLen * 0.55 + bend * 10;
  for (let i = 0; i < 12; i++) {
    const u0 = i / 12, u1 = (i + 1) / 12;
    const p = (u) => [
      (1 - u) * (1 - u) * grip.x + 2 * (1 - u) * u * ctrlX + u * u * tipX,
      (1 - u) * (1 - u) * grip.y + 2 * (1 - u) * u * ctrlY + u * u * tipY,
    ];
    const [x0, y0] = p(u0), [x1, y1] = p(u1);
    ctx.strokeStyle = i % 2 ? '#7a4a2e' : '#8a5636';
    ctx.lineWidth = lerp(6.5, 2, u0);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    if (i % 3 === 2) {
      ctx.strokeStyle = '#d8dee2'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(x1, y1 + 4, 3.4, 0, Math.PI * 2); ctx.stroke();
    }
  }
  angler(ctx, g, t);
  // Line to whatever is on the end of it
  const end = g.lineEnd;
  if (end) {
    const tension = clamp(g.tension / 100, 0, 1.4);
    const sag = lerp(46, 2, clamp(tension, 0, 1)) * (g.phase === 'waiting' ? 1 : 0.55);
    const midX = (tipX + end.x) / 2, midY = (tipY + end.y) / 2 + sag;
    ctx.strokeStyle = tension > 0.82 ? 'rgba(255,92,72,0.95)' : 'rgba(245,250,255,0.92)';
    ctx.lineWidth = tension > 0.82 ? 2.6 : 1.9;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.quadraticCurveTo(midX, midY, end.x, end.y);
    ctx.stroke();
  }
}

// The red-and-white bobber, dipping when something down there is interested.
export function paintBobber(ctx, x, y, dip, t) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 2.6) * 2.2 + dip * 9);
  ctx.rotate(Math.sin(t * 2.2) * 0.14 + dip * 0.5);
  ctx.fillStyle = '#f4f7f8';
  ctx.beginPath(); ctx.arc(0, 2, 10, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#e0442e';
  ctx.beginPath(); ctx.arc(0, 2, 10, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(-2, -17, 4, 9);
  ctx.beginPath(); ctx.arc(0, -18, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Ripple rings
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 2; i++) {
    const r = 16 + ((t * 22 + i * 15) % 30);
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.55 * (1 - (r - 16) / 30);
    ctx.beginPath(); ctx.ellipse(x, y + 8, r, r * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
