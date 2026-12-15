import { PeriodicWaveTerm, RealEpicycle } from '../utils/fourierMath';

export interface FunctionShapeSpec {
  id: string;
  kind: 'function';
  name: string;
  difficulty: 'Easy' | 'Medium';
  hint: string;
  terms: PeriodicWaveTerm[]; // up to 3 terms
}

export interface TwoCircleShapeSpec {
  id: string;
  kind: 'circle';
  name: string;
  difficulty: 'Easy' | 'Medium';
  hint: string;
  xTerms: RealEpicycle[]; // 1 to 2 terms
  yTerms: RealEpicycle[]; // 1 to 2 terms
}

export type PracticeShape = FunctionShapeSpec | TwoCircleShapeSpec;

const DEG = Math.PI / 180;

/** 20 Periodic Function Shapes (Clean integer frequencies & 0.5-step amplitudes) */
export const PERIODIC_FUNCTION_SHAPES: FunctionShapeSpec[] = [
  {
    id: 'F01',
    kind: 'function',
    name: 'Pure Sine Wave',
    difficulty: 'Easy',
    hint: 'Starts at 0, goes up first, and completes 1 full cycle in 2π with peak height 1.5.',
    terms: [{ freq: 1, a: 0, b: 1.5 }],
  },
  {
    id: 'F02',
    kind: 'function',
    name: 'Double-Speed Cosine',
    difficulty: 'Easy',
    hint: 'Starts at its peak (+1.0) at t = 0 and has 2 full crests across the window.',
    terms: [{ freq: 2, a: 1.0, b: 0 }],
  },
  {
    id: 'F03',
    kind: 'function',
    name: 'Triple Ripple',
    difficulty: 'Easy',
    hint: 'Count 3 positive peaks starting upward from zero: b₃ = 1.0.',
    terms: [{ freq: 3, a: 0, b: 1.0 }],
  },
  {
    id: 'F04',
    kind: 'function',
    name: 'Inverted Fundamental',
    difficulty: 'Easy',
    hint: 'A single cosine flipped upside down (starts at -1.5 at t = 0).',
    terms: [{ freq: 1, a: -1.5, b: 0 }],
  },
  {
    id: 'F05',
    kind: 'function',
    name: 'Tilted Twin Peak',
    difficulty: 'Easy',
    hint: 'Combine fundamental sine (b₁ = 1.0) with a smaller 2nd sine harmonic (b₂ = 0.5).',
    terms: [
      { freq: 1, a: 0, b: 1.0 },
      { freq: 2, a: 0, b: 0.5 },
    ],
  },
  {
    id: 'F06',
    kind: 'function',
    name: 'Mini Square Wave',
    difficulty: 'Easy',
    hint: 'Classic odd harmonics! Fundamental sine b₁ = 1.5 flattened by 3rd harmonic b₃ = 0.5.',
    terms: [
      { freq: 1, a: 0, b: 1.5 },
      { freq: 3, a: 0, b: 0.5 },
    ],
  },
  {
    id: 'F07',
    kind: 'function',
    name: 'M-Shaped Crest',
    difficulty: 'Easy',
    hint: 'Fundamental sine b₁ = 1.0 dipped in the middle by b₃ = -0.5.',
    terms: [
      { freq: 1, a: 0, b: 1.0 },
      { freq: 3, a: 0, b: -0.5 },
    ],
  },
  {
    id: 'F08',
    kind: 'function',
    name: 'Cosine Saddle',
    difficulty: 'Medium',
    hint: 'Both cosines: a₁ = 1.0 plus a₂ = 0.5 creates a tall peak at t = 0 and flat trough.',
    terms: [
      { freq: 1, a: 1.0, b: 0 },
      { freq: 2, a: 0.5, b: 0 },
    ],
  },
  {
    id: 'F09',
    kind: 'function',
    name: 'Beat Interference',
    difficulty: 'Medium',
    hint: 'Equal-height sines at adjacent frequencies k=2 (b₂=1.0) and k=3 (b₃=1.0).',
    terms: [
      { freq: 2, a: 0, b: 1.0 },
      { freq: 3, a: 0, b: 1.0 },
    ],
  },
  {
    id: 'F10',
    kind: 'function',
    name: 'Diagonal Phase Shift',
    difficulty: 'Easy',
    hint: 'Equal cosine and sine at frequency 1: a₁ = 1.0 and b₁ = 1.0.',
    terms: [{ freq: 1, a: 1.0, b: 1.0 }],
  },
  {
    id: 'F11',
    kind: 'function',
    name: 'Heartbeat Spike',
    difficulty: 'Medium',
    hint: 'Three cosines aligned at t=0: a₁ = 1.0, a₂ = 0.5, a₃ = 0.5.',
    terms: [
      { freq: 1, a: 1.0, b: 0 },
      { freq: 2, a: 0.5, b: 0 },
      { freq: 3, a: 0.5, b: 0 },
    ],
  },
  {
    id: 'F12',
    kind: 'function',
    name: 'Sawtooth Starter',
    difficulty: 'Medium',
    hint: 'Alternating signs: b₁ = 1.0, b₂ = -0.5, b₃ = 0.5.',
    terms: [
      { freq: 1, a: 0, b: 1.0 },
      { freq: 2, a: 0, b: -0.5 },
      { freq: 3, a: 0, b: 0.5 },
    ],
  },
  {
    id: 'F13',
    kind: 'function',
    name: 'Asymmetric Dip',
    difficulty: 'Medium',
    hint: 'Mix a₁ = 1.0 (cosine) with b₂ = 0.5 (sine at frequency 2).',
    terms: [
      { freq: 1, a: 1.0, b: 0 },
      { freq: 2, a: 0, b: 0.5 },
    ],
  },
  {
    id: 'F14',
    kind: 'function',
    name: 'Double-Crest Canyon',
    difficulty: 'Medium',
    hint: 'Strong 2nd cosine a₂ = 1.0 modulated by a₁ = -0.5.',
    terms: [
      { freq: 1, a: -0.5, b: 0 },
      { freq: 2, a: 1.0, b: 0 },
    ],
  },
  {
    id: 'F15',
    kind: 'function',
    name: 'Crown Wave',
    difficulty: 'Medium',
    hint: 'Cosine base a₁ = 1.0 topped with 4th harmonic a₄ = 0.5.',
    terms: [
      { freq: 1, a: 1.0, b: 0 },
      { freq: 4, a: 0.5, b: 0 },
    ],
  },
  {
    id: 'F16',
    kind: 'function',
    name: 'Starlink Carrier Burst',
    difficulty: 'Medium',
    hint: 'High-frequency carrier b₄ = 1.0 riding on a gentle sine b₁ = 0.5.',
    terms: [
      { freq: 1, a: 0, b: 0.5 },
      { freq: 4, a: 0, b: 1.0 },
    ],
  },
  {
    id: 'F17',
    kind: 'function',
    name: 'Stepped Ramp',
    difficulty: 'Medium',
    hint: 'Sine fundamental b₁ = 1.5 with opposing 2nd cosine a₂ = -0.5.',
    terms: [
      { freq: 1, a: 0, b: 1.5 },
      { freq: 2, a: -0.5, b: 0 },
    ],
  },
  {
    id: 'F18',
    kind: 'function',
    name: 'Fast Chirp Pair',
    difficulty: 'Medium',
    hint: 'Frequencies 2 and 4: b₂ = 1.0 and b₄ = 0.5.',
    terms: [
      { freq: 2, a: 0, b: 1.0 },
      { freq: 4, a: 0, b: 0.5 },
    ],
  },
  {
    id: 'F19',
    kind: 'function',
    name: '3-Tone Chord',
    difficulty: 'Medium',
    hint: 'Frequencies 1, 3, and 5: b₁ = 1.0, b₃ = 0.5, b₅ = 0.5.',
    terms: [
      { freq: 1, a: 0, b: 1.0 },
      { freq: 3, a: 0, b: 0.5 },
      { freq: 5, a: 0, b: 0.5 },
    ],
  },
  {
    id: 'F20',
    kind: 'function',
    name: 'Phase-Locked Pair',
    difficulty: 'Medium',
    hint: 'At frequency 2, both cosine and sine are active: a₂ = 1.0, b₂ = -1.0.',
    terms: [{ freq: 2, a: 1.0, b: -1.0 }],
  },
];

/** 30 Two-Set-of-Circles Shapes (Clean radii in 20px steps, freq 1..4, 90° phase steps) */
export const TWO_CIRCLE_SHAPES: TwoCircleShapeSpec[] = [
  {
    id: 'C01',
    kind: 'circle',
    name: 'Perfect Circle',
    difficulty: 'Easy',
    hint: 'Equal X and Y radii (100) at frequency 1, shifted 90° apart (X phase 0°, Y phase 270°).',
    xTerms: [{ freq: 1, amp: 100, phase: 0 }],
    yTerms: [{ freq: 1, amp: 100, phase: 270 * DEG }],
  },
  {
    id: 'C02',
    kind: 'circle',
    name: 'Wide Ellipse',
    difficulty: 'Easy',
    hint: 'Same as a circle, except X radius (120) is twice as wide as Y radius (60)!',
    xTerms: [{ freq: 1, amp: 120, phase: 0 }],
    yTerms: [{ freq: 1, amp: 60, phase: 270 * DEG }],
  },
  {
    id: 'C03',
    kind: 'circle',
    name: 'Tall Oval',
    difficulty: 'Easy',
    hint: 'Y radius (120) is taller than X radius (60), both at frequency 1, 90° apart.',
    xTerms: [{ freq: 1, amp: 60, phase: 0 }],
    yTerms: [{ freq: 1, amp: 120, phase: 270 * DEG }],
  },
  {
    id: 'C04',
    kind: 'circle',
    name: 'Diagonal Orbit Line',
    difficulty: 'Easy',
    hint: 'Both X and Y have radius 100, frequency 1, and the exact same phase (0°)!',
    xTerms: [{ freq: 1, amp: 100, phase: 0 }],
    yTerms: [{ freq: 1, amp: 100, phase: 0 }],
  },
  {
    id: 'C05',
    kind: 'circle',
    name: 'Figure-Eight (Vertical)',
    difficulty: 'Easy',
    hint: 'Classic 1:2 Lissajous figure-8! X has frequency 1 (amp 100, 0°), Y has frequency 2 (amp 100, 270°).',
    xTerms: [{ freq: 1, amp: 100, phase: 0 }],
    yTerms: [{ freq: 2, amp: 100, phase: 270 * DEG }],
  },
  {
    id: 'C06',
    kind: 'circle',
    name: 'Infinity Symbol (∞)',
    difficulty: 'Easy',
    hint: 'Sideways figure-8: X spins at frequency 2 (amp 120, 270°), Y at frequency 1 (amp 80, 0°).',
    xTerms: [{ freq: 2, amp: 120, phase: 270 * DEG }],
    yTerms: [{ freq: 1, amp: 80, phase: 0 }],
  },
  {
    id: 'C07',
    kind: 'circle',
    name: 'U-Parabola Loop',
    difficulty: 'Easy',
    hint: 'Both X (freq 1, amp 100, 0°) and Y (freq 2, amp 80, 0°) start at 0° phase.',
    xTerms: [{ freq: 1, amp: 100, phase: 0 }],
    yTerms: [{ freq: 2, amp: 80, phase: 0 }],
  },
  {
    id: 'C08',
    kind: 'circle',
    name: 'Three-Loop Crown',
    difficulty: 'Easy',
    hint: 'X at frequency 1 (amp 120, 0°) and Y at frequency 3 (amp 80, 270°).',
    xTerms: [{ freq: 1, amp: 120, phase: 0 }],
    yTerms: [{ freq: 3, amp: 80, phase: 270 * DEG }],
  },
  {
    id: 'C09',
    kind: 'circle',
    name: 'Bowtie',
    difficulty: 'Medium',
    hint: 'X has freq 1 (amp 120, 270°); Y has freq 2 (amp 80, 270°).',
    xTerms: [{ freq: 1, amp: 120, phase: 270 * DEG }],
    yTerms: [{ freq: 2, amp: 80, phase: 270 * DEG }],
  },
  {
    id: 'C10',
    kind: 'circle',
    name: 'Rounded Square',
    difficulty: 'Medium',
    hint: 'A circle (freq 1, amp 100) pinched at corners by freq 3 (amp 20): X uses 0° & 0°, Y uses 270° & 90°.',
    xTerms: [
      { freq: 1, amp: 100, phase: 0 },
      { freq: 3, amp: 20, phase: 0 },
    ],
    yTerms: [
      { freq: 1, amp: 100, phase: 270 * DEG },
      { freq: 3, amp: 20, phase: 90 * DEG },
    ],
  },
  {
    id: 'C11',
    kind: 'circle',
    name: 'Four-Point Astroid',
    difficulty: 'Medium',
    hint: 'Stronger corner pinching: freq 1 (amp 80) + freq 3 (amp 40) on both axes!',
    xTerms: [
      { freq: 1, amp: 80, phase: 0 },
      { freq: 3, amp: 40, phase: 0 },
    ],
    yTerms: [
      { freq: 1, amp: 80, phase: 270 * DEG },
      { freq: 3, amp: 40, phase: 90 * DEG },
    ],
  },
  {
    id: 'C12',
    kind: 'circle',
    name: 'Three-Petal Clover',
    difficulty: 'Medium',
    hint: 'Freq 1 (amp 80) + Freq 2 (amp 40): X has 0° & 0°, Y has 270° & 90°.',
    xTerms: [
      { freq: 1, amp: 80, phase: 0 },
      { freq: 2, amp: 40, phase: 0 },
    ],
    yTerms: [
      { freq: 1, amp: 80, phase: 270 * DEG },
      { freq: 2, amp: 40, phase: 90 * DEG },
    ],
  },
  {
    id: 'C13',
    kind: 'circle',
    name: 'Four-Petal Flower',
    difficulty: 'Medium',
    hint: 'Freq 1 (amp 80) + Freq 3 (amp 40) both spinning in phase (0° on X, 270° on Y).',
    xTerms: [
      { freq: 1, amp: 80, phase: 0 },
      { freq: 3, amp: 40, phase: 0 },
    ],
    yTerms: [
      { freq: 1, amp: 80, phase: 270 * DEG },
      { freq: 3, amp: 40, phase: 270 * DEG },
    ],
  },
  {
    id: 'C14',
    kind: 'circle',
    name: 'Teardrop Orbit',
    difficulty: 'Medium',
    hint: 'X uses freq 1 (100, 0°), while Y combines freq 1 (80, 270°) + freq 2 (40, 180°).',
    xTerms: [{ freq: 1, amp: 100, phase: 0 }],
    yTerms: [
      { freq: 1, amp: 80, phase: 270 * DEG },
      { freq: 2, amp: 40, phase: 180 * DEG },
    ],
  },
  {
    id: 'C15',
    kind: 'circle',
    name: 'Crescent Moon',
    difficulty: 'Medium',
    hint: 'X combines freq 1 (80, 0°) + freq 2 (40, 0°); Y uses freq 1 (100, 270°).',
    xTerms: [
      { freq: 1, amp: 80, phase: 0 },
      { freq: 2, amp: 40, phase: 0 },
    ],
    yTerms: [{ freq: 1, amp: 100, phase: 270 * DEG }],
  },
  {
    id: 'C16',
    kind: 'circle',
    name: 'Fish Silhouette',
    difficulty: 'Medium',
    hint: 'X has freq 1 (100, 0°) + freq 2 (40, 0°); Y has freq 1 (60, 270°) + freq 2 (40, 90°).',
    xTerms: [
      { freq: 1, amp: 100, phase: 0 },
      { freq: 2, amp: 40, phase: 0 },
    ],
    yTerms: [
      { freq: 1, amp: 60, phase: 270 * DEG },
      { freq: 2, amp: 40, phase: 90 * DEG },
    ],
  },
  {
    id: 'C17',
    kind: 'circle',
    name: 'Pretzel Knot',
    difficulty: 'Medium',
    hint: 'Lissajous 2:3 knot! X has freq 2 (amp 100, 0°), Y has freq 3 (amp 100, 270°).',
    xTerms: [{ freq: 2, amp: 100, phase: 0 }],
    yTerms: [{ freq: 3, amp: 100, phase: 270 * DEG }],
  },
  {
    id: 'C18',
    kind: 'circle',
    name: 'Butterfly Ribbon',
    difficulty: 'Medium',
    hint: 'X uses freq 2 (100, 270°); Y uses freq 3 (100, 0°).',
    xTerms: [{ freq: 2, amp: 100, phase: 270 * DEG }],
    yTerms: [{ freq: 3, amp: 100, phase: 0 }],
  },
  {
    id: 'C19',
    kind: 'circle',
    name: 'Five-Petal Starfish',
    difficulty: 'Medium',
    hint: 'Freq 1 (80) + Freq 4 (40): X uses 0° & 0°, Y uses 270° & 90°.',
    xTerms: [
      { freq: 1, amp: 80, phase: 0 },
      { freq: 4, amp: 40, phase: 0 },
    ],
    yTerms: [
      { freq: 1, amp: 80, phase: 270 * DEG },
      { freq: 4, amp: 40, phase: 90 * DEG },
    ],
  },
  {
    id: 'C20',
    kind: 'circle',
    name: 'Gear Wheel (5-Tooth)',
    difficulty: 'Medium',
    hint: 'Freq 1 (80) + Freq 4 (40) rotating together: X 0° & 0°, Y 270° & 270°.',
    xTerms: [
      { freq: 1, amp: 80, phase: 0 },
      { freq: 4, amp: 40, phase: 0 },
    ],
    yTerms: [
      { freq: 1, amp: 80, phase: 270 * DEG },
      { freq: 4, amp: 40, phase: 270 * DEG },
    ],
  },
  {
    id: 'C21',
    kind: 'circle',
    name: 'Heart-Like Loop',
    difficulty: 'Medium',
    hint: 'X uses freq 1 (100, 270°); Y uses freq 1 (80, 180°) + freq 2 (40, 180°).',
    xTerms: [{ freq: 1, amp: 100, phase: 270 * DEG }],
    yTerms: [
      { freq: 1, amp: 80, phase: 180 * DEG },
      { freq: 2, amp: 40, phase: 180 * DEG },
    ],
  },
  {
    id: 'C22',
    kind: 'circle',
    name: 'Shield Crest',
    difficulty: 'Medium',
    hint: 'X combines freq 1 (100, 270°) + freq 3 (20, 90°); Y combines freq 1 (100, 180°) + freq 2 (40, 0°).',
    xTerms: [
      { freq: 1, amp: 100, phase: 270 * DEG },
      { freq: 3, amp: 20, phase: 90 * DEG },
    ],
    yTerms: [
      { freq: 1, amp: 100, phase: 180 * DEG },
      { freq: 2, amp: 40, phase: 0 },
    ],
  },
  {
    id: 'C23',
    kind: 'circle',
    name: 'Hourglass Cross',
    difficulty: 'Medium',
    hint: 'X uses freq 1 (80, 270°) + freq 3 (40, 90°); Y uses freq 1 (100, 0°).',
    xTerms: [
      { freq: 1, amp: 80, phase: 270 * DEG },
      { freq: 3, amp: 40, phase: 90 * DEG },
    ],
    yTerms: [{ freq: 1, amp: 100, phase: 0 }],
  },
  {
    id: 'C24',
    kind: 'circle',
    name: 'Rounded Triangle',
    difficulty: 'Medium',
    hint: 'Freq 1 (100) + small Freq 2 (20): X uses 0° & 0°, Y uses 270° & 90°.',
    xTerms: [
      { freq: 1, amp: 100, phase: 0 },
      { freq: 2, amp: 20, phase: 0 },
    ],
    yTerms: [
      { freq: 1, amp: 100, phase: 270 * DEG },
      { freq: 2, amp: 20, phase: 90 * DEG },
    ],
  },
  {
    id: 'C25',
    kind: 'circle',
    name: 'Tilted Lens',
    difficulty: 'Easy',
    hint: 'Both X and Y have freq 1: X has amp 120 (0°), Y has amp 80 (315° / 0°+90° mix — here 0° + 270° split: use X 100@0°, Y 80@270° + 40@0°).',
    xTerms: [{ freq: 1, amp: 100, phase: 0 }],
    yTerms: [
      { freq: 1, amp: 80, phase: 270 * DEG },
      { freq: 1, amp: 40, phase: 0 },
    ],
  },
  {
    id: 'C26',
    kind: 'circle',
    name: 'Double Ring Spiro',
    difficulty: 'Medium',
    hint: 'X has freq 1 (80, 0°) + freq 3 (40, 180°); Y has freq 1 (80, 270°) + freq 3 (40, 90°).',
    xTerms: [
      { freq: 1, amp: 80, phase: 0 },
      { freq: 3, amp: 40, phase: 180 * DEG },
    ],
    yTerms: [
      { freq: 1, amp: 80, phase: 270 * DEG },
      { freq: 3, amp: 40, phase: 90 * DEG },
    ],
  },
  {
    id: 'C27',
    kind: 'circle',
    name: 'Boomerang Curve',
    difficulty: 'Medium',
    hint: 'X uses freq 1 (80, 0°) + freq 2 (40, 180°); Y uses freq 1 (80, 270°) + freq 2 (40, 180°).',
    xTerms: [
      { freq: 1, amp: 80, phase: 0 },
      { freq: 2, amp: 40, phase: 180 * DEG },
    ],
    yTerms: [
      { freq: 1, amp: 80, phase: 270 * DEG },
      { freq: 2, amp: 40, phase: 180 * DEG },
    ],
  },
  {
    id: 'C28',
    kind: 'circle',
    name: 'Satellite Dish Orbit',
    difficulty: 'Medium',
    hint: 'X uses freq 1 (100, 0°) + freq 4 (20, 0°); Y uses freq 2 (80, 270°).',
    xTerms: [
      { freq: 1, amp: 100, phase: 0 },
      { freq: 4, amp: 20, phase: 0 },
    ],
    yTerms: [{ freq: 2, amp: 80, phase: 270 * DEG }],
  },
  {
    id: 'C29',
    kind: 'circle',
    name: 'Quad Wave Ribbon',
    difficulty: 'Medium',
    hint: 'X uses freq 1 (120, 0°); Y uses freq 4 (80, 270°).',
    xTerms: [{ freq: 1, amp: 120, phase: 0 }],
    yTerms: [{ freq: 4, amp: 80, phase: 270 * DEG }],
  },
  {
    id: 'C30',
    kind: 'circle',
    name: 'Tulip Bloom',
    difficulty: 'Medium',
    hint: 'X uses freq 1 (80, 270°) + freq 3 (40, 90°); Y uses freq 2 (100, 0°).',
    xTerms: [
      { freq: 1, amp: 80, phase: 270 * DEG },
      { freq: 3, amp: 40, phase: 90 * DEG },
    ],
    yTerms: [{ freq: 2, amp: 100, phase: 0 }],
  },
];

export const ALL_50_SHAPES: PracticeShape[] = [
  ...PERIODIC_FUNCTION_SHAPES,
  ...TWO_CIRCLE_SHAPES,
];

/** Pick 5 solvable challenge problems: 2 periodic functions + 3 two-circle shapes */
export function generateChallengeSet(seedIndex = 0): PracticeShape[] {
  const easyFuncs = PERIODIC_FUNCTION_SHAPES.filter((f) => f.difficulty === 'Easy');
  const medFuncs = PERIODIC_FUNCTION_SHAPES.filter((f) => f.difficulty === 'Medium');
  const easyCircles = TWO_CIRCLE_SHAPES.filter((c) => c.difficulty === 'Easy');
  const medCircles = TWO_CIRCLE_SHAPES.filter((c) => c.difficulty === 'Medium');

  const pick = <T,>(arr: T[], offset: number) => arr[(seedIndex + offset) % arr.length];

  return [
    pick(easyFuncs, 0),
    pick(medFuncs, 1),
    pick(easyCircles, 0),
    pick(easyCircles, 4),
    pick(medCircles, 1),
  ];
}
