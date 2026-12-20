// Where everything sits, in metres. Ground is y = 0, the bike faces +X and its
// right side is +Z (so a camera on the bike's left looks along +Z).
//
// The engine is a 1000 cc inline four: bore 76 mm x stroke 55 mm gives
// 249.5 cc a cylinder, 998 cc in all. Its own frame ("engine local") has the
// crank axis on Z through the origin and the cylinders standing up +Y, intake
// at the back (-X) and exhaust at the front (+X); the whole engine leans
// forward by TILT.
export const TILT = -Math.PI / 6; // 30 degrees forward
export const CRANK = [0.08, 0.38, 0]; // crank centre, world

export const BORE = 0.076;
export const STROKE = 0.055;
export const CRANK_R = STROKE / 2;
export const ROD = 0.105; // connecting rod, centre to centre
export const PIN_TO_CROWN = 0.022; // piston compression height
export const PISTON_SKIRT = 0.019; // pin to skirt bottom
export const DECK = CRANK_R + ROD + PIN_TO_CROWN + 0.001; // block top, engine local y (1 mm above the crown at TDC)
export const RIDGE = DECK + 0.01; // peak of the pent-roof combustion chamber
export const PITCH = 0.09;
export const CYL_Z = [-0.135, -0.045, 0.045, 0.135]; // cylinders 1-4, left to right

// Firing order 1-2-4-3, one firing every 180 degrees of crank. Cylinder i's
// place in its own 720 degree cycle is crank angle minus PHASE[i]
// (0 = top dead centre at the start of intake, 360 = firing).
export const PHASE = [0, 180, 540, 360];

// Valves, in the plane of one cylinder: two intake valves at the back, two
// exhaust valves at the front, each leaning away from the cylinder axis. The
// chamber roof is two planes through the ridge, square to the valve axes.
const deg = Math.PI / 180;
function valve(x, angle, side, dz, head, lift, bucket) {
  const u = [side * Math.sin(angle), Math.cos(angle)]; // valve axis, pointing up the stem
  const seat = [x, RIDGE - Math.abs(x) * Math.tan(angle)];
  return { x, angle, side, dz, head, lift, bucket, u, seat };
}
export const VALVES = {
  in: valve(-0.0165, 11 * deg, -1, 0.0155, 0.03, 0.0105, 0.0145),
  ex: valve(0.0165, 12 * deg, 1, 0.0135, 0.025, 0.0095, 0.013),
};
export const VALVE_REACH = 0.1; // valve face to bucket top, closed
export const CAM_BASE = 0.016; // cam base circle radius
for (const v of Object.values(VALVES)) {
  const k = VALVE_REACH + CAM_BASE;
  v.cam = [v.seat[0] + v.u[0] * k, v.seat[1] + v.u[1] * k]; // camshaft centre
}
export const roofY = (x) => RIDGE - Math.abs(x) * Math.tan(x < 0 ? VALVES.in.angle : VALVES.ex.angle);

export const HEAD_TOP = 0.276; // head / cam cover joint, on the cam centre line
export const COVER_TOP = 0.318;
export const BLOCK = { x: 0.062, bottom: 0.062, z0: -0.19, z1: 0.215 };
export const CHAIN_Z = 0.195; // cam chain, right end
export const CRANK_SPROCKET = 0.0185;
export const CAM_SPROCKET = 0.037; // 2 : 1
export const PRIMARY_Z = 0.232;
export const ROTOR_Z = -0.21;

// Drive line (world, side view x/y)
export const INPUT = [-0.035, 0.425]; // gearbox input shaft = clutch
export const OUTPUT = [-0.1, 0.37]; // output shaft = front sprocket
export const PIVOT = [-0.215, 0.405]; // swingarm pivot
export const FRONT_AXLE = [0.705, 0.3];
export const REAR_AXLE = [-0.705, 0.322];
export const WHEEL = { front: 0.3, rear: 0.322, rim: 0.2159 }; // tyre radii, 17 inch rim
export const STEER_HEAD = [0.42, 0.86];
export const RAKE = 24 * deg;
export const PRIMARY = { crank: 0.044, basket: 0.0795 }; // gear pitch radii, 1.81 : 1
export const GEARBOX_Z = { z0: -0.135, z1: 0.215 };
export const RATIOS = [2.6, 2.0, 1.65, 1.42, 1.27, 1.15]; // gears 1-6
export const SPROCKET = { front: 0.041, rear: 0.106, z: -0.152 }; // 16 and 43 teeth, chain on the left
export const CLUTCH_Z = PRIMARY_Z;

// Engine local point -> world point
export function toWorld([x, y, z = 0]) {
  const c = Math.cos(TILT);
  const s = Math.sin(TILT);
  return [CRANK[0] + x * c - y * s, CRANK[1] + x * s + y * c, CRANK[2] + z];
}
// World point -> engine local point
export function toLocal([x, y, z = 0]) {
  const c = Math.cos(TILT);
  const s = Math.sin(TILT);
  const dx = x - CRANK[0];
  const dy = y - CRANK[1];
  return [dx * c + dy * s, -dx * s + dy * c, z - CRANK[2]];
}

// Piston pin height and crank pin position for a crank-pin angle phi
// (radians, 0 = top dead centre), engine local.
export function slider(phi) {
  const sx = CRANK_R * Math.sin(phi);
  const pinY = CRANK_R * Math.cos(phi) + Math.sqrt(ROD * ROD - sx * sx);
  return { pinY, crankPin: [sx, CRANK_R * Math.cos(phi)], rodAngle: Math.asin(sx / ROD) };
}

// Valve lift (0..1) at cycle angle c (degrees): intake peaks at 90, exhaust at
// 630, each open for 200 degrees of crank (100 of cam).
export function liftCurve(c, peak) {
  let d = (((c - peak) % 720) + 720) % 720;
  if (d > 360) d -= 720;
  const beta = d / 2; // cam degrees from the nose
  if (Math.abs(beta) >= 50) return 0;
  const k = Math.cos((Math.PI / 2) * (beta / 50));
  return k * k;
}
export const INTAKE_PEAK = 90;
export const EXHAUST_PEAK = 630;
