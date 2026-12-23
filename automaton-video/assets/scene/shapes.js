// 2D outlines turned into solids: extrusions, gears, sprockets and the path a
// roller chain takes around its sprockets.
import * as THREE from "three";

// ExtrudeGeometry only fixes the holes' direction when it has to turn the
// outline round, so hand it an anticlockwise outline and clockwise holes:
// otherwise a hole's walls come out facing into the solid.
const v2 = (list) => list.map(([a, b]) => new THREE.Vector2(a, b));
const shapeOf = (pts, holes = []) => {
  const outline = v2(pts);
  if (THREE.ShapeUtils.isClockWise(outline)) outline.reverse();
  const s = new THREE.Shape(outline);
  for (const h of holes) {
    const path = v2(h);
    if (!THREE.ShapeUtils.isClockWise(path)) path.reverse();
    s.holes.push(new THREE.Path(path));
  }
  return s;
};

export const circlePts = (cx, cy, r, n = 48, a0 = 0, a1 = Math.PI * 2) => {
  const out = [];
  const full = Math.abs(a1 - a0 - Math.PI * 2) < 1e-6;
  const steps = full ? n : n + 1;
  for (let k = 0; k < steps; k++) {
    const a = a0 + ((a1 - a0) * k) / n;
    out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return out;
};

export const roundRectPts = (x0, y0, x1, y1, r, n = 6) => {
  const out = [];
  const corners = [
    [x1 - r, y0 + r, -Math.PI / 2],
    [x1 - r, y1 - r, 0],
    [x0 + r, y1 - r, Math.PI / 2],
    [x0 + r, y0 + r, Math.PI],
  ];
  for (const [cx, cy, a] of corners) for (let k = 0; k <= n; k++) out.push([cx + r * Math.cos(a + (k / n) * (Math.PI / 2)), cy + r * Math.sin(a + (k / n) * (Math.PI / 2))]);
  return out;
};

// Outline in the X/Y plane, extruded along Z from z0 to z1.
export function extrudeXY(pts, holes, z0, z1, { bevel = 0, curveSegments = 24 } = {}) {
  const geo = new THREE.ExtrudeGeometry(shapeOf(pts, holes), {
    depth: z1 - z0 - 2 * bevel,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments,
  });
  geo.translate(0, 0, z0 + bevel);
  return geo;
}

// Outline in the X/Z plane (given as [x, z] pairs), extruded up Y from y0 to y1.
export function extrudeXZ(pts, holes, y0, y1, opts = {}) {
  const flip = (list) => list.map(([x, z]) => [x, -z]);
  const geo = extrudeXY(flip(pts), holes.map(flip), 0, y1 - y0, opts);
  geo.rotateX(-Math.PI / 2); // shape (x, -z, w) -> (x, w, z)
  geo.translate(0, y0, 0);
  return geo;
}

// Spur gear outline: `teeth` trapezoid teeth around pitch radius r.
export function gearPts(r, teeth, depth = 0.0045) {
  const out = [];
  const ro = r + depth * 0.45;
  const ri = r - depth * 0.55;
  for (let k = 0; k < teeth; k++) {
    const a = (k / teeth) * Math.PI * 2;
    const w = (Math.PI * 2) / teeth;
    const at = (f, rad) => [rad * Math.cos(a + f * w), rad * Math.sin(a + f * w)];
    out.push(at(0, ri), at(0.18, ri), at(0.3, ro), at(0.55, ro), at(0.67, ri));
  }
  return out;
}

// Roller-chain sprocket outline: round tooth gaps on the pitch circle r,
// sampled around the circle.
export function sprocketPts(r, teeth, roller = 0.005, steps = 10) {
  const out = [];
  const half = Math.PI / teeth; // half the angle between teeth
  const tip = r + roller * 0.85;
  for (let k = 0; k < teeth * steps * 2; k++) {
    const a = (k / (teeth * steps * 2)) * Math.PI * 2;
    let d = ((a % (2 * half)) + 2 * half) % (2 * half);
    if (d > half) d -= 2 * half; // angle from the nearest gap
    const s = Math.abs(d) * r; // arc length from the gap centre
    let rad;
    if (s < roller) rad = r - Math.sqrt(roller * roller - s * s);
    else {
      const f = Math.min(1, (s - roller) / (half * r - roller));
      rad = r + (tip - r) * Math.sin((f * Math.PI) / 2);
    }
    out.push([rad * Math.cos(a), rad * Math.sin(a)]);
  }
  return out;
}

// The closed path of a chain wrapped round the outside of some circles.
// circles: [[cx, cy, r], ...] in counter-clockwise order round the loop.
// Returns sample(s) -> {x, y, angle} for arc length s, and the total length.
export function chainLoop(circles) {
  const n = circles.length;
  // outer tangent from circle a to circle b, keeping both on the left of the travel
  const tangents = [];
  for (let i = 0; i < n; i++) {
    const [ax, ay, ar] = circles[i];
    const [bx, by, br] = circles[(i + 1) % n];
    const dx = bx - ax;
    const dy = by - ay;
    const d = Math.hypot(dx, dy);
    const base = Math.atan2(dy, dx);
    const off = Math.acos((ar - br) / d);
    const ang = base - off; // normal direction of the tangent points (right-hand side)
    tangents.push({
      from: [ax + ar * Math.cos(ang), ay + ar * Math.sin(ang)],
      to: [bx + br * Math.cos(ang), by + br * Math.sin(ang)],
      angle: ang,
    });
  }
  // segments: arc on circle i from the incoming tangent angle to the outgoing one, then the straight
  const segs = [];
  for (let i = 0; i < n; i++) {
    const [cx, cy, r] = circles[i];
    const a0 = tangents[(i - 1 + n) % n].angle;
    let a1 = tangents[i].angle;
    while (a1 < a0) a1 += Math.PI * 2; // counter-clockwise round each circle
    segs.push({ type: "arc", cx, cy, r, a0, a1, len: r * (a1 - a0) });
    const t = tangents[i];
    segs.push({ type: "line", from: t.from, to: t.to, len: Math.hypot(t.to[0] - t.from[0], t.to[1] - t.from[1]) });
  }
  const length = segs.reduce((s, g) => s + g.len, 0);
  function sample(s) {
    s = ((s % length) + length) % length;
    for (const g of segs) {
      if (s <= g.len) {
        if (g.type === "arc") {
          const a = g.a0 + s / g.r;
          return { x: g.cx + g.r * Math.cos(a), y: g.cy + g.r * Math.sin(a), angle: a + Math.PI / 2 };
        }
        const f = s / g.len;
        return { x: g.from[0] + (g.to[0] - g.from[0]) * f, y: g.from[1] + (g.to[1] - g.from[1]) * f, angle: Math.atan2(g.to[1] - g.from[1], g.to[0] - g.from[0]) };
      }
      s -= g.len;
    }
    return { x: segs[0].cx, y: segs[0].cy, angle: 0 };
  }
  return { sample, length };
}

// Outline in the Z/Y plane (given as [z, y] pairs), extruded along X from x0 to x1.
export function extrudeZY(pts, holes, x0, x1, opts = {}) {
  const flip = (list) => list.map(([z, y]) => [-z, y]);
  const geo = extrudeXY(flip(pts), holes.map(flip), x0, x1, opts);
  geo.rotateY(Math.PI / 2); // shape (-z, y, x) -> (x, y, z)
  return geo;
}

// A closed band of thickness `t` along an open polyline (both sides offset by
// t / 2): a thin wall drawn as a line, ready to extrude into a solid panel.
export function bandPts(path, t) {
  const left = [];
  const right = [];
  for (let i = 0; i < path.length; i++) {
    const a = path[Math.max(0, i - 1)];
    const b = path[Math.min(path.length - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    const n = [-dy / l, dx / l];
    left.push([path[i][0] + (n[0] * t) / 2, path[i][1] + (n[1] * t) / 2]);
    right.push([path[i][0] - (n[0] * t) / 2, path[i][1] - (n[1] * t) / 2]);
  }
  return [...left, ...right.reverse()];
}

// A smooth path through a few points (Catmull-Rom), sampled to `n` points.
export function smoothPts(points, n = 32) {
  const v = points.map(([a, b]) => new THREE.Vector2(a, b));
  const curve = new THREE.SplineCurve(v);
  return curve.getSpacedPoints(n).map((p) => [p.x, p.y]);
}
