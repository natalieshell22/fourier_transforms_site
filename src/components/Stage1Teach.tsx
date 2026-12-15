import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX, ArrowRight, ArrowLeft } from 'lucide-react';
import { MathBlock } from './MathBlock';
import { CuteCatBadge } from './CuteCatBadge';
import { computeTwoAxisDFT, getCatOutlinePoints, Point2D } from '../utils/fourierMath';
import { playPianoClip, playWavePreview, speakStage1Line, stopStage1Voice } from '../utils/stage1Voice';

interface Stage1TeachProps {
  onAdvanceStage2: () => void;
}

interface StoryBeat {
  id: string;
  heading: string;
  speech: string;
  autoAdvanceMs?: number;
}

const STORY_BEATS: StoryBeat[] = [
  {
    id: 'intro',
    heading: 'A Curious Idea in Math',
    speech:
      'Let’s learn about an interesting concept in mathematics. Have you ever wondered how sound can be drawn as a wave? Did you know there is a mathematical way to represent sound waves?',
    autoAdvanceMs: 9500,
  },
  {
    id: 'notes',
    heading: 'Every Wave Is a Note',
    speech:
      'Each smooth ripple is like a single pure musical note. When you play several notes at the same time, their waves add together to create one rich sound!',
    autoAdvanceMs: 9000,
  },
  {
    id: 'parts',
    heading: 'Amplitude, Frequency & Phase Shift',
    speech:
      'Every wave has three simple ingredients: Amplitude is how tall or loud it is. Frequency is how fast it wiggles, which sets the pitch. And phase shift simply slides the wave left or right in time.',
    autoAdvanceMs: 11500,
  },
  {
    id: 'uses',
    heading: 'Where Fourier Transforms Live',
    speech:
      'Because Fourier transforms separate a messy signal back into pure notes, engineers use them everywhere—for audio editing and background noise removal, speed adjustments in music, and radio transmissions to satellites.',
    autoAdvanceMs: 11000,
  },
  {
    id: 'lab',
    heading: 'Create Your Own Periodic Fourier Transform',
    speech:
      'Now try playing around! Pick a simple sine, a square wave, or a short piano clip, and move the sliders to blend your own waves together.',
  },
  {
    id: 'math_walkthrough',
    heading: 'Unwrapping the Math Gently',
    speech:
      'Okay, this equation looks intimidating at first—like a wall of symbols! Take a breath, because an animation is going to walk us through it piece by piece, no calculus required.',
  },
  {
    id: 'two_circles',
    heading: 'From One Wave to Two Sets of Circles',
    speech:
      'Now comes the magic for drawing! It is the exact same wave idea you were just doing—only now we use one set of spinning circles for the x coordinate, and a second set for the y coordinate.',
    autoAdvanceMs: 11500,
  },
  {
    id: 'cat_finale',
    heading: 'Two Sets of Circles Drawing a Cat',
    speech:
      'Watch closely! The top circles control left-and-right motion, while the side circles control up-and-down motion. Where their two guide lines cross, the pen gently draws our cat!',
  },
];

export const Stage1Teach: React.FC<Stage1TeachProps> = ({ onAdvanceStage2 }) => {
  const [beatIdx, setBeatIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [voiceOn, setVoiceOn] = useState(true);
  const [liveCaption, setLiveCaption] = useState(STORY_BEATS[0].speech);

  const beat = STORY_BEATS[beatIdx];

  // Keep caption synchronized when beat changes
  useEffect(() => {
    setLiveCaption(beat.speech);
    if (voiceOn) {
      speakStage1Line(beat.speech, true);
    } else {
      stopStage1Voice();
    }
    return () => stopStage1Voice();
  }, [beat, voiceOn]);

  // Gentle auto-advance for narrative beats when AutoPlay is active
  useEffect(() => {
    if (!autoPlay || !beat.autoAdvanceMs) return undefined;
    const timer = window.setTimeout(() => {
      setBeatIdx((i) => (i < STORY_BEATS.length - 1 ? i + 1 : i));
    }, beat.autoAdvanceMs);
    return () => window.clearTimeout(timer);
  }, [autoPlay, beat]);

  return (
    <section className="fade-soft" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Minimal Top Story Bar: Voice Toggle + Play/Pause + Gentle Progress Dots */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {STORY_BEATS.map((b, idx) => (
            <div
              key={b.id}
              title={b.heading}
              style={{
                width: idx === beatIdx ? 26 : 9,
                height: 9,
                borderRadius: 999,
                background:
                  idx === beatIdx
                    ? 'var(--rose-600)'
                    : idx < beatIdx
                    ? 'var(--coral-400)'
                    : 'var(--blush-200)',
                transition: 'all 0.3s ease',
              }}
            />
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="btn btn-soft"
            style={{ padding: '7px 14px', fontSize: '0.84rem' }}
            onClick={() => setAutoPlay((p) => !p)}
          >
            {autoPlay ? <Pause size={14} /> : <Play size={14} />}
            {autoPlay ? 'Pause Story' : 'Play Story'}
          </button>

          <button
            type="button"
            className="btn btn-soft"
            style={{ padding: '7px 14px', fontSize: '0.84rem' }}
            onClick={() => {
              if (voiceOn) {
                stopStage1Voice();
                setVoiceOn(false);
              } else {
                setVoiceOn(true);
                speakStage1Line(liveCaption, true);
              }
            }}
          >
            {voiceOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
            {voiceOn ? 'Voice On' : 'Voice Muted'}
          </button>

          <button
            type="button"
            className="btn btn-soft"
            style={{ padding: '7px 12px', fontSize: '0.84rem' }}
            onClick={() => speakStage1Line(liveCaption, true)}
            title="Replay voice"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </div>

      {/* Main Cozy Card */}
      <div className="cozy-card fade-soft" key={beat.id}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <div className="float-gentle">
            <CuteCatBadge size={38} />
          </div>
          <h2 style={{ fontSize: '1.55rem', color: 'var(--plum-900)' }}>{beat.heading}</h2>
        </div>

        {/* Always-Visible, Clear On-Screen AI Narration Text */}
        <div className="caption-bubble" style={{ marginBottom: 22 }}>
          {liveCaption}
        </div>

        {/* Animated Stage Content */}
        {beat.id === 'intro' && <Beat1IntroWave />}
        {beat.id === 'notes' && <Beat2NotesSum />}
        {beat.id === 'parts' && <Beat3WaveAnatomy />}
        {beat.id === 'uses' && <Beat4RealUses />}
        {beat.id === 'lab' && <Beat5PeriodicLab />}
        {beat.id === 'math_walkthrough' && (
          <Beat6AnimatedMath
            voiceOn={voiceOn}
            onSpeakStep={(txt) => {
              setLiveCaption(txt);
              if (voiceOn) speakStage1Line(txt, true);
            }}
            onFinishedWalkthrough={() => {
              if (autoPlay) setBeatIdx(6);
            }}
          />
        )}
        {beat.id === 'two_circles' && <Beat7TwoCircleExplain />}
        {beat.id === 'cat_finale' && <Beat8CatTwoCircles />}
      </div>

      {/* Simple Back / Continue Navigation */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button
          type="button"
          className="btn btn-soft"
          disabled={beatIdx === 0}
          onClick={() => setBeatIdx((i) => Math.max(0, i - 1))}
        >
          <ArrowLeft size={16} /> Back
        </button>

        {beatIdx < STORY_BEATS.length - 1 ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setBeatIdx((i) => Math.min(STORY_BEATS.length - 1, i + 1))}
          >
            Continue <ArrowRight size={16} />
          </button>
        ) : (
          <button type="button" className="btn btn-primary" onClick={onAdvanceStage2}>
            Ready to Practice! <ArrowRight size={16} />
          </button>
        )}
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* Beat 1: Sound as a Gentle Flowing Wave                                     */
/* -------------------------------------------------------------------------- */
const Beat1IntroWave: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let raf = 0;
    let t = 0;
    const draw = () => {
      const c = canvasRef.current;
      if (!c) return;
      const ctx = c.getContext('2d')!;
      const w = c.width;
      const h = c.height;
      ctx.clearRect(0, 0, w, h);

      // Gentle glowing sound wave
      ctx.strokeStyle = '#df4181';
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let px = 30; px <= w - 30; px += 2) {
        const u = ((px - 30) / (w - 60)) * Math.PI * 4;
        const env = Math.sin(((px - 30) / (w - 60)) * Math.PI);
        const y =
          h / 2 -
          env *
            (Math.sin(u - t * 2) * 34 +
              Math.sin(2.5 * u - t * 3) * 16 +
              Math.cos(4 * u - t * 1.4) * 10);
        if (px === 30) ctx.moveTo(px, y);
        else ctx.lineTo(px, y);
      }
      ctx.stroke();

      // Secondary cyan echo wave
      ctx.strokeStyle = 'rgba(53, 189, 216, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let px = 30; px <= w - 30; px += 2) {
        const u = ((px - 30) / (w - 60)) * Math.PI * 4;
        const env = Math.sin(((px - 30) / (w - 60)) * Math.PI);
        const y = h / 2 - env * (Math.sin(u - t * 2 + 0.5) * 28 + Math.cos(3 * u - t * 2.1) * 12);
        if (px === 30) ctx.moveTo(px, y);
        else ctx.lineTo(px, y);
      }
      ctx.stroke();

      t += 0.025;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="sketch-frame">
      <canvas ref={canvasRef} width={860} height={240} style={{ width: '100%', display: 'block' }} />
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Beat 2: Each Wave Is a Musical Note Adding Into One Sound                  */
/* -------------------------------------------------------------------------- */
const Beat2NotesSum: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let raf = 0;
    let phase = 0;
    const draw = () => {
      const c = canvasRef.current;
      if (!c) return;
      const ctx = c.getContext('2d')!;
      const w = c.width;
      const h = c.height;
      ctx.clearRect(0, 0, w, h);

      const notes = [
        { label: 'Note C (Low)', k: 1, amp: 24, color: '#df4181', y: 58 },
        { label: 'Note E (Mid)', k: 2, amp: 16, color: '#e5808d', y: 122 },
        { label: 'Note G (High)', k: 3, amp: 12, color: '#35bdd8', y: 186 },
      ];

      notes.forEach((n) => {
        ctx.fillStyle = '#5e113a';
        ctx.font = '700 13px Nunito, sans-serif';
        ctx.fillText(`♪ ${n.label}`, 20, n.y + 4);

        ctx.strokeStyle = n.color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let px = 155; px <= w - 24; px += 2) {
          const u = ((px - 155) / (w - 179)) * Math.PI * 2 + phase;
          const py = n.y - Math.sin(n.k * u) * n.amp;
          if (px === 155) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      });

      // Divider + Combined Sound
      ctx.strokeStyle = '#f0dde3';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(20, 224);
      ctx.lineTo(w - 20, 224);
      ctx.stroke();

      ctx.fillStyle = '#450b2b';
      ctx.font = '800 14px Nunito, sans-serif';
      ctx.fillText('Combined Sound', 20, 278);

      ctx.strokeStyle = '#5e113a';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let px = 155; px <= w - 24; px += 2) {
        const u = ((px - 155) / (w - 179)) * Math.PI * 2 + phase;
        const sum = Math.sin(u) * 24 + Math.sin(2 * u) * 16 + Math.sin(3 * u) * 12;
        const py = 278 - sum * 0.9;
        if (px === 155) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      phase += 0.02;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="sketch-frame">
      <canvas ref={canvasRef} width={860} height={335} style={{ width: '100%', display: 'block' }} />
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Beat 3: Amplitude, Frequency & Phase Shift Animated Trio                   */
/* -------------------------------------------------------------------------- */
const Beat3WaveAnatomy: React.FC = () => {
  const [amp, setAmp] = useState(1.0);
  const [freq, setFreq] = useState(2);
  const [phaseShift, setPhaseShift] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let raf = 0;
    let clock = 0;
    const draw = () => {
      const c = canvasRef.current;
      if (!c) return;
      const ctx = c.getContext('2d')!;
      const w = c.width;
      const h = c.height;
      ctx.clearRect(0, 0, w, h);

      const midY = h / 2;
      ctx.strokeStyle = '#f0dde3';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(24, midY);
      ctx.lineTo(w - 24, midY);
      ctx.stroke();

      // Ghost reference wave (amp=1, freq=1, phase=0)
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(244, 156, 166, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let px = 24; px <= w - 24; px += 2) {
        const u = ((px - 24) / (w - 48)) * Math.PI * 2;
        const py = midY - Math.sin(u) * 48;
        if (px === 24) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();

      // Active wave
      ctx.strokeStyle = '#df4181';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      const rad = (phaseShift * Math.PI) / 180;
      for (let px = 24; px <= w - 24; px += 2) {
        const u = ((px - 24) / (w - 48)) * Math.PI * 2;
        const py = midY - amp * Math.sin(freq * u + rad + clock * 0.6) * 48;
        if (px === 24) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      clock += 0.02;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [amp, freq, phaseShift]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="sketch-frame">
        <canvas ref={canvasRef} width={860} height={220} style={{ width: '100%', display: 'block' }} />
      </div>

      <div className="grid-3">
        <div className="soft-box">
          <div style={{ fontWeight: 800, color: 'var(--plum-800)' }}>Amplitude (Height)</div>
          <div style={{ fontSize: '0.84rem', color: 'var(--ink-700)', marginBottom: 8 }}>
            Controls loudness: <strong>{amp.toFixed(1)}</strong>
          </div>
          <input
            type="range"
            min={0.3}
            max={1.6}
            step={0.1}
            value={amp}
            onChange={(e) => setAmp(Number(e.target.value))}
            style={{ width: '100%' }}
          />
        </div>

        <div className="soft-box">
          <div style={{ fontWeight: 800, color: 'var(--plum-800)' }}>Frequency (Speed)</div>
          <div style={{ fontSize: '0.84rem', color: 'var(--ink-700)', marginBottom: 8 }}>
            Controls pitch: <strong>{freq} cycles</strong>
          </div>
          <input
            type="range"
            min={1}
            max={5}
            step={1}
            value={freq}
            onChange={(e) => setFreq(Number(e.target.value))}
            style={{ width: '100%' }}
          />
        </div>

        <div className="soft-box">
          <div style={{ fontWeight: 800, color: 'var(--plum-800)' }}>Phase Shift (Slide)</div>
          <div style={{ fontSize: '0.84rem', color: 'var(--ink-700)', marginBottom: 8 }}>
            Slides start timing: <strong>{phaseShift}°</strong>
          </div>
          <input
            type="range"
            min={-180}
            max={180}
            step={15}
            value={phaseShift}
            onChange={(e) => setPhaseShift(Number(e.target.value))}
            style={{ width: '100%' }}
          />
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Beat 4: Real-World Usage (Audio Editing, Speed, Satellites)                */
/* -------------------------------------------------------------------------- */
const Beat4RealUses: React.FC = () => {
  const [activeCard, setActiveCard] = useState<'noise' | 'speed' | 'satellite'>('noise');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let raf = 0;
    let t = 0;
    const draw = () => {
      const c = canvasRef.current;
      if (!c) return;
      const ctx = c.getContext('2d')!;
      const w = c.width;
      const h = c.height;
      ctx.clearRect(0, 0, w, h);

      const midY = h / 2;
      if (activeCard === 'noise') {
        // Left: noisy wave -> Right: clean smoothed wave
        ctx.fillStyle = '#5e113a';
        ctx.font = '700 13px Nunito, sans-serif';
        ctx.fillText('Noisy Audio Recording', 28, 30);
        ctx.fillText('After Filtering Out High Buzz', w / 2 + 24, 30);

        ctx.strokeStyle = '#e5808d';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let px = 28; px < w / 2 - 20; px += 2) {
          const u = ((px - 28) / (w / 2 - 48)) * Math.PI * 2 + t;
          const y = midY - (Math.sin(u) * 44 + Math.sin(14 * u) * 14);
          if (px === 28) ctx.moveTo(px, y);
          else ctx.lineTo(px, y);
        }
        ctx.stroke();

        ctx.strokeStyle = '#13849c';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        for (let px = w / 2 + 20; px <= w - 28; px += 2) {
          const u = ((px - (w / 2 + 20)) / (w / 2 - 48)) * Math.PI * 2 + t;
          const y = midY - Math.sin(u) * 44;
          if (px === w / 2 + 20) ctx.moveTo(px, y);
          else ctx.lineTo(px, y);
        }
        ctx.stroke();
      } else if (activeCard === 'speed') {
        ctx.fillStyle = '#5e113a';
        ctx.font = '700 13px Nunito, sans-serif';
        ctx.fillText('Speed Adjustments Without Chipmunk Pitch!', 28, 30);

        ctx.strokeStyle = '#df4181';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let px = 28; px <= w - 28; px += 2) {
          const u = ((px - 28) / (w - 56)) * Math.PI * 4 + t * 1.4;
          const y = midY - (Math.sin(u) * 36 + Math.sin(2 * u) * 18);
          if (px === 28) ctx.moveTo(px, y);
          else ctx.lineTo(px, y);
        }
        ctx.stroke();
      } else {
        ctx.fillStyle = '#5e113a';
        ctx.font = '700 13px Nunito, sans-serif';
        ctx.fillText('Radio Waves Carrying Messages to Orbiting Satellites', 28, 30);

        // Cute satellite icon & curved radio ripples
        const sx = w - 120;
        const sy = 68 + Math.sin(t) * 6;
        ctx.fillStyle = '#82e2f5';
        ctx.fillRect(sx - 26, sy - 5, 18, 10);
        ctx.fillRect(sx + 8, sy - 5, 18, 10);
        ctx.fillStyle = '#df4181';
        ctx.fillRect(sx - 7, sy - 7, 14, 14);

        ctx.strokeStyle = '#35bdd8';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let px = 40; px <= sx - 35; px += 2) {
          const frac = (px - 40) / (sx - 75);
          const baseLine = h - 42 - frac * (h - 115);
          const wave = Math.sin(frac * 26 - t * 3) * 14;
          if (px === 40) ctx.moveTo(px, baseLine + wave);
          else ctx.lineTo(px, baseLine + wave);
        }
        ctx.stroke();
      }

      t += 0.025;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [activeCard]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`btn ${activeCard === 'noise' ? 'btn-primary' : 'btn-soft'}`}
          onClick={() => setActiveCard('noise')}
        >
          Noise Removal
        </button>
        <button
          type="button"
          className={`btn ${activeCard === 'speed' ? 'btn-primary' : 'btn-soft'}`}
          onClick={() => setActiveCard('speed')}
        >
          Audio Speed & Pitch
        </button>
        <button
          type="button"
          className={`btn ${activeCard === 'satellite' ? 'btn-primary' : 'btn-soft'}`}
          onClick={() => setActiveCard('satellite')}
        >
          Satellite Radio Waves
        </button>
      </div>

      <div className="sketch-frame">
        <canvas ref={canvasRef} width={860} height={220} style={{ width: '100%', display: 'block' }} />
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Beat 5: Create Your Own Periodic Fourier Transform (Sine, Square, Piano)   */
/* -------------------------------------------------------------------------- */
const Beat5PeriodicLab: React.FC = () => {
  const [mode, setMode] = useState<'sine' | 'square' | 'piano'>('sine');
  const [weights, setWeights] = useState([1.0, 0.0, 0.0, 0.0]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const selectPreset = (next: 'sine' | 'square' | 'piano') => {
    setMode(next);
    if (next === 'sine') {
      setWeights([1.0, 0.0, 0.0, 0.0]);
      playWavePreview([{ k: 1, amp: 1.0 }]);
    } else if (next === 'square') {
      setWeights([1.25, 0.0, 0.42, 0.25]);
      playWavePreview([
        { k: 1, amp: 1.25 },
        { k: 3, amp: 0.42 },
        { k: 5, amp: 0.25 },
      ]);
    } else {
      setWeights([0.95, 0.55, 0.32, 0.18]);
      playPianoClip();
    }
  };

  useEffect(() => {
    let raf = 0;
    let phase = 0;
    const freqs = [1, 2, 3, 5];

    const draw = () => {
      const c = canvasRef.current;
      if (!c) return;
      const ctx = c.getContext('2d')!;
      const w = c.width;
      const h = c.height;
      ctx.clearRect(0, 0, w, h);

      const midY = h / 2;
      ctx.strokeStyle = '#f0dde3';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(24, midY);
      ctx.lineTo(w - 24, midY);
      ctx.stroke();

      // Faint individual harmonics
      weights.forEach((amp, idx) => {
        if (Math.abs(amp) < 0.02) return;
        ctx.strokeStyle = idx % 2 === 0 ? 'rgba(244, 156, 166, 0.55)' : 'rgba(130, 226, 245, 0.75)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let px = 24; px <= w - 24; px += 3) {
          const u = ((px - 24) / (w - 48)) * Math.PI * 2 + phase;
          const y = midY - amp * Math.sin(freqs[idx] * u) * 55;
          if (px === 24) ctx.moveTo(px, y);
          else ctx.lineTo(px, y);
        }
        ctx.stroke();
      });

      // Combined wave
      ctx.strokeStyle = '#5e113a';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      for (let px = 24; px <= w - 24; px += 2) {
        const u = ((px - 24) / (w - 48)) * Math.PI * 2 + phase;
        let sum = 0;
        weights.forEach((amp, idx) => {
          sum += amp * Math.sin(freqs[idx] * u);
        });
        const y = midY - sum * 55;
        if (px === 24) ctx.moveTo(px, y);
        else ctx.lineTo(px, y);
      }
      ctx.stroke();

      phase += 0.018;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [weights]);

  const labels = ['1x Fundamental', '2x Octave', '3x Fifth', '5x Bright Harmonics'];
  const freqs = [1, 2, 3, 5];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <button
          type="button"
          className={`btn ${mode === 'sine' ? 'btn-primary' : 'btn-soft'}`}
          onClick={() => selectPreset('sine')}
        >
          Simple Sine
        </button>
        <button
          type="button"
          className={`btn ${mode === 'square' ? 'btn-primary' : 'btn-soft'}`}
          onClick={() => selectPreset('square')}
        >
          Square Wave
        </button>
        <button
          type="button"
          className={`btn ${mode === 'piano' ? 'btn-primary' : 'btn-soft'}`}
          onClick={() => selectPreset('piano')}
        >
          ♪ Short Piano Clip
        </button>
        <button
          type="button"
          className="btn btn-cyan"
          style={{ marginLeft: 'auto' }}
          onClick={() => {
            if (mode === 'piano') playPianoClip();
            else playWavePreview(weights.map((amp, i) => ({ k: freqs[i], amp })));
          }}
        >
          <Volume2 size={15} /> Hear Sound
        </button>
      </div>

      <div className="sketch-frame">
        <canvas ref={canvasRef} width={860} height={225} style={{ width: '100%', display: 'block' }} />
      </div>

      <div className="grid-2" style={{ gap: 12 }}>
        {weights.map((val, idx) => (
          <div key={labels[idx]} className="soft-box" style={{ padding: '12px 16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', fontWeight: 700 }}>
              <span>{labels[idx]}</span>
              <span style={{ color: 'var(--rose-600)' }}>{val.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={1.4}
              step={0.05}
              value={val}
              onChange={(e) => {
                const next = [...weights];
                next[idx] = Number(e.target.value);
                setWeights(next);
              }}
              style={{ width: '100%', marginTop: 6 }}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Beat 6: Auto-Playing Gentle Animated Math Walkthrough (No Tab Clicking!)   */
/* -------------------------------------------------------------------------- */
const MATH_STEPS = [
  {
    highlight: 'none',
    speech:
      'Okay, take a deep breath—this equation looks intimidating! Like a giant wall of math symbols. Let’s unwrap it gently, piece by piece.',
  },
  {
    highlight: 'ft',
    speech:
      'On the left, f(t) simply means the height of your combined sound wave at any moment t.',
  },
  {
    highlight: 'sum',
    speech:
      'That giant zigzag symbol Sigma just means “add all of these notes together,” from note 1 on up.',
  },
  {
    highlight: 'waves',
    speech:
      'Inside, cosine and sine are our smooth pure waves spinning at speed n—higher n means higher pitch.',
  },
  {
    highlight: 'weights',
    speech:
      'And a_n and b_n are just volume knobs telling us how much of each cosine and sine note is in our sound!',
  },
  {
    highlight: 'derivative',
    speech:
      'Now, how do we find those volume knobs? First, two quick ideas from calculus: a derivative is just how fast a wave is rising or falling right now—like a car’s speedometer.',
  },
  {
    highlight: 'integral',
    speech:
      'An integral is the opposite: adding up tiny slices of area under a curve—like adding up speed over time to find total distance traveled!',
  },
  {
    highlight: 'coeff',
    speech:
      'To measure how much note n is hiding in f(t), we multiply f(t) by cos(nt) and take the integral! Mismatched waves cancel half-up and half-down to zero, so only the matching note survives!',
  },
];

const Beat6AnimatedMath: React.FC<{
  voiceOn: boolean;
  onSpeakStep: (text: string) => void;
  onFinishedWalkthrough: () => void;
}> = ({ onSpeakStep, onFinishedWalkthrough }) => {
  const [subStep, setSubStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const cur = MATH_STEPS[subStep];

  useEffect(() => {
    onSpeakStep(cur.speech);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subStep]);

  // Auto-advance through the animated math sequence without requiring user clicks
  useEffect(() => {
    if (!playing) return undefined;
    const duration = subStep === 0 ? 7500 : 8800;
    const id = window.setTimeout(() => {
      if (subStep < MATH_STEPS.length - 1) {
        setSubStep((s) => s + 1);
      } else {
        setPlaying(false);
        onFinishedWalkthrough();
      }
    }, duration);
    return () => window.clearTimeout(id);
  }, [playing, subStep, onFinishedWalkthrough]);

  // Animated visual corresponding to the current math highlight
  useEffect(() => {
    let raf = 0;
    let phase = 0;
    const draw = () => {
      const c = canvasRef.current;
      if (!c) return;
      const ctx = c.getContext('2d')!;
      const w = c.width;
      const h = c.height;
      ctx.clearRect(0, 0, w, h);

      const midY = h / 2 + 6;
      ctx.strokeStyle = '#f0dde3';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(28, midY);
      ctx.lineTo(w - 28, midY);
      ctx.stroke();

      if (cur.highlight === 'derivative') {
        // Animate tangent speedometer riding along a smooth sine curve
        ctx.strokeStyle = '#5e113a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let px = 28; px <= w - 28; px += 2) {
          const u = ((px - 28) / (w - 56)) * Math.PI * 2;
          const py = midY - Math.sin(u) * 56;
          if (px === 28) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        const uPos = (phase % 1) * Math.PI * 2;
        const xPos = 28 + (phase % 1) * (w - 56);
        const yPos = midY - Math.sin(uPos) * 56;
        const slope = -Math.cos(uPos) * 56 * ((Math.PI * 2) / (w - 56));
        const dx = 65;

        ctx.strokeStyle = '#df4181';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(xPos - dx, yPos - slope * dx);
        ctx.lineTo(xPos + dx, yPos + slope * dx);
        ctx.stroke();

        ctx.fillStyle = '#35bdd8';
        ctx.beginPath();
        ctx.arc(xPos, yPos, 7, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#5e113a';
        ctx.font = '700 13px Nunito, sans-serif';
        ctx.fillText('Derivative = Steepness (Speedometer) at this exact dot', 28, 26);
      } else if (cur.highlight === 'integral' || cur.highlight === 'coeff') {
        const isMatched = cur.highlight === 'integral' || Math.floor(phase * 0.5) % 2 === 0;
        const steps = 42;
        const fillProgress = cur.highlight === 'integral' ? Math.min(1, (phase % 1.4)) : 1;
        const limit = Math.floor(steps * fillProgress);

        for (let i = 0; i < limit; i++) {
          const u = (i / steps) * Math.PI * 2;
          const x = 28 + (i / steps) * (w - 56);
          const sliceW = (w - 56) / steps - 1.5;
          const val =
            cur.highlight === 'integral'
              ? Math.sin(u) * 0.65 + 0.5
              : isMatched
              ? Math.cos(2 * u) * Math.cos(2 * u)
              : Math.cos(2 * u) * Math.cos(3 * u);
          const barH = val * 58;
          ctx.fillStyle = val >= 0 ? 'rgba(130, 226, 245, 0.72)' : 'rgba(223, 65, 129, 0.52)';
          ctx.fillRect(x, val >= 0 ? midY - barH : midY, sliceW, Math.abs(barH));
        }

        ctx.fillStyle = '#5e113a';
        ctx.font = '700 13px Nunito, sans-serif';
        ctx.fillText(
          cur.highlight === 'integral'
            ? 'Integral = Adding up tiny shaded slices of area'
            : isMatched
            ? 'Matching frequency (n = 2): All cyan positive area → Survives!'
            : 'Mismatched frequencies (2 vs 3): Cyan (+) cancels Rose (−) → 0!',
          28,
          26
        );
      } else {
        // Gentle building waves animation
        ctx.strokeStyle = '#df4181';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let px = 28; px <= w - 28; px += 2) {
          const u = ((px - 28) / (w - 56)) * Math.PI * 2 + phase * 1.4;
          const val = Math.sin(u) * 38 + Math.cos(2 * u) * 18 + Math.sin(3 * u) * 12;
          const py = midY - val;
          if (px === 28) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      phase += 0.008;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [cur.highlight]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Animated Highlighted Equation */}
      <div
        className="soft-box"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexWrap: 'wrap',
          gap: 6,
          fontSize: '1.2rem',
          padding: '22px 16px',
        }}
      >
        <span className={`eq-highlight ${cur.highlight === 'ft' ? 'active' : ''}`}>
          <MathBlock tex="f(t)" />
        </span>
        <span>=</span>
        <span className={`eq-highlight ${cur.highlight === 'sum' ? 'active' : ''}`}>
          <MathBlock tex="\sum_{n=1}^{\infty}" />
        </span>
        <span>(</span>
        <span className={`eq-highlight ${cur.highlight === 'weights' ? 'active' : ''}`}>
          <MathBlock tex="a_n" />
        </span>
        <span className={`eq-highlight ${cur.highlight === 'waves' ? 'active' : ''}`}>
          <MathBlock tex="\cos(n\omega t)" />
        </span>
        <span>+</span>
        <span className={`eq-highlight ${cur.highlight === 'weights' ? 'active' : ''}`}>
          <MathBlock tex="b_n" />
        </span>
        <span className={`eq-highlight ${cur.highlight === 'waves' ? 'active' : ''}`}>
          <MathBlock tex="\sin(n\omega t)" />
        </span>
        <span>)</span>
      </div>

      {subStep >= 7 && (
        <div
          className="soft-box fade-soft"
          style={{
            textAlign: 'center',
            background: 'var(--cyan-100)',
            borderColor: 'var(--cyan-400)',
          }}
        >
          <MathBlock
            display
            tex="a_n = \frac{2}{T}\int_0^T f(t)\cos(n\omega t)\,dt, \qquad b_n = \frac{2}{T}\int_0^T f(t)\sin(n\omega t)\,dt"
          />
        </div>
      )}

      <div className="sketch-frame">
        <canvas ref={canvasRef} width={860} height={195} style={{ width: '100%', display: 'block' }} />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.84rem', color: 'var(--ink-500)' }}>
        <span>
          Animated Walkthrough ({subStep + 1} / {MATH_STEPS.length})
        </span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="btn btn-soft"
            style={{ padding: '5px 12px', fontSize: '0.8rem' }}
            onClick={() => setPlaying((p) => !p)}
          >
            {playing ? <Pause size={13} /> : <Play size={13} />}
            {playing ? 'Pause Animation' : 'Resume Animation'}
          </button>
          <button
            type="button"
            className="btn btn-soft"
            style={{ padding: '5px 12px', fontSize: '0.8rem' }}
            onClick={() => {
              setSubStep(0);
              setPlaying(true);
            }}
          >
            <RotateCcw size={13} /> Replay Math
          </button>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Beat 7: Two Sets of Circles Bridge (1D wave -> X(t) and Y(t) Equations)    */
/* -------------------------------------------------------------------------- */
const Beat7TwoCircleExplain: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let raf = 0;
    let t = 0;
    const xHist: number[] = [];
    const yHist: number[] = [];

    const draw = () => {
      const c = canvasRef.current;
      if (!c) return;
      const ctx = c.getContext('2d')!;
      const w = c.width;
      const h = c.height;
      ctx.clearRect(0, 0, w, h);

      // Left: X spinning circle projecting downward wave
      const rX = 54;
      const cx1 = 150;
      const cy1 = 115;
      ctx.strokeStyle = '#82e2f5';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx1, cy1, rX, 0, Math.PI * 2);
      ctx.stroke();

      const px1 = cx1 + rX * Math.cos(t);
      const py1 = cy1 + rX * Math.sin(t);
      ctx.strokeStyle = '#13849c';
      ctx.beginPath();
      ctx.moveTo(cx1, cy1);
      ctx.lineTo(px1, py1);
      ctx.stroke();
      ctx.fillStyle = '#13849c';
      ctx.beginPath();
      ctx.arc(px1, py1, 5, 0, Math.PI * 2);
      ctx.fill();

      // Right: Y spinning circle projecting wave
      const rY = 54;
      const cx2 = 520;
      const cy2 = 115;
      ctx.strokeStyle = '#f49ca6';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx2, cy2, rY, 0, Math.PI * 2);
      ctx.stroke();

      const px2 = cx2 + rY * Math.cos(2 * t);
      const py2 = cy2 + rY * Math.sin(2 * t);
      ctx.strokeStyle = '#df4181';
      ctx.beginPath();
      ctx.moveTo(cx2, cy2);
      ctx.lineTo(px2, py2);
      ctx.stroke();
      ctx.fillStyle = '#df4181';
      ctx.beginPath();
      ctx.arc(px2, py2, 5, 0, Math.PI * 2);
      ctx.fill();

      xHist.unshift(px1 - cx1);
      yHist.unshift(py2 - cy2);
      if (xHist.length > 150) xHist.pop();
      if (yHist.length > 150) yHist.pop();

      // Unrolled X wave
      ctx.strokeStyle = '#13849c';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      xHist.forEach((v, i) => {
        const x = 235 + i * 1.1;
        const y = cy1 + v * 0.85;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Unrolled Y wave
      ctx.strokeStyle = '#df4181';
      ctx.beginPath();
      yHist.forEach((v, i) => {
        const x = 605 + i * 1.1;
        const y = cy2 + v * 0.85;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      ctx.fillStyle = '#13849c';
      ctx.font = '800 13px Nunito, sans-serif';
      ctx.fillText('Circle Set 1 → x(t) wave', 110, 34);
      ctx.fillStyle = '#df4181';
      ctx.fillText('Circle Set 2 → y(t) wave', 480, 34);

      t += 0.03;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div className="sketch-frame">
        <canvas ref={canvasRef} width={860} height={220} style={{ width: '100%', display: 'block' }} />
      </div>

      <div className="grid-2">
        <div className="soft-box" style={{ borderLeft: '4px solid var(--cyan-500)' }}>
          <strong style={{ color: 'var(--cyan-700)' }}>Left & Right Equation: x(t)</strong>
          <MathBlock display tex="x(t) = \sum_{n=1}^{N} R_{x,n}\cos(n t + \phi_{x,n})" />
        </div>
        <div className="soft-box" style={{ borderLeft: '4px solid var(--rose-600)' }}>
          <strong style={{ color: 'var(--rose-600)' }}>Up & Down Equation: y(t)</strong>
          <MathBlock display tex="y(t) = \sum_{n=1}^{N} R_{y,n}\cos(n t + \phi_{y,n})" />
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Beat 8: Cute Cat Drawn by Two Sets of Circles                              */
/* -------------------------------------------------------------------------- */
const Beat8CatTwoCircles: React.FC = () => {
  const [circleCount, setCircleCount] = useState(28);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const dft = useMemo(() => {
    const catPts = getCatOutlinePoints(240);
    return computeTwoAxisDFT(catPts, 70);
  }, []);

  useEffect(() => {
    let raf = 0;
    let t = 0;
    const trail: Point2D[] = [];

    const draw = () => {
      const c = canvasRef.current;
      if (!c) return;
      const ctx = c.getContext('2d')!;
      const w = c.width;
      const h = c.height;
      ctx.clearRect(0, 0, w, h);

      const scale = 0.86;
      const originX = 460;
      const originY = 235;

      // Top chain: X circles
      let xTipX = originX + dft.dc.x * scale;
      let xTipY = 74;
      const nx = Math.min(circleCount, dft.xEpicycles.length);
      for (let i = 0; i < nx; i++) {
        const ep = dft.xEpicycles[i];
        const r = ep.amp * scale;
        const ang = ep.freq * t + ep.phase;
        const px = xTipX;
        const py = xTipY;
        if (r > 0.8) {
          ctx.strokeStyle = 'rgba(53, 189, 216, 0.35)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        xTipX += r * Math.cos(ang);
        xTipY += r * Math.sin(ang);
        if (r > 1.2) {
          ctx.strokeStyle = '#13849c';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(xTipX, xTipY);
          ctx.stroke();
        }
      }

      // Left chain: Y circles
      let yTipX = 145;
      let yTipY = originY + dft.dc.y * scale;
      const ny = Math.min(circleCount, dft.yEpicycles.length);
      for (let i = 0; i < ny; i++) {
        const ep = dft.yEpicycles[i];
        const r = ep.amp * scale;
        const ang = ep.freq * t + ep.phase + Math.PI / 2;
        const px = yTipX;
        const py = yTipY;
        if (r > 0.8) {
          ctx.strokeStyle = 'rgba(223, 65, 129, 0.32)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        yTipX += r * Math.cos(ang);
        yTipY += r * Math.sin(ang);
        if (r > 1.2) {
          ctx.strokeStyle = '#df4181';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(yTipX, yTipY);
          ctx.stroke();
        }
      }

      // Pen intersection
      const pen = { x: xTipX, y: yTipY };
      trail.push(pen);
      if (trail.length > 260) trail.shift();

      ctx.strokeStyle = 'rgba(19, 132, 156, 0.45)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(xTipX, xTipY);
      ctx.lineTo(pen.x, pen.y);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(223, 65, 129, 0.45)';
      ctx.beginPath();
      ctx.moveTo(yTipX, yTipY);
      ctx.lineTo(pen.x, pen.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Cat outline trail
      if (trail.length > 1) {
        ctx.strokeStyle = '#5e113a';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        trail.forEach((p, idx) => {
          if (idx === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.stroke();
      }

      ctx.fillStyle = '#df4181';
      ctx.beginPath();
      ctx.arc(pen.x, pen.y, 5, 0, Math.PI * 2);
      ctx.fill();

      t += 0.025;
      if (t >= Math.PI * 2) t -= Math.PI * 2;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [dft, circleCount]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="sketch-frame">
        <canvas ref={canvasRef} width={860} height={385} style={{ width: '100%', display: 'block' }} />
      </div>

      <div className="soft-box" style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <strong style={{ fontSize: '0.92rem', color: 'var(--plum-900)' }}>
          Circles drawing the cat: {circleCount} per axis
        </strong>
        <input
          type="range"
          min={2}
          max={60}
          value={circleCount}
          onChange={(e) => setCircleCount(Number(e.target.value))}
          style={{ flex: 1, minWidth: 180 }}
        />
      </div>
    </div>
  );
};
