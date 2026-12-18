let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.05, delay = 0) {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playPlaceSound(muted: boolean) {
  if (muted) return;
  playTone(440, 0.08, 'triangle', 0.035);
}

export function playEraseSound(muted: boolean) {
  if (muted) return;
  playTone(280, 0.06, 'sine', 0.025);
}

export function playHintSound(muted: boolean) {
  if (muted) return;
  playTone(587.33, 0.14, 'sine', 0.04, 0);
  playTone(783.99, 0.18, 'sine', 0.04, 0.08);
}

export function playLineMatchSound(muted: boolean) {
  if (muted) return;
  playTone(523.25, 0.12, 'triangle', 0.04, 0);
  playTone(659.25, 0.16, 'triangle', 0.04, 0.07);
}

export function playVictorySound(muted: boolean) {
  if (muted) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, idx) => {
    playTone(n, 0.35, 'triangle', 0.055, idx * 0.09);
  });
}
