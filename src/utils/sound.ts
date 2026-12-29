let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playUiTone(kind: 'click' | 'handover' | 'reset' | 'launch', enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const playNote = (freq: number, start: number, duration: number, gainPeak = 0.045, type: OscillatorType = 'triangle') => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + start);
    gain.gain.setValueAtTime(0.0001, now + start);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + start);
    osc.stop(now + start + duration + 0.02);
  };

  if (kind === 'click') {
    playNote(580, 0, 0.06, 0.025, 'sine');
  } else if (kind === 'launch') {
    playNote(523.25, 0, 0.1, 0.035, 'triangle');
    playNote(659.25, 0.06, 0.12, 0.035, 'triangle');
  } else if (kind === 'reset') {
    playNote(440, 0, 0.09, 0.035, 'triangle');
    playNote(659.25, 0.07, 0.12, 0.035, 'triangle');
    playNote(880, 0.14, 0.18, 0.04, 'sine');
  } else if (kind === 'handover') {
    playNote(523.25, 0, 0.09, 0.045, 'triangle');
    playNote(783.99, 0.08, 0.14, 0.045, 'triangle');
    playNote(1046.5, 0.16, 0.24, 0.04, 'sine');
  }
}
