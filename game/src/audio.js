// Ember Isle sounds: every sound is synthesized with WebAudio at run time.
// No audio files ship with the game, so there is nothing to download.

export function createSoundBank() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    return true;
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (muted || !ensure()) return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, filterFreq, delay) {
    if (muted || !ensure()) return;
    const t0 = ctx.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq || 1200;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.25, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    unlock() {
      ensure();
    },
    setMuted(value) {
      muted = value;
      if (master) master.gain.value = value ? 0 : 0.5;
    },
    isMuted() {
      return muted;
    },
    chop() {
      noise(0.09, 0.3, 900);
      tone(140, 0.08, 'triangle', 0.22, 70);
    },
    pickup() {
      tone(660, 0.09, 'sine', 0.2);
      tone(990, 0.12, 'sine', 0.18, null, 0.07);
    },
    craft() {
      tone(523, 0.1, 'triangle', 0.2);
      tone(659, 0.1, 'triangle', 0.2, null, 0.09);
      tone(784, 0.16, 'triangle', 0.22, null, 0.18);
    },
    eat() {
      tone(220, 0.07, 'square', 0.1, 160);
      tone(180, 0.08, 'square', 0.1, 130, 0.1);
    },
    hurt() {
      tone(180, 0.25, 'sawtooth', 0.25, 60);
      noise(0.15, 0.2, 500);
    },
    swing() {
      noise(0.12, 0.16, 2400);
    },
    wolfHit() {
      tone(320, 0.12, 'square', 0.2, 90);
      noise(0.1, 0.22, 700);
    },
    howl() {
      tone(520, 1.1, 'sine', 0.07, 880);
      tone(660, 0.9, 'sine', 0.05, 420, 0.35);
    },
    nightSting() {
      tone(220, 0.7, 'triangle', 0.16);
      tone(261, 0.7, 'triangle', 0.14, null, 0.05);
      tone(311, 0.9, 'triangle', 0.14, null, 0.1);
    },
    dawnChime() {
      tone(523, 0.25, 'sine', 0.16);
      tone(659, 0.25, 'sine', 0.16, null, 0.15);
      tone(784, 0.4, 'sine', 0.18, null, 0.3);
    },
    rescue() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.2, null, i * 0.16));
    },
    click() {
      tone(880, 0.05, 'sine', 0.12);
    },
    denied() {
      tone(160, 0.12, 'square', 0.14, 120);
    },
  };
}
