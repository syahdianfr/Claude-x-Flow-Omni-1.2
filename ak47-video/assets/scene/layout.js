// Where everything sits, in metres. The barrel runs along +X, Y is up, and the
// bore's axis is y = 0, z = 0. x = 0 is the breech: the rear face of the
// chambered cartridge. The viewer stands on the +Z side, which is the rifle's
// right-hand side (ejection port and charging handle), and the cutaway plane
// is z = 0: it takes the near half off.
//
// This is a teaching model drawn by eye from how the mechanism works, not from
// drawings: proportions are rounded, clearances and grooves are exaggerated,
// and the trigger group is reduced to a trigger and a hammer.

export const BORE = { r: 0.0042, groove: 0.00045, count: 4, pitch: 0.12, x0: 0.047, x1: 0.424 };
export const BARREL = { x1: 0.415, rBreech: 0.0115, rMid: 0.0088, rFront: 0.0076 };
export const MUZZLE = { x0: 0.402, x1: 0.425, r: 0.0105 };

// cartridge profile, from the base at x = 0: [x, radius]
export const CASE = { len: 0.0385, rim: 0.0057, body: 0.0056, shoulder: 0.0051, neck: 0.0044, wall: 0.00055 };
export const ROUND_LEN = 0.056;
export const BULLET = { x0: 0.0305, len: 0.0255, r: 0.004 };

// bolt group
export const BOLT = { tail: -0.088, rStem: 0.0062, rBody: 0.0088, rHead: 0.0106, head: -0.012, lugX0: -0.0115, lugX1: -0.0035, lug: 0.0148 };
export const SLEEVE = { x0: -0.052, x1: -0.0155, rIn: 0.0093, rOut: 0.0127 };
export const PIN_X = -0.042; // the bolt's cam pin, riding in the carrier's slot
export const PISTON = { y: 0.0255, r: 0.0044, rHead: 0.0076, head0: 0.21, head1: 0.23 };
export const TRAVEL = 0.1; // how far the carrier goes back
export const FREE = 0.006; // carrier travel before the slot starts to turn the bolt
export const UNLOCK = 0.02; // and where the bolt is unlocked and starts to move
export const TWIST = (38 * Math.PI) / 180;

export const GASBLOCK = { x0: 0.208, x1: 0.252, rIn: 0.0079, rOut: 0.0118, front: 0.247 };
export const PORT = { from: [0.226, 0.0035], to: [0.239, 0.0205], r: 0.0018 };

export const HAMMER = { x: -0.098, y: -0.03, arm: 0.034, back: (88 * Math.PI) / 180 };
export const TRIGGER = { x: -0.117, y: -0.037, pull: (13 * Math.PI) / 180 };
export const SPRING = { y: 0.0195, x0: -0.192, r: 0.0048 };

export const RECEIVER = { x0: -0.205, x1: 0.036, top: 0.012, bottom: -0.043, half: 0.0165, wall: 0.002 };
export const COVER = { x0: -0.2, x1: 0.002, top: 0.038 };
export const PORT_X = [-0.09, -0.004]; // the ejection port

// magazine: an arc that starts straight down and curves forward
export const MAG = { x: -0.044, y: -0.0195, R: 0.3, arc: (40 * Math.PI) / 180, wIn: 0.0595, wOut: 0.0625, tIn: 0.0232, tOut: 0.0262, rounds: 24, pitch: 0.00585, stagger: 0.0054 };
export function magPoint(s) {
  // s: metres along the arc from the top round's centre; returns the point and the turn there
  const a = s / MAG.R;
  return { x: MAG.x + MAG.R * (1 - Math.cos(a)), y: MAG.y - MAG.R * Math.sin(a), a };
}

export const CRATE = { h: 0.3, top: -0.262 }; // the crate the rifle rests on: its lid's height
export const GROUND = CRATE.top - 2 * CRATE.h + 0.012;
