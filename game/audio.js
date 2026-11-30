// audio.js — every sound is synthesized with WebAudio: no audio files,
// no network, nothing to load. A tiny helper builds short blips and
// filtered noise; the game calls the named sounds at the moment things
// happen so the feedback lands exactly on the action.

export function makeAudio() {
  let ctx = null;
  let master = null;
  const ensure = () => {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  };
  const tone = (freq, dur, type, vol, slideTo) => {
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(vol || 0.5, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  };
  const noise = (dur, filterFreq, vol) => {
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq || 1200;
    const g = c.createGain();
    g.gain.value = vol || 0.4;
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t0);
  };

  return {
    unlock() { ensure(); },
    chop() { noise(0.09, 900, 0.5); tone(140, 0.08, 'triangle', 0.4, 70); },
    pickup() { tone(660, 0.09, 'sine', 0.5, 990); },
    craft() { tone(392, 0.12, 'triangle', 0.5); setTimeout(() => tone(523, 0.14, 'triangle', 0.5), 90); },
    fire() { noise(0.5, 500, 0.25); tone(90, 0.4, 'sine', 0.25, 60); },
    hit() { noise(0.12, 1800, 0.55); tone(220, 0.1, 'square', 0.3, 110); },
    kill() { tone(330, 0.25, 'sawtooth', 0.35, 55); noise(0.2, 700, 0.4); },
    hurt() { tone(180, 0.22, 'sawtooth', 0.5, 70); },
    eat() { tone(520, 0.08, 'sine', 0.45, 700); setTimeout(() => tone(620, 0.08, 'sine', 0.4, 760), 80); },
    trap() { tone(1200, 0.06, 'square', 0.4, 300); noise(0.1, 2400, 0.5); },
    wisp() { tone(98, 0.7, 'sine', 0.16, 130); tone(147, 0.7, 'sine', 0.1, 110); },
    dawn() { tone(523, 0.3, 'sine', 0.3); setTimeout(() => tone(659, 0.3, 'sine', 0.3), 160); setTimeout(() => tone(784, 0.4, 'sine', 0.3), 320); },
    rain() { noise(0.4, 900, 0.08); },
  };
}
