/**
 * 8-bit style sound effects using WebAudio API.
 * All sounds are procedurally generated (no audio files needed).
 */

let audioCtx: AudioContext | null = null;
let _muted = false;

function getCtx(): AudioContext {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  return audioCtx;
}

/** Resume AudioContext after user interaction (browser autoplay policy) */
export function resumeAudio(): void {
  const ctx = getCtx();
  if (ctx.state === 'suspended') {
    ctx.resume();
  }
}

export function setMuted(muted: boolean): void {
  _muted = muted;
}

export function isMuted(): boolean {
  return _muted;
}

// ── Tone Generators ─────────────────────────────

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'square',
  volume = 0.15,
  detune = 0,
) {
  if (_muted) return;
  const ctx = getCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.value = freq;
  osc.detune.value = detune;

  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + duration);
}

function playNoise(duration: number, volume = 0.08) {
  if (_muted) return;
  const ctx = getCtx();
  const bufferSize = ctx.sampleRate * duration;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

  source.connect(gain);
  gain.connect(ctx.destination);
  source.start();
}

// ── Sound Effects ───────────────────────────────

export const SFX = {
  /** Button click */
  click() {
    playTone(800, 0.05, 'square', 0.1);
  },

  /** Feed action — chomping sound */
  feed() {
    playTone(200, 0.1, 'square', 0.12);
    setTimeout(() => playTone(250, 0.1, 'square', 0.12), 120);
    setTimeout(() => playTone(200, 0.1, 'square', 0.12), 240);
  },

  /** Play action — happy melody */
  play() {
    const notes = [523, 659, 784, 1047]; // C5, E5, G5, C6
    notes.forEach((f, i) => {
      setTimeout(() => playTone(f, 0.15, 'square', 0.1), i * 100);
    });
  },

  /** Sleep toggle */
  sleep() {
    playTone(400, 0.3, 'sine', 0.08);
    setTimeout(() => playTone(300, 0.4, 'sine', 0.06), 200);
  },

  /** Clean action — sparkle */
  clean() {
    for (let i = 0; i < 5; i++) {
      setTimeout(() => {
        playTone(1200 + Math.random() * 800, 0.08, 'sine', 0.06);
      }, i * 60);
    }
  },

  /** Pet action — gentle rising */
  pet() {
    playTone(440, 0.15, 'triangle', 0.1);
    setTimeout(() => playTone(550, 0.15, 'triangle', 0.1), 150);
    setTimeout(() => playTone(660, 0.2, 'triangle', 0.1), 300);
  },

  /** Evolution — dramatic fanfare */
  evolve() {
    const fanfare = [
      { f: 523, d: 0.15, t: 0 },
      { f: 659, d: 0.15, t: 150 },
      { f: 784, d: 0.15, t: 300 },
      { f: 1047, d: 0.4, t: 450 },
      { f: 1319, d: 0.5, t: 650 },
    ];
    fanfare.forEach(({ f, d, t }) => {
      setTimeout(() => playTone(f, d, 'square', 0.12), t);
    });
    setTimeout(() => playNoise(0.3, 0.05), 400);
  },

  /** Warning — low beep */
  warning() {
    playTone(200, 0.2, 'square', 0.08);
    setTimeout(() => playTone(200, 0.2, 'square', 0.08), 300);
  },

  /** Death — descending sad tone */
  death() {
    const notes = [400, 350, 300, 250, 200];
    notes.forEach((f, i) => {
      setTimeout(() => playTone(f, 0.3, 'triangle', 0.1), i * 200);
    });
  },

  /** Game start jingle */
  start() {
    const melody = [262, 330, 392, 523, 392, 523];
    melody.forEach((f, i) => {
      setTimeout(() => playTone(f, 0.12, 'square', 0.1), i * 80);
    });
  },

  /** Model generation complete */
  generationComplete() {
    playTone(880, 0.1, 'sine', 0.1);
    setTimeout(() => playTone(1100, 0.1, 'sine', 0.1), 100);
    setTimeout(() => playTone(1320, 0.2, 'sine', 0.12), 200);
  },
};
