// Where everything sits, in metres, Y up. A slice of a house: the wall runs
// along Z, the room is on its -X side and the outside on its +X side, on a
// small base (room floor and outside paving). The indoor unit hangs high on
// the room side; the outdoor unit stands on the paving. The refrigerant pipes
// go through one hole in the wall.

export const WALL = { xIn: -0.075, xOut: 0.075, zHalf: 1.3, top: 2.75, plaster: 0.013 };
export const BASE = { top: 0, bottom: -0.08, half: 1.3 };

// cut planes for the X-ray views
export const ZC = 0.3; // through the pipe run, the indoor unit and the compressor
export const ZF = -0.12; // through the outdoor fan's axis

// ---------- indoor unit (split AC "head") ----------
// Its cross-section is drawn in (u, v): u from the wall into the room, v up
// from the unit's underside. It is the same all along its length (Z).
export const IDU = { y: 2.05, depth: 0.235, height: 0.3, zHalf: 0.42 };
export const iduX = (u) => WALL.xIn - u;
export const iduY = (v) => IDU.y + v;
export const iduP = (u, v, z = 0) => [WALL.xIn - u, IDU.y + v, z];
// cross-flow (tangential) fan: a long squirrel-cage drum under the coil
export const XFAN = { u: 0.115, v: 0.105, r: 0.05, rIn: 0.037, z0: -0.39, z1: 0.36, blades: 35 };
// evaporator: three slabs of finned tube wrapped over the fan; each is a line
// (its outer face, where the room air comes in) and a depth toward the fan
export const SLAB_DEPTH = 0.022;
export const SLABS = [
  { id: "A", p0: [0.215, 0.09], p1: [0.222, 0.192] },
  { id: "B", p0: [0.222, 0.198], p1: [0.16, 0.272] },
  { id: "C", p0: [0.15, 0.276], p1: [0.045, 0.215] },
];
export const COIL_Z = 0.405; // the slabs and their tubes run z -0.405..0.405

// Tube centres of the evaporator in (u, v): two staggered rows per slab.
export function slabTubes(slab) {
  const [x0, y0] = slab.p0;
  const [x1, y1] = slab.p1;
  const len = Math.hypot(x1 - x0, y1 - y0);
  const d = [(x1 - x0) / len, (y1 - y0) / len];
  const n = [-d[1], d[0]]; // into the slab, toward the fan
  const count = Math.floor(len / 0.0205);
  const step = len / count;
  const out = [];
  for (let row = 0; row < 2; row++) {
    const depth = SLAB_DEPTH * (row ? 0.72 : 0.28);
    for (let k = 0; k < count; k++) {
      const s = step * (k + (row ? 0.75 : 0.25));
      out.push({ u: x0 + d[0] * s + n[0] * depth, v: y0 + d[1] * s + n[1] * depth, row, k, slab: slab.id });
    }
  }
  return out;
}

// ---------- outdoor unit ----------
export const ODU = { x0: 0.3, x1: 0.6, y0: 0.08, y1: 0.63, z0: -0.4, z1: 0.4, part: 0.15, sheet: 0.012 };
// axial fan behind the front grille, blowing out along +X
export const PROP = { x: 0.5, y: 0.355, z: -0.12, r: 0.172, opening: 0.19 };
// condenser: an L of finned tube along the back and the left side
export const COND = {
  y0: 0.11,
  y1: 0.59,
  rows: 16,
  backX: [0.325, 0.339], // tube column x along the back
  sideZ: [-0.381, -0.367], // tube column z along the left side
  corner: [0.375, -0.33], // centre of the bend round the corner
  zEnd: 0.125, // the back slab's end, short of the partition (its bends reach 0.14)
  xEnd: 0.57, // the side slab's end at the front
  tube: 0.0038,
};
// rotary compressor (shell, motor, pump) and its accumulator
export const COMP = { x: 0.475, z: 0.3, r: 0.06, y0: 0.095, y1: 0.37 };
export const PUMP = { y0: 0.115, y1: 0.155, mid: 0.135, Rc: 0.03, Rr: 0.024, e: 0.006, block: 0.056, vane: Math.PI };
export const ACC = { x: 0.37, z: 0.3, r: 0.03, y0: 0.15, y1: 0.33 };
// electronic expansion valve: a needle in a small brass body, a coil on top
export const EEV = { x: 0.35, z: 0.25, y0: 0.42, y1: 0.47, orifice: 0.447, r: 0.013 };
// service valves on the back panel, where the house pipes connect
export const SV = { suction: [0.3, 0.36, 0.3], liquid: [0.3, 0.285, 0.25] };
// inverter board, upright on the partition, facing the compressor
export const PCB = { x0: 0.355, x1: 0.575, y0: 0.385, y1: 0.5, z: 0.157 };

// ---------- pipes ----------
export const HOLE = { y: 2.12, z: 0.275, r: 0.05 };
const X_RUN = 0.105; // the pipes' distance out from the wall's centre, outside
export const PIPE_R = { suction: 0.0048, liquid: 0.0032, insSuction: 0.016, insLiquid: 0.012 };

// Each path runs in the direction the refrigerant flows.
export const PATHS = {
  // indoor unit -> through the wall -> down the outside -> suction service valve (cool gas)
  suctionOut: [
    [iduX(0.012), HOLE.y, 0.3],
    [WALL.xIn - 0.01, HOLE.y, 0.3],
    [WALL.xOut + 0.005, HOLE.y, 0.3],
    [X_RUN - 0.01, HOLE.y - 0.015, 0.3],
    [X_RUN, HOLE.y - 0.06, 0.3],
    [X_RUN, 0.45, 0.3],
    [X_RUN + 0.012, 0.39, 0.3],
    [X_RUN + 0.06, 0.362, 0.3],
    [0.22, 0.36, 0.3],
    [SV.suction[0] - 0.012, 0.36, 0.3],
  ],
  // suction service valve -> accumulator top
  suctionIn: [
    [SV.suction[0] + 0.004, 0.36, 0.3],
    [0.345, 0.36, 0.3],
    [0.365, 0.355, 0.3],
    [ACC.x, ACC.y1 + 0.012, 0.3],
  ],
  // accumulator bottom -> compressor side, at the pump
  accOut: [
    [ACC.x, ACC.y0 + 0.004, 0.3],
    [ACC.x, 0.139, 0.302],
    [0.39, 0.135, 0.31],
    [0.42, 0.135, 0.318],
  ],
  // compressor top -> condenser inlet header (hot gas)
  discharge: [
    [COMP.x, COMP.y1 - 0.004, COMP.z],
    [COMP.x, 0.47, COMP.z],
    [COMP.x - 0.01, 0.535, 0.285],
    [0.43, 0.572, 0.24],
    [0.37, 0.585, 0.18],
    [0.342, 0.585, 0.155],
    [0.335, 0.585, 0.143],
  ],
  // condenser outlet (bottom) -> expansion valve inlet (warm liquid)
  condOut: [
    [0.335, 0.122, 0.143],
    [0.335, 0.12, 0.185],
    [0.327, 0.14, 0.212],
    [0.325, 0.2, 0.215],
    [0.325, 0.43, 0.215],
    [0.327, 0.452, 0.232],
    [0.336, 0.455, 0.25],
  ],
  // expansion valve outlet -> liquid service valve (cold mix)
  liquidIn: [
    [EEV.x, EEV.y0 + 0.002, EEV.z],
    [EEV.x, 0.33, EEV.z],
    [EEV.x - 0.006, 0.3, EEV.z],
    [0.33, 0.286, EEV.z],
    [SV.liquid[0] + 0.004, 0.285, EEV.z],
  ],
  // liquid service valve -> up the outside -> through the wall -> indoor unit
  liquidOut: [
    [SV.liquid[0] - 0.012, 0.285, 0.25],
    [0.2, 0.285, 0.25],
    [X_RUN + 0.06, 0.29, 0.25],
    [X_RUN + 0.006, 0.33, 0.25],
    [X_RUN, 0.4, 0.25],
    [X_RUN, HOLE.y - 0.06, 0.25],
    [X_RUN - 0.01, HOLE.y - 0.015, 0.25],
    [WALL.xOut + 0.005, HOLE.y, 0.25],
    [WALL.xIn - 0.01, HOLE.y, 0.25],
    [iduX(0.012), HOLE.y, 0.25],
  ],
  // condensate from the drain pan, out through the wall, down to the paving
  drain: [
    [iduX(0.03), iduY(0.02), 0.33],
    [iduX(0.008), HOLE.y - 0.04, 0.29],
    [WALL.xIn - 0.01, HOLE.y - 0.036, 0.274],
    [WALL.xOut + 0.005, HOLE.y - 0.036, 0.274],
    [X_RUN - 0.012, HOLE.y - 0.05, 0.274],
    [X_RUN - 0.004, HOLE.y - 0.1, 0.274],
    [X_RUN - 0.004, 0.22, 0.274],
    [X_RUN + 0.01, 0.12, 0.274],
    [X_RUN + 0.06, 0.07, 0.274],
  ],
};
