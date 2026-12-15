import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Image as ImageIcon,
  Pencil,
  RotateCcw,
  Sparkles,
  Upload,
} from 'lucide-react';
import { CuteCatBadge } from './CuteCatBadge';
import {
  computeTwoAxisDFT,
  evaluateTwoAxisPoint,
  normalizePoints,
  parameterizePenUpStrokes,
  Point2D,
  TwoAxisFourierResult,
} from '../utils/fourierMath';

type InputTab = 'draw' | 'upload' | 'webcam';
type Stage3Phase = 'input' | 'prompt' | 'user_try' | 'compare';

interface ExtractResponse {
  points: Point2D[];
  outline_preview_url: string;
  face_detected: boolean;
}

const CIRCLE_STEPS = [1, 5, 10, 100];

/** Clean built-in sample portrait (face & hair only) for quick testing */
function createSamplePortraitUrl(): string {
  const c = document.createElement('canvas');
  c.width = 300;
  c.height = 300;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fffaf8';
  ctx.fillRect(0, 0, 300, 300);

  // Back hair silhouette
  ctx.fillStyle = '#5e113a';
  ctx.beginPath();
  ctx.ellipse(150, 138, 78, 92, 0, 0, Math.PI * 2);
  ctx.fill();

  // Face oval
  ctx.fillStyle = '#fde4dc';
  ctx.strokeStyle = '#36192a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(150, 148, 52, 66, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Bangs / front hair
  ctx.fillStyle = '#5e113a';
  ctx.beginPath();
  ctx.moveTo(96, 126);
  ctx.quadraticCurveTo(132, 86, 156, 108);
  ctx.quadraticCurveTo(182, 84, 204, 126);
  ctx.quadraticCurveTo(192, 72, 150, 68);
  ctx.quadraticCurveTo(108, 72, 96, 126);
  ctx.fill();

  // Eyes & smile
  ctx.fillStyle = '#36192a';
  ctx.beginPath();
  ctx.arc(130, 146, 5, 0, Math.PI * 2);
  ctx.arc(170, 146, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#df4181';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(150, 168, 16, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  return c.toDataURL('image/png');
}

export const Stage3Implement: React.FC = () => {
  const [inputTab, setInputTab] = useState<InputTab>('draw');
  const [phase, setPhase] = useState<Stage3Phase>('input');

  // Drawing pad state
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [strokes, setStrokes] = useState<Point2D[][]>([]);
  const isDrawingRef = useRef(false);

  // Upload & Webcam state
  const [sourceImageUrl, setSourceImageUrl] = useState('');
  const [outlinePreviewUrl, setOutlinePreviewUrl] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractError, setExtractError] = useState('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [capturedSelfieUrl, setCapturedSelfieUrl] = useState('');

  // Extracted trajectory (with pen-up/pen-down flags!)
  const [outlinePoints, setOutlinePoints] = useState<Point2D[]>([]);

  // User trial circle count ONLY
  const [userCircleCount, setUserCircleCount] = useState(12);

  // One-by-one comparison step index (0 -> 1 circle, 1 -> 5, 2 -> 10, 3 -> 100)
  const [compareStepIdx, setCompareStepIdx] = useState(0);

  const stopWebcam = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (inputTab !== 'webcam') stopWebcam();
    return () => stopWebcam();
  }, [inputTab]);

  // Drawing pad render
  useEffect(() => {
    const c = drawCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, c.width, c.height);

    ctx.strokeStyle = '#5e113a';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    strokes.forEach((stroke) => {
      if (stroke.length < 2) return;
      ctx.beginPath();
      stroke.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();
    });
  }, [strokes]);

  const getPadPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point2D => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * e.currentTarget.width) / rect.width,
      y: ((e.clientY - rect.top) * e.currentTarget.height) / rect.height,
    };
  };

  const handleDrawFinish = () => {
    const pts = normalizePoints(parameterizePenUpStrokes(strokes, 560), 145);
    if (!pts.length) return;
    setOutlinePoints(pts);
    setSourceImageUrl('');
    setOutlinePreviewUrl('');
    setPhase('prompt');
  };

  const runNeuralExtraction = async (imageDataUrl: string) => {
    setIsExtracting(true);
    setExtractError('');
    try {
      const res = await fetch('/api/extract-outline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: imageDataUrl,
          sensitivity: 0.5,
          portraitFocus: true,
          numSamples: 640,
        }),
      });
      const data = (await res.json()) as ExtractResponse & { error?: string };
      if (!res.ok || data.error) {
        throw new Error(data.error || `Server error (${res.status})`);
      }
      setSourceImageUrl(imageDataUrl);
      setOutlinePoints(data.points);
      setOutlinePreviewUrl(data.outline_preview_url);
      setPhase('prompt');
    } catch (err) {
      setExtractError(err instanceof Error ? err.message : 'Could not extract outline');
    } finally {
      setIsExtracting(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setSourceImageUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const startWebcam = async () => {
    setCameraError('');
    setCapturedSelfieUrl('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      window.setTimeout(() => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      }, 60);
    } catch (err) {
      setCameraError(
        err instanceof Error
          ? `Camera unavailable: ${err.message}. You can upload a photo or draw instead!`
          : 'Camera unavailable.'
      );
    }
  };

  const captureSelfie = () => {
    const video = videoRef.current;
    if (!video) return;
    const c = document.createElement('canvas');
    c.width = video.videoWidth || 480;
    c.height = video.videoHeight || 360;
    const ctx = c.getContext('2d')!;
    ctx.translate(c.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, c.width, c.height);
    setCapturedSelfieUrl(c.toDataURL('image/png'));
    stopWebcam();
  };

  const twoAxisDFT = useMemo<TwoAxisFourierResult>(
    () => computeTwoAxisDFT(outlinePoints, 140),
    [outlinePoints]
  );

  return (
    <section className="cozy-card fade-soft">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <CuteCatBadge size={36} />
          <div>
            <h2 style={{ fontSize: '1.45rem', color: 'var(--plum-900)' }}>
              Draw with Fourier Circles
            </h2>
            <div style={{ fontSize: '0.88rem', color: 'var(--ink-500)' }}>
              Make a drawing, upload a picture, or snap a selfie!
            </div>
          </div>
        </div>

        {phase !== 'input' && (
          <button type="button" className="btn btn-soft" onClick={() => setPhase('input')}>
            <RotateCcw size={15} /> Start Over
          </button>
        )}
      </div>

      {/* Phase 1: Input Choice */}
      {phase === 'input' && (
        <div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 18 }}>
            <button
              type="button"
              className={`btn ${inputTab === 'draw' ? 'btn-primary' : 'btn-soft'}`}
              onClick={() => setInputTab('draw')}
            >
              <Pencil size={15} /> Make a Drawing
            </button>
            <button
              type="button"
              className={`btn ${inputTab === 'upload' ? 'btn-primary' : 'btn-soft'}`}
              onClick={() => setInputTab('upload')}
            >
              <ImageIcon size={15} /> Submit a Picture
            </button>
            <button
              type="button"
              className={`btn ${inputTab === 'webcam' ? 'btn-primary' : 'btn-soft'}`}
              onClick={() => setInputTab('webcam')}
            >
              <Camera size={15} /> Take a Selfie
            </button>
          </div>

          {inputTab === 'draw' && (
            <div className="grid-2" style={{ alignItems: 'center' }}>
              <div>
                <p style={{ color: 'var(--ink-700)', fontSize: '1rem' }}>
                  Sketch anything you like! Feel free to lift your pen between strokes—our two sets of
                  circles know how to lift the pen and move smoothly to the next line.
                </p>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
                  <button
                    type="button"
                    className="btn btn-soft"
                    disabled={!strokes.length}
                    onClick={() => setStrokes((s) => s.slice(0, -1))}
                  >
                    Undo
                  </button>
                  <button
                    type="button"
                    className="btn btn-soft"
                    disabled={!strokes.length}
                    onClick={() => setStrokes([])}
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={!strokes.some((s) => s.length >= 2)}
                    onClick={handleDrawFinish}
                  >
                    <Sparkles size={16} /> Turn into Circles
                  </button>
                </div>
              </div>

              <div className="sketch-frame">
                <canvas
                  ref={drawCanvasRef}
                  width={500}
                  height={350}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    isDrawingRef.current = true;
                    setStrokes((prev) => [...prev, [getPadPoint(e)]]);
                  }}
                  onPointerMove={(e) => {
                    if (!isDrawingRef.current) return;
                    const pt = getPadPoint(e);
                    setStrokes((prev) => {
                      const last = prev[prev.length - 1];
                      const prevPt = last?.[last.length - 1];
                      if (prevPt && Math.hypot(pt.x - prevPt.x, pt.y - prevPt.y) < 3) return prev;
                      return [...prev.slice(0, -1), [...(last ?? []), pt]];
                    });
                  }}
                  onPointerUp={() => {
                    isDrawingRef.current = false;
                  }}
                  style={{ width: '100%', display: 'block', touchAction: 'none', cursor: 'crosshair' }}
                />
              </div>
            </div>
          )}

          {inputTab === 'upload' && (
            <div className="grid-2" style={{ alignItems: 'center' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <p style={{ color: 'var(--ink-700)', fontSize: '0.98rem', margin: 0 }}>
                  Upload a picture! For portraits, we focus on the hair and face outlines so the circles
                  draw a clean, recognizable sketch.
                </p>

                <label
                  className="btn btn-soft"
                  style={{ justifyContent: 'center', borderStyle: 'dashed', padding: '12px 18px' }}
                >
                  <Upload size={16} /> Choose Image File
                  <input type="file" accept="image/*" onChange={handleFileUpload} style={{ display: 'none' }} />
                </label>

                <button
                  type="button"
                  className="btn btn-soft"
                  onClick={() => setSourceImageUrl(createSamplePortraitUrl())}
                >
                  Try Sample Portrait
                </button>

                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!sourceImageUrl || isExtracting}
                  onClick={() => runNeuralExtraction(sourceImageUrl)}
                >
                  <Sparkles size={16} /> {isExtracting ? 'Finding Edges...' : 'Find Outline'}
                </button>

                {extractError && (
                  <div style={{ color: 'var(--rose-600)', fontWeight: 700, fontSize: '0.88rem' }}>
                    {extractError}
                  </div>
                )}
              </div>

              <div className="sketch-frame" style={{ minHeight: 300, display: 'grid', placeItems: 'center', padding: 14 }}>
                {sourceImageUrl ? (
                  <img src={sourceImageUrl} alt="Preview" style={{ maxWidth: '100%', maxHeight: 280, borderRadius: 12 }} />
                ) : (
                  <span style={{ color: 'var(--ink-500)' }}>Your image preview will appear here</span>
                )}
              </div>
            </div>
          )}

          {inputTab === 'webcam' && (
            <div className="grid-2" style={{ alignItems: 'center' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <p style={{ color: 'var(--ink-700)', fontSize: '0.98rem', margin: 0 }}>
                  Snap a selfie and our edge finder will trace your face and hair into clean lines for
                  Fourier circles!
                </p>

                {!cameraActive && (
                  <button type="button" className="btn btn-primary" onClick={startWebcam}>
                    <Camera size={16} /> {capturedSelfieUrl ? 'Retake Selfie' : 'Open Webcam'}
                  </button>
                )}

                {cameraActive && (
                  <button type="button" className="btn btn-cyan" onClick={captureSelfie}>
                    <Camera size={16} /> Snap Selfie
                  </button>
                )}

                {capturedSelfieUrl && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={isExtracting}
                    onClick={() => runNeuralExtraction(capturedSelfieUrl)}
                  >
                    <Upload size={16} /> {isExtracting ? 'Finding Face & Hair...' : 'Upload & Find Outline'}
                  </button>
                )}

                {cameraError && (
                  <div style={{ color: 'var(--rose-600)', fontWeight: 700, fontSize: '0.88rem' }}>
                    {cameraError}
                  </div>
                )}
                {extractError && (
                  <div style={{ color: 'var(--rose-600)', fontWeight: 700, fontSize: '0.88rem' }}>
                    {extractError}
                  </div>
                )}
              </div>

              <div className="sketch-frame" style={{ minHeight: 300, display: 'grid', placeItems: 'center', padding: 14 }}>
                {cameraActive ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    style={{ width: '100%', maxHeight: 280, borderRadius: 12, transform: 'scaleX(-1)' }}
                  />
                ) : capturedSelfieUrl ? (
                  <img src={capturedSelfieUrl} alt="Selfie" style={{ maxWidth: '100%', maxHeight: 280, borderRadius: 12 }} />
                ) : (
                  <span style={{ color: 'var(--ink-500)' }}>Camera preview appears here</span>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Phase 2: Clean Outline Ready + Prompt */}
      {phase === 'prompt' && (
        <div className="grid-2" style={{ alignItems: 'center' }}>
          <div className="soft-box" style={{ padding: 24 }}>
            <h3 style={{ fontSize: '1.35rem', color: 'var(--plum-900)' }}>
              Want to try reconstructing this with circles yourself first?
            </h3>
            <p style={{ color: 'var(--ink-700)', marginTop: 8 }}>
              Pick how many circles you think it will take to capture the outline, or jump straight into
              watching 1, 5, 10, and 100 circles draw it step by step!
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 }}>
              <button type="button" className="btn btn-primary" onClick={() => setPhase('user_try')}>
                Yes, Let Me Set Circles!
              </button>
              <button
                type="button"
                className="btn btn-soft"
                onClick={() => {
                  setCompareStepIdx(0);
                  setPhase('compare');
                }}
              >
                Watch 1 → 5 → 10 → 100 Circles
              </button>
            </div>
          </div>

          <div className="sketch-frame" style={{ display: 'grid', placeItems: 'center', padding: 12 }}>
            {outlinePreviewUrl ? (
              <img src={outlinePreviewUrl} alt="Clean extracted outline" style={{ maxWidth: '100%', maxHeight: 310, borderRadius: 12 }} />
            ) : (
              <CleanOutlinePreview points={outlinePoints} />
            )}
          </div>
        </div>
      )}

      {/* Phase 3: User Sets Circles (Simple Circle Count Slider ONLY) */}
      {phase === 'user_try' && (
        <div className="grid-2" style={{ alignItems: 'center' }}>
          <div className="soft-box" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h3 style={{ fontSize: '1.25rem', color: 'var(--plum-900)' }}>
              Set Your Circle Count
            </h3>
            <label style={{ fontSize: '0.94rem', fontWeight: 700 }}>
              Circles per axis: <span style={{ color: 'var(--rose-600)' }}>{userCircleCount}</span>
              <input
                type="range"
                min={1}
                max={120}
                value={userCircleCount}
                onChange={(e) => setUserCircleCount(Number(e.target.value))}
                style={{ width: '100%', marginTop: 8 }}
              />
            </label>

            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setCompareStepIdx(0);
                setPhase('compare');
              }}
            >
              Now See 1, 5, 10 & 100 Circles <ArrowRight size={16} />
            </button>
          </div>

          <TwoAxisEpicycleCanvas
            twoAxisDFT={twoAxisDFT}
            circleCount={userCircleCount}
            outlinePoints={outlinePoints}
          />
        </div>
      )}

      {/* Phase 4: Sequential 1, 5, 10, 100 Circles (One by One!) */}
      {phase === 'compare' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {CIRCLE_STEPS.map((count, idx) => (
                <button
                  key={count}
                  type="button"
                  className={`btn ${compareStepIdx === idx ? 'btn-primary' : 'btn-soft'}`}
                  onClick={() => setCompareStepIdx(idx)}
                >
                  {count} {count === 1 ? 'Circle' : 'Circles'}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-soft"
                disabled={compareStepIdx === 0}
                onClick={() => setCompareStepIdx((i) => Math.max(0, i - 1))}
              >
                <ArrowLeft size={15} /> Previous
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={compareStepIdx === CIRCLE_STEPS.length - 1}
                onClick={() => setCompareStepIdx((i) => Math.min(CIRCLE_STEPS.length - 1, i + 1))}
              >
                Next <ArrowRight size={15} />
              </button>
            </div>
          </div>

          <TwoAxisEpicycleCanvas
            key={CIRCLE_STEPS[compareStepIdx]}
            twoAxisDFT={twoAxisDFT}
            circleCount={CIRCLE_STEPS[compareStepIdx]}
            outlinePoints={outlinePoints}
          />
        </div>
      )}
    </section>
  );
};

/* Clean light preview for user sketches before Fourier */
const CleanOutlinePreview: React.FC<{ points: Point2D[] }> = ({ points }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !points.length) return;
    const ctx = c.getContext('2d')!;
    const cx = c.width / 2;
    const cy = c.height / 2;
    ctx.clearRect(0, 0, c.width, c.height);

    ctx.strokeStyle = '#5e113a';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    let penWasDown = false;
    ctx.beginPath();
    points.forEach((p) => {
      const down = p.pen !== false;
      if (down) {
        if (!penWasDown) ctx.moveTo(cx + p.x, cy + p.y);
        else ctx.lineTo(cx + p.x, cy + p.y);
      }
      penWasDown = down;
    });
    ctx.stroke();
  }, [points]);

  return <canvas ref={canvasRef} width={440} height={310} style={{ width: '100%', display: 'block' }} />;
};

/* Two-Set-of-Circles Animated Canvas supporting Pen-Up / Pen-Down */
const TwoAxisEpicycleCanvas: React.FC<{
  twoAxisDFT: TwoAxisFourierResult;
  circleCount: number;
  outlinePoints: Point2D[];
}> = ({ twoAxisDFT, circleCount, outlinePoints }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let raf = 0;
    let t = 0;
    const trail: { x: number; y: number; pen: boolean }[] = [];

    const draw = () => {
      const c = canvasRef.current;
      if (!c) return;
      const ctx = c.getContext('2d')!;
      const w = c.width;
      const h = c.height;
      ctx.clearRect(0, 0, w, h);

      const scale = 0.88;
      const cx = 445;
      const cy = 225;

      // Faint reference outline (with pen-up respected)
      if (outlinePoints.length > 2) {
        ctx.strokeStyle = 'rgba(244, 156, 166, 0.32)';
        ctx.lineWidth = 1.6;
        let wasDown = false;
        ctx.beginPath();
        outlinePoints.forEach((p) => {
          const down = p.pen !== false;
          if (down) {
            if (!wasDown) ctx.moveTo(cx + p.x * scale, cy + p.y * scale);
            else ctx.lineTo(cx + p.x * scale, cy + p.y * scale);
          }
          wasDown = down;
        });
        ctx.stroke();
      }

      // Top chain: X circles
      let xTipX = cx + twoAxisDFT.dc.x * scale;
      let xTipY = 70;
      const nx = Math.min(circleCount, twoAxisDFT.xEpicycles.length);
      for (let i = 0; i < nx; i++) {
        const ep = twoAxisDFT.xEpicycles[i];
        const r = ep.amp * scale * 0.45;
        const px = xTipX;
        const py = xTipY;
        if (r > 0.8) {
          ctx.strokeStyle = 'rgba(53, 189, 216, 0.32)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        xTipX += ep.amp * scale * Math.cos(ep.freq * t + ep.phase);
        xTipY += r * Math.sin(ep.freq * t + ep.phase);
        if (r > 1) {
          ctx.strokeStyle = '#13849c';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(xTipX, xTipY);
          ctx.stroke();
        }
      }

      // Left chain: Y circles
      let yTipX = 125;
      let yTipY = cy + twoAxisDFT.dc.y * scale;
      const ny = Math.min(circleCount, twoAxisDFT.yEpicycles.length);
      for (let i = 0; i < ny; i++) {
        const ep = twoAxisDFT.yEpicycles[i];
        const r = ep.amp * scale * 0.45;
        const px = yTipX;
        const py = yTipY;
        if (r > 0.8) {
          ctx.strokeStyle = 'rgba(223, 65, 129, 0.3)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        yTipX += r * Math.cos(ep.freq * t + ep.phase + Math.PI / 2);
        yTipY += ep.amp * scale * Math.cos(ep.freq * t + ep.phase);
        if (r > 1) {
          ctx.strokeStyle = '#df4181';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(yTipX, yTipY);
          ctx.stroke();
        }
      }

      const pt = evaluateTwoAxisPoint(
        twoAxisDFT.xEpicycles,
        twoAxisDFT.yEpicycles,
        t,
        twoAxisDFT.dc,
        circleCount
      );
      const penX = cx + pt.x * scale;
      const penY = cy + pt.y * scale;

      // Determine whether pen is down at current parameter t
      const sampleIdx = Math.floor((t / (Math.PI * 2)) * outlinePoints.length) % Math.max(1, outlinePoints.length);
      const penIsDown = outlinePoints[sampleIdx]?.pen !== false;

      // Guide projection lines
      ctx.strokeStyle = 'rgba(94, 17, 58, 0.22)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(xTipX, xTipY);
      ctx.lineTo(penX, penY);
      ctx.moveTo(yTipX, yTipY);
      ctx.lineTo(penX, penY);
      ctx.stroke();
      ctx.setLineDash([]);

      trail.push({ x: penX, y: penY, pen: penIsDown });
      if (trail.length > 310) trail.shift();

      // Draw trail only where pen === true!
      ctx.strokeStyle = '#5e113a';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      let wasDown = false;
      for (let i = 0; i < trail.length; i++) {
        const cur = trail[i];
        if (cur.pen) {
          if (!wasDown) ctx.moveTo(cur.x, cur.y);
          else ctx.lineTo(cur.x, cur.y);
        }
        wasDown = cur.pen;
      }
      ctx.stroke();

      // Pen cursor (solid pink when drawing, hollow ring when lifted!)
      ctx.beginPath();
      ctx.arc(penX, penY, 5.5, 0, Math.PI * 2);
      if (penIsDown) {
        ctx.fillStyle = '#df4181';
        ctx.fill();
      } else {
        ctx.strokeStyle = '#35bdd8';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.fillStyle = '#5e113a';
      ctx.font = '800 13px Nunito, sans-serif';
      ctx.fillText(
        `${circleCount} ${circleCount === 1 ? 'Circle' : 'Circles'} per axis · ${
          penIsDown ? 'Pen Down' : 'Pen Lifted (moving)'
        }`,
        20,
        28
      );

      t += 0.02;
      if (t >= Math.PI * 2) t -= Math.PI * 2;
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [twoAxisDFT, circleCount, outlinePoints]);

  return (
    <div className="sketch-frame">
      <canvas ref={canvasRef} width={860} height={385} style={{ width: '100%', display: 'block' }} />
    </div>
  );
};
