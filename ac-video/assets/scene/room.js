// The slice of house the units are fitted to: a brick wall plastered on both
// faces, a strip of room floor (laminate) on one side and of paving on the
// other, a skirting board, and the sleeve where the pipes pass through.
import * as THREE from "three";
import { extrudeZY, circlePts } from "./shapes.js";
import { mesh } from "./geo.js";
import { WALL, BASE, HOLE } from "./layout.js";

export function buildRoom(scene, lib, { wallPlane }) {
  const clip = [wallPlane];
  const group = new THREE.Group();
  group.name = "room";
  scene.add(group);

  // materials: textured faces where they are seen, flat section colours where
  // the wall and the base are cut
  const plasterIn = lib.make("plasterIn", {
    clip, section: true, sectionColor: "#efe8dc", flat: "#d6c2a4", color: "#d8c4a6", rough: 0.92, env: 0.35,
    ph: { id: "plastered_wall_04", repeat: [0.55, 0.55], normal: 0.6 },
  });
  const plasterOut = lib.make("plasterOut", {
    clip, section: true, sectionColor: "#e6ddd0", flat: "#ddd3c4", color: "#ffffff", rough: 0.95, env: 0.35,
    ph: { id: "painted_plaster_wall", repeat: [0.5, 0.5], diffuse: true, normal: 0.9 },
  });
  const plasterEdge = lib.make("plasterEdge", { clip, section: true, sectionColor: "#efe8dc", flat: "#e8e1d6", color: "#ece5da", rough: 0.9, env: 0.3 });
  const brick = lib.make("brick", { clip, section: true, sectionColor: "#9c6352", flat: "#9c6352", color: "#966050", rough: 0.95, env: 0.2 });
  const slab = lib.make("slab", { clip, section: true, sectionColor: "#8f8a84", flat: "#8f8a84", color: "#8c8781", rough: 0.95, env: 0.25 });
  const floor = lib.make("floor", {
    clip, flat: "#b88a5c", color: "#ffffff", rough: 0.55, env: 0.5,
    ph: { id: "laminate_floor_02", repeat: [1, 1], diffuse: true, normal: 0.6 },
  });
  const paving = lib.make("paving", {
    clip, flat: "#9c968e", color: "#ffffff", rough: 0.9, env: 0.3,
    ph: { id: "concrete_pavers", repeat: [1, 1], diffuse: true, normal: 1 },
  });
  const skirt = lib.make("skirting", { clip, section: true, sectionColor: "#e9e9e6", flat: "#f2f2ef", color: "#f4f4f1", rough: 0.4, env: 0.6 });
  const pvc = lib.make("sleeve", { clip, section: true, sectionColor: "#d9dadb", flat: "#dcdcdc", color: "#e2e2e0", rough: 0.5, env: 0.5 });

  // wall: three layers, each a closed solid with the pipe hole through it
  const outline = [
    [-WALL.zHalf, BASE.bottom],
    [WALL.zHalf, BASE.bottom],
    [WALL.zHalf, WALL.top],
    [-WALL.zHalf, WALL.top],
  ];
  const hole = [circlePts(HOLE.z, HOLE.y, HOLE.r, 48)];
  const t = WALL.plaster;
  // UVs of the faces come from the outline in metres; the texture repeat sets the scale
  group.add(mesh(extrudeZY(outline, hole, WALL.xIn, WALL.xIn + t), [plasterIn, plasterEdge], { name: "plasterIn" }));
  group.add(mesh(extrudeZY(outline, hole, WALL.xIn + t, WALL.xOut - t), brick, { name: "brick" }));
  group.add(mesh(extrudeZY(outline, hole, WALL.xOut - t, WALL.xOut), [plasterOut, plasterEdge], { name: "plasterOut" }));

  // the base: a slab under each side, its top face textured in metres
  const H = BASE.top - BASE.bottom;
  const side = (x0, x1, top) => {
    const w = x1 - x0;
    const body = mesh(new THREE.BoxGeometry(w, H, 2 * BASE.half), slab, { p: [(x0 + x1) / 2, (BASE.top + BASE.bottom) / 2, 0] });
    group.add(body);
    const g = new THREE.PlaneGeometry(w, 2 * BASE.half);
    g.rotateX(-Math.PI / 2);
    const uv = g.attributes.uv;
    const pos = g.attributes.position;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (pos.getX(k) + (x0 + x1) / 2) * 0.9, pos.getZ(k) * 0.9);
    group.add(mesh(g, top, { p: [(x0 + x1) / 2, BASE.top + 0.0004, 0], shadow: false }));
  };
  side(-BASE.half, WALL.xIn, floor);
  side(WALL.xOut, BASE.half, paving);

  // skirting board on the room side
  group.add(mesh(new THREE.BoxGeometry(0.012, 0.075, 2 * WALL.zHalf), skirt, { p: [WALL.xIn - 0.006, 0.0375, 0] }));

  // PVC sleeve lining the pipe hole
  const sleeve = new THREE.LatheGeometry(
    [
      [HOLE.r - 0.004, WALL.xIn - 0.004],
      [HOLE.r, WALL.xIn - 0.004],
      [HOLE.r, WALL.xOut + 0.004],
      [HOLE.r - 0.004, WALL.xOut + 0.004],
      [HOLE.r - 0.004, WALL.xIn - 0.004],
    ].map(([r, y]) => new THREE.Vector2(r, y)),
    48,
  );
  sleeve.rotateZ(-Math.PI / 2); // lathe axis Y -> X
  group.add(mesh(sleeve, pvc, { p: [0, HOLE.y, HOLE.z] }));

  return { group, points: {} };
}
