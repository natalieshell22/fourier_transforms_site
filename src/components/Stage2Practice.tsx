import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, HelpCircle, RotateCcw } from 'lucide-react';
import { CuteCatBadge } from './CuteCatBadge';
import {
  computeShapeSimilarity,
  computeWaveSimilarity,
  evaluatePeriodicWave,
  evaluateTwoAxisPoint,
  PeriodicWaveTerm,
  Point2D,
  RealEpicycle,
} from '../utils/fourierMath';

interface Stage2PracticeProps {
  onAdvanceStage3: () => void;
}

const DEG = Math.PI / 180;
const OFFSET_OPTIONS = [0, 90, 180, 270];

interface QuizFunctionItem {
  kind: 'function';
  title: string;
  hint: string;
  target: PeriodicWaveTerm[];
  fixedFreqs: number[]; // Frequencies are pre-set for the user!
  showCosine: boolean[];
  showSine: boolean[];
}

interface QuizCircleItem {
  kind: 'circle';
  title: string;
  hint: string;
  targetX: RealEpicycle[];
  targetY: RealEpicycle[];
}

type QuizItem = QuizFunctionItem | QuizCircleItem;

const EXAMPLE_ITEM: QuizFunctionItem = {
  kind: 'function',
  title: 'Warm-Up Example: Simple Hill & Valley',
  hint: 'Look at the dashed pink wave: it starts at 0, rises up to 1.5, and dips once. Try sliding the 1-peak sine height up to 1.5!',
  target: [{ freq: 1, a: 0, b: 1.5 }],
  fixedFreqs: [1],
  showCosine: [false],
  showSine: [true],
};

const POP_QUIZ: QuizItem[] = [
  {
    kind: 'function',
    title: 'Two-Peak Wave',
    hint: 'The dashed wave seems to start right at its peak on the left edge and has 2 full peaks across the screen. Try sliding the 2-peak cosine up to 1.0!',
    target: [{ freq: 2, a: 1.0, b: 0 }],
    fixedFreqs: [2],
    showCosine: [true],
    showSine: [true],
  },
  {
    kind: 'function',
    title: 'Flat-Top Wave',
    hint: 'This wave has 1 main arch plus a gentle 3-peak ripple that flattens the top! Try boosting the 1-peak sine (1.5) and adding a small 3-peak sine (0.5).',
    target: [
      { freq: 1, a: 0, b: 1.5 },
      { freq: 3, a: 0, b: 0.5 },
    ],
    fixedFreqs: [1, 3],
    showCosine: [false, false],
    showSine: [true, true],
  },
  {
    kind: 'circle',
    title: 'Wide Oval',
    hint: 'It is twice as wide left-to-right as it is tall! Make the X circle larger (120) and the Y circle smaller (60), with Y offset at 270°.',
    targetX: [{ freq: 1, amp: 120, phase: 0 }],
    targetY: [{ freq: 1, amp: 60, phase: 270 * DEG }],
  },
  {
    kind: 'circle',
    title: 'Figure-Eight',
    hint: 'Notice it goes left-right once while bobbing up-down twice! Keep both circle sizes around 100, with X offset at 0° and Y offset at 270°.',
    targetX: [{ freq: 1, amp: 100, phase: 0 }],
    targetY: [{ freq: 2, amp: 100, phase: 270 * DEG }],
  },
  {
    kind: 'circle',
    title: 'Crescent Moon',
    hint: 'Start with a gentle circle (X circle 1 size 80 at 0°, Y circle size 100 at 270°), then add a little nudge from X circle 2 (size 40 at 0°) to bend it into a crescent!',
    targetX: [
      { freq: 1, amp: 80, phase: 0 },
      { freq: 2, amp: 40, phase: 0 },
    ],
    targetY: [{ freq: 1, amp: 100, phase: 270 * DEG }],
  },
];

export const Stage2Practice: React.FC<Stage2PracticeProps> = ({ onAdvanceStage3 }) => {
  const [screen, setScreen] = useState<'intro' | 'example' | 'quiz' | 'done'>('intro');
  const [quizIdx, setQuizIdx] = useState(0);
  const [showHint, setShowHint] = useState(false);

  const activeItem: QuizItem = screen === 'example' ? EXAMPLE_ITEM : POP_QUIZ[quizIdx];

  // User editable state (reset whenever activeItem changes)
  const [userTerms, setUserTerms] = useState<PeriodicWaveTerm[]>([]);
  const [userX, setUserX] = useState<RealEpicycle[]>([]);
  const [userY, setUserY] = useState<RealEpicycle[]>([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setShowHint(false);
    if (activeItem.kind === 'function') {
      setUserTerms(
        activeItem.fixedFreqs.map((f) => ({
          freq: f,
          a: 0,
          b: 0.5,
        }))
      );
    } else {
      // Exact bare minimum circles needed, with speeds pre-set!
      setUserX(
        activeItem.targetX.map((t, idx) => ({
          freq: t.freq,
          amp: idx === 0 ? 80 : 20,
          phase: 0,
        }))
      );
      setUserY(
        activeItem.targetY.map((t) => ({
          freq: t.freq,
          amp: 80,
          phase: 270 * DEG,
        }))
      );
    }
  }, [activeItem]);

  // Quiet internal check (no percentage shown to user!)
  const isMatched = useMemo(() => {
    const N = 120;
    if (activeItem.kind === 'function') {
      const tVals: number[] = [];
      const uVals: number[] = [];
      for (let i = 0; i < N; i++) {
        const t = (i / N) * Math.PI * 2;
        tVals.push(evaluatePeriodicWave(activeItem.target, t));
        uVals.push(evaluatePeriodicWave(userTerms, t));
      }
      return computeWaveSimilarity(tVals, uVals) >= 90;
    } else {
      const tPts: Point2D[] = [];
      const uPts: Point2D[] = [];
      for (let i = 0; i < N; i++) {
        const t = (i / N) * Math.PI * 2;
        tPts.push(evaluateTwoAxisPoint(activeItem.targetX, activeItem.targetY, t));
        uPts.push(evaluateTwoAxisPoint(userX, userY, t));
      }
      return computeShapeSimilarity(tPts, uPts) >= 90;
    }
  }, [activeItem, userTerms, userX, userY]);

  // Gentle animation loop
  useEffect(() => {
    if (screen !== 'example' && screen !== 'quiz') return undefined;
    let raf = 0;
    let tAnim = 0;

    const draw = () => {
      const c = canvasRef.current;
      if (!c) return;
      const ctx = c.getContext('2d')!;
      const w = c.width;
      const h = c.height;
      ctx.clearRect(0, 0, w, h);

      if (activeItem.kind === 'function') {
        const midY = h / 2;
        const ampScale = 52;
        const padX = 28;
        const plotW = w - padX * 2;

        ctx.strokeStyle = '#f0dde3';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(padX, midY);
        ctx.lineTo(w - padX, midY);
        ctx.stroke();

        // Dashed target curve
        ctx.save();
        ctx.setLineDash([7, 6]);
        ctx.strokeStyle = '#f49ca6';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        for (let px = 0; px <= plotW; px += 2) {
          const u = (px / plotW) * Math.PI * 2;
          const y = midY - evaluatePeriodicWave(activeItem.target, u) * ampScale;
          if (px === 0) ctx.moveTo(padX + px, y);
          else ctx.lineTo(padX + px, y);
        }
        ctx.stroke();
        ctx.restore();

        // User wave
        ctx.strokeStyle = '#13849c';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        for (let px = 0; px <= plotW; px += 2) {
          const u = (px / plotW) * Math.PI * 2;
          const y = midY - evaluatePeriodicWave(userTerms, u) * ampScale;
          if (px === 0) ctx.moveTo(padX + px, y);
          else ctx.lineTo(padX + px, y);
        }
        ctx.stroke();

        // Gentle moving tracer dot
        const dotX = padX + ((tAnim % (Math.PI * 2)) / (Math.PI * 2)) * plotW;
        const dotY = midY - evaluatePeriodicWave(userTerms, tAnim) * ampScale;
        ctx.fillStyle = '#df4181';
        ctx.beginPath();
        ctx.arc(dotX, dotY, 6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Two-circle shape animation
        const scale = 0.85;
        const cx = 305;
        const cy = 225;

        // Dashed target outline
        ctx.save();
        ctx.setLineDash([6, 6]);
        ctx.strokeStyle = '#f49ca6';
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let i = 0; i <= 180; i++) {
          const u = (i / 180) * Math.PI * 2;
          const pt = evaluateTwoAxisPoint(activeItem.targetX, activeItem.targetY, u);
          const sx = cx + pt.x * scale;
          const sy = cy + pt.y * scale;
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.restore();

        // User full curve
        ctx.strokeStyle = '#13849c';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        for (let i = 0; i <= 180; i++) {
          const u = (i / 180) * Math.PI * 2;
          const pt = evaluateTwoAxisPoint(userX, userY, u);
          const sx = cx + pt.x * scale;
          const sy = cy + pt.y * scale;
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();

        // Top X-epicycle chain
        let xChainX = cx;
        let xChainY = 64;
        for (const cItem of userX) {
          if (cItem.amp <= 0) continue;
          const r = cItem.amp * scale * 0.45;
          const ang = cItem.freq * tAnim + cItem.phase;
          const px = xChainX;
          const py = xChainY;
          ctx.strokeStyle = 'rgba(53, 189, 216, 0.35)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.stroke();

          xChainX += cItem.amp * scale * Math.cos(ang);
          xChainY += r * Math.sin(ang);
          ctx.strokeStyle = '#13849c';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(xChainX, xChainY);
          ctx.stroke();
        }

        // Left Y-epicycle chain
        let yChainX = 68;
        let yChainY = cy;
        for (const cItem of userY) {
          if (cItem.amp <= 0) continue;
          const r = cItem.amp * scale * 0.45;
          const ang = cItem.freq * tAnim + cItem.phase + Math.PI / 2;
          const px = yChainX;
          const py = yChainY;
          ctx.strokeStyle = 'rgba(223, 65, 129, 0.32)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.stroke();

          yChainX += r * Math.cos(ang);
          yChainY += cItem.amp * scale * Math.sin(ang);
          ctx.strokeStyle = '#df4181';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(yChainX, yChainY);
          ctx.stroke();
        }

        const penPt = evaluateTwoAxisPoint(userX, userY, tAnim);
        const penX = cx + penPt.x * scale;
        const penY = cy + penPt.y * scale;

        ctx.strokeStyle = 'rgba(94, 17, 58, 0.25)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(xChainX, xChainY);
        ctx.lineTo(penX, penY);
        ctx.moveTo(yChainX, yChainY);
        ctx.lineTo(penX, penY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#df4181';
        ctx.beginPath();
        ctx.arc(penX, penY, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      tAnim += 0.025;
      if (tAnim >= Math.PI * 2) tAnim -= Math.PI * 2;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [screen, activeItem, userTerms, userX, userY]);

  if (screen === 'intro') {
    return (
      <section className="cozy-card fade-soft" style={{ textAlign: 'center', padding: '48px 28px' }}>
        <div className="float-gentle" style={{ marginBottom: 14 }}>
          <CuteCatBadge size={64} />
        </div>
        <h2 style={{ fontSize: '2rem', color: 'var(--plum-900)' }}>
          Let’s practice! 5 question pop quiz
        </h2>
        <p style={{ color: 'var(--ink-700)', maxWidth: 520, margin: '12px auto 26px', fontSize: '1.04rem' }}>
          We will try one tiny warm-up example together first, then 5 gentle puzzles where you line up the
          waves and spinning circles!
        </p>
        <button
          type="button"
          className="btn btn-primary"
          style={{ padding: '12px 28px', fontSize: '1rem' }}
          onClick={() => setScreen('example')}
        >
          See Warm-Up Example <ArrowRight size={18} />
        </button>
      </section>
    );
  }

  if (screen === 'done') {
    return (
      <section className="cozy-card fade-soft" style={{ textAlign: 'center', padding: '48px 28px' }}>
        <div className="float-gentle" style={{ marginBottom: 14 }}>
          <CuteCatBadge size={68} />
        </div>
        <h2 style={{ fontSize: '1.9rem', color: 'var(--plum-900)' }}>
          Purr-fect work! Quiz Complete
        </h2>
        <p style={{ color: 'var(--ink-700)', maxWidth: 520, margin: '12px auto 26px', fontSize: '1.04rem' }}>
          You just reconstructed periodic waves and two-circle drawings by hand. Ready to turn your own
          drawings or selfies into Fourier circles?
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-soft"
            onClick={() => {
              setQuizIdx(0);
              setScreen('quiz');
            }}
          >
            <RotateCcw size={16} /> Try Quiz Again
          </button>
          <button type="button" className="btn btn-primary" onClick={onAdvanceStage3}>
            Go to Stage 3: Create <ArrowRight size={18} />
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="cozy-card fade-soft">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <CuteCatBadge size={34} />
        <div>
          <h2 style={{ fontSize: '1.45rem', color: 'var(--plum-900)' }}>{activeItem.title}</h2>
          <div style={{ fontSize: '0.88rem', color: 'var(--ink-500)' }}>
            Match the blue line to the dashed pink target!
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        {/* Left: Gentle Light Canvas + Hint */}
        <div>
          <div className="sketch-frame">
            <canvas ref={canvasRef} width={540} height={370} style={{ width: '100%', display: 'block' }} />
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 12, alignItems: 'center', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-soft" onClick={() => setShowHint((h) => !h)}>
              <HelpCircle size={16} /> {showHint ? 'Hide Hint' : 'Show Friendly Hint'}
            </button>

            {isMatched && (
              <span
                className="fade-soft"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  color: 'var(--cyan-700)',
                  fontWeight: 800,
                }}
              >
                <CheckCircle2 size={18} /> Nice match!
              </span>
            )}
          </div>

          {showHint && (
            <div className="soft-box fade-soft" style={{ marginTop: 10, fontSize: '0.94rem', color: 'var(--plum-900)' }}>
              {activeItem.hint}
            </div>
          )}
        </div>

        {/* Right: Simple Bare-Minimum Controls (Frequencies & Speeds Locked!) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {activeItem.kind === 'function' ? (
            <>
              {userTerms.map((term, idx) => (
                <div key={term.freq} className="soft-box" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ fontWeight: 800, color: 'var(--plum-800)' }}>
                    {term.freq}-Peak Wave (Frequency set to {term.freq})
                  </div>

                  {activeItem.showCosine[idx] && (
                    <label style={{ fontSize: '0.88rem', fontWeight: 700 }}>
                      Cosine Height: <span style={{ color: 'var(--rose-600)' }}>{term.a.toFixed(1)}</span>
                      <input
                        type="range"
                        min={-2}
                        max={2}
                        step={0.5}
                        value={term.a}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setUserTerms((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, a: val } : it))
                          );
                        }}
                        style={{ width: '100%', marginTop: 4 }}
                      />
                    </label>
                  )}

                  {activeItem.showSine[idx] && (
                    <label style={{ fontSize: '0.88rem', fontWeight: 700 }}>
                      Sine Height: <span style={{ color: 'var(--rose-600)' }}>{term.b.toFixed(1)}</span>
                      <input
                        type="range"
                        min={-2}
                        max={2}
                        step={0.5}
                        value={term.b}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setUserTerms((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, b: val } : it))
                          );
                        }}
                        style={{ width: '100%', marginTop: 4 }}
                      />
                    </label>
                  )}
                </div>
              ))}
            </>
          ) : (
            <>
              {/* X-Circles (Exact Bare Minimum) */}
              <div className="soft-box" style={{ borderLeft: '4px solid var(--cyan-500)', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <strong style={{ color: 'var(--cyan-700)' }}>X Circles (Left & Right)</strong>
                {userX.map((c, idx) => {
                  const deg = Math.round(((c.phase / DEG) % 360 + 360) % 360);
                  return (
                    <div key={idx} style={{ paddingTop: idx > 0 ? 8 : 0, borderTop: idx > 0 ? '1px solid var(--border-soft)' : 'none' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', fontWeight: 700, marginBottom: 4 }}>
                        <span>Circle {idx + 1} · Speed fixed at {c.freq}x</span>
                        <select
                          aria-label={`X Circle ${idx + 1} Offset`}
                          value={OFFSET_OPTIONS.includes(deg) ? deg : 0}
                          onChange={(e) => {
                            const p = Number(e.target.value) * DEG;
                            setUserX((prev) => prev.map((it, i) => (i === idx ? { ...it, phase: p } : it)));
                          }}
                          style={{ borderRadius: 8, padding: '2px 8px', border: '1px solid var(--border-med)' }}
                        >
                          {OFFSET_OPTIONS.map((o) => (
                            <option key={o} value={o}>
                              Offset {o}°
                            </option>
                          ))}
                        </select>
                      </div>
                      <label style={{ fontSize: '0.84rem' }}>
                        Circle Size: <strong>{c.amp}</strong>
                        <input
                          type="range"
                          min={20}
                          max={140}
                          step={20}
                          value={c.amp}
                          onChange={(e) => {
                            const amp = Number(e.target.value);
                            setUserX((prev) => prev.map((it, i) => (i === idx ? { ...it, amp } : it)));
                          }}
                          style={{ width: '100%' }}
                        />
                      </label>
                    </div>
                  );
                })}
              </div>

              {/* Y-Circles (Exact Bare Minimum) */}
              <div className="soft-box" style={{ borderLeft: '4px solid var(--rose-600)', display: 'flex', flexDirection: 'column', gap: 12 }}>
                <strong style={{ color: 'var(--rose-600)' }}>Y Circles (Up & Down)</strong>
                {userY.map((c, idx) => {
                  const deg = Math.round(((c.phase / DEG) % 360 + 360) % 360);
                  return (
                    <div key={idx} style={{ paddingTop: idx > 0 ? 8 : 0, borderTop: idx > 0 ? '1px solid var(--border-soft)' : 'none' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', fontWeight: 700, marginBottom: 4 }}>
                        <span>Circle {idx + 1} · Speed fixed at {c.freq}x</span>
                        <select
                          aria-label={`Y Circle ${idx + 1} Offset`}
                          value={OFFSET_OPTIONS.includes(deg) ? deg : 0}
                          onChange={(e) => {
                            const p = Number(e.target.value) * DEG;
                            setUserY((prev) => prev.map((it, i) => (i === idx ? { ...it, phase: p } : it)));
                          }}
                          style={{ borderRadius: 8, padding: '2px 8px', border: '1px solid var(--border-med)' }}
                        >
                          {OFFSET_OPTIONS.map((o) => (
                            <option key={o} value={o}>
                              Offset {o}°
                            </option>
                          ))}
                        </select>
                      </div>
                      <label style={{ fontSize: '0.84rem' }}>
                        Circle Size: <strong>{c.amp}</strong>
                        <input
                          type="range"
                          min={20}
                          max={140}
                          step={20}
                          value={c.amp}
                          onChange={(e) => {
                            const amp = Number(e.target.value);
                            setUserY((prev) => prev.map((it, i) => (i === idx ? { ...it, amp } : it)));
                          }}
                          style={{ width: '100%' }}
                        />
                      </label>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* Action Button */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
            {screen === 'example' ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setQuizIdx(0);
                  setScreen('quiz');
                }}
              >
                Start Pop Quiz <ArrowRight size={16} />
              </button>
            ) : quizIdx < POP_QUIZ.length - 1 ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setQuizIdx((i) => i + 1)}
              >
                Next <ArrowRight size={16} />
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setScreen('done')}
              >
                Finish Quiz <ArrowRight size={16} />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
