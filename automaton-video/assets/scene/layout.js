// Where everything sits, in metres. The writing desk's top is y = 0, X runs to
// the viewer's right, Z towards the viewer. The machine is in the case under
// the desk; the arm comes up through a slot and writes on the paper.
//
// This is a teaching model of a cam-driven writing automaton, drawn from how
// the mechanism works (three cams, three followers, levers and rods), not a
// copy of a particular historical machine.

export const PLANE = { side: 0.03, lift: 0.055, page: 0.08 }; // z of each cam and its follower
export const SHAFT = { x: 0.005, y: -0.13 }; // the cam shaft (runs along Z)
export const ROLLER = 0.0045; // follower roller radius
export const CAM_T = 0.0065; // cam thickness

// rocker: two parallel bars keep the arm's head level while it swings side to side
export const ROCKER = { x: 0.14, y: -0.215, len: 0.3, gap: 0.03 };
export const ELBOW_Y = ROCKER.y + ROCKER.len; // 0.085, the forearm's height with the rocker upright

// arm
export const ARM = { fore: 0.15, hx: 0.08, hy: 0.083 }; // elbow to wrist; wrist to pen tip, forward and down
export const TEXT = { x: -0.0756, z: -0.03 }; // the middle of the writing
export const PAPER = { x: -0.079, z: -0.03, w: 0.15, h: 0.1, y: 0.0012 };

// the page (up and down) linkage at the elbow
export const HORN = { r: 0.025, y: -0.026 }; // on the arm's turning hub
export const CRANK_A = { out: 0.0065, in: 0.032, link: 0.012 };
// the pen lift linkage along the forearm
export const CRANK_B = { at: 0.045, y: 0.018, in: 0.045, out: 0.006 };
export const WRIST_HORN = 0.017;

// follower levers under the cams
export const LEVER = { x: -0.075, y: -0.215, roller: 0.08 };

// clockwork
export const GEAR = { teethBarrel: 60, teethCam: 72, module: 0.00212, z: 0 };
export const BARREL = { x: -0.1343, y: -0.145, r: 0.05, z0: 0.012, z1: 0.055 };

// case
export const CASE = { x0: -0.215, x1: 0.248, z0: -0.13, z1: 0.115, floor: -0.268, wall: 0.012, top: 0.016 };
export const SLOT = { x0: 0.043, x1: 0.226, z0: 0.012, z1: 0.094 }; // the opening in the desk
export const TABLE_Y = CASE.floor - 0.03; // the table the case stands on (on its feet)

// the fly's gear train: two steps up from the cam wheel, then the fan's arbor.
// [x, y, wheel teeth, wheel module, z, pinion teeth]
const step = (from, r, deg) => [from[0] + r * Math.cos((deg * Math.PI) / 180), from[1] + r * Math.sin((deg * Math.PI) / 180)];
const M1 = step([SHAFT.x, SHAFT.y], GEAR.module * 36 + GEAR.module * 4, 148);
const M2 = step(M1, 0.0012 * 30 + 0.0012 * 4, 165);
const FLY_AT = step(M2, 0.0012 * 25 + 0.0012 * 4, 140);
export const TRAIN = {
  m1: { x: M1[0], y: M1[1], teeth: 60, z: -0.016, dir: 148 },
  m2: { x: M2[0], y: M2[1], teeth: 50, z: -0.026, dir: 165 },
  fly: { x: FLY_AT[0], y: FLY_AT[1], z0: 0.045, z1: 0.075, r: 0.024, dir: 140 },
  module: 0.0012,
  pinion: 8,
};
export const BACK = -0.04; // the brass back plate the arbors run in
export const KEY = { x: BARREL.x, y: BARREL.y, z: 0.132 };
