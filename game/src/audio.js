// Procedural sound, no audio files: an engine hum whose pitch follows the
// throttle, a chime for a clean ring, a thud for touchdown, a crunch for a
// crash. Everything is built with the Web Audio API and starts only after
// the first user gesture, as browsers require.
export function makeAudio() {
  return { ctx: null, engine: null, gain: null, muted: false, started: false };
}

export function ensureAudio(audio) {
  if (audio.started || audio.muted) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audio.ctx = new Ctx();
    audio.engine = audio.ctx.createOscillator();
    audio.engine.type = 'sawtooth';
    audio.engine.frequency.value = 55;
    const filter = audio.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    audio.gain = audio.ctx.createGain();
    audio.gain.gain.value = 0.0;
    audio.engine.connect(filter).connect(audio.gain).connect(audio.ctx.destination);
    audio.engine.start();
    audio.started = true;
  } catch {
    audio.started = false; // sound is garnish; silence never blocks the game
  }
}

export function setEngine(audio, throttle, speed) {
  if (!audio.started || !audio.engine) return;
  const target = 0.028 + (throttle / 100) * 0.05 + Math.max(0, speed - 200) * 0.0001;
  audio.gain.gain.setTargetAtTime(audio.muted ? 0 : target, audio.ctx.currentTime, 0.1);
  audio.engine.frequency.setTargetAtTime(48 + throttle * 0.9 + speed * 0.08, audio.ctx.currentTime, 0.1);
}

export function blip(audio, freq, dur, type = 'sine', vol = 0.12) {
  if (!audio.started || audio.muted || !audio.ctx) return;
  try {
    const o = audio.ctx.createOscillator();
    const g = audio.ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, audio.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.ctx.currentTime + dur);
    o.connect(g).connect(audio.ctx.destination);
    o.start();
    o.stop(audio.ctx.currentTime + dur);
  } catch {
    // ignore
  }
}

export function ringChime(audio) {
  blip(audio, 880, 0.35);
  setTimeout(() => blip(audio, 1318, 0.4), 90);
}

export function thud(audio) {
  blip(audio, 90, 0.25, 'triangle', 0.25);
}
