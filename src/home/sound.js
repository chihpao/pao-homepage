/* eslint-env browser */
// Procedural Web Audio feline & sunlit studio foley.
// Muted by default; AudioContext is strictly created on user gesture.

export function createSoundEngine() {
  let ctx = null;
  let enabled = false;
  let noiseBuffer = null;
  const lastPlayed = Object.create(null);

  function ready(name, cooldownMs = 280) {
    if (!enabled || !ctx || ctx.state !== "running") return false;
    const now = performance.now();
    if (now - (lastPlayed[name] || 0) < cooldownMs) return false;
    lastPlayed[name] = now;
    return true;
  }

  function ensureNoise() {
    if (noiseBuffer || !ctx) return noiseBuffer;
    const len = ctx.sampleRate * 1.6;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    noiseBuffer = buf;
    return buf;
  }

  async function toggle() {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    if (!ctx) ctx = new AudioCtor();
    enabled = !enabled;
    if (enabled) {
      await ctx.resume();
      lastPlayed.purr = 0;
      purr(0.75);
    } else if (ctx.state === "running") {
      await ctx.suspend();
    }
    return enabled;
  }

  // Warm dual-phase organic cat purr: low-frequency modulated rumble + breathy filtered noise
  function purr(intensity = 1) {
    if (!ready("purr", 1100)) return;
    const t = ctx.currentTime;
    const dur = 1.9;
    const scale = Math.max(0.3, Math.min(1.25, intensity));

    // Breath-like envelope (inhale + exhale cycle)
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, t);
    master.gain.linearRampToValueAtTime(0.11 * scale, t + 0.35);
    master.gain.linearRampToValueAtTime(0.055 * scale, t + 0.92);
    master.gain.linearRampToValueAtTime(0.12 * scale, t + 1.32);
    master.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    // 26 Hz vocal flutter LFO
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 25.5;
    lfoGain.gain.value = 0.45;

    const flutter = ctx.createGain();
    flutter.gain.value = 0.55;
    lfo.connect(lfoGain).connect(flutter.gain);

    // Warm low harmonic rumble
    const osc1 = ctx.createOscillator();
    osc1.type = "triangle";
    osc1.frequency.setValueAtTime(52, t);
    osc1.frequency.linearRampToValueAtTime(48, t + 0.95);
    osc1.frequency.linearRampToValueAtTime(55, t + 1.5);

    const osc2 = ctx.createOscillator();
    osc2.type = "sine";
    osc2.frequency.value = 27;

    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 185;
    lp.Q.value = 0.8;

    // Soft filtered chest breath noise
    const noise = ctx.createBufferSource();
    noise.buffer = ensureNoise();
    const nFilter = ctx.createBiquadFilter();
    nFilter.type = "bandpass";
    nFilter.frequency.value = 165;
    nFilter.Q.value = 1.1;
    const nGain = ctx.createGain();
    nGain.gain.value = 0.28;

    osc1.connect(lp);
    osc2.connect(lp);
    noise.connect(nFilter).connect(nGain).connect(lp);
    lp.connect(flutter).connect(master).connect(ctx.destination);

    lfo.start(t);
    osc1.start(t);
    osc2.start(t);
    noise.start(t);

    lfo.stop(t + dur + 0.05);
    osc1.stop(t + dur + 0.05);
    osc2.stop(t + dur + 0.05);
    noise.stop(t + dur + 0.05);
  }

  // Soft rising affectionate feline trill ("brrrp!")
  function chirp() {
    if (!ready("chirp", 650)) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(360, t);
    osc.frequency.exponentialRampToValueAtTime(640, t + 0.16);
    osc.frequency.exponentialRampToValueAtTime(560, t + 0.26);

    vib.frequency.value = 34;
    vibGain.gain.value = 26;
    vib.connect(vibGain).connect(osc.frequency);

    lp.type = "lowpass";
    lp.frequency.value = 1250;

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.045, t + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);

    osc.connect(lp).connect(gain).connect(ctx.destination);
    vib.start(t);
    osc.start(t);
    vib.stop(t + 0.3);
    osc.stop(t + 0.3);
  }

  // Petite gentle meow when waking up or calling TATA
  function meow() {
    if (!ready("meow", 950)) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(510, t);
    osc.frequency.exponentialRampToValueAtTime(690, t + 0.12);
    osc.frequency.exponentialRampToValueAtTime(465, t + 0.42);

    lp.type = "lowpass";
    lp.frequency.setValueAtTime(1400, t);
    lp.frequency.linearRampToValueAtTime(860, t + 0.42);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.042, t + 0.07);
    gain.gain.linearRampToValueAtTime(0.036, t + 0.22);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.44);

    osc.connect(lp).connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.46);
  }

  // Delicate teacup porcelain clink
  function teacup() {
    if (!ready("teacup", 450)) return;
    const t = ctx.currentTime;
    for (const [freq, amp, dur] of [
      [1980, 0.025, 0.24],
      [3420, 0.015, 0.16],
    ]) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(amp, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }
  }

  // Soft breeze / plant leaf rustle
  function rustle() {
    if (!ready("rustle", 420)) return;
    const t = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = ensureNoise();
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(950, t);
    bp.frequency.exponentialRampToValueAtTime(2100, t + 0.25);
    bp.Q.value = 1.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.028, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
    noise.connect(bp).connect(g).connect(ctx.destination);
    noise.start(t);
    noise.stop(t + 0.4);
  }

  // Tiny brass bell on the bamboo feather teaser wand
  function bell() {
    if (!ready("bell", 260)) return;
    const t = ctx.currentTime;
    for (const [freq, amp, dur] of [
      [2740, 0.018, 0.3],
      [4120, 0.01, 0.18],
    ]) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(amp, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }
  }

  return {
    get enabled() {
      return enabled;
    },
    get supported() {
      return Boolean(window.AudioContext || window.webkitAudioContext);
    },
    toggle,
    purr,
    chirp,
    meow,
    teacup,
    rustle,
    bell,
  };
}
