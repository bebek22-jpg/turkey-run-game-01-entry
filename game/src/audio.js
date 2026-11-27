// Gobble Dash — every sound is synthesized with WebAudio: no audio files,
// no network, just oscillators and filtered noise. All calls are safe before
// the first user gesture (the context stays suspended until then).

let audioContext = null;
let masterGain = null;
let muted = false;

function context() {
  if (audioContext) return audioContext;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audioContext = new Ctor();
    masterGain = audioContext.createGain();
    masterGain.gain.value = 0.35;
    masterGain.connect(audioContext.destination);
  } catch (err) {
    audioContext = null;
  }
  return audioContext;
}

export function unlockAudio() {
  const ctx = context();
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

export function toggleMute() {
  muted = !muted;
  if (masterGain) masterGain.gain.value = muted ? 0 : 0.35;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, duration, type, volume, slideTo, delay) {
  if (muted) return;
  const ctx = context();
  if (!ctx || !masterGain) return;
  try {
    const start = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + duration);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume || 0.2, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  } catch (err) {
    // Sound is garnish: a failure here must never break the game.
  }
}

function noiseBurst(duration, volume, filterFreq, delay) {
  if (muted) return;
  const ctx = context();
  if (!ctx || !masterGain) return;
  try {
    const start = ctx.currentTime + (delay || 0);
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq || 1200;
    const gain = ctx.createGain();
    gain.gain.value = volume || 0.2;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    source.start(start);
  } catch (err) {
    // Sound is garnish.
  }
}

// The turkey's signature: two quick descending gobbles.
export function playGobble() {
  tone(320, 0.09, 'sawtooth', 0.16, 180);
  tone(280, 0.09, 'sawtooth', 0.16, 160, 0.11);
  tone(360, 0.12, 'sawtooth', 0.18, 200, 0.22);
}

export function playJump() {
  tone(300, 0.18, 'sine', 0.22, 640);
}

export function playSlide() {
  noiseBurst(0.16, 0.14, 900);
}

export function playPickup() {
  tone(880, 0.09, 'triangle', 0.2, 1320);
  tone(1320, 0.12, 'triangle', 0.16, 1760, 0.08);
}

export function playFeather() {
  tone(660, 0.1, 'triangle', 0.2, 990);
  tone(990, 0.1, 'triangle', 0.2, 1320, 0.09);
  tone(1320, 0.16, 'triangle', 0.2, 1980, 0.18);
}

export function playThud() {
  noiseBurst(0.22, 0.3, 500);
  tone(140, 0.25, 'sine', 0.3, 60);
}

// The farmer spots you: a short alarmed brass-ish blare.
export function playAlarm() {
  tone(220, 0.16, 'square', 0.12, 220);
  tone(220, 0.16, 'square', 0.12, 220, 0.18);
  tone(330, 0.22, 'square', 0.12, 330, 0.36);
}

export function playHide() {
  noiseBurst(0.3, 0.1, 600);
  tone(520, 0.2, 'sine', 0.1, 780);
}

export function playWin() {
  const notes = [523, 659, 784, 1047, 784, 1047];
  notes.forEach((freq, i) => tone(freq, 0.22, 'triangle', 0.2, freq, i * 0.13));
}

export function playLose() {
  const notes = [392, 370, 349, 311];
  notes.forEach((freq, i) => tone(freq, 0.3, 'sawtooth', 0.12, freq * 0.94, i * 0.22));
}

export function playClick() {
  tone(700, 0.06, 'sine', 0.15, 900);
}
