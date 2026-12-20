// The refrigerant pipes (copper), their foam insulation on the run between
// the units, the condensate drain hose, and the clamps that hold them to the
// wall. Each pipe follows a path from layout.js, in the direction the
// refrigerant flows, so the flow effects can ride the same curves.
import * as THREE from "three";
import { V, mesh, ribbedTube } from "./geo.js";
import { PATHS, PIPE_R } from "./layout.js";

export const PIPE_LIST = [
  // name, copper radius, insulated, which cut plane opens it
  ["suctionOut", PIPE_R.suction, true, null],
  ["suctionIn", PIPE_R.suction, false, "odu"],
  ["accOut", PIPE_R.suction, false, "comp"],
  ["discharge", 0.0032, false, "comp"],
  ["condOut", PIPE_R.liquid, false, "odu"],
  ["liquidIn", PIPE_R.liquid, false, "odu"],
  ["liquidOut", PIPE_R.liquid, true, null],
];

export function curveOf(points) {
  return new THREE.CatmullRomCurve3(points.map((p) => V(...p)), false, "centripetal");
}

export function buildPipes(scene, lib, planes) {
  const group = new THREE.Group();
  group.name = "pipes";
  scene.add(group);
  const curves = {};
  const copperFor = (plane) =>
    lib.make(`copper-${plane ?? "open"}`, {
      clip: plane ? [planes[plane]] : undefined,
      section: !!plane, sectionColor: "#d9925f",
      clay: "#c4b6aa", flat: "#c47b4b", color: "#c97f52", metal: 1, rough: 0.32, env: 1.1,
    });
  const foam = lib.make("insulation", {
    clip: [planes.ins], section: true, sectionColor: "#d8d6d0",
    flat: "#e7e5df", color: "#ecebe6", rough: 0.75, env: 0.4,
  });
  const clampMat = lib.make("clamp", { clip: [planes.ins], section: true, sectionColor: "#dededc", flat: "#f0f0ee", color: "#f3f3f1", rough: 0.45, env: 0.5 });
  const hoseMat = lib.make("drainHose", { flat: "#a7adb3", color: "#aab0b6", rough: 0.6, env: 0.5 });

  for (const [name, r, insulated, plane] of PIPE_LIST) {
    const curve = curveOf(PATHS[name]);
    curves[name] = curve;
    const len = curve.getLength();
    const seg = Math.min(400, Math.max(24, Math.round(len / 0.004)));
    group.add(mesh(new THREE.TubeGeometry(curve, seg, r, 12, false), copperFor(plane), { name }));
    if (insulated) {
      // the foam stops short of the service valve, as fitted, so the flare nut shows
      const ins = r === PIPE_R.suction ? PIPE_R.insSuction : PIPE_R.insLiquid;
      const pts = curve.getSpacedPoints(seg);
      const n = pts.length;
      const kept = pts.slice(Math.round(n * 0.005), n - Math.round(0.035 / (len / n)));
      const sub = new THREE.CatmullRomCurve3(kept);
      group.add(mesh(new THREE.TubeGeometry(sub, seg, ins, 18, false), foam, { name: `${name}-ins` }));
    }
  }

  // condensate drain hose: corrugated, grey
  const drain = curveOf(PATHS.drain);
  curves.drain = drain;
  group.add(mesh(ribbedTube(drain, 0.0075, 90, 0.0011, 600, 10), hoseMat, { name: "drain" }));

  // saddle clamps over the pipe pair on the outside wall
  for (const y of [1.62, 1.05, 0.62]) {
    group.add(mesh(new THREE.BoxGeometry(0.044, 0.022, 0.104), clampMat, { p: [0.104, y, 0.275] }));
  }

  return { group, curves };
}
