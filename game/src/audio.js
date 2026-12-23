// Synthesized sound: engine hum, item chimes, fireworks and a pentatonic
// festival loop. No audio files — everything is WebAudio oscillators.

export function createAudio() {
  let ctx = null;
  let master = null;
  let engineOsc = null;
  let engineGain = null;
  let muted = false;
  let musicTimer = null;
  let step = 0;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 60;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(filter).connect(engineGain).connect(master);
    engineOsc.start();
    return true;
  }

  function tone(freq, dur, type = 'sine', vol = 0.22, slideTo = null, delay = 0) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol = 0.25, freq = 900, delay = 0) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(master);
    src.start(t0);
  }

  // Pentatonic festival loop: plucked lead over a soft bass pulse.
  const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  const MELODY = [0, 2, 4, 3, 2, 1, 2, 4, 5, 4, 3, 2, 1, 2, 0, -1];
  function startMusic() {
    if (!ensure() || musicTimer) return;
    musicTimer = setInterval(() => {
      if (muted) return;
      const note = MELODY[step % MELODY.length];
      if (note >= 0) tone(SCALE[note], 0.32, 'triangle', 0.1);
      if (step % 4 === 0) tone(130.81, 0.5, 'sine', 0.14);
      if (step % 4 === 2) tone(196, 0.4, 'sine', 0.1);
      if (step % 2 === 1) noise(0.05, 0.03, 6000);
      step++;
    }, 235);
  }

  function stopMusic() {
    if (musicTimer) clearInterval(musicTimer);
    musicTimer = null;
  }

  return {
    unlock() { ensure(); },
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    engine(speedPct, racing) {
      if (!ctx || !engineOsc) return;
      const target = racing ? 55 + speedPct * 215 : 0;
      engineOsc.frequency.setTargetAtTime(Math.max(40, target), ctx.currentTime, 0.06);
      engineGain.gain.setTargetAtTime(racing ? 0.045 + speedPct * 0.05 : 0, ctx.currentTime, 0.1);
    },
    startMusic,
    stopMusic,
    countdown(final) {
      tone(final ? 880 : 440, final ? 0.55 : 0.22, 'square', 0.16);
    },
    coin() { tone(1318, 0.12, 'sine', 0.16); tone(1760, 0.2, 'sine', 0.14, null, 0.06); },
    crate() { [659, 880, 1174].forEach((f, i) => tone(f, 0.16, 'triangle', 0.18, null, i * 0.07)); },
    boost() { noise(0.5, 0.2, 1400); tone(392, 0.45, 'sawtooth', 0.08, 980); },
    rocket() { noise(0.7, 0.22, 2400); tone(1200, 0.6, 'sine', 0.1, 2400); },
    explosion() { noise(0.55, 0.4, 220); tone(90, 0.5, 'sine', 0.3, 40); },
    spin() { tone(700, 0.7, 'square', 0.12, 140); },
    bump() { noise(0.14, 0.2, 500); },
    splash() { noise(0.22, 0.1, 1100); },
    shield() { tone(1046, 0.35, 'sine', 0.16, 1568); },
    shieldPop() { tone(1568, 0.25, 'sine', 0.2, 784); noise(0.2, 0.14, 3000); },
    drop() { tone(520, 0.18, 'triangle', 0.16, 260); },
    lap() { [784, 988, 1175].forEach((f, i) => tone(f, 0.22, 'triangle', 0.18, null, i * 0.1)); },
    fanfare() {
      [523, 659, 784, 1046, 784, 1046].forEach((f, i) =>
        tone(f, 0.42, 'triangle', 0.22, null, i * 0.16));
      noise(0.8, 0.12, 3200, 0.2);
    },
    uiMove() { tone(740, 0.07, 'sine', 0.1); },
    uiPick() { tone(988, 0.14, 'triangle', 0.16); },
  };
}
