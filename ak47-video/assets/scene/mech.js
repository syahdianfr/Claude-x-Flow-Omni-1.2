// The firing cycle as plain numbers: cycle(p) gives the pose of every moving
// part for a phase p from 0 (ready) to 10 (ready again). One unit of p is about
// a hundredth of a second of the real thing; each shot of the film plays its
// own stretch of p at its own slow-motion rate (timeline.js).
//
//   0 - 0.8   the trigger is pulled          4.1 - 6.5  carrier and bolt go back
//   0.9 - 2   the hammer swings              5.6        the empty case is thrown out
//   2 - 2.15  firing pin hits the primer     6.8 - 9.3  the spring brings them forward
//   2.3 - 3.3 the powder burns               7.5 - 9    the next round is chambered
//   2.9 - 4.2 the bullet runs the barrel     9.3        locked again
import { TRAVEL, FREE, UNLOCK, TWIST, HAMMER, TRIGGER, BULLET, MUZZLE, PORT, ROUND_LEN } from "./layout.js";

const clamp = (x) => Math.min(1, Math.max(0, x));
const ramp = (x, a, b) => clamp((x - a) / (b - a));
const smooth = (x) => x * x * (3 - 2 * x);

// ---------- bullet: distance gone from its seat ----------
export const bulletS = (p) => (p <= 2.9 ? 0 : 0.245 * (p - 2.9) ** 1.5);
const invert = (f, y, a, b) => {
  for (let i = 0; i < 60; i++) {
    const m = (a + b) / 2;
    if (f(m) < y) a = m;
    else b = m;
  }
  return (a + b) / 2;
};
export const pOfBullet = (s) => invert(bulletS, s, 2.9, 12);
export const P_PORT = pOfBullet(PORT.from[0] - BULLET.x0); // the bullet's base clears the gas port
export const P_EXIT = pOfBullet(MUZZLE.x1 - BULLET.x0 - BULLET.len * 0.3); // it leaves the muzzle

// ---------- bolt carrier: distance back from the locked position ----------
const BACK = [4.1, 6.5];
const REST = 6.8;
const HOME = 9.3;
export function carrierC(p) {
  if (p <= BACK[0]) return 0;
  if (p < BACK[1]) return TRAVEL * (1 - (1 - (p - BACK[0]) / (BACK[1] - BACK[0])) ** 1.5);
  if (p < REST) return TRAVEL;
  if (p < HOME) return TRAVEL * (1 - ((p - REST) / (HOME - REST)) ** 1.6);
  return 0;
}
export const pOfBack = (c) => invert(carrierC, c, BACK[0], BACK[1]); // going back
export const pOfHome = (c) => invert((p) => -carrierC(p), -c, REST, HOME); // coming forward

export const EJECT_C = 0.02 + 0.074; // carrier travel at which the case meets the ejector
export const P_EJECT = pOfBack(EJECT_C);
export const STRIP_X = -0.072; // the top round's base, waiting in the magazine
export const P_STRIP = pOfHome(-STRIP_X + UNLOCK);
export const P_UNLOCKED = pOfBack(UNLOCK);
export const P_LOCKING = pOfHome(UNLOCK);
export const P_LOCKED = pOfHome(FREE);

// the next round on its way from the magazine to the chamber: base point and tilt
export function feedPose(x) {
  const y0 = -0.0195;
  const tip = -0.0165 + (0.0165 - 0.0006) * smooth(ramp(x, STRIP_X, -0.055));
  const base = y0 * (1 - smooth(ramp(x, -0.05, -0.016)));
  const tipY = tip * (1 - ramp(x, -0.03, -0.012));
  return { x, y: base, tilt: Math.asin(Math.max(-0.9, Math.min(0.9, (tipY - base) / ROUND_LEN))) };
}

export function cycle(p) {
  const c = carrierC(p);
  const bolt = Math.max(0, c - UNLOCK); // the bolt waits until it is unlocked
  const twist = TWIST * smooth(ramp(c, FREE, UNLOCK));
  const trig = smooth(ramp(p, 0, 0.8)) * (1 - smooth(ramp(p, 9.4, 9.9)));
  // hammer: 1 = resting on the firing pin, 0 = cocked; the carrier pushes it back down
  let hammer;
  if (p < 0.9) hammer = 0;
  else if (p < 2) hammer = ((p - 0.9) / 1.1) ** 2;
  else if (p < BACK[1]) hammer = 1 - smooth(ramp(c, UNLOCK, 0.062));
  else hammer = 0;
  const pin = p < 2 ? 0 : ramp(p, 2, 2.15) * (1 - ramp(p, 3.4, 4));
  const s = bulletS(p);
  const strike = p < 2.15 ? 0 : Math.exp(-(p - 2.15) / 0.12);
  const burn = ramp(p, 2.3, 3.3);
  const gone = ramp(p, P_EXIT, P_EXIT + 1.6); // gas leaving after the bullet
  const out = { p, c, bolt, twist, trig, hammer, pin, s, strike, burn, gas: burn * (1 - gone), port: ramp(p, P_PORT - 0.02, P_PORT + 0.25) * (1 - ramp(p, 5, 6)) };
  out.hammerAngle = HAMMER.back * (1 - hammer);
  out.triggerAngle = -TRIGGER.pull * trig;
  // the case: in the chamber, on the bolt, or in the air (seconds of real time since)
  out.caseX = -bolt;
  out.flight = p > P_EJECT ? (p - P_EJECT) * 0.01 : -1;
  // the next round: in the magazine, then pushed by the bolt face
  const face = -bolt;
  const fed = p >= P_STRIP;
  out.fed = fed;
  out.feed = feedPose(fed ? face : STRIP_X);
  out.lift = p < P_STRIP ? 0 : smooth(ramp(p, pOfHome(0.028), 9.2)); // the stack moves up one round once the bolt has passed
  return out;
}

// where the thrown case is after `t` real seconds: thrown out to the right, up and forward
const V0 = [2.6, 2.3, 4.6];
export function caseFlight(t, ground) {
  const y0 = 0;
  const y = y0 + V0[1] * t - 4.9 * t * t;
  const tg = (V0[1] + Math.sqrt(V0[1] ** 2 + 19.6 * (y0 - ground))) / 9.8; // when it lands
  if (t < tg) return { x: -0.0547 + V0[0] * t, y, z: V0[2] * t, spin: 75 * t, air: true };
  return { x: -0.0547 + V0[0] * tg + 0.05, y: ground + 0.0055, z: V0[2] * tg + 0.06, spin: 75 * tg, air: false };
}
