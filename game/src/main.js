// Tideledger Cove — game state, fishing simulation and input.
// One day on the dock: pick a water, charge a cast into its glowing band,
// strike when the bobber plunges, then reel against the fish's thrash
// without snapping the line. The creel is counted, the ledger prices the
// day, and the harbour shop sells better tackle for tomorrow.
import { SPECIES, SPOTS, TACKLE, WEATHERS, speciesById } from './species.js';
import { VIEW, drawFish, paintBobber, paintCove, paintRodAndLine } from './scene.js';
import { clockText, paintBanner, paintCaught, paintPanel, paintStrip, paintSummary, paintTitle, paintTopBar } from './panels.js';
import { makeAudio } from './audio.js';
import { clamp, lerp, makeRng } from './rng.js';

const params = new URLSearchParams(location.search);
const rng = makeRng(params.get('seed') || 'gullwater');
const shotMode = params.get('shot');
const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const audio = makeAudio();

const g = {
  phase: 'title', day: 1, hour: 6.4, coins: 40,
  weather: WEATHERS[0], spot: 'shallows', tab: 'log',
  gear: { rod: 0, line: 0, bait: 0 },
  creel: [], creelValue: 0, soldToday: 0, catchToday: 0,
  dex: new Set(), log: [], prices: {}, bestToday: null,
  power: 0, powerDir: 1, castX: 560, castQuality: 0.5,
  bobber: { x: 560, y: VIEW.waterY }, castT: 0, castFrom: { x: 0, y: 0 },
  waitT: 0, biteAt: 4, biteWindow: 0, biteWindowMax: 0.9, nibbleT: 0, dip: 0,
  fishOn: null, tension: 0, snapLimit: 100, reelProgress: 0, slackT: 0,
  holding: false, lastCatch: null, banner: null, hint: '', subHint: '',
  grip: { x: 214, y: 258 }, aimAngle: 0.78, lean: 0, rodBend: 0, rodTip: { x: 330, y: 140 },
  lineEnd: null, hits: [], ambient: [], bubbles: [], particles: [], floaters: [],
  muted: false, shake: 0, reelTickT: 0, strainT: 0,
  quest: null, questEarnedToday: 0, streak: 0, bestStreak: 0, perfectCasts: 0,
};

// The harbour's daily order: a named species, a count, and coins on delivery.
// It gives the day a target beyond the ledger total.
function rollQuest() {
  const pool = SPECIES.filter((s) => s.rarity === 1 || s.rarity === 2);
  const species = pool[rng.int(0, pool.length - 1)];
  const need = species.rarity === 2 ? 2 : 3;
  const reward = Math.round((species.price * need * 1.35 + 60) / 10) * 10;
  g.quest = { species, need, have: 0, reward, done: false };
}

function rollPrices() {
  for (const sp of SPECIES) g.prices[sp.id] = rng.range(0.78, 1.32);
}
function rollWeather() {
  g.weather = WEATHERS[rng.int(0, WEATHERS.length - 1)];
}
function syncCreel() {
  g.creelValue = g.creel.reduce((sum, e) => sum + e.value, 0);
}
function addLog(text) {
  g.log.push({ time: clockText(g.hour), text });
  if (g.log.length > 40) g.log.shift();
}
function banner(text, sub, color = '#ffd76a', dur = 2.2, size = 44) {
  g.banner = { text, sub, color, dur, size, until: now + dur };
}
function floater(x, y, text, color = '#ffd76a', size = 24) {
  g.floaters.push({ x, y, text, color, size, life: 1.6 });
}
function splash(x, y, count = 22, power = 1) {
  for (let i = 0; i < count; i++) {
    g.particles.push({
      x: x + rng.range(-8, 8), y,
      vx: rng.range(-70, 70) * power, vy: rng.range(-190, -60) * power,
      r: rng.range(1.6, 4.2), life: rng.range(0.45, 0.95), kind: 'drop',
    });
  }
  g.particles.push({ x, y: y + 4, vx: 0, vy: 0, r: 12, life: 0.7, kind: 'ring' });
}
function sparkle(x, y, count = 26) {
  for (let i = 0; i < count; i++) {
    const a = rng.range(0, Math.PI * 2), v = rng.range(30, 150);
    g.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, r: rng.range(1.6, 3.6), life: rng.range(0.5, 1.1), kind: 'spark' });
  }
}

function spotDef() { return SPOTS.find((s) => s.id === g.spot); }

function setHints() {
  const hints = {
    title: ['Welcome to Gullwater dock.', 'The ledger is open. The fish are not. Yet.'],
    idle: [`${spotDef().name} — hold to charge your cast.`, 'Release inside the green band for the best water. Keys 1/2/3 change spot.'],
    charging: ['Release to cast!', 'Green band = the sweet water for this spot.'],
    casting: ['Away she goes…', ''],
    waiting: g.biteWindow > 0
      ? ['BITE! Strike now!', 'Click or press Space before the window closes.']
      : ['Watch the bobber…', 'Little dips are nibbles. A plunge is the bite — strike then.'],
    reeling: g.fishOn && g.fishOn.struggling
      ? [`${g.fishOn.species.name} is thrashing — ease off!`, 'Holding through a thrash spikes tension toward the snap.']
      : [`${g.fishOn ? g.fishOn.species.name : 'Fish'} on! Hold to reel.`, 'Steady pressure wins. Slack too long and it shakes free.'],
    caught: ['Into the creel it goes.', 'Sell at the shop (B) or keep fishing until dusk.'],
    summary: ['The day is counted.', 'Press the button for tomorrow: new weather, new prices.'],
  };
  const [hint, sub] = hints[g.phase] || ['', ''];
  g.hint = hint; g.subHint = sub;
}

function advanceTime(minutes) {
  g.hour = Math.min(20.05, g.hour + minutes / 60);
}

function chooseFish() {
  const spot = g.spot;
  const hour = g.hour;
  const rareBoost = TACKLE.bait[g.gear.bait].rare * g.weather.rare * (0.75 + g.castQuality * 0.7);
  let total = 0;
  const weights = SPECIES.map((sp) => {
    let w = [100, 44, 16, 5.5][sp.rarity] * Math.pow(rareBoost, sp.rarity);
    w *= sp.spots.includes(spot) ? 3.1 : 0.22;
    w *= hour >= sp.hours[0] && hour <= sp.hours[1] ? 2.3 : 0.32;
    total += w;
    return w;
  });
  let roll = rng.next() * total;
  let species = SPECIES[0];
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) { species = SPECIES[i]; break; }
  }
  const sizeRoll = Math.pow(rng.next(), 1.55);
  const kg = clamp(
    lerp(species.kg[0], species.kg[1], sizeRoll) * (0.82 + g.castQuality * 0.42),
    species.kg[0] * 0.8, species.kg[1] * 1.12,
  );
  const value = Math.max(2, Math.round(kg * species.price * g.prices[species.id]));
  return { species, kg, value, struggling: false, telegraph: 0, cycleT: rng.range(0.9, 1.8), x: g.castX, y: VIEW.waterY + 90, leap: 0 };
}

function startCast() {
  const reach = g.power;
  g.castX = lerp(VIEW.castMinX, VIEW.castMaxX, reach);
  const spot = spotDef();
  const band = TACKLE.rod[g.gear.rod].band;
  const lo = spot.reach[0] - band / 2, hi = spot.reach[1] + band / 2;
  g.castQuality = reach >= lo && reach <= hi
    ? 0.85 + 0.15 * (1 - Math.abs(reach - (lo + hi) / 2) / Math.max(0.01, (hi - lo) / 2))
    : clamp(0.55 - Math.min(Math.abs(reach - lo), Math.abs(reach - hi)) * 1.6, 0.12, 0.55);
  g.castFrom = { ...g.rodTip };
  g.castT = 0;
  g.phase = 'casting';
  audio.cast();
  advanceTime(4);
}

function landCast() {
  g.phase = 'waiting';
  g.bobber = { x: g.castX, y: VIEW.waterY };
  splash(g.castX, VIEW.waterY + 4, 18, 0.8);
  audio.splash(false);
  const biteRate = TACKLE.bait[g.gear.bait].bite * g.weather.bite * (0.55 + g.castQuality);
  g.biteAt = rng.range(2.6, 6.4) / biteRate;
  g.waitT = 0;
  g.biteWindow = 0;
  g.nibbleT = rng.range(0.7, 1.4);
  if (g.castQuality > 0.92) {
    g.perfectCasts += 1;
    floater(g.castX, VIEW.waterY - 46, `Perfect cast! ×${g.perfectCasts}`, '#8fe3a8', 22);
    sparkle(g.castX, VIEW.waterY - 16, 14);
  }
}

function hookFish() {
  g.fishOn = chooseFish();
  g.phase = 'reeling';
  g.tension = 26;
  g.snapLimit = TACKLE.line[g.gear.line].snap;
  g.reelProgress = 0.1;
  g.slackT = 0;
  g.biteWindow = 0;
  splash(g.castX, VIEW.waterY + 4, 30, 1.15);
  audio.hook();
  audio.splash(true);
  banner('HOOKED!', `Something ${g.fishOn.species.rarity >= 2 ? 'rare' : 'lively'} is on the line…`, '#8fe3a8', 1.5, 42);
  g.shake = Math.max(g.shake, 3);
}

function landFish() {
  const fish = g.fishOn;
  const isNew = !g.dex.has(fish.species.id);
  g.dex.add(fish.species.id);
  // A hot streak fattens the price: +10% per catch past the second, capped.
  g.streak += 1;
  g.bestStreak = Math.max(g.bestStreak, g.streak);
  const trophy = fish.kg >= fish.species.kg[0] + (fish.species.kg[1] - fish.species.kg[0]) * 0.82;
  const trophyBonus = trophy ? Math.round(fish.value * 0.25) : 0;
  fish.value += trophyBonus;
  const streakBonus = g.streak >= 3 ? Math.round(fish.value * Math.min(0.5, 0.1 * (g.streak - 2))) : 0;
  fish.value += streakBonus;
  g.creel.push({ species: fish.species, kg: fish.kg, value: fish.value });
  g.catchToday += 1;
  if (!g.bestToday || fish.value > g.bestToday.value) g.bestToday = { species: fish.species, kg: fish.kg, value: fish.value };
  // Harbour order progress; delivery pays out on the spot.
  let questNote = '';
  if (g.quest && !g.quest.done && fish.species.id === g.quest.species.id) {
    g.quest.have += 1;
    if (g.quest.have >= g.quest.need) {
      g.quest.done = true;
      g.coins += g.quest.reward;
      g.questEarnedToday += g.quest.reward;
      questNote = `Order filled! +${g.quest.reward}c`;
      addLog(`Harbour order filled: +${g.quest.reward}c`);
    } else {
      questNote = `Order: ${g.quest.have}/${g.quest.need} ${g.quest.species.name}`;
    }
  }
  syncCreel();
  g.lastCatch = { species: fish.species, kg: fish.kg, value: fish.value, isNew, trophy, trophyBonus, streakBonus, questNote };
  g.fishOn = null;
  g.phase = 'caught';
  g.tab = 'log';
  advanceTime(9);
  addLog(`${fish.species.name} ${fish.kg.toFixed(1)}kg · ${fish.value}c`);
  sparkle(470, 300, 34);
  splash(360, VIEW.waterY + 4, 26, 1.1);
  audio.caught(fish.species.rarity);
  audio.splash(true);
  floater(470, 196, `+1 catch · ${fish.value}c`, '#ffd76a', 27);
  if (streakBonus > 0) floater(470, 232, `Streak ×${g.streak} · +${streakBonus}c bonus`, '#ff9d5c', 22);
  if (questNote) floater(470, 264, questNote, '#8fe3a8', 22);
}

function loseFish(reason) {
  const name = g.fishOn ? g.fishOn.species.name : 'The fish';
  if (g.streak >= 3) floater(470, 210, `Streak ×${g.streak} broken`, '#ff9d8a', 22);
  g.streak = 0;
  g.fishOn = null;
  g.phase = 'idle';
  g.tension = 0;
  advanceTime(5);
  if (reason === 'snap') {
    audio.snap();
    banner('LINE SNAPPED!', `${name} took the lure and the story.`, '#ff9d8a', 2.2, 42);
    addLog(`Snapped off by a ${name}`);
  } else {
    audio.escape();
    banner('IT SHOOK FREE…', 'Too much slack. Keep gentle pressure on.', '#c4dcea', 2.2, 40);
    addLog(`A ${name} shook free`);
  }
  splash(g.castX, VIEW.waterY + 4, 20, 0.9);
}

function sellCreel() {
  if (g.creel.length === 0) { audio.deny(); return; }
  const total = g.creelValue;
  const count = g.creel.length;
  g.coins += total;
  g.soldToday += total;
  g.creel = [];
  syncCreel();
  audio.coin();
  addLog(`Sold ${count} fish for ${total}c`);
  floater(470, 240, `+${total}c`, '#ffe9a3', 32);
  banner('CREEL SOLD', `${count} fish · +${total} coins. The ledger smiles.`, '#8fe3a8', 1.9, 38);
}

function buyTackle(kind) {
  const tiers = TACKLE[kind];
  const next = tiers[g.gear[kind] + 1];
  if (!next) return;
  if (g.coins < next.cost) {
    audio.deny();
    banner('NOT ENOUGH COINS', `${next.name} costs ${next.cost}c — sell some fish first.`, '#ff9d8a', 1.8, 34);
    return;
  }
  g.coins -= next.cost;
  g.gear[kind] += 1;
  audio.buy();
  addLog(`Bought ${next.name} (${next.cost}c)`);
  banner(next.name.toUpperCase() + '!', 'Fitted and ready. The cove approves.', '#ffd76a', 1.9, 38);
}

function endDay() {
  g.phase = 'summary';
  g.tab = 'log';
  audio.bell();
  addLog(`Day ${g.day} worth ${g.soldToday + g.creelValue + g.questEarnedToday}c`);
}

function nextDay() {
  g.day += 1;
  g.hour = 6.3;
  g.soldToday = 0;
  g.catchToday = 0;
  g.bestToday = null;
  g.streak = 0;
  g.bestStreak = 0;
  g.perfectCasts = 0;
  g.questEarnedToday = 0;
  g.phase = 'idle';
  rollWeather();
  rollPrices();
  rollQuest();
  addLog(`Day ${g.day}: ${g.weather.name}`);
  addLog(`Order: ${g.quest.need}× ${g.quest.species.name} for ${g.quest.reward}c`);
  banner(`DAY ${g.day}`, `${g.weather.name} — order: ${g.quest.need}× ${g.quest.species.name} (${g.quest.reward}c)`, '#ffd76a', 2.6, 46);
}

function press() {
  audio.unlock();
  if (g.phase === 'title') {
    g.phase = 'idle';
    banner('DAY 1', `${g.weather.name} — order: ${g.quest.need}× ${g.quest.species.name} (${g.quest.reward}c)`, '#ffd76a', 2.6, 46);
  } else if (g.phase === 'idle') {
    g.phase = 'charging';
    g.power = 0;
    g.powerDir = 1;
  } else if (g.phase === 'waiting') {
    if (g.biteWindow > 0) hookFish();
    else {
      g.phase = 'idle';
      advanceTime(3);
      banner('TOO SOON!', 'That was a nibble. Wait for the plunge.', '#c4dcea', 1.6, 36);
      splash(g.bobber.x, VIEW.waterY + 4, 12, 0.7);
    }
  } else if (g.phase === 'reeling') {
    g.holding = true;
  } else if (g.phase === 'caught') {
    if (g.hour >= 20) endDay();
    else g.phase = 'idle';
  } else if (g.phase === 'summary') {
    nextDay();
  }
  setHints();
}

function release() {
  if (g.phase === 'charging') startCast();
  g.holding = false;
  setHints();
}

function handleHit(hit) {
  audio.unlock();
  if (hit.action === 'tab') { g.tab = hit.data; }
  else if (hit.action === 'spot') {
    g.spot = hit.data;
    if (g.phase === 'idle') floater(462, 150, spotDef().name, '#fdf3dc', 24);
  } else if (hit.action === 'sell') sellCreel();
  else if (hit.action === 'buy') buyTackle(hit.data);
  else if (hit.action === 'mute') { g.muted = audio.toggleMute(); }
  setHints();
}

let pointerDown = false;
function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * VIEW.W,
    y: (event.clientY - rect.top) / rect.height * VIEW.H,
  };
}
canvas.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  const pos = canvasPos(event);
  const hit = [...g.hits].reverse().find((h) => pos.x >= h.x && pos.x <= h.x + h.w && pos.y >= h.y && pos.y <= h.y + h.h);
  if (hit && hit.action !== 'action') { handleHit(hit); return; }
  pointerDown = true;
  press();
});
window.addEventListener('pointerup', () => {
  if (pointerDown) { pointerDown = false; release(); }
});
let spaceDown = false;
window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === ' ' || key === 'enter') { event.preventDefault(); spaceDown = true; press(); }
  else if (key === '1') g.spot = 'shallows';
  else if (key === '2') g.spot = 'reeds';
  else if (key === '3') g.spot = 'channel';
  else if (key === 'l') g.tab = 'log';
  else if (key === 'b') g.tab = 'shop';
  else if (key === 's') g.tab = 'spots';
  else if (key === 'm') g.muted = audio.toggleMute();
  setHints();
});
window.addEventListener('keyup', (event) => {
  if ((event.key === ' ' || event.key === 'Enter') && spaceDown) { spaceDown = false; release(); }
});

// Ambient life: cruising fish and rising bubbles, purely decorative.
function seedAmbient() {
  const locals = SPECIES.filter((s) => s.rarity <= 1);
  for (let i = 0; i < 7; i++) {
    g.ambient.push({
      x: rng.range(360, 900), y: rng.range(428, 592),
      dir: rng.chance(0.5) ? 1 : -1, len: rng.range(40, 78),
      speed: rng.range(14, 34), phase: rng.range(0, 6.28),
      species: locals[rng.int(0, locals.length - 1)],
    });
  }
  for (let i = 0; i < 22; i++) {
    g.bubbles.push({ x: rng.range(340, 910), y: rng.range(390, 630), r: rng.range(1.6, 4.4), speed: rng.range(14, 36) });
  }
}

let now = 0;
function step(dt) {
  now += dt;
  // Ambient motion always runs, even behind overlays.
  for (const f of g.ambient) {
    f.x += f.dir * f.speed * dt;
    if (f.x > 950) { f.x = 950; f.dir = -1; }
    if (f.x < 330) { f.x = 330; f.dir = 1; }
  }
  for (const b of g.bubbles) {
    b.y -= b.speed * dt;
    b.x += Math.sin(now * 2 + b.r * 4) * 8 * dt;
    if (b.y < VIEW.waterY + 12) { b.y = 632; b.x = rng.range(340, 910); }
  }
  g.particles = g.particles.filter((p) => {
    p.life -= dt;
    if (p.kind === 'ring') { p.r += 90 * dt; return p.life > 0; }
    p.vy += (p.kind === 'drop' ? 620 : 190) * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    return p.life > 0 && p.y < VIEW.stripY + 30;
  });
  g.floaters = g.floaters.filter((f) => { f.life -= dt; f.y -= 34 * dt; return f.life > 0; });
  g.shake = Math.max(0, g.shake - dt * 14);
  if (shotMode) return; // screenshot scenes hold their pose

  if (['idle', 'waiting', 'reeling'].includes(g.phase)) advanceTime(dt * 2.6);
  if (g.hour >= 20 && g.phase === 'idle') endDay();

  if (g.phase === 'charging') {
    g.power += g.powerDir * dt / 1.05;
    if (g.power >= 1) { g.power = 1; g.powerDir = -1; }
    if (g.power <= 0 && g.powerDir < 0) { g.power = 0; g.powerDir = 1; }
    g.aimAngle = lerp(g.aimAngle, 0.62 + g.power * 0.3, dt * 8);
    g.lean = lerp(g.lean, -0.35, dt * 6);
  } else if (g.phase === 'casting') {
    g.castT += dt / 0.78;
    const u = clamp(g.castT, 0, 1);
    g.bobber.x = lerp(g.castFrom.x, g.castX, u);
    g.bobber.y = lerp(g.castFrom.y, VIEW.waterY, u) - Math.sin(u * Math.PI) * 150;
    g.aimAngle = lerp(g.aimAngle, 0.55, dt * 7);
    g.lean = lerp(g.lean, 0.45, dt * 7);
    if (g.castT >= 1) landCast();
  } else if (g.phase === 'waiting') {
    g.aimAngle = lerp(g.aimAngle, 0.66, dt * 4);
    g.lean = lerp(g.lean, 0.05, dt * 4);
    g.dip = Math.max(0, g.dip - dt * 3.2);
    if (g.biteWindow > 0) {
      g.biteWindow -= dt;
      g.dip = 1;
      if (g.biteWindow <= 0) {
        g.phase = 'idle';
        advanceTime(4);
        banner('IT GOT AWAY…', 'Strike the moment the bobber plunges.', '#c4dcea', 1.8, 38);
        audio.escape();
      }
    } else {
      g.waitT += dt;
      g.nibbleT -= dt;
      if (g.nibbleT <= 0 && g.waitT < g.biteAt - 0.4) {
        g.dip = rng.range(0.35, 0.7);
        g.nibbleT = rng.range(0.8, 1.7);
        audio.nibble();
      }
      if (g.waitT >= g.biteAt) {
        const fishPreview = chooseFish();
        g.biteWindowMax = clamp(1.05 - fishPreview.species.rarity * 0.13, 0.62, 1.05);
        g.biteWindow = g.biteWindowMax;
        g.dip = 1;
        splash(g.bobber.x, VIEW.waterY + 4, 14, 0.8);
        audio.bite();
        banner('BITE!', 'Strike now!', '#ffd76a', 0.95, 52);
      }
    }
  } else if (g.phase === 'reeling' && g.fishOn) {
    const fish = g.fishOn;
    const fight = fish.species.fight;
    fish.cycleT -= dt;
    if (fish.cycleT <= 0) {
      fish.struggling = !fish.struggling;
      fish.cycleT = fish.struggling ? rng.range(0.65, 1.25) * (0.7 + fight) : rng.range(1.1, 2.3);
      if (fish.struggling && g.reelProgress > 0.5 && rng.chance(0.55)) {
        fish.leap = 1;
        splash(fish.x, VIEW.waterY + 4, 24, 1.1);
        audio.splash(true);
      }
      setHints();
    }
    const calm = TACKLE.rod[g.gear.rod].calm;
    if (g.holding) {
      g.reelProgress += dt * (0.17 - fight * 0.055) * (fish.struggling ? 0.45 : 1);
      g.tension += dt * (fish.struggling ? 58 : 17) * calm * (0.65 + fight * 0.8);
      g.slackT = 0;
      g.reelTickT -= dt;
      if (g.reelTickT <= 0) { audio.reelTick(); g.reelTickT = 0.09; }
      if (g.tension > g.snapLimit * 0.8) {
        g.strainT -= dt;
        if (g.strainT <= 0) { audio.strain(); g.strainT = 0.34; }
      }
    } else {
      g.tension -= dt * 42;
      g.reelProgress -= dt * (fish.struggling ? 0.045 : 0.012);
      if (g.tension < 5) {
        g.slackT += dt;
        if (g.slackT > 2.6) { loseFish('slack'); setHints(); return; }
      } else g.slackT = 0;
    }
    g.tension = clamp(g.tension, 0, g.snapLimit + 30);
    g.reelProgress = clamp(g.reelProgress, 0.02, 1);
    const depthY = VIEW.waterY + 60 + spotDef().depth * 190;
    fish.x = lerp(g.castX, 352, g.reelProgress) + Math.sin(now * (fish.struggling ? 9 : 3)) * (fish.struggling ? 13 : 5);
    fish.leap = Math.max(0, fish.leap - dt * 1.5);
    const leapY = Math.sin(clamp(fish.leap, 0, 1) * Math.PI) * 96;
    fish.y = depthY - g.reelProgress * 66 - leapY + Math.sin(now * 2.4) * 6;
    if (fish.leap > 0.25 && rng.chance(dt * 22)) splash(fish.x, VIEW.waterY + 4, 3, 0.7);
    g.aimAngle = lerp(g.aimAngle, 0.6, dt * 4);
    g.lean = lerp(g.lean, g.holding ? -0.55 : 0.15, dt * 5);
    g.shake = fish.struggling ? Math.max(g.shake, 1.6) : g.shake;
    if (g.tension >= g.snapLimit) { loseFish('snap'); setHints(); return; }
    if (g.reelProgress >= 1) { landFish(); setHints(); return; }
  } else {
    g.aimAngle = lerp(g.aimAngle, 0.78, dt * 4);
    g.lean = lerp(g.lean, 0, dt * 4);
    g.dip = Math.max(0, g.dip - dt * 3);
  }
  g.rodBend = g.phase === 'reeling'
    ? clamp(g.tension / g.snapLimit, 0, 1.15)
    : g.phase === 'charging' ? 0.25 + g.power * 0.3 : 0.08;
  setHints();
}

function fishLen(fish) {
  return clamp(64 + fish.kg * 26, 78, 196);
}

function render() {
  g.hits = [];
  ctx.save();
  if (g.shake > 0.2) ctx.translate(rng.range(-g.shake, g.shake), rng.range(-g.shake, g.shake) * 0.6);
  paintCove(ctx, g, now);
  // Whatever is on the end of the line
  if (g.phase === 'casting') {
    g.lineEnd = { x: g.bobber.x, y: g.bobber.y };
    paintRodAndLine(ctx, g, now);
    paintBobber(ctx, g.bobber.x, g.bobber.y, 0, now);
  } else if (g.phase === 'waiting') {
    g.lineEnd = { x: g.bobber.x, y: g.bobber.y - 6 };
    // A curious shadow circles under the bobber
    const shadowSp = SPECIES[1];
    drawFish(ctx, g.bobber.x + Math.sin(now * 0.9) * 52, VIEW.waterY + 74, 84,
      Math.cos(now * 0.9) > 0 ? 1 : -1, shadowSp, now, { alpha: 0.5, wagSpeed: 4 });
    paintRodAndLine(ctx, g, now);
    paintBobber(ctx, g.bobber.x, g.bobber.y, g.dip, now);
    if (g.biteWindow > 0) {
      ctx.font = '800 44px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(8,34,52,0.9)'; ctx.lineJoin = 'round';
      ctx.strokeText('!', g.bobber.x, g.bobber.y - 58);
      ctx.fillStyle = '#ffd76a';
      ctx.fillText('!', g.bobber.x, g.bobber.y - 58);
    }
  } else if (g.phase === 'reeling' && g.fishOn) {
    const fish = g.fishOn;
    const len = fishLen(fish);
    const angle = fish.leap > 0 ? -0.55 + (1 - fish.leap) * 0.9 : Math.sin(now * 3) * 0.12;
    g.lineEnd = { x: fish.x - len * 0.46, y: fish.y - 4 };
    paintRodAndLine(ctx, g, now);
    const halo = ctx.createRadialGradient(fish.x, fish.y, 8, fish.x, fish.y, len * 0.78);
    halo.addColorStop(0, 'rgba(255,240,200,0.34)');
    halo.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.ellipse(fish.x, fish.y, len * 0.78, len * 0.44, 0, 0, Math.PI * 2); ctx.fill();
    drawFish(ctx, fish.x, fish.y, len, -1, fish.species, now,
      { angle, wagSpeed: fish.struggling ? 13 : 7 });
    if (fish.struggling) {
      ctx.font = '800 30px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(8,34,52,0.9)'; ctx.lineJoin = 'round';
      const label = 'THRASH!';
      ctx.strokeText(label, fish.x, fish.y - len * 0.42 - 16);
      ctx.fillStyle = '#ff9d8a';
      ctx.fillText(label, fish.x, fish.y - len * 0.42 - 16);
    }
  } else {
    // Idle lure dangling from the rod tip
    const sway = Math.sin(now * 2.1) * 7;
    g.lineEnd = { x: g.rodTip.x + 4 + sway, y: g.rodTip.y + 52 };
    paintRodAndLine(ctx, g, now);
    g.lineEnd = { x: g.rodTip.x + 4 + sway, y: g.rodTip.y + 52 };
    ctx.fillStyle = '#e0442e';
    ctx.beginPath(); ctx.ellipse(g.lineEnd.x, g.lineEnd.y + 8, 5, 10, sway * 0.02, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath(); ctx.arc(g.lineEnd.x, g.lineEnd.y + 2, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  // Particles and floaters
  for (const p of g.particles) {
    if (p.kind === 'ring') {
      ctx.strokeStyle = `rgba(255,255,255,${clamp(p.life, 0, 0.7)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * 0.3, 0, 0, Math.PI * 2); ctx.stroke();
    } else {
      ctx.fillStyle = p.kind === 'spark' ? 'rgba(255,215,106,0.95)' : 'rgba(235,250,255,0.92)';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
  }
  for (const f of g.floaters) {
    ctx.save();
    ctx.globalAlpha = clamp(f.life / 0.8, 0, 1);
    ctx.font = `800 ${f.size}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(8,34,52,0.85)'; ctx.lineJoin = 'round';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
  // Danger vignette: the frame itself strains as the line nears its limit
  if (g.phase === 'reeling' && g.tension > g.snapLimit * 0.65) {
    const danger = clamp((g.tension / g.snapLimit - 0.65) / 0.35, 0, 1);
    const pulse = 0.65 + Math.sin(now * 11) * 0.35;
    const edge = ctx.createRadialGradient(462, 360, 270, 462, 360, 720);
    edge.addColorStop(0, 'rgba(255,60,40,0)');
    edge.addColorStop(1, `rgba(255,60,40,${0.55 * danger * pulse})`);
    ctx.fillStyle = edge;
    ctx.fillRect(0, VIEW.topBar, VIEW.panelX, VIEW.stripY - VIEW.topBar);
  }
  paintBanner(ctx, g, now);
  ctx.restore();
  paintTopBar(ctx, g, now);
  paintPanel(ctx, g, now);
  paintStrip(ctx, g, now);
  if (g.phase === 'title') paintTitle(ctx, g, now);
  else if (g.phase === 'caught') paintCaught(ctx, g, now);
  else if (g.phase === 'summary') paintSummary(ctx, g, now);
}

// Deterministic scenes for the entry screenshots: real game states, posed
// through the same state the player reaches, then held still.
function stageShot(name) {
  const entry = (id, kg) => {
    const species = speciesById(id);
    return { species, kg, value: Math.max(2, Math.round(kg * species.price * g.prices[id])) };
  };
  g.day = 2;
  g.gear = { rod: 1, line: 1, bait: 1 };
  g.quest = { species: speciesById('koi'), need: 2, have: 1, reward: 320, done: false };
  g.streak = 4; g.bestStreak = 4; g.perfectCasts = 3;
  g.dex = new Set(['minnow', 'perch', 'dace', 'bream', 'pikelet', 'trout', 'koi']);
  if (name === 'cover') {
    g.hour = 18.05; g.weather = WEATHERS[0]; g.spot = 'channel'; g.tab = 'log';
    g.coins = 214; g.soldToday = 86; g.catchToday = 7;
    g.creel = [entry('perch', 1.1), entry('trout', 1.8), entry('bream', 2.2), entry('koi', 2.4)];
    g.log = [
      { time: '15:40', text: 'Ember Trout 1.8kg · 94c' },
      { time: '16:25', text: 'Sold 3 fish for 86c' },
      { time: '17:10', text: 'Paper Koi 2.4kg · 289c' },
    ];
    const king = speciesById('king');
    g.fishOn = { species: king, kg: 5.4, value: 1134, struggling: false, telegraph: 0, cycleT: 9, x: 636, y: 308, leap: 0.72 };
    g.phase = 'reeling'; g.castX = 800; g.tension = 56; g.snapLimit = 125; g.reelProgress = 0.62;
    g.lean = -0.55; g.aimAngle = 0.6; g.rodBend = 0.5;
    splash(636, VIEW.waterY + 4, 46, 1.45);
    splash(596, VIEW.waterY + 4, 20, 1.0);
    sparkle(636, 300, 30);
    banner('GILT KINGFISH ON THE LINE!', '5.4 kg of legend — hold steady, ease off the thrash', '#ffd76a', 99, 40);
  } else if (name === 'reel') {
    g.hour = 10.4; g.weather = WEATHERS[1]; g.spot = 'reeds'; g.tab = 'spots';
    g.coins = 132; g.soldToday = 44; g.catchToday = 4;
    g.creel = [entry('perch', 0.9), entry('pikelet', 2.1), entry('dace', 0.7)];
    g.log = [{ time: '09:15', text: 'Reed Pikelet 2.1kg · 103c' }];
    const trout = speciesById('trout');
    g.fishOn = { species: trout, kg: 2.2, value: 114, struggling: true, telegraph: 0, cycleT: 9, x: 612, y: 472, leap: 0 };
    g.phase = 'reeling'; g.castX = 730; g.tension = 109; g.snapLimit = 125; g.reelProgress = 0.38;
    g.streak = 3;
    g.lean = -0.4; g.aimAngle = 0.6; g.rodBend = 0.82;
    splash(612, VIEW.waterY + 4, 18, 0.9);
    banner("IT'S THRASHING — EASE OFF!", 'Holding through the thrash snaps the line', '#ff9d8a', 99, 40);
  } else if (name === 'log') {
    g.hour = 18.2; g.weather = WEATHERS[0]; g.spot = 'reeds'; g.tab = 'log';
    g.coins = 268; g.soldToday = 132; g.catchToday = 9;
    g.creel = [entry('dace', 0.8), entry('bream', 2.0), entry('pikelet', 2.6), entry('trout', 1.6), entry('koi', 2.9), entry('perch', 1.2)];
    g.log = [
      { time: '16:05', text: 'Reed Pikelet 2.6kg · 128c' },
      { time: '16:50', text: 'Sold 4 fish for 132c' },
      { time: '17:35', text: 'Paper Koi 2.9kg · 350c' },
      { time: '18:02', text: 'Lantern Perch 1.2kg · 31c' },
    ];
    g.phase = 'waiting'; g.castX = 648; g.bobber = { x: 648, y: VIEW.waterY }; g.dip = 0.25;
    g.aimAngle = 0.66;
    banner('NINE FISH COUNTED', 'The ledger knows what today is worth', '#ffd76a', 99, 38);
  } else if (name === 'shop') {
    g.hour = 12.3; g.weather = WEATHERS[2]; g.spot = 'channel'; g.tab = 'shop';
    g.gear = { rod: 1, line: 0, bait: 1 };
    g.coins = 385; g.soldToday = 96; g.catchToday = 6;
    g.creel = [entry('trout', 2.0), entry('catfish', 4.4), entry('dace', 0.9), entry('bream', 1.7)];
    g.log = [{ time: '11:20', text: 'Bell Catfish 4.4kg · 255c' }];
    g.phase = 'waiting'; g.castX = 760; g.bobber = { x: 760, y: VIEW.waterY }; g.dip = 0.1;
    g.aimAngle = 0.66;
    banner('HARBOUR SHOP', 'Sell the creel, buy the tackle, chase the legend', '#ffd76a', 99, 38);
  } else if (name === 'caught') {
    g.hour = 17.18; g.weather = WEATHERS[0]; g.spot = 'reeds'; g.tab = 'log';
    g.coins = 184; g.soldToday = 132; g.catchToday = 8; g.streak = 5; g.bestStreak = 5;
    g.quest = { species: speciesById('koi'), need: 2, have: 1, reward: 320, done: false };
    const prizeKoi = entry('koi', 3.4);
    prizeKoi.value = 615; // 410 base + 103 trophy + 102 streak, as landFish prices it
    g.creel = [entry('perch', 1.1), entry('trout', 1.8), entry('bream', 2.2), prizeKoi];
    g.log = [
      { time: '16:25', text: 'Sold 3 fish for 132c' },
      { time: '16:58', text: 'Ember Trout 1.8kg · 94c' },
      { time: '17:10', text: 'Paper Koi 3.4kg · 615c' },
    ];
    g.dex.delete('koi');
    g.lastCatch = { ...prizeKoi, isNew: true, trophy: true, trophyBonus: 103, streakBonus: 102, questNote: 'Order: 1/2 Paper Koi' };
    g.phase = 'caught';
    sparkle(462, 300, 30);
  }
  syncCreel();
  setHints();
}

rollWeather();
rollPrices();
rollQuest();
seedAmbient();
addLog(`Day 1: ${g.weather.name}`);
if (shotMode) stageShot(shotMode);
setHints();

let last = performance.now();
function frame(tms) {
  const dt = clamp((tms - last) / 1000, 0, 0.05);
  last = tms;
  step(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Handle for headless play-tests: drive the same press/release/step the
// player uses, without reaching into module scope.
window.__tide = { state: g, press, release, step, sellCreel, buyTackle, hookFish, landCast };
