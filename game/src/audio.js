// Tiny WebAudio synth for Tideledger Cove: every sound is made on the spot,
// no audio files. Sounds only start after the player's first press, and the
// speaker button (or M) mutes everything.
export function makeAudio() {
  let ctx = null;
  let muted = false;
  const ensure = () => {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  };
  const tone = (freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) => {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const amp = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    amp.gain.setValueAtTime(0, t0);
    amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  };
  const noise = (dur, gain = 0.1, freq = 900, delay = 0) => {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const amp = ac.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(amp).connect(ac.destination);
    src.start(t0);
  };
  return {
    unlock: () => { if (!muted) ensure(); },
    toggleMute: () => { muted = !muted; return muted; },
    isMuted: () => muted,
    cast: () => noise(0.28, 0.07, 1400),
    splash: (big = false) => { noise(big ? 0.5 : 0.3, big ? 0.16 : 0.1, 700); tone(320, 0.18, 'sine', 0.05, 140); },
    nibble: () => tone(880, 0.07, 'triangle', 0.06),
    bite: () => { tone(1175, 0.12, 'triangle', 0.14); tone(1568, 0.16, 'triangle', 0.12, null, 0.09); },
    hook: () => { noise(0.15, 0.12, 1800); tone(520, 0.14, 'triangle', 0.1, 760); },
    reelTick: () => noise(0.03, 0.035, 2600),
    strain: () => tone(140, 0.2, 'sawtooth', 0.045, 110),
    snap: () => { noise(0.12, 0.16, 3000); tone(900, 0.25, 'square', 0.06, 220); },
    escape: () => tone(660, 0.3, 'sine', 0.09, 330),
    caught: (rare = 0) => {
      const base = [523, 659, 784, 1047];
      base.forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, null, i * 0.09));
      if (rare >= 2) [1319, 1568].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, null, 0.38 + i * 0.11));
    },
    coin: () => { tone(1568, 0.09, 'square', 0.05); tone(2093, 0.16, 'square', 0.05, null, 0.07); },
    buy: () => { tone(784, 0.12, 'triangle', 0.1); tone(1047, 0.18, 'triangle', 0.1, null, 0.09); },
    deny: () => tone(196, 0.18, 'square', 0.06, 147),
    bell: () => { tone(1047, 0.7, 'sine', 0.1); tone(784, 0.9, 'sine', 0.08, null, 0.25); },
  };
}
