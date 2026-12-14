// HUD and side panels for Tideledger Cove: the top ledger bar, the spot /
// log / shop tabs, the bottom action strip, and the title, catch-card and
// day-summary overlays. Clickable areas are registered into g.hits each
// frame; main.js resolves presses against them.
import { RARITY, SPECIES, SPOTS, TACKLE } from './species.js';
import { VIEW, drawFish, outlinedText, rr, text } from './scene.js';
import { clamp, rgb } from './rng.js';

const CREAM = '#fdf3dc';
const SAND = '#f2d492';
const INK = '#0d2c40';
const PANEL = 'rgba(10,38,58,0.92)';
const PANEL_EDGE = 'rgba(242,212,146,0.55)';

export function clockText(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function hit(g, x, y, w, h, action, data) {
  g.hits.push({ x, y, w, h, action, data });
}

function pill(ctx, x, y, label, value, accent) {
  ctx.font = '800 21px "Trebuchet MS", sans-serif';
  const w = Math.max(ctx.measureText(value).width, ctx.measureText(label).width) + 30;
  ctx.fillStyle = 'rgba(8,32,50,0.78)';
  rr(ctx, x, y, w, 42, 21); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 2;
  rr(ctx, x, y, w, 42, 21); ctx.stroke();
  text(ctx, label, x + w / 2, y + 11, 11.5, SAND, 'center', 800);
  text(ctx, value, x + w / 2, y + 29, 20, CREAM, 'center', 800);
  return w;
}

export function paintTopBar(ctx, g, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.topBar);
  grad.addColorStop(0, '#0a2a42');
  grad.addColorStop(1, '#0e3a56');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.W, VIEW.topBar);
  ctx.fillStyle = 'rgba(242,212,146,0.8)';
  ctx.fillRect(0, VIEW.topBar - 2, VIEW.W, 2);
  drawFish(ctx, 44, 29, 52, 1, SPECIES[10], t, { wagSpeed: 3 });
  text(ctx, 'TIDELEDGER COVE', 82, 22, 23, CREAM, 'left', 800);
  text(ctx, 'one day · one rod · one ledger', 83, 43, 13, '#a8c8da', 'left', 600);
  let x = 392;
  x += pill(ctx, x, 8, `DAY ${g.day} · ${g.weather.name.toUpperCase()}`, clockText(g.hour), 'rgba(140,200,230,0.8)') + 10;
  x += pill(ctx, x, 8, 'COINS', `${g.coins}c`, 'rgba(255,215,106,0.9)') + 10;
  x += pill(ctx, x, 8, 'CATCH TODAY', `${g.catchToday} fish`, 'rgba(143,227,168,0.9)') + 10;
  pill(ctx, x, 8, "DAY'S WORTH", `${g.soldToday + g.creelValue + (g.questEarnedToday || 0)}c`, 'rgba(246,184,208,0.9)');
  // Mute button, top right
  const mx = VIEW.W - 56, my = 8;
  ctx.fillStyle = 'rgba(8,32,50,0.78)';
  rr(ctx, mx, my, 44, 42, 12); ctx.fill();
  ctx.strokeStyle = PANEL_EDGE; ctx.lineWidth = 2;
  rr(ctx, mx, my, 44, 42, 12); ctx.stroke();
  text(ctx, g.muted ? '✕' : '♪', mx + 22, my + 22, 24, CREAM, 'center', 800);
  hit(g, mx, my, 44, 42, 'mute');
}

function panelShell(ctx, g) {
  const x = VIEW.panelX, w = VIEW.W - x;
  ctx.fillStyle = PANEL;
  ctx.fillRect(x, VIEW.topBar, w, VIEW.H - VIEW.topBar);
  ctx.fillStyle = PANEL_EDGE;
  ctx.fillRect(x, VIEW.topBar, 2, VIEW.H - VIEW.topBar);
  const tabs = [
    ['spots', 'SPOTS'],
    ['log', 'LOG & LEDGER'],
    ['shop', 'SHOP'],
  ];
  const tw = (w - 24) / 3;
  tabs.forEach(([id, label], i) => {
    const tx = x + 12 + i * tw;
    const active = g.tab === id;
    ctx.fillStyle = active ? '#f2d492' : 'rgba(255,255,255,0.1)';
    rr(ctx, tx + 2, VIEW.topBar + 10, tw - 4, 40, 10); ctx.fill();
    text(ctx, label, tx + tw / 2, VIEW.topBar + 31, label.length > 6 ? 13 : 17, active ? INK : CREAM, 'center', 800);
    hit(g, tx + 2, VIEW.topBar + 10, tw - 4, 40, 'tab', id);
  });
  return { x: x + 16, w: w - 32, top: VIEW.topBar + 62 };
}

function heading(ctx, str, x, y) {
  text(ctx, str, x, y, 19, SAND, 'left', 800);
  ctx.fillStyle = 'rgba(242,212,146,0.4)';
  ctx.fillRect(x, y + 13, 52, 3);
}

function paintSpots(ctx, g, box, t) {
  let y = box.top + 8;
  heading(ctx, 'CHOOSE YOUR WATER', box.x, y);
  y += 30;
  for (const spot of SPOTS) {
    const active = g.spot === spot.id;
    ctx.fillStyle = active ? 'rgba(242,212,146,0.2)' : 'rgba(255,255,255,0.07)';
    rr(ctx, box.x, y, box.w, 78, 12); ctx.fill();
    ctx.strokeStyle = active ? '#f2d492' : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = active ? 3 : 1.6;
    rr(ctx, box.x, y, box.w, 78, 12); ctx.stroke();
    text(ctx, spot.name, box.x + 14, y + 20, 20, active ? SAND : CREAM, 'left', 800);
    if (active) text(ctx, '● FISHING HERE', box.x + box.w - 14, y + 20, 13, '#8fe3a8', 'right', 800);
    text(ctx, spot.note, box.x + 14, y + 42, 14.5, '#c4dcea', 'left', 600);
    const locals = SPECIES.filter((s) => s.spots.includes(spot.id)).slice(0, 4);
    locals.forEach((sp, i) => {
      drawFish(ctx, box.x + 34 + i * 76, y + 62, 52, 1, sp, t, { phase: i * 1.7, wagSpeed: 3 });
    });
    hit(g, box.x, y, box.w, 78, 'spot', spot.id);
    y += 86;
  }
  heading(ctx, 'YOUR TACKLE', box.x, y + 4);
  y += 34;
  const rows = [
    ['Rod', TACKLE.rod[g.gear.rod].name],
    ['Line', TACKLE.line[g.gear.line].name],
    ['Bait', TACKLE.bait[g.gear.bait].name],
  ];
  for (const [kind, name] of rows) {
    text(ctx, kind, box.x, y, 15, '#a8c8da', 'left', 700);
    text(ctx, name, box.x + box.w, y, 16, CREAM, 'right', 800);
    y += 22;
  }
  y += 4;
  heading(ctx, 'HOW TO FISH', box.x, y);
  y += 30;
  const steps = [
    '1  Hold to charge, release to cast.',
    '2  Land in the glowing band for',
    '    the spot you picked.',
    '3  Click fast when the bobber',
    '    plunges — that is the bite!',
    '4  Hold to reel. Ease off while',
    '    the fish thrashes, or snap!',
    '5  Fill the order, keep streaks hot.',
  ];
  for (const line of steps) {
    text(ctx, line, box.x, y, 15, '#dceef7', 'left', 600);
    y += 20;
  }
}

function paintLog(ctx, g, box, t) {
  let y = box.top + 8;
  heading(ctx, "THE DAY'S LEDGER", box.x, y);
  y += 32;
  const rows = [
    ['Sold at the shop', `${g.soldToday}c`],
    [`In the creel (${g.creel.length} fish)`, `${g.creelValue}c`],
  ];
  for (const [label, value] of rows) {
    text(ctx, label, box.x, y, 16, '#dceef7', 'left', 600);
    text(ctx, value, box.x + box.w, y, 18, CREAM, 'right', 800);
    y += 26;
  }
  ctx.fillStyle = 'rgba(242,212,146,0.16)';
  rr(ctx, box.x, y - 6, box.w, 46, 12); ctx.fill();
  ctx.strokeStyle = '#f2d492'; ctx.lineWidth = 2;
  rr(ctx, box.x, y - 6, box.w, 46, 12); ctx.stroke();
  text(ctx, "WHAT THE DAY IS WORTH", box.x + 14, y + 17, 14.5, SAND, 'left', 800);
  text(ctx, `${g.soldToday + g.creelValue + (g.questEarnedToday || 0)}c`, box.x + box.w - 14, y + 17, 30, '#ffd76a', 'right', 800);
  y += 54;
  // The harbour's daily order, with progress pips
  if (g.quest) {
    const q = g.quest;
    ctx.fillStyle = q.done ? 'rgba(143,227,168,0.18)' : 'rgba(124,196,255,0.14)';
    rr(ctx, box.x, y, box.w, 52, 12); ctx.fill();
    ctx.strokeStyle = q.done ? '#8fe3a8' : 'rgba(124,196,255,0.75)'; ctx.lineWidth = 2;
    rr(ctx, box.x, y, box.w, 52, 12); ctx.stroke();
    drawFish(ctx, box.x + 32, y + 26, 54, 1, q.species, t, { wagSpeed: 3 });
    text(ctx, q.done ? 'ORDER FILLED ✓' : "TODAY'S HARBOUR ORDER", box.x + 66, y + 16, 13, q.done ? '#8fe3a8' : '#7cc4ff', 'left', 800);
    text(ctx, `${q.need}× ${q.species.name}`, box.x + 66, y + 37, 16.5, CREAM, 'left', 800);
    text(ctx, `${q.reward}c`, box.x + box.w - 14, y + 20, 20, '#ffd76a', 'right', 800);
    for (let i = 0; i < q.need; i++) {
      ctx.fillStyle = i < q.have ? '#8fe3a8' : 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.arc(box.x + box.w - 20 - (q.need - 1 - i) * 18, y + 40, 5.5, 0, Math.PI * 2); ctx.fill();
    }
    y += 62;
  }
  heading(ctx, 'CREEL — COUNTED CATCH', box.x, y);
  y += 28;
  if (g.creel.length === 0) {
    text(ctx, 'Empty. The cove is waiting…', box.x, y + 6, 15.5, '#a8c8da', 'left', 600);
    y += 34;
  } else {
    const shown = g.creel.slice(-4).reverse();
    for (const entry of shown) {
      drawFish(ctx, box.x + 30, y + 8, 52, 1, entry.species, t, { wagSpeed: 2 });
      text(ctx, entry.species.name, box.x + 64, y, 16, CREAM, 'left', 800);
      text(ctx, `${entry.kg.toFixed(1)} kg`, box.x + 64, y + 19, 13.5, '#a8c8da', 'left', 600);
      text(ctx, `${entry.value}c`, box.x + box.w, y + 9, 18, '#ffd76a', 'right', 800);
      y += 37;
    }
    if (g.creel.length > 4) {
      text(ctx, `…and ${g.creel.length - 4} more below them`, box.x, y + 2, 13.5, '#a8c8da', 'left', 600);
      y += 24;
    }
  }
  y += 6;
  heading(ctx, 'CATCH LOG', box.x, y);
  y += 28;
  for (const entry of g.log.slice(-3).reverse()) {
    text(ctx, entry.time, box.x, y, 14, SAND, 'left', 800);
    text(ctx, entry.text, box.x + 52, y, 14.5, '#dceef7', 'left', 600);
    y += 21;
  }
  y += 4;
  heading(ctx, `SPECIES FOUND ${g.dex.size} / ${SPECIES.length}`, box.x, y);
  y += 30;
  SPECIES.forEach((sp, i) => {
    const cx = box.x + 16 + (i % 6) * 52;
    const cy = y + Math.floor(i / 6) * 34;
    if (g.dex.has(sp.id)) drawFish(ctx, cx, cy, 44, 1, sp, t, { phase: i, wagSpeed: 2.5 });
    else {
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.beginPath(); ctx.ellipse(cx, cy, 17, 7.5, 0, 0, Math.PI * 2); ctx.fill();
      text(ctx, '?', cx, cy, 14, '#7fa6ba', 'center', 800);
    }
  });
}

function paintShop(ctx, g, box, t) {
  let y = box.top + 8;
  heading(ctx, 'HARBOUR SHOP', box.x, y);
  y += 30;
  // Sell everything in the creel
  const canSell = g.creel.length > 0;
  ctx.fillStyle = canSell ? '#2e9e63' : 'rgba(255,255,255,0.1)';
  rr(ctx, box.x, y, box.w, 54, 12); ctx.fill();
  ctx.strokeStyle = canSell ? '#8fe3a8' : 'rgba(255,255,255,0.2)'; ctx.lineWidth = 2;
  rr(ctx, box.x, y, box.w, 54, 12); ctx.stroke();
  text(ctx, canSell ? `SELL CREEL (${g.creel.length} fish)` : 'CREEL IS EMPTY', box.x + 16, y + 27, 18, '#ffffff', 'left', 800);
  text(ctx, `${g.creelValue}c`, box.x + box.w - 16, y + 27, 26, '#ffe9a3', 'right', 800);
  hit(g, box.x, y, box.w, 54, 'sell');
  y += 68;
  const kinds = [
    ['rod', 'ROD', (tier) => `wider band · calmer`],
    ['line', 'LINE', (tier) => `snaps at ${tier.snap}`],
    ['bait', 'BAIT', (tier) => `faster · rarer`],
  ];
  for (const [kind, label, describe] of kinds) {
    const tiers = TACKLE[kind];
    const owned = g.gear[kind];
    const next = tiers[owned + 1];
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    rr(ctx, box.x, y, box.w, 78, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 1.6;
    rr(ctx, box.x, y, box.w, 78, 12); ctx.stroke();
    text(ctx, label, box.x + 14, y + 18, 13, SAND, 'left', 800);
    text(ctx, tiers[owned].name, box.x + 14, y + 40, 18, CREAM, 'left', 800);
    // Tier pips
    tiers.forEach((_, i) => {
      ctx.fillStyle = i <= owned ? '#ffd76a' : 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.arc(box.x + 18 + i * 18, y + 63, 5.5, 0, Math.PI * 2); ctx.fill();
    });
    if (next) {
      const afford = g.coins >= next.cost;
      const bw = 118;
      ctx.fillStyle = afford ? '#f2d492' : 'rgba(255,255,255,0.14)';
      rr(ctx, box.x + box.w - bw - 10, y + 12, bw, 54, 11); ctx.fill();
      text(ctx, next.name.replace(' Rod', '').replace(' Line', ''), box.x + box.w - bw / 2 - 10, y + 28, 14.5, afford ? INK : '#9db8c8', 'center', 800);
      text(ctx, `BUY · ${next.cost}c`, box.x + box.w - bw / 2 - 10, y + 50, 16, afford ? INK : '#9db8c8', 'center', 800);
      text(ctx, describe(next), box.x + 74, y + 63, 12.5, '#a8c8da', 'left', 600);
      hit(g, box.x + box.w - bw - 10, y + 12, bw, 54, 'buy', kind);
    } else {
      text(ctx, 'BEST IN THE COVE ★', box.x + box.w - 14, y + 39, 15, '#ffd76a', 'right', 800);
    }
    y += 88;
  }
  heading(ctx, "TODAY'S MARKET (per kg)", box.x, y + 2);
  y += 32;
  const ranked = [...SPECIES].sort((a, b) => b.price * g.prices[b.id] - a.price * g.prices[a.id]).slice(0, 6);
  for (const sp of ranked) {
    const price = Math.round(sp.price * g.prices[sp.id]);
    const swing = g.prices[sp.id];
    drawFish(ctx, box.x + 26, y, 46, 1, sp, t, { wagSpeed: 2 });
    text(ctx, sp.name, box.x + 56, y, 15, CREAM, 'left', 700);
    text(ctx, `${price}c`, box.x + box.w - 44, y, 16, '#ffd76a', 'right', 800);
    text(ctx, swing >= 1.08 ? '▲' : swing <= 0.92 ? '▼' : '·', box.x + box.w - 12, y, 15,
      swing >= 1.08 ? '#8fe3a8' : swing <= 0.92 ? '#ff9d8a' : '#a8c8da', 'center', 800);
    y += 30;
  }
}

export function paintPanel(ctx, g, t) {
  const box = panelShell(ctx, g);
  if (g.tab === 'spots') paintSpots(ctx, g, box, t);
  else if (g.tab === 'shop') paintShop(ctx, g, box, t);
  else paintLog(ctx, g, box, t);
}

// Bottom strip: the hint, the live meter, and one big honest button.
export function paintStrip(ctx, g, t) {
  const y = VIEW.stripY, w = VIEW.panelX;
  ctx.fillStyle = 'rgba(8,32,50,0.88)';
  ctx.fillRect(0, y, w, VIEW.H - y);
  ctx.fillStyle = 'rgba(242,212,146,0.65)';
  ctx.fillRect(0, y, w, 2);
  text(ctx, g.hint, 18, y + 18, 19, CREAM, 'left', 800);
  if (g.streak >= 2) {
    const bonus = ` · next catch +${Math.min(50, (g.streak - 1) * 10)}%`;
    text(ctx, `🔥 STREAK ×${g.streak}${bonus}`, w - 228, y + 18, 15.5, '#ff9d5c', 'right', 800);
  } else if (g.quest && !g.quest.done && g.phase !== 'title') {
    text(ctx, `Order: ${g.quest.have}/${g.quest.need} ${g.quest.species.name} · ${g.quest.reward}c`,
      w - 228, y + 18, 14.5, '#7cc4ff', 'right', 800);
  }
  const mx = 18, mw = 560;
  const bar = (label, rowY, frac, gradientStops, rightLabel, rightColor) => {
    text(ctx, label, mx, rowY, 12, SAND, 'left', 800);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    rr(ctx, mx + 92, rowY - 8, mw - 92, 15, 7); ctx.fill();
    if (frac !== null) {
      const grad = ctx.createLinearGradient(mx + 92, 0, mx + mw, 0);
      for (const [stop, color] of gradientStops) grad.addColorStop(stop, color);
      ctx.fillStyle = grad;
      rr(ctx, mx + 92, rowY - 8, Math.max(10, clamp(frac, 0, 1) * (mw - 92)), 15, 7); ctx.fill();
    }
    if (rightLabel) text(ctx, rightLabel, mx + mw + 14, rowY, 15, rightColor, 'left', 800);
  };
  if (g.phase === 'reeling' && g.fishOn) {
    bar('TENSION', y + 42, g.tension / g.snapLimit,
      [[0, '#8fe3a8'], [0.65, '#ffd76a'], [1, '#ff5040']],
      g.fishOn.struggling ? 'THRASHING!' : 'STEADY!',
      g.fishOn.struggling ? '#ff9d8a' : '#8fe3a8');
    bar('FISH IN', y + 64, g.reelProgress, [[0, '#7cc4ff'], [1, '#7cc4ff']], null);
    drawFish(ctx, mx + 92 + g.reelProgress * (mw - 92), y + 64, 38, -1, g.fishOn.species, t, { wagSpeed: 9 });
  } else if (g.phase === 'charging' || g.phase === 'idle') {
    text(ctx, g.subHint, 18, y + 40, 14.5, '#a8c8da', 'left', 600);
    const spot = SPOTS.find((s) => s.id === g.spot);
    const band = TACKLE.rod[g.gear.rod].band;
    const lo = clamp(spot.reach[0] - band / 2, 0, 1), hi = clamp(spot.reach[1] + band / 2, 0, 1);
    bar('CAST POWER', y + 64, null, [], spot.name, '#8fe3a8');
    ctx.fillStyle = 'rgba(143,227,168,0.55)';
    rr(ctx, mx + 92 + lo * (mw - 92), y + 56, (hi - lo) * (mw - 92), 15, 7); ctx.fill();
    if (g.phase === 'charging') {
      const grad = ctx.createLinearGradient(mx + 92, 0, mx + mw, 0);
      grad.addColorStop(0, '#8fe3a8'); grad.addColorStop(0.7, '#ffd76a'); grad.addColorStop(1, '#ff7a5c');
      ctx.fillStyle = grad;
      rr(ctx, mx + 92, y + 56, Math.max(10, g.power * (mw - 92)), 15, 7); ctx.fill();
    }
  } else if (g.phase === 'waiting' && g.biteWindow > 0) {
    text(ctx, g.subHint, 18, y + 40, 14.5, '#ffd76a', 'left', 700);
    bar('STRIKE!', y + 64, g.biteWindow / g.biteWindowMax,
      [[0, '#ff7a5c'], [1, '#ffd76a']], null);
  } else {
    text(ctx, g.subHint, 18, y + 42, 14.5, '#a8c8da', 'left', 600);
  }
  // The big button
  const bw = 196, bh = 58, bx = w - bw - 16, by = y + 10;
  const label = {
    title: 'START FISHING', idle: 'HOLD TO CAST', charging: 'RELEASE!',
    casting: 'CASTING…', waiting: g.biteWindow > 0 ? 'HOOK IT!' : 'WAITING…',
    reeling: 'HOLD TO REEL', caught: 'INTO THE CREEL', summary: 'NEXT DAY →',
  }[g.phase] || 'FISH';
  const hot = g.phase === 'waiting' && g.biteWindow > 0;
  const pulse = hot ? 0.5 + Math.sin(t * 14) * 0.5 : 0;
  ctx.fillStyle = hot ? `rgb(${255},${Math.round(190 - pulse * 60)},80)` : '#f2d492';
  rr(ctx, bx, by, bw, bh, 16); ctx.fill();
  ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 2.5;
  rr(ctx, bx, by, bw, bh, 16); ctx.stroke();
  text(ctx, label, bx + bw / 2, by + bh / 2 + 1, 21, INK, 'center', 800);
  hit(g, bx, by, bw, bh, 'action');
}

// Floating banner over the water: bites, catches, snapped lines.
export function paintBanner(ctx, g, t) {
  if (!g.banner || t > g.banner.until) return;
  const remain = g.banner.until - t;
  const alpha = g.banner.dur > 10 ? 1 : clamp(Math.min(remain / 0.4, (g.banner.dur - remain) / 0.18 + 0.2), 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  outlinedText(ctx, g.banner.text, VIEW.panelX / 2, 128, g.banner.size || 44, g.banner.color || '#ffd76a');
  if (g.banner.sub) outlinedText(ctx, g.banner.sub, VIEW.panelX / 2, 168, 21, '#fdf3dc');
  ctx.restore();
}

function overlayCard(ctx, g, w, h) {
  ctx.fillStyle = 'rgba(6,24,40,0.55)';
  ctx.fillRect(0, VIEW.topBar, VIEW.panelX, VIEW.H - VIEW.topBar);
  const x = (VIEW.panelX - w) / 2, y = (VIEW.H - h) / 2 + 18;
  ctx.fillStyle = 'rgba(10,40,62,0.96)';
  rr(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = '#f2d492'; ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 20); ctx.stroke();
  return { x, y, w, h };
}

export function paintTitle(ctx, g, t) {
  const card = overlayCard(ctx, g, 620, 430);
  const cx = card.x + card.w / 2;
  drawFish(ctx, cx, card.y + 74, 190, 1, SPECIES[10], t, { wagSpeed: 3.4 });
  outlinedText(ctx, 'TIDELEDGER COVE', cx, card.y + 152, 46, '#ffd76a');
  text(ctx, 'One day on the dock. Cast, hook, and read the thrash —', cx, card.y + 192, 17.5, CREAM, 'center', 600);
  text(ctx, 'then sell the creel and upgrade your tackle before dusk.', cx, card.y + 216, 17.5, CREAM, 'center', 600);
  const lines = [
    '🎣  Hold & release to cast into the glowing band',
    '🪝  Click the instant the bobber plunges',
    '🐟  Reel steady, ease off while the fish thrashes',
    '📒  The ledger counts every fish and every coin',
    '🧾  Fill the harbour order, keep the streak hot',
  ];
  lines.forEach((line, i) => text(ctx, line, cx, card.y + 248 + i * 28, 16.5, '#dceef7', 'center', 700));
  text(ctx, 'Mouse or Space · 1/2/3 spots · L log · B shop · M mute', cx, card.y + 392, 14, '#a8c8da', 'center', 600);
}

export function paintCaught(ctx, g, t) {
  const fish = g.lastCatch;
  if (!fish) return;
  const card = overlayCard(ctx, g, 520, 372);
  const cx = card.x + card.w / 2;
  const rare = RARITY[fish.species.rarity];
  text(ctx, fish.isNew ? '★ NEW SPECIES ★' : 'CAUGHT!', cx, card.y + 40, 20, '#ffd76a', 'center', 800);
  // Sunburst behind the fish
  ctx.save();
  ctx.translate(cx, card.y + 128);
  ctx.fillStyle = 'rgba(255,215,106,0.16)';
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(150, -13); ctx.lineTo(150, 13);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  drawFish(ctx, cx, card.y + 128, 250, 1, fish.species, t, { wagSpeed: 7 });
  outlinedText(ctx, fish.species.name, cx, card.y + 208, 36, CREAM);
  const stars = '★'.repeat(fish.species.rarity + 1) + '☆'.repeat(3 - fish.species.rarity);
  text(ctx, `${stars}  ${rare.label}${fish.trophy ? ' · 🏆 TROPHY SIZE' : ''} · ${fish.kg.toFixed(1)} kg · worth ${fish.value}c`,
    cx, card.y + 242, 18, rare.color, 'center', 800);
  text(ctx, `“${fish.species.blurb}”`, cx, card.y + 270, 15.5, '#c4dcea', 'center', 600);
  const extras = [];
  if (fish.trophyBonus) extras.push(`trophy +${fish.trophyBonus}c`);
  if (fish.streakBonus) extras.push(`streak +${fish.streakBonus}c`);
  if (fish.questNote) extras.push(fish.questNote);
  if (extras.length) text(ctx, extras.join('  ·  '), cx, card.y + 294, 15.5, '#8fe3a8', 'center', 800);
  text(ctx, `Catch today: ${g.catchToday} fish${g.streak >= 2 ? ` · 🔥 streak ×${g.streak}` : ''} · creel worth ${g.creelValue}c`, cx, card.y + 318, 16, SAND, 'center', 800);
  text(ctx, 'Click or press Space to keep fishing', cx, card.y + 338, 14.5, '#a8c8da', 'center', 600);
}

export function paintSummary(ctx, g, t) {
  const card = overlayCard(ctx, g, 580, 448);
  const cx = card.x + card.w / 2;
  outlinedText(ctx, `DAY ${g.day} — THE LEDGER`, cx, card.y + 48, 38, '#ffd76a');
  text(ctx, 'Dusk settles on Gullwater. The harbour bell rings.', cx, card.y + 86, 16, '#c4dcea', 'center', 600);
  const rows = [
    ['Fish caught today', `${g.catchToday}`],
    ['Sold at the shop', `${g.soldToday}c`],
    [`Still in the creel (${g.creel.length})`, `${g.creelValue}c`],
    ['Best fish', g.bestToday ? `${g.bestToday.species.name} · ${g.bestToday.kg.toFixed(1)} kg` : '—'],
    ['Species found so far', `${g.dex.size} / ${SPECIES.length}`],
    ['Harbour order', g.quest ? (g.quest.done ? `filled ✓ +${g.quest.reward}c` : `${g.quest.have}/${g.quest.need} ${g.quest.species.name}`) : '—'],
    ['Best streak · perfect casts', `×${g.bestStreak} · ${g.perfectCasts}`],
    ['Coins in pocket', `${g.coins}c`],
  ];
  let y = card.y + 122;
  for (const [label, value] of rows) {
    text(ctx, label, card.x + 56, y, 17.5, '#dceef7', 'left', 600);
    text(ctx, value, card.x + card.w - 56, y, 18.5, CREAM, 'right', 800);
    y += 32;
  }
  ctx.fillStyle = 'rgba(242,212,146,0.16)';
  rr(ctx, card.x + 40, y - 8, card.w - 80, 54, 13); ctx.fill();
  ctx.strokeStyle = '#f2d492'; ctx.lineWidth = 2;
  rr(ctx, card.x + 40, y - 8, card.w - 80, 54, 13); ctx.stroke();
  text(ctx, "WHAT THE DAY WAS WORTH", card.x + 60, y + 19, 16, SAND, 'left', 800);
  text(ctx, `${g.soldToday + g.creelValue + (g.questEarnedToday || 0)}c`, card.x + card.w - 60, y + 19, 34, '#ffd76a', 'right', 800);
  text(ctx, 'Unsold fish keep overnight. Tomorrow: new weather, new prices.', cx, y + 72, 14.5, '#a8c8da', 'center', 600);
}

export { rgb };
