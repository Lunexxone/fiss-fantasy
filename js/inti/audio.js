'use strict';

// === 2. Audio Synthesizer (Web Audio API) ===
const SFX = (() => {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type = 'square', gain = 0.08, slideTo = null) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.01);
  }

  function noise(dur, filterFreq = 800, gain = 0.08, filterType = 'bandpass') {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const bufSize = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, bufSize, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const flt = c.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.value = filterFreq;
    const g = c.createGain();
    const t = c.currentTime;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(c.destination);
    src.start(t);
  }

  return {
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    unlock() { ensure(); },
    swing(combo = 0) {
      noise(0.11, 950 + combo * 240, 0.09, 'bandpass');
      tone(280 + combo * 65, 0.09, 'triangle', 0.06, 110);
    },
    hit(heavy = false) {
      tone(heavy ? 180 : 140, 0.12, 'square', heavy ? 0.12 : 0.08, 48);
      noise(0.08, heavy ? 1200 : 600, 0.09, 'lowpass');
      if (heavy) tone(520, 0.14, 'triangle', 0.07, 260);
    },
    hurt() {
      tone(170, 0.18, 'sawtooth', 0.11, 62);
      noise(0.1, 450, 0.07, 'lowpass');
    },
    dodge() {
      noise(0.14, 520, 0.07, 'lowpass');
      tone(200, 0.08, 'sine', 0.04, 340);
    },
    type(speaker) {
      const pitchMap = {
        'RAKA': 420,
        'TETUA BIMA': 220,
        'KIRA': 560,
          'RAKA TUA': 260,
        'GOLEM ANOMALI': 115
      };
      const base = pitchMap[speaker] || 360;
      tone(base + (Math.random() - 0.5) * 45, 0.035, 'square', 0.025);
    },
    shatter() {
      noise(0.24, 900, 0.12, 'lowpass');
      tone(210, 0.18, 'sawtooth', 0.09, 50);
      setTimeout(() => tone(150, 0.16, 'square', 0.07, 40), 45);
    },
    telegraph() {
      tone(260, 0.18, 'triangle', 0.055, 520);
    },
    pickup() {
      tone(520, 0.07, 'square', 0.05, 780);
      setTimeout(() => tone(780, 0.09, 'square', 0.05, 1040), 55);
    },
    desisBara() {
      noise(1.6, 3200, 0.035, 'highpass');
      [180, 520, 900, 1250].forEach(ms => setTimeout(() => noise(0.04, 1800, 0.06), ms));
    },
    chimeCheckpoint() {
      [523, 784, 1047].forEach((n, i) => setTimeout(() => tone(n, 0.32, 'square', 0.04), i * 110));
    },
    bell() {
      [196, 392, 588].forEach((f, i) => setTimeout(() => tone(f, 1.1, 'sine', 0.09), i * 160));
    },
    chime() {
      const notes = [440, 554, 659, 880];
      notes.forEach((n, i) => setTimeout(() => tone(n, 0.18, 'triangle', 0.065), i * 70));
    },
    slam() {
      tone(95, 0.34, 'sawtooth', 0.15, 28);
      noise(0.32, 280, 0.14, 'lowpass');
    }
  };
})();
