// The machine's kinematics, exact and rigid: from the pen point back through
// the arm, cranks and rods to the three followers, and from the followers'
// paths the edges of the three cams. Running it forwards, the cams move the pen.
import { ARM, CRANK_A, CRANK_B, ELBOW_Y, HORN, LEVER, PLANE, ROCKER, ROLLER, SHAFT, TEXT, WRIST_HORN, PAPER, GEAR } from "./layout.js";
import { penAt, STEPS } from "./path.js";

const { sin, cos, atan2, asin, hypot, PI } = Math;
const hr = hypot(ARM.hx, ARM.hy);
const hAng = atan2(ARM.hy, ARM.hx);

// joint angles that put the pen point at (x, y, z)
export function solveArm(x, y, z) {
  let a = 0;
  let turn = 0;
  let w = 0;
  let reach = ARM.fore + ARM.hx;
  for (let i = 0; i < 14; i++) {
    const ey = ROCKER.y + ROCKER.len * cos(a);
    w = asin((y - ey) / hr) + hAng;
    reach = ARM.fore + ARM.hx * cos(w) + ARM.hy * sin(w);
    turn = asin((z - PLANE.lift) / reach);
    a = asin((x + reach * cos(turn) - ROCKER.x) / ROCKER.len);
  }
  return { a, turn, w };
}
// and back: the pen point for given joint angles
export function penOf({ a, turn, w }) {
  const reach = ARM.fore + ARM.hx * cos(w) + ARM.hy * sin(w);
  return { x: ROCKER.x + ROCKER.len * sin(a) - reach * cos(turn), y: ROCKER.y + ROCKER.len * cos(a) + ARM.hx * sin(w) - ARM.hy * cos(w), z: PLANE.lift + reach * sin(turn) };
}
export const REST = solveArm(TEXT.x, PAPER.y, TEXT.z);
// with the rocker upright and the pen on the paper
const wDown = (a) => asin((PAPER.y - (ROCKER.y + ROCKER.len * cos(a))) / hr) + hAng;

// root of f near 0 on [-lim, lim] (monotonic there)
function root(f, lim = 1.1) {
  let lo = -lim;
  let hi = lim;
  const up = f(hi) > f(lo);
  for (let i = 0; i < 48; i++) {
    const m = (lo + hi) / 2;
    if (f(m) > 0 === up) hi = m;
    else lo = m;
  }
  return (lo + hi) / 2;
}
const dist = (p, q) => hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);

const T0 = REST.turn;
const W0 = wDown(0);

// positions of every pin for given joint angles
function elbow(a) {
  return [ROCKER.x + ROCKER.len * sin(a), ROCKER.y + ROCKER.len * cos(a), PLANE.lift];
}
function pins(j) {
  const E = elbow(j.a);
  // page linkage: horn on the hub, short link, bell crank, long rod
  const d = j.turn - T0;
  const horn = [E[0] + HORN.r * sin(d), E[1] + HORN.y, E[2] + HORN.r * cos(d)];
  const A = [E[0] - CRANK_A.link, E[1] + HORN.y - CRANK_A.out, PLANE.page];
  const outA = (p) => [A[0] - CRANK_A.out * sin(p), A[1] + CRANK_A.out * cos(p), A[2]];
  const phi = root((p) => dist(outA(p), horn) - CRANK_A.link, 1.2);
  const inA = [A[0] - CRANK_A.in * cos(phi), A[1] - CRANK_A.in * sin(phi), A[2]];
  // lift linkage, in the forearm's own plane (s: forwards, u: up), then turned into place
  const f = [-cos(j.turn), 0, sin(j.turn)];
  const put = (s, u) => [E[0] + f[0] * s, E[1] + u, E[2] + f[2] * s];
  const wh = [ARM.fore - WRIST_HORN * sin(j.w - W0), CRANK_B.y + CRANK_B.out - WRIST_HORN + WRIST_HORN * cos(j.w - W0)];
  const Lw = ARM.fore - CRANK_B.at;
  const outB = (c) => [CRANK_B.at + CRANK_B.out * sin(c), CRANK_B.y + CRANK_B.out * cos(c)];
  const chi = root((c) => hypot(wh[0] - outB(c)[0], wh[1] - outB(c)[1]) - Lw, 1.2);
  const inB = [CRANK_B.at - CRANK_B.in * cos(chi), CRANK_B.y + CRANK_B.in * sin(chi)];
  return { E, f, horn, A, outA: outA(phi), inA, phi, chi, B: put(CRANK_B.at, CRANK_B.y), outB: put(...outB(chi)), inB: put(...inB), wristHorn: put(...wh), W: put(ARM.fore, 0) };
}

// follower levers: a pivot, a roller under the cam and a rod pin at the far end
const nominal = pins({ a: 0, turn: T0, w: W0 });
const rodEnd = { page: [nominal.inA[0], nominal.inA[1] - ROCKER.len], lift: [ROCKER.x, nominal.inB[1] - ROCKER.len] };
const BASE = { side: 0.049, page: 0.05, lift: 0.05 }; // mean cam radius
function lever(which) {
  const [ex, ey] = rodEnd[which];
  const r = [SHAFT.x - LEVER.x, SHAFT.y - BASE[which] - ROLLER - LEVER.y];
  return { end: [ex - LEVER.x, ey - LEVER.y], roller: r };
}
export const LEVERS = { page: lever("page"), lift: lever("lift") };
const rot = ([x, y], g) => [x * cos(g) - y * sin(g), x * sin(g) + y * cos(g)];
function solveLever(which, top) {
  const L = LEVERS[which];
  const z = PLANE[which];
  return root((g) => {
    const e = rot(L.end, g);
    return dist([LEVER.x + e[0], LEVER.y + e[1], z], top) - ROCKER.len;
  }, 0.35);
}
export const FINGER = [SHAFT.x + BASE.side + ROLLER - ROCKER.x, SHAFT.y - ROCKER.y]; // rocker pivot to its roller

// every moving part's position for given joint angles
export function linkage(j) {
  const p = pins(j);
  const gPage = solveLever("page", p.inA);
  const gLift = solveLever("lift", p.inB);
  const at = (which, g, k) => {
    const v = rot(LEVERS[which][k], g);
    return [LEVER.x + v[0], LEVER.y + v[1], PLANE[which]];
  };
  const s = rot(FINGER, -j.a);
  return {
    ...j, ...p, gPage, gLift,
    rodPage: at("page", gPage, "end"), rodLift: at("lift", gLift, "end"),
    roller: { side: [ROCKER.x + s[0], ROCKER.y + s[1], PLANE.side], page: at("page", gPage, "roller"), lift: at("lift", gLift, "roller") },
  };
}

// The arm's state at cam angle `deg`. `only`: just this cam at work ("side" or
// "page"), the other two joints held and the pen kept on the paper.
export function machineAt(program, deg, only = null) {
  const p = penAt(program, deg);
  const j = solveArm(p.x, p.y, p.z);
  if (only === "side") {
    const k = { a: j.a, turn: T0, w: wDown(j.a) };
    return linkage(k);
  }
  if (only === "page") return linkage({ a: 0, turn: j.turn, w: W0 });
  return linkage(j);
}

// ---------- cams ----------
// The cam turns anticlockwise by `deg` as seen from the front. Its edge is the
// path of the roller's centre seen from the turning cam, moved in by the
// roller's radius.
export function camProfiles(program, step = 6) {
  const n = STEPS / step;
  const centres = { side: [], page: [], lift: [] };
  for (let i = 0; i < n; i++) {
    const deg = (i / n) * 360;
    const m = machineAt(program, deg);
    for (const k of Object.keys(centres)) {
      const c = m.roller[k];
      centres[k].push(rot([c[0] - SHAFT.x, c[1] - SHAFT.y], (-deg * PI) / 180));
    }
  }
  const out = {};
  for (const [k, pts] of Object.entries(centres)) {
    const normals = pts.map((_, i) => {
      const a = pts[(i - 1 + n) % n];
      const b = pts[(i + 1) % n];
      const l = hypot(b[0] - a[0], b[1] - a[1]);
      return [(b[1] - a[1]) / l, (a[0] - b[0]) / l];
    });
    // towards the shaft: the same side of the path all the way round, also where it runs steeply
    const side = normals.reduce((sum, m, i) => sum + m[0] * pts[i][0] + m[1] * pts[i][1], 0) > 0 ? -1 : 1;
    out[k] = pts.map((p, i) => [p[0] + side * normals[i][0] * ROLLER, p[1] + side * normals[i][1] * ROLLER])
      // where the path bends tighter than the roller, the roller itself would cut the metal away
      .filter((q) => pts.every((p) => hypot(p[0] - q[0], p[1] - q[1]) > ROLLER - 0.00006));
  }
  return out;
}
// turns of the spring barrel for a turn of the cams
export const BARREL_PER_CAM = GEAR.teethCam / GEAR.teethBarrel;
void ELBOW_Y;
