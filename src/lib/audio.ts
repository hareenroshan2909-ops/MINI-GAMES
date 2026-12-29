// Gentle synthesized Web Audio API sound effects with mute persistence

const SOUND_KEY = 'parlor_sound_enabled';

let audioCtx: AudioContext | null = null;

export function isSoundEnabled(): boolean {
  try {
    const val = localStorage.getItem(SOUND_KEY);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_KEY, String(enabled));
  } catch {
    // ignore storage errors
  }
}

function getContext(): AudioContext | null {
  if (!isSoundEnabled() || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.08,
  delay = 0,
  endFreq?: number
): void {
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export const sfx = {
  click: () => playTone(520, 0.055, 'triangle', 0.05, 0, 380),
  place: () => playTone(440, 0.08, 'sine', 0.06, 0, 520),
  error: () => playTone(190, 0.16, 'triangle', 0.07, 0, 140),
  flip: () => playTone(620, 0.07, 'sine', 0.05, 0, 760),
  match: () => {
    playTone(523.25, 0.14, 'sine', 0.06, 0);
    playTone(659.25, 0.18, 'sine', 0.06, 0.08);
  },
  dice: () => {
    playTone(280, 0.05, 'triangle', 0.05, 0, 220);
    playTone(350, 0.05, 'triangle', 0.05, 0.07, 290);
    playTone(310, 0.06, 'triangle', 0.06, 0.14, 240);
  },
  step: () => playTone(480, 0.045, 'sine', 0.04, 0, 540),
  ladder: () => {
    playTone(440, 0.11, 'sine', 0.06, 0);
    playTone(554.37, 0.11, 'sine', 0.06, 0.09);
    playTone(659.25, 0.16, 'sine', 0.06, 0.18);
    playTone(880, 0.24, 'sine', 0.065, 0.27);
  },
  snake: () => {
    playTone(460, 0.22, 'triangle', 0.06, 0, 170);
    playTone(240, 0.26, 'sine', 0.05, 0.12, 120);
  },
  slide: () => playTone(320, 0.07, 'triangle', 0.04, 0, 420),
  flag: () => playTone(680, 0.07, 'triangle', 0.045, 0, 580),
  mine: () => {
    playTone(150, 0.34, 'sawtooth', 0.07, 0, 55);
    playTone(95, 0.38, 'triangle', 0.09, 0.02, 42);
  },
  win: () => {
    playTone(523.25, 0.16, 'sine', 0.065, 0);
    playTone(659.25, 0.16, 'sine', 0.065, 0.11);
    playTone(783.99, 0.18, 'sine', 0.065, 0.22);
    playTone(1046.5, 0.38, 'sine', 0.075, 0.34);
  },
};
