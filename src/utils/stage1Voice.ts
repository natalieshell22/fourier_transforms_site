/** Single natural voice helper for Stage 1 ONLY + gentle Web Audio piano synth. */

let cachedVoice: SpeechSynthesisVoice | null = null;

function pickBestVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const preferredOrder = [
    /google us english/i,
    /samantha/i,
    /ava/i,
    /daniel/i,
    /karen/i,
  ];
  for (const rx of preferredOrder) {
    const match = voices.find((v) => rx.test(v.name) && v.lang.toLowerCase().startsWith('en'));
    if (match) return match;
  }

  const novelty = /albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|junior|organ|ralph|superstar|trinoids|whisper|wobble|zarvox|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley/i;
  const cleanEn = voices.find((v) => v.lang.toLowerCase().startsWith('en') && !novelty.test(v.name));
  return cleanEn ?? voices[0];
}

export function stopStage1Voice(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function speakStage1Line(
  text: string,
  enabled: boolean,
  onDone?: () => void
): void {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  if (!cachedVoice) {
    cachedVoice = pickBestVoice();
  }
  if (cachedVoice) {
    utter.voice = cachedVoice;
  }
  utter.rate = 0.96;
  utter.pitch = 1.0;

  if (onDone) {
    utter.onend = () => onDone();
  }
  window.speechSynthesis.speak(utter);
}

/** Play a warm short piano chord clip (C major arpeggio) using Web Audio API */
export function playPianoClip(): void {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  const ctx = new AudioCtx();
  const notes = [261.63, 329.63, 392.0, 523.25]; // C4, E4, G4, C5
  const now = ctx.currentTime;

  notes.forEach((freq, idx) => {
    const start = now + idx * 0.16;
    // Fundamental + 2nd + 3rd harmonic for warm piano timbre
    [1, 2, 3].forEach((mult, hIdx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq * mult;

      const peak = 0.12 / (hIdx + 1);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.95);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 1.0);
    });
  });

  window.setTimeout(() => {
    ctx.close().catch(() => undefined);
  }, 1800);
}

/** Play a single pure or combined wave tone briefly so users hear their custom wave */
export function playWavePreview(harmonics: { k: number; amp: number }[]): void {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  const ctx = new AudioCtx();
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.001, now);
  master.gain.exponentialRampToValueAtTime(0.14, now + 0.04);
  master.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
  master.connect(ctx.destination);

  harmonics.forEach((h) => {
    if (Math.abs(h.amp) < 0.02) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 261.63 * h.k;
    g.gain.value = Math.min(0.5, Math.abs(h.amp) * 0.25);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 0.95);
  });

  window.setTimeout(() => {
    ctx.close().catch(() => undefined);
  }, 1100);
}
