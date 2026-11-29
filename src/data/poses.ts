/**
 * Exercise demonstrations as a 2D mannequin.
 *
 * Each animation is a list of key poses. A pose is a root position plus the absolute direction
 * of every body segment in degrees (0 = down, 90 = toward +x, 180 = up). Interpolating directions
 * keeps limbs rigid, so the figure moves through arcs like a real body. A limb can instead be
 * solved by two-bone IK toward a target point, which keeps hands on a bar or feet on the floor.
 *
 * Canvas: x 0..100, y -10..94, floor at y = 90. Side views face +x.
 */

export const FLOOR = 90;
export const VIEW_BOX = '0 -10 100 104';

const TORSO = 26;
const HEAD = 7.5;
const UPPER_ARM = 12;
const FOREARM = 12;
const THIGH = 18;
const SHIN = 18;
const TOE = 5;
const SHOULDER_HALF = 8;
const HIP_HALF = 4.5;
export const HEAD_RADIUS = 5.5;

/** Joint order in the solved array (x, y pairs). */
export const J = {
  head: 0,
  neck: 1,
  hip: 2,
  shR: 3,
  elR: 4,
  haR: 5,
  shL: 6,
  elL: 7,
  haL: 8,
  hpR: 9,
  knR: 10,
  ftR: 11,
  hpL: 12,
  knL: 13,
  ftL: 14,
  toeR: 15,
  toeL: 16,
} as const;

export type Prop =
  | { k: 'rect'; x: number; y: number; w: number; h: number }
  | { k: 'line'; x1: number; y1: number; x2: number; y2: number }
  | { k: 'dot'; x: number; y: number; r: number }
  /** Filled disc that follows a joint: weight plate, dumbbell, roller pad. */
  | { k: 'plate'; j: number; r: number; dx?: number; dy?: number }
  /** Line from a fixed point to a joint: cable or resistance band. */
  | { k: 'cable'; x: number; y: number; j: number };

export interface Anim {
  /** 0 = side view, 1 = front view. */
  view: number;
  /** What `at` positions: 0 hip, 1 near foot, 2 near knee, 3 neck. */
  anchor: number;
  /** IK bend direction per limb [armR, armL, legR, legL]. 0 = limb uses directions (FK). */
  ik: number[];
  /** Flattened poses: x, y, torso, head, armR x2, armL x2, legR x2, legL x2, toeR, toeL. */
  frames: number[][];
  props: Prop[];
  /** Duration of one frame-to-frame move in ms. */
  ms: number;
}

const RAD = Math.PI / 180;

/** Solves joint positions for an interpolated pose. */
export function solvePose(view: number, anchor: number, ik: number[], v: number[]): number[] {
  const out: number[] = new Array(34).fill(0);
  const set = (j: number, x: number, y: number) => {
    out[j * 2] = x;
    out[j * 2 + 1] = y;
  };
  const dx = (deg: number, len: number) => Math.sin(deg * RAD) * len;
  const dy = (deg: number, len: number) => Math.cos(deg * RAD) * len;

  let hipX = v[0];
  let hipY = v[1];
  if (anchor === 1) {
    hipX = v[0] - dx(v[9], SHIN) - dx(v[8], THIGH);
    hipY = v[1] - dy(v[9], SHIN) - dy(v[8], THIGH);
  } else if (anchor === 2) {
    hipX = v[0] - dx(v[8], THIGH);
    hipY = v[1] - dy(v[8], THIGH);
  } else if (anchor === 3) {
    hipX = v[0] - dx(v[2], TORSO);
    hipY = v[1] - dy(v[2], TORSO);
  }
  const neckX = hipX + dx(v[2], TORSO);
  const neckY = hipY + dy(v[2], TORSO);
  set(J.hip, hipX, hipY);
  set(J.neck, neckX, neckY);
  set(J.head, neckX + dx(v[3], HEAD), neckY + dy(v[3], HEAD));

  const shoulder = view === 1 ? SHOULDER_HALF : 0;
  const pelvis = view === 1 ? HIP_HALF : 0;

  // Root joint, mid joint and end joint for each limb, with the pose slot that drives it.
  const limb = (
    root: number,
    mid: number,
    end: number,
    rx: number,
    ry: number,
    slot: number,
    bend: number,
    a: number,
    b: number
  ) => {
    set(root, rx, ry);
    if (bend === 0) {
      const mx = rx + dx(v[slot], a);
      const my = ry + dy(v[slot], a);
      set(mid, mx, my);
      set(end, mx + dx(v[slot + 1], b), my + dy(v[slot + 1], b));
      return;
    }
    const tx = v[slot] - rx;
    const ty = v[slot + 1] - ry;
    const reach = Math.min(Math.max(Math.hypot(tx, ty), 0.5), a + b - 0.05);
    const base = Math.atan2(ty, tx);
    const cos = (a * a + reach * reach - b * b) / (2 * a * reach);
    const inner = Math.acos(Math.min(1, Math.max(-1, cos)));
    set(mid, rx + Math.cos(base + bend * inner) * a, ry + Math.sin(base + bend * inner) * a);
    set(end, rx + Math.cos(base) * reach, ry + Math.sin(base) * reach);
  };

  limb(J.shR, J.elR, J.haR, neckX + shoulder, neckY, 4, ik[0], UPPER_ARM, FOREARM);
  limb(J.shL, J.elL, J.haL, neckX - shoulder, neckY, 6, ik[1], UPPER_ARM, FOREARM);
  limb(J.hpR, J.knR, J.ftR, hipX + pelvis, hipY, 8, ik[2], THIGH, SHIN);
  limb(J.hpL, J.knL, J.ftL, hipX - pelvis, hipY, 10, ik[3], THIGH, SHIN);

  set(J.toeR, out[J.ftR * 2] + dx(v[12], TOE), out[J.ftR * 2 + 1] + dy(v[12], TOE));
  set(J.toeL, out[J.ftL * 2] + dx(v[13], TOE), out[J.ftL * 2 + 1] + dy(v[13], TOE));
  return out;
}

/** Pose at time `t`, where t runs from 0 to frames.length - 1. */
export function poseAt(frames: number[][], t: number): number[] {
  const last = frames.length - 1;
  const clamped = Math.min(Math.max(t, 0), last);
  const i = Math.min(Math.floor(clamped), last - 1);
  const f = clamped - i;
  const a = frames[i];
  const b = frames[i + 1];
  const v: number[] = new Array(a.length);
  for (let k = 0; k < a.length; k++) v[k] = a[k] + (b[k] - a[k]) * f;
  return v;
}

type Pair = [number, number];

interface PoseIn {
  at: Pair;
  torso: number;
  head?: number;
  /** Near arm: [upper arm, forearm] directions, or the hand target when the arm uses IK. */
  arm: Pair;
  armL?: Pair;
  /** Near leg: [thigh, shin] directions, or the foot target when the leg uses IK. */
  leg: Pair;
  legL?: Pair;
  toe?: number;
  toeL?: number;
}

interface Options {
  view?: 'side' | 'front';
  anchor?: 'hip' | 'foot' | 'knee' | 'neck';
  ikArm?: number;
  ikLeg?: number;
  /** Set when the far leg differs from the near leg. Defaults to `ikLeg`. */
  ikLegL?: number;
  props?: Prop[];
  ms?: number;
}

function make(o: Options, ...poses: PoseIn[]): Anim {
  const front = o.view === 'front';
  const ikArm = o.ikArm ?? 0;
  const ikLeg = o.ikLeg ?? 0;
  const ikLegL = o.ikLegL ?? ikLeg;
  // In a front view the far side defaults to a mirror image of the near side.
  const mirror = (p: Pair, usesIk: boolean): Pair =>
    !front ? p : usesIk ? [100 - p[0], p[1]] : [-p[0], -p[1]];
  return {
    view: front ? 1 : 0,
    anchor: { hip: 0, foot: 1, knee: 2, neck: 3 }[o.anchor ?? 'hip'],
    ik: [ikArm, front ? -ikArm : ikArm, ikLeg, front ? -ikLegL : ikLegL],
    props: o.props ?? [],
    ms: o.ms ?? 1200,
    frames: poses.map((p) => {
      const armL = p.armL ?? mirror(p.arm, ikArm !== 0);
      const legL = p.legL ?? mirror(p.leg, ikLegL !== 0);
      const toe = p.toe ?? 90;
      const toeL = p.toeL ?? (front ? -toe : toe);
      return [...p.at, p.torso, p.head ?? p.torso, ...p.arm, ...armL, ...p.leg, ...legL, toe, toeL];
    }),
  };
}

const bench = (x: number, y: number, w: number): Prop[] => [
  { k: 'rect', x, y, w, h: 4 },
  { k: 'line', x1: x + 4, y1: y + 4, x2: x + 4, y2: FLOOR },
  { k: 'line', x1: x + w - 4, y1: y + 4, x2: x + w - 4, y2: FLOOR },
];
const plate = (r: number, j: number = J.haR, dx = 0, dy = 0): Prop => ({ k: 'plate', j, r, dx, dy });

// Shared lower-body shapes for standing lifts.
const STAND: Pair = [0, 0];
const HINGE: Pair = [14, -6];
const SQUAT: Pair = [78, -18];

function squat(armTop: Pair, armBottom: Pair, props: Prop[] = []): Anim {
  return make(
    { anchor: 'foot', props },
    { at: [48, FLOOR], torso: 180, arm: armTop, leg: STAND },
    { at: [48, FLOOR], torso: 148, arm: armBottom, leg: SQUAT }
  );
}

function hinge(torso: number, armTop: Pair, armBottom: Pair, props: Prop[], leg: Pair = HINGE): Anim {
  return make(
    { anchor: 'foot', props },
    { at: [50, FLOOR], torso: 180, arm: armTop, leg: STAND },
    { at: [50, FLOOR], torso, arm: armBottom, leg }
  );
}

function bentRow(r: number): Anim {
  return make(
    { anchor: 'foot', props: [plate(r)] },
    { at: [44, FLOOR], torso: 115, arm: [0, 0], leg: HINGE },
    { at: [44, FLOOR], torso: 115, arm: [-100, 10], leg: HINGE }
  );
}

function seatedRow(props: Prop[]): Anim {
  return make(
    { props },
    { at: [36, 80], torso: 172, arm: [85, 85], leg: [80, 70], toe: 160 },
    { at: [36, 80], torso: 186, arm: [-30, 95], leg: [80, 70], toe: 160 }
  );
}

function benchPress(r: number): Anim {
  return make(
    { ikArm: 1, props: [...bench(10, 72, 52), plate(r)] },
    { at: [50, 70], torso: 270, arm: [24, 46.3], leg: [85, 0] },
    { at: [50, 70], torso: 270, arm: [33, 62], leg: [85, 0] }
  );
}

function overheadPress(r: number): Anim {
  return make(
    { anchor: 'foot', ikArm: 1, props: [plate(r)] },
    { at: [50, FLOOR], torso: 180, arm: [55, 27], leg: STAND },
    { at: [50, FLOOR], torso: 180, arm: [51, 4.3], leg: STAND }
  );
}

function curl(props: Prop[]): Anim {
  return make(
    { anchor: 'foot', props },
    { at: [48, FLOOR], torso: 180, arm: [3, 8], leg: STAND },
    { at: [48, FLOOR], torso: 180, arm: [8, 155], leg: STAND }
  );
}

export const ANIMS: Record<string, Anim> = {
  // ----- Push -----
  pushUp: make(
    { anchor: 'foot', ikArm: 1 },
    { at: [10, 86], torso: 108.8, arm: [68.5, FLOOR], leg: [-71.2, -71.2], toe: 0 },
    { at: [10, 86], torso: 92.8, arm: [68.5, FLOOR], leg: [-87.2, -87.2], toe: 0 }
  ),
  kneePushUp: make(
    { anchor: 'knee', ikArm: 1 },
    { at: [30, 89], torso: 121.5, arm: [67.5, FLOOR], leg: [-58.5, -110], toe: -150 },
    { at: [30, 89], torso: 97.8, arm: [67.5, FLOOR], leg: [-82.2, -110], toe: -150 }
  ),
  pikePushUp: make(
    { anchor: 'foot', ikArm: -1 },
    { at: [22, 86], torso: 48, arm: [79, FLOOR], leg: [-35, -35], toe: 20 },
    { at: [22, 86], torso: 46, arm: [79, FLOOR], leg: [-40, -40], toe: 20 }
  ),
  bench: benchPress(6),
  dbBench: benchPress(3),
  machinePress: make(
    {
      ikArm: 1,
      props: [
        { k: 'rect', x: 26, y: 72, w: 16, h: 4 },
        { k: 'line', x1: 27, y1: 40, x2: 30, y2: 72 },
        { k: 'line', x1: 34, y1: 76, x2: 34, y2: FLOOR },
        plate(2.2),
      ],
    },
    { at: [34, 70], torso: 185, arm: [35, 49], leg: [85, 5] },
    { at: [34, 70], torso: 185, arm: [55.5, 46], leg: [85, 5] }
  ),
  barPress: overheadPress(6),
  dbPress: overheadPress(3),
  lateralRaise: make(
    { view: 'front', props: [plate(3, J.haR), plate(3, J.haL)] },
    { at: [50, 54], torso: 180, arm: [8, 4], leg: [3, 0] },
    { at: [50, 54], torso: 180, arm: [85, 85], leg: [3, 0] }
  ),

  // ----- Pull -----
  pullUp: make(
    {
      ikArm: 1,
      props: [
        { k: 'line', x1: 38, y1: 6, x2: 74, y2: 6 },
        { k: 'line', x1: 56, y1: 6, x2: 56, y2: 14 },
        { k: 'dot', x: 56, y: 14, r: 1.8 },
      ],
    },
    { at: [55, 63.8], torso: 178, arm: [56, 14], leg: [5, -80], toe: 0 },
    { at: [47, 46], torso: 172, arm: [56, 14], leg: [5, -80], toe: 0 }
  ),
  pulldown: make(
    {
      ikArm: 1,
      props: [
        { k: 'rect', x: 34, y: 72, w: 16, h: 4 },
        { k: 'line', x1: 42, y1: 76, x2: 42, y2: FLOOR },
        { k: 'line', x1: 30, y1: -6, x2: 60, y2: -6 },
        { k: 'cable', x: 46, y: -6, j: J.haR },
        plate(1.8),
      ],
    },
    { at: [44, 70], torso: 188, arm: [46, 21.5], leg: [85, 0] },
    { at: [44, 70], torso: 188, arm: [46, 46], leg: [85, 0] }
  ),
  barRow: bentRow(6),
  dbRow: bentRow(3),
  cableRow: seatedRow([
    { k: 'rect', x: 28, y: 82, w: 16, h: 4 },
    { k: 'rect', x: 90, y: 40, w: 4, h: 50 },
    { k: 'cable', x: 90, y: 60, j: J.haR },
  ]),
  bandRow: seatedRow([{ k: 'cable', x: 71, y: 89, j: J.haR }]),

  // ----- Arms -----
  dbCurl: curl([plate(3)]),
  barCurl: curl([plate(5)]),
  bandCurl: curl([{ k: 'cable', x: 50, y: FLOOR, j: J.haR }]),
  pushdown: make(
    {
      anchor: 'foot',
      props: [
        { k: 'rect', x: 66, y: -6, w: 4, h: 96 },
        { k: 'line', x1: 58, y1: -6, x2: 66, y2: -6 },
        { k: 'cable', x: 58, y: -6, j: J.haR },
      ],
    },
    { at: [44, FLOOR], torso: 172, arm: [10, 150], leg: STAND },
    { at: [44, FLOOR], torso: 172, arm: [10, 15], leg: STAND }
  ),
  overheadExt: make(
    { anchor: 'foot', props: [plate(3)] },
    { at: [50, FLOOR], torso: 180, arm: [170, 330], leg: STAND },
    { at: [50, FLOOR], torso: 180, arm: [170, 185], leg: STAND }
  ),
  benchDip: make(
    { ikArm: 1, ikLeg: -1, props: bench(12, 68, 26) },
    { at: [39.4, 70.3], torso: 183, arm: [36, 68], leg: [66, FLOOR], toe: 150 },
    { at: [41, 82], torso: 180, arm: [36, 68], leg: [66, FLOOR], toe: 150 }
  ),
  wristCurl: make(
    { props: [...bench(24, 72, 24), plate(3)] },
    { at: [36, 70], torso: 150, arm: [20, 78], leg: [88, 0] },
    { at: [36, 70], torso: 150, arm: [20, 55], leg: [88, 0] }
  ),
  farmerHold: make(
    { anchor: 'foot', props: [plate(3.5)], ms: 1600 },
    { at: [50, FLOOR], torso: 180, arm: [2, 4], leg: STAND },
    { at: [50, FLOOR], torso: 178, arm: [0, 2], leg: STAND }
  ),

  // ----- Legs -----
  squat: squat([8, 15], [80, 95]),
  gobletSquat: squat([15, 160], [40, 150], [plate(3.5)]),
  barSquat: squat([-20, 170], [0, 190], [plate(7)]),
  legPress: make(
    {
      props: [
        { k: 'line', x1: 16, y1: 46, x2: 34, y2: 78 },
        { k: 'line', x1: 34, y1: 78, x2: 46, y2: 78 },
        plate(5, J.ftR, 4, -2),
      ],
    },
    { at: [36, 74], torso: 215, arm: [20, 60], leg: [140, 80], toe: 150 },
    { at: [36, 74], torso: 215, arm: [20, 60], leg: [115, 112], toe: 170 }
  ),
  lunge: make(
    { ikLeg: -1 },
    { at: [49, 62], torso: 180, arm: [5, 10], leg: [63, FLOOR], legL: [27, FLOOR], toeL: 40 },
    { at: [46, 69], torso: 178, arm: [5, 10], leg: [63, FLOOR], legL: [27, FLOOR], toeL: 40 }
  ),
  stepUp: make(
    { ikLeg: -1, ikLegL: 0, props: [{ k: 'rect', x: 54, y: 78, w: 26, h: 12 }] },
    { at: [47.4, 57.2], torso: 168, arm: [5, 10], leg: [62, 78], legL: [17.7, -29.5] },
    { at: [62, 42], torso: 180, arm: [5, 10], leg: [62, 78], legL: [-8, -8] }
  ),
  goodMorning: hinge(105, [135, 250], [60, 175], []),
  dbRdl: hinge(110, [3, 5], [0, 0], [plate(3)]),
  barRdl: hinge(110, [3, 5], [0, 0], [plate(6)]),
  deadlift: hinge(112, [3, 3], [-5, -5], [plate(7.5)], [55, -15]),
  legCurl: make(
    { props: [...bench(18, 66, 52), plate(2.5, J.ftR)] },
    { at: [50, 64], torso: 270, arm: [280, 30], leg: [90, 90], toe: 20 },
    { at: [50, 64], torso: 270, arm: [280, 30], leg: [90, 200], toe: 130 }
  ),
  calfRaise: make(
    { ms: 900 },
    { at: [50, 54], torso: 180, arm: [4, 8], leg: STAND, toe: 90 },
    { at: [50, 50], torso: 180, arm: [4, 8], leg: STAND, toe: 35 }
  ),
  gluteBridge: make(
    { anchor: 'neck', ikLeg: -1 },
    { at: [22, 86], torso: 270, head: 270, arm: [90, 90], leg: [68, FLOOR] },
    { at: [22, 86], torso: 295, head: 270, arm: [90, 90], leg: [68, FLOOR] }
  ),
  hipThrust: make(
    { anchor: 'neck', ikLeg: -1, props: [...bench(4, 72, 24), plate(6)] },
    { at: [26, 70], torso: 236, arm: [56, 56], leg: [70, FLOOR] },
    { at: [26, 70], torso: 272, arm: [92, 92], leg: [70, FLOOR] }
  ),

  // ----- Core and lower back -----
  plank: make(
    { anchor: 'foot', ms: 1800 },
    { at: [12, 86], torso: 97.4, arm: [0, 90], leg: [-82.6, -82.6], toe: 0 },
    { at: [12, 86], torso: 96.6, arm: [0, 90], leg: [-83.4, -83.4], toe: 0 }
  ),
  birdDog: make(
    {},
    { at: [42, 72], torso: 103.3, arm: [0, 0], leg: [0, -90], toe: -90 },
    {
      at: [42, 72],
      torso: 103.3,
      arm: [100, 100],
      armL: [0, 0],
      leg: [0, -90],
      legL: [-95, -90],
      toe: -90,
      toeL: 0,
    }
  ),
  crunch: make(
    {},
    { at: [44, 86], torso: 268, arm: [215, 5], leg: [125, 35] },
    { at: [44, 86], torso: 245, arm: [192, -18], leg: [125, 35] }
  ),
  legRaise: make(
    {},
    { at: [52, 86], torso: 270, arm: [90, 90], leg: [88, 88], toe: 180 },
    { at: [52, 86], torso: 270, arm: [90, 90], leg: [178, 178], toe: 270 }
  ),
  russianTwist: make(
    { ikArm: 1, ms: 800 },
    { at: [46, 84], torso: 207, arm: [54, 68], leg: [125, 70], toe: 160 },
    { at: [46, 84], torso: 203, arm: [40, 78], leg: [125, 70], toe: 160 }
  ),
  superman: make(
    {},
    { at: [58, 86], torso: 270, arm: [270, 270], leg: [90, 90], toe: 75 },
    { at: [58, 86], torso: 260, arm: [258, 255], leg: [100, 100], toe: 85 }
  ),

  // ----- Conditioning -----
  jumpingJack: make(
    { view: 'front', ms: 450 },
    { at: [50, 54], torso: 180, arm: [10, 5], leg: [2, 2] },
    { at: [50, 56.6], torso: 180, arm: [150, 165], leg: [22, 22] }
  ),
  highKnees: make(
    { ms: 350 },
    { at: [50, 53], torso: 180, arm: [-30, 60], armL: [40, 110], leg: [85, 5], legL: [0, 0] },
    { at: [50, 54], torso: 180, arm: [5, 80], armL: [5, 80], leg: [0, 0], legL: [0, 0] },
    { at: [50, 53], torso: 180, arm: [40, 110], armL: [-30, 60], leg: [0, 0], legL: [85, 5] }
  ),
  mountainClimber: make(
    { anchor: 'neck', ikLeg: -1, ms: 450 },
    { at: [66, 66], torso: 96, arm: [0, 0], leg: [44, 86], legL: [8, 86], toe: 0 },
    { at: [66, 66], torso: 96, arm: [0, 0], leg: [8, 86], legL: [44, 86], toe: 0 }
  ),
};

export const FALLBACK_ANIM = ANIMS.squat;
