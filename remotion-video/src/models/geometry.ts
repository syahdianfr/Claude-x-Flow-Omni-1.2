import { ExtrudeGeometry, Path, Shape } from "three";

/** Rounded rectangle path centred on the origin. */
export const roundedRect = <T extends Shape | Path>(
  target: T,
  w: number,
  h: number,
  r: number,
): T => {
  const x = -w / 2;
  const y = -h / 2;
  const rr = Math.min(r, w / 2, h / 2);
  target.moveTo(x + rr, y);
  target.lineTo(x + w - rr, y);
  target.quadraticCurveTo(x + w, y, x + w, y + rr);
  target.lineTo(x + w, y + h - rr);
  target.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  target.lineTo(x + rr, y + h);
  target.quadraticCurveTo(x, y + h, x, y + h - rr);
  target.lineTo(x, y + rr);
  target.quadraticCurveTo(x, y, x + rr, y);
  return target;
};

/**
 * Rounded slab: final outer size is exactly w x h x d (bevel included),
 * centred on the origin, thickness along Z.
 */
export const slab = (
  w: number,
  h: number,
  d: number,
  r: number,
  bevel = Math.min(0.04, d / 3),
  hole?: { w: number; h: number; r: number },
) => {
  const b = Math.min(bevel, d / 2 - 0.001);
  const shape = roundedRect(new Shape(), w - 2 * b, h - 2 * b, Math.max(0.001, r - b));
  if (hole) {
    shape.holes.push(roundedRect(new Path(), hole.w + 2 * b, hole.h + 2 * b, hole.r + b));
  }
  const geo = new ExtrudeGeometry(shape, {
    depth: Math.max(0.001, d - 2 * b),
    bevelEnabled: b > 0,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 4,
    curveSegments: 24,
  });
  geo.translate(0, 0, -(d - 2 * b) / 2);
  geo.computeVertexNormals();
  return geo;
};

/** Maps UVs 0..1 across the XY footprint (for screen textures on slabs). */
export const planarUV = <G extends ExtrudeGeometry>(geo: G, w: number, h: number): G => {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, (pos.getX(i) + w / 2) / w, (pos.getY(i) + h / 2) / h);
  }
  uv.needsUpdate = true;
  return geo;
};

/**
 * Closed polygon with every corner rounded by r (quadratic corners).
 * Points go counter-clockwise; used for L-shaped parts like the battery.
 */
export const roundedPolygon = <T extends Shape | Path>(
  target: T,
  pts: [number, number][],
  r: number,
): T => {
  const n = pts.length;
  const corner = (i: number) => {
    const [px, py] = pts[(i - 1 + n) % n];
    const [cx, cy] = pts[i];
    const [nx, ny] = pts[(i + 1) % n];
    const d1 = Math.hypot(cx - px, cy - py);
    const d2 = Math.hypot(nx - cx, ny - cy);
    const rr = Math.min(r, d1 / 2, d2 / 2);
    return {
      a: [cx + ((px - cx) / d1) * rr, cy + ((py - cy) / d1) * rr] as const,
      c: [cx, cy] as const,
      b: [cx + ((nx - cx) / d2) * rr, cy + ((ny - cy) / d2) * rr] as const,
    };
  };
  const first = corner(0);
  target.moveTo(first.b[0], first.b[1]);
  for (let k = 1; k <= n; k++) {
    const { a, c, b } = corner(k % n);
    target.lineTo(a[0], a[1]);
    target.quadraticCurveTo(c[0], c[1], b[0], b[1]);
  }
  return target;
};

/** Extruded rounded polygon, centred on z = 0, thickness d along Z. */
export const polySlab = (pts: [number, number][], r: number, d: number, bevel = 0.03) => {
  const b = Math.min(bevel, d / 2 - 0.001);
  const geo = new ExtrudeGeometry(roundedPolygon(new Shape(), pts, r), {
    depth: Math.max(0.001, d - 2 * b),
    bevelEnabled: b > 0,
    bevelThickness: b,
    bevelSize: b,
    bevelOffset: -b,
    bevelSegments: 3,
    curveSegments: 12,
  });
  geo.translate(0, 0, -(d - 2 * b) / 2);
  geo.computeVertexNormals();
  return geo;
};
