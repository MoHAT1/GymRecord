// The GymRecord body figure as vector shapes, on a 100 × 200 canvas (figure centred on x = 50).
// Each shape is listed for the figure's right half only (x ≥ 50) and mirrored for the left.
// Drawn for GymRecord; the owner's reference picture guided which muscles and the style, nothing is copied.
import type { BodyView, MuscleGroup } from '@/lib/muscles';

type Pt = readonly [number, number];

const mirror = (pts: readonly Pt[]): Pt[] => pts.map(([x, y]) => [100 - x, y] as const);

/** A closed, smooth outline through the points (Catmull-Rom turned into cubic Béziers). */
export function smoothPath(pts: readonly Pt[]): string {
  const n = pts.length;
  const p = (i: number) => pts[(i + n) % n];
  const r = (v: number) => Math.round(v * 100) / 100;
  let d = `M${r(p(0)[0])} ${r(p(0)[1])}`;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = p(i - 1);
    const [x1, y1] = p(i);
    const [x2, y2] = p(i + 1);
    const [x3, y3] = p(i + 2);
    const c1 = [x1 + (x2 - x0) / 6, y1 + (y2 - y0) / 6];
    const c2 = [x2 - (x3 - x1) / 6, y2 - (y3 - y1) / 6];
    d += ` C${r(c1[0])} ${r(c1[1])} ${r(c2[0])} ${r(c2[1])} ${r(x2)} ${r(y2)}`;
  }
  return `${d} Z`;
}

/** Both halves of a shape listed for the right side. */
const pair = (pts: readonly Pt[]) => [smoothPath(pts), smoothPath(mirror(pts))];

// ---- The body (same outline from the front and the back) ----

const torsoRight: Pt[] = [
  [55, 27], [63, 29], [70, 32], [73, 37], [72, 46], [69, 58], [67, 70], [68, 80], [69, 88], [61, 96], [50, 98],
];
const torso = smoothPath([...torsoRight, ...mirror(torsoRight).reverse().slice(1)]);

export const BODY_PATHS: string[] = [
  torso,
  smoothPath([[46, 20], [54, 20], [55.5, 29], [44.5, 29]]), // neck
  ...pair([[71, 33], [77, 35], [80, 42], [81, 52], [79, 61], [74, 62], [72, 52], [71, 42]]), // upper arm
  ...pair([[74, 63], [79, 62], [82, 72], [82, 83], [78, 86], [75, 76]]), // forearm
  ...pair([[78, 86], [82, 86], [83, 92], [80, 96], [77, 92]]), // hand
  ...pair([[51, 96], [60, 93], [69, 86], [70, 100], [68, 118], [64, 135], [56, 136], [53, 120]]), // thigh
  ...pair([[55, 139], [64, 138], [66, 150], [64, 168], [61, 183], [57, 183], [55, 168], [54, 152]]), // lower leg
  ...pair([[56, 182], [62, 182], [66, 189], [57, 190]]), // foot
];

export const HEAD = { cx: 50, cy: 11, rx: 8, ry: 10 } as const;

// ---- Muscles ----

const FRONT: Partial<Record<MuscleGroup, string[]>> = {
  chest: pair([[51, 35], [60, 33], [68, 35], [71, 40], [67, 49], [58, 51], [51, 49]]),
  shoulders: pair([[68, 32], [73, 34], [78, 39], [78, 46], [73, 44], [70, 39]]),
  biceps: pair([[72, 45], [77.5, 44.5], [80.5, 50], [80, 57], [77.5, 61], [74.5, 61], [72.5, 53]]),
  core: pair([[51, 53], [59, 53], [62, 60], [61, 72], [59, 84], [51, 88]]),
  quads: pair([[55, 99], [62, 95], [68, 98], [68, 110], [65, 124], [61, 133], [57, 133], [54, 118]]),
};

const BACK: Partial<Record<MuscleGroup, string[]>> = {
  upper_back: pair([[50.5, 25], [55, 27], [64, 30], [70, 33], [62, 38], [57, 46], [50.5, 52]]),
  shoulders: pair([[68, 32], [73, 34], [78, 39], [78, 46], [73, 44], [70, 39]]),
  lats: pair([[58, 42], [66, 38], [72, 44], [69, 57], [64, 68], [57, 70], [55, 57]]),
  lower_back: pair([[50.5, 58], [56, 59], [60, 68], [60, 80], [56, 86], [50.5, 87]]),
  triceps: pair([[72, 45], [78, 44], [80.5, 50], [80.5, 56], [78.5, 61], [74.5, 61], [72.5, 53]]),
  glutes: pair([[50.5, 86], [58, 84], [66, 87], [69, 95], [66, 103], [58, 106], [50.5, 102]]),
  hamstrings: pair([[54, 108], [61, 106], [67, 106], [68, 114], [65, 128], [61, 134], [57, 134], [54, 122]]),
  calves: pair([[55, 141], [61, 139], [65, 148], [64, 160], [60, 167], [57, 166], [55, 155]]),
};

export const MUSCLE_PATHS: Record<BodyView, Partial<Record<MuscleGroup, string[]>>> = {
  front: FRONT,
  back: BACK,
};

/** Thin lines that make the abs read as abs (front view, on top of the core shape). */
export const AB_LINES = 'M50 55 L50 86 M52 62 L60 62 M48 62 L40 62 M52 70 L60.5 70 M48 70 L39.5 70 M52 78 L59.5 78 M48 78 L40.5 78';
