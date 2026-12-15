export interface Point2D {
  x: number;
  y: number;
  pen?: boolean;
}

export interface RealEpicycle {
  freq: number; // positive integer k >= 1
  amp: number;
  phase: number; // contribution = amp * cos(freq * t + phase)
}

export interface TwoAxisFourierResult {
  dc: Point2D;
  xEpicycles: RealEpicycle[];
  yEpicycles: RealEpicycle[];
}

export interface PeriodicWaveTerm {
  freq: number;
  a: number;
  b: number;
}

/**
 * Resample a closed 2D polygon/polyline into N uniformly spaced points by arc length.
 */
export function resampleClosedPath(rawPoints: Point2D[], numSamples = 256): Point2D[] {
  if (rawPoints.length < 3) return rawPoints;

  const closed = [...rawPoints, rawPoints[0]];
  const cumLen: number[] = [0];
  for (let i = 1; i < closed.length; i++) {
    const dx = closed[i].x - closed[i - 1].x;
    const dy = closed[i].y - closed[i - 1].y;
    cumLen.push(cumLen[i - 1] + Math.hypot(dx, dy));
  }
  const totalLen = cumLen[cumLen.length - 1];
  if (totalLen < 1e-6) return rawPoints;

  const out: Point2D[] = [];
  let segIdx = 0;
  for (let k = 0; k < numSamples; k++) {
    const target = (k / numSamples) * totalLen;
    while (segIdx < cumLen.length - 2 && cumLen[segIdx + 1] < target) {
      segIdx++;
    }
    const s0 = cumLen[segIdx];
    const s1 = cumLen[segIdx + 1];
    const denom = s1 - s0 || 1;
    const frac = (target - s0) / denom;
    out.push({
      x: closed[segIdx].x + frac * (closed[segIdx + 1].x - closed[segIdx].x),
      y: closed[segIdx].y + frac * (closed[segIdx + 1].y - closed[segIdx].y),
      pen: true,
    });
  }
  return out;
}

/**
 * Parameterize multiple strokes (allowing pen-up / pen-down) into a periodic
 * trajectory with smooth cosine-eased travel bridges between strokes.
 */
export function parameterizePenUpStrokes(
  strokes: Point2D[][],
  numSamples = 512
): Point2D[] {
  const valid = strokes.filter((s) => s.length >= 2);
  if (!valid.length) return [];

  const lens = valid.map((s) => {
    let l = 0;
    for (let i = 1; i < s.length; i++) {
      l += Math.hypot(s[i].x - s[i - 1].x, s[i].y - s[i - 1].y);
    }
    return Math.max(l, 1);
  });
  const totalDrawLen = lens.reduce((a, b) => a + b, 0);
  const bridgeBudget = Math.min(valid.length * 10, Math.floor(numSamples * 0.18));
  const drawBudget = Math.max(64, numSamples - bridgeBudget);

  const out: Point2D[] = [];
  valid.forEach((stroke, idx) => {
    const nPts = Math.max(10, Math.round(drawBudget * (lens[idx] / totalDrawLen)));
    const cum: number[] = [0];
    for (let i = 1; i < stroke.length; i++) {
      cum.push(cum[i - 1] + Math.hypot(stroke[i].x - stroke[i - 1].x, stroke[i].y - stroke[i - 1].y));
    }
    const tot = cum[cum.length - 1] || 1;

    const resampledStroke: Point2D[] = [];
    let seg = 0;
    for (let k = 0; k < nPts; k++) {
      const target = (k / Math.max(1, nPts - 1)) * tot;
      while (seg < cum.length - 2 && cum[seg + 1] < target) seg++;
      const frac = (target - cum[seg]) / (cum[seg + 1] - cum[seg] || 1);
      resampledStroke.push({
        x: stroke[seg].x + frac * (stroke[seg + 1].x - stroke[seg].x),
        y: stroke[seg].y + frac * (stroke[seg + 1].y - stroke[seg].y),
        pen: true,
      });
    }

    if (idx > 0 && out.length > 0) {
      const pFrom = out[out.length - 1];
      const pTo = resampledStroke[0];
      const nBridge = Math.max(4, Math.floor(bridgeBudget / valid.length));
      for (let b = 1; b <= nBridge; b++) {
        const u = b / (nBridge + 1);
        const ease = 0.5 * (1 - Math.cos(Math.PI * u));
        out.push({
          x: pFrom.x + ease * (pTo.x - pFrom.x),
          y: pFrom.y + ease * (pTo.y - pFrom.y),
          pen: false,
        });
      }
    }

    out.push(...resampledStroke);
  });

  // Smooth pen-up return bridge back to start
  if (out.length > 2) {
    const pFrom = out[out.length - 1];
    const pTo = out[0];
    if (Math.hypot(pFrom.x - pTo.x, pFrom.y - pTo.y) > 2) {
      const nClose = 8;
      for (let b = 1; b <= nClose; b++) {
        const u = b / (nClose + 1);
        const ease = 0.5 * (1 - Math.cos(Math.PI * u));
        out.push({
          x: pFrom.x + ease * (pTo.x - pFrom.x),
          y: pFrom.y + ease * (pTo.y - pFrom.y),
          pen: false,
        });
      }
    }
  }

  return out;
}

/**
 * Center and scale a point cloud into [-targetHalfSpan, targetHalfSpan], preserving pen flags.
 */
export function normalizePoints(points: Point2D[], targetHalfSpan = 150): Point2D[] {
  if (!points.length) return [];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const cx = 0.5 * (minX + maxX);
  const cy = 0.5 * (minY + maxY);
  const span = Math.max(maxX - minX, maxY - minY, 1e-3);
  const scale = (targetHalfSpan * 2) / span;
  return points.map((p) => ({
    x: (p.x - cx) * scale,
    y: (p.y - cy) * scale,
    pen: p.pen,
  }));
}

/**
 * Compute Two-Set-of-Circles Real Fourier Transform (separate X(t) and Y(t) circle chains).
 */
export function computeTwoAxisDFT(points: Point2D[], maxHarmonic?: number): TwoAxisFourierResult {
  const N = points.length;
  if (N === 0) return { dc: { x: 0, y: 0 }, xEpicycles: [], yEpicycles: [] };

  const half = maxHarmonic ?? Math.floor((N - 1) / 2);
  let dcX = 0;
  let dcY = 0;
  for (let k = 0; k < N; k++) {
    dcX += points[k].x;
    dcY += points[k].y;
  }
  dcX /= N;
  dcY /= N;

  const xEpicycles: RealEpicycle[] = [];
  const yEpicycles: RealEpicycle[] = [];

  for (let n = 1; n <= half; n++) {
    let reX = 0;
    let imX = 0;
    let reY = 0;
    let imY = 0;
    const baseAngle = (-2 * Math.PI * n) / N;
    for (let k = 0; k < N; k++) {
      const phi = baseAngle * k;
      const c = Math.cos(phi);
      const s = Math.sin(phi);
      reX += points[k].x * c;
      imX += points[k].x * s;
      reY += points[k].y * c;
      imY += points[k].y * s;
    }
    const factor = 2 / N;
    const ax = reX * factor;
    const bx = imX * factor;
    const ay = reY * factor;
    const by = imY * factor;

    xEpicycles.push({
      freq: n,
      amp: Math.hypot(ax, bx),
      phase: Math.atan2(bx, ax),
    });
    yEpicycles.push({
      freq: n,
      amp: Math.hypot(ay, by),
      phase: Math.atan2(by, ay),
    });
  }

  xEpicycles.sort((a, b) => b.amp - a.amp);
  yEpicycles.sort((a, b) => b.amp - a.amp);
  return { dc: { x: dcX, y: dcY }, xEpicycles, yEpicycles };
}

/** Evaluate periodic wave f(t) = a0/2 + sum (a_k cos(k t) + b_k sin(k t)) */
export function evaluatePeriodicWave(terms: PeriodicWaveTerm[], t: number, a0 = 0): number {
  let y = a0 * 0.5;
  for (const term of terms) {
    y += term.a * Math.cos(term.freq * t) + term.b * Math.sin(term.freq * t);
  }
  return y;
}

/** Evaluate 2-circle-set real epicycles at time t in [0, 2*pi] */
export function evaluateTwoAxisPoint(
  xEpicycles: RealEpicycle[],
  yEpicycles: RealEpicycle[],
  t: number,
  dc: Point2D = { x: 0, y: 0 },
  maxPerAxis = 999
): Point2D {
  let x = dc.x;
  let y = dc.y;
  const nx = Math.min(maxPerAxis, xEpicycles.length);
  const ny = Math.min(maxPerAxis, yEpicycles.length);
  for (let i = 0; i < nx; i++) {
    const c = xEpicycles[i];
    x += c.amp * Math.cos(c.freq * t + c.phase);
  }
  for (let i = 0; i < ny; i++) {
    const c = yEpicycles[i];
    y += c.amp * Math.cos(c.freq * t + c.phase);
  }
  return { x, y };
}

/** Compute accuracy (0-100%) between two 1D wave arrays */
export function computeWaveSimilarity(target: number[], user: number[]): number {
  if (target.length !== user.length || target.length === 0) return 0;
  let sqErr = 0;
  let sqEnergy = 0;
  for (let i = 0; i < target.length; i++) {
    const d = target[i] - user[i];
    sqErr += d * d;
    sqEnergy += target[i] * target[i];
  }
  const rmse = Math.sqrt(sqErr / target.length);
  const rmsTarget = Math.sqrt(Math.max(sqEnergy / target.length, 0.25));
  const score = Math.max(0, 100 * (1 - rmse / (rmsTarget * 1.35)));
  return Math.round(score);
}

/** Compute geometric shape similarity (0-100%) using symmetric Chamfer distance */
export function computeShapeSimilarity(targetPts: Point2D[], userPts: Point2D[]): number {
  if (!targetPts.length || !userPts.length) return 0;

  let maxR = 1;
  for (const p of targetPts) {
    const r = Math.hypot(p.x, p.y);
    if (r > maxR) maxR = r;
  }

  const avgMinDist = (a: Point2D[], b: Point2D[]) => {
    let sum = 0;
    for (let i = 0; i < a.length; i++) {
      let best = Infinity;
      const pa = a[i];
      for (let j = 0; j < b.length; j++) {
        const dx = pa.x - b[j].x;
        const dy = pa.y - b[j].y;
        const d2 = dx * dx + dy * dy;
        if (d2 < best) best = d2;
      }
      sum += Math.sqrt(best);
    }
    return sum / a.length;
  };

  const d1 = avgMinDist(targetPts, userPts);
  const d2 = avgMinDist(userPts, targetPts);
  const symDist = 0.5 * (d1 + d2);
  const norm = symDist / maxR;
  const score = Math.max(0, Math.min(100, 100 * Math.exp(-3.4 * norm)));
  return Math.round(score);
}

/** Cute sitting Cat silhouette for Stage 1 & Stage 3! */
export function getCatOutlinePoints(numSamples = 260): Point2D[] {
  const raw: Point2D[] = [
    // Top of head between ears
    { x: -34, y: -76 },
    { x: 0, y: -82 },
    { x: 34, y: -76 },
    // Right ear
    { x: 54, y: -124 },
    { x: 76, y: -116 },
    { x: 74, y: -64 },
    // Right cheek
    { x: 86, y: -38 },
    { x: 82, y: -12 },
    { x: 58, y: 8 },
    // Right body & curled tail
    { x: 68, y: 52 },
    { x: 78, y: 96 },
    { x: 96, y: 108 },
    { x: 124, y: 98 },
    { x: 138, y: 74 },
    { x: 130, y: 54 },
    { x: 112, y: 56 },
    { x: 106, y: 78 },
    { x: 90, y: 122 },
    { x: 56, y: 134 },
    // Bottom paws
    { x: 24, y: 136 },
    { x: 0, y: 132 },
    { x: -24, y: 136 },
    { x: -58, y: 132 },
    // Left body & cheek
    { x: -72, y: 92 },
    { x: -66, y: 44 },
    { x: -56, y: 8 },
    { x: -82, y: -12 },
    { x: -86, y: -38 },
    { x: -74, y: -64 },
    // Left ear
    { x: -76, y: -116 },
    { x: -54, y: -124 },
  ];
  return normalizePoints(resampleClosedPath(raw, numSamples), 135);
}
