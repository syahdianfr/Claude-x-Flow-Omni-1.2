// The parts that do not move: barrel with its rifled bore, gas block and tube,
// receiver, dust cover, sights, wooden furniture and the magazine's shell.
// Proportions are drawn by eye for the look (see layout.js). No markings.
import * as THREE from "three";
import { extrudeXY, extrudeXZ, extrudeZY, circlePts, roundRectPts, bandPts, smoothPts } from "./shapes.js";
import { latheX, loftSolid, rrect, rifledBore } from "./solid.js";
import { mesh, tubeAlong } from "./geo.js";
import { BORE, BARREL, MUZZLE, CASE, PISTON, GASBLOCK, PORT, RECEIVER, COVER, MAG, magPoint, TWIST, SPRING, HAMMER, TRIGGER } from "./layout.js";

const deg = Math.PI / 180;

export function makeSteels(lib, clip) {
  // a fine, even grain for the metals' shine (drawn in code, so no two parts look moulded)
  const grain = lib.usesMaps
    ? lib.canvas(256, 256, (g, w, h) => {
        const img = g.createImageData(w, h);
        let s = 7;
        const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
        for (let i = 0; i < w * h; i++) {
          const v = 168 + 60 * rnd() + 26 * Math.sin((i % w) * 0.13) * Math.sin(Math.floor(i / w) * 0.09);
          img.data.set([v, v, v, 255], i * 4);
        }
        g.putImageData(img, 0, 0);
      }, { srgb: false, repeat: [14, 14] })
    : null;
  const steel = (name, spec) => lib.make(name, { section: true, roughnessMap: grain, bumpMap: grain, bumpScale: 0.25, metal: 0.9, ...spec });
  return {
    grain,
    blued: steel("blued", { clip, sectionColor: "#b7bdc6", flat: "#3a3d43", color: "#666b75", rough: 0.4, env: 1.15 }),
    block: steel("block", { clip, sectionColor: "#949ca7", flat: "#34373c", color: "#5a5f68", rough: 0.46, env: 1.1 }),
    sheet: steel("sheet", { clip, sectionColor: "#c4c9d0", flat: "#404349", color: "#6a6f78", rough: 0.46, env: 1.15 }),
    mag: steel("magSteel", { clip, sectionColor: "#c4c9d0", flat: "#3c3e43", color: "#5f636c", rough: 0.5, env: 1.1 }),
    land: lib.make("boreLand", { clip, metal: 1, flat: "#c3c7cc", color: "#c9ced5", rough: 0.36, env: 1.05 }),
    groove: lib.make("boreGroove", { clip, metal: 1, flat: "#4d5259", color: "#363b43", rough: 0.5, env: 0.8 }),
    port: lib.make("portWall", { clip, side: THREE.BackSide, metal: 0.6, flat: "#4a4642", color: "#5a5048", rough: 0.6, env: 0.6 }),
  };
}

const poly = (rOf, n = 144) =>
  Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2;
    const r = rOf(a / deg);
    return [r * Math.cos(a), r * Math.sin(a)]; // [z, y]
  });
const within = (a, c, h) => Math.abs(((a - c + 540) % 360) - 180) < h;

export function buildRifle(lib, planes) {
  const clip = [planes.body];
  const g = new THREE.Group();
  g.name = "rifle";
  const st = makeSteels(lib, clip);
  const add = (geo, mat, opts) => {
    const m = mesh(geo, mat, opts);
    g.add(m);
    return m;
  };

  // ---------- barrel ----------
  // (a bevel narrows an extruded hole by its own size: the blocks round the
  // barrel are cut that much wider, so they sit on it and not in it)
  const ch = 0.00022; // the chamber, a touch wider than the case
  add(
    latheX(
      [
        [BORE.x0, BORE.r],
        [CASE.len + 0.001, CASE.neck + ch],
        [0.0345, CASE.neck + ch],
        [0.0305, CASE.shoulder + ch],
        [0.0018, CASE.body + ch],
        [0.0018, BARREL.rBreech],
        [0.06, BARREL.rBreech],
        [0.082, BARREL.rMid],
        [GASBLOCK.x1 - 0.003, BARREL.rMid],
        [GASBLOCK.x1 + 0.009, BARREL.rFront],
        [BARREL.x1, BARREL.rFront],
        [BARREL.x1, BORE.r],
      ],
      72,
    ),
    st.blued,
    { name: "barrel" },
  );
  add(rifledBore(BORE), [st.land, st.groove], { name: "bore", shadow: false });
  add(latheX([[MUZZLE.x0, BARREL.rFront + 0.0001], [MUZZLE.x0, MUZZLE.r - 0.0008], [MUZZLE.x0 + 0.0008, MUZZLE.r], [MUZZLE.x1 - 0.001, MUZZLE.r], [MUZZLE.x1, MUZZLE.r - 0.001], [MUZZLE.x1, BORE.r + 0.0002], [BARREL.x1 + 0.0002, BORE.r + 0.0002], [BARREL.x1 + 0.0002, BARREL.rFront + 0.0001], [MUZZLE.x0, BARREL.rFront + 0.0001]]), st.block, { name: "muzzle nut" });

  // ---------- gas system ----------
  const B = GASBLOCK;
  // cylinder over the barrel, closed at the front
  add(latheX([[B.x0, B.rIn], [B.x0, B.rOut], [B.x1 - 0.0012, B.rOut], [B.x1, B.rOut - 0.0012], [B.x1, 0], [B.front, 0], [B.front, B.rIn], [B.x0, B.rIn]], 56, { y: PISTON.y }), st.block, { name: "gas block" });
  add(extrudeZY(circlePts(0, 0, 0.0125, 48), [circlePts(0, 0, BARREL.rMid + 0.0009, 48)], B.x0 + 0.004, B.x1 - 0.004, { bevel: 0.0008 }), st.block);
  add(extrudeZY([[-0.0075, 0.0085], [0.0075, 0.0085], [0.0075, PISTON.y - B.rIn - 0.0004], [-0.0075, PISTON.y - B.rIn - 0.0004]], [], B.x0 + 0.004, B.x1 - 0.004, { bevel: 0.0005 }), st.block);
  // the port: the wall of the drilled hole, seen where the cut opens it
  {
    const a = new THREE.Vector3(PORT.from[0], PORT.from[1], 0);
    const b = new THREE.Vector3(PORT.to[0], PORT.to[1], 0);
    const len = a.distanceTo(b);
    const m = add(new THREE.CylinderGeometry(PORT.r, PORT.r, len, 24, 1, true), st.port, { name: "port", shadow: false });
    m.position.copy(a).lerp(b, 0.5);
    m.rotation.z = -Math.atan2(b.x - a.x, b.y - a.y);
  }
  add(latheX([[0.083, 0.0086], [0.083, 0.0098], [B.x0 + 0.002, 0.0098], [B.x0 + 0.002, 0.0086], [0.083, 0.0086]], 48, { y: PISTON.y }), st.blued, { name: "gas tube" });

  // rear sight block, clamping the gas tube to the barrel
  const sightOutline = [[-0.0125, -0.0115], [0.0125, -0.0115], [0.0138, -0.002], [0.0132, 0.024], [0.0102, 0.0355], [-0.0102, 0.0355], [-0.0132, 0.024], [-0.0138, -0.002]];
  add(extrudeZY(sightOutline, [circlePts(0, 0, BARREL.rBreech + 0.0013, 48), circlePts(0, PISTON.y, 0.0085, 40)], 0.0362, 0.087, { bevel: 0.0012 }), st.block, { name: "sight block" });
  add(extrudeZY([[-0.0134, 0.0166], [0.0134, 0.0166], [0.0132, 0.024], [0.0102, 0.0355], [-0.0102, 0.0355], [-0.0132, 0.024]], [circlePts(0, PISTON.y, 0.0085, 40)], 0.0068, 0.0361, { bevel: 0.0008 }), st.block);
  add(extrudeXY([[0.028, 0.0355], [0.092, 0.0355], [0.09, 0.0405], [0.072, 0.0418], [0.03, 0.0432], [0.028, 0.0425]], [], -0.0062, 0.0062, { bevel: 0.0007 }), st.sheet, { name: "sight leaf" });
  add(extrudeXY([[0.028, 0.042], [0.0315, 0.042], [0.0315, 0.0475], [0.028, 0.0475]], [], 0.0014, 0.0062, { bevel: 0.0004 }), st.sheet);
  add(extrudeXY([[0.028, 0.042], [0.0315, 0.042], [0.0315, 0.0475], [0.028, 0.0475]], [], -0.0062, -0.0014, { bevel: 0.0004 }), st.sheet);

  // front sight tower
  add(extrudeZY(circlePts(0, 0, 0.0112, 40), [circlePts(0, 0, BARREL.rFront + 0.0009, 40)], 0.342, 0.382, { bevel: 0.0008 }), st.block, { name: "front sight" });
  add(extrudeXY([[0.345, 0.008], [0.379, 0.008], [0.372, 0.034], [0.3555, 0.034]], [], -0.0048, 0.0048, { bevel: 0.0008 }), st.block);
  for (const s of [-1, 1])
    add(extrudeXY([[0.3555, 0.032], [0.372, 0.032], [0.3712, 0.0475], [0.367, 0.0515], [0.3605, 0.0515], [0.3565, 0.0475]], [], s > 0 ? 0.0058 : -0.0078, s > 0 ? 0.0078 : -0.0058, { bevel: 0.0005 }), st.block);
  add(extrudeZY([[-0.0078, 0.0315], [0.0078, 0.0315], [0.0078, 0.0345], [-0.0078, 0.0345]], [], 0.3555, 0.372, { bevel: 0.0005 }), st.block);
  add(new THREE.CylinderGeometry(0.0011, 0.0013, 0.014, 12), st.blued, { p: [0.3635, 0.041, 0] });

  // cleaning rod under the barrel
  add(latheX([[0.19, 0], [0.19, 0.0022], [0.386, 0.0022], [0.388, 0.0033], [0.4, 0.0033], [0.401, 0.0024], [0.401, 0]], 20, { y: -0.0168 }), st.blued, { name: "rod" });

  // ---------- receiver ----------
  const R = RECEIVER;
  const side = (port) => [
    [R.x0, R.bottom],
    [0.0, R.bottom],
    [R.x1, -0.034],
    [R.x1, R.top],
    ...(port ? [[-0.002, R.top], [-0.004, 0.0035], [-0.09, 0.0035], [-0.092, R.top]] : []),
    [R.x0, R.top],
  ];
  add(extrudeXY(side(false), [], -R.half, -R.half + R.wall, { bevel: 0.0006 }), st.sheet, { name: "receiver left" });
  add(extrudeXY(side(true), [], R.half - R.wall, R.half, { bevel: 0.0006 }), st.sheet, { name: "receiver right" });
  add(extrudeXZ([[R.x0, -R.half + 0.001], [0.0005, -R.half + 0.001], [0.0005, R.half - 0.001], [R.x0, R.half - 0.001]], [roundRectPts(MAG.x - 0.0325, -0.0138, MAG.x + 0.0325, 0.0138, 0.003), roundRectPts(TRIGGER.x - 0.013, -0.004, TRIGGER.x + 0.006, 0.004, 0.002)], R.bottom, R.bottom + R.wall, {}), st.sheet, { name: "receiver floor" });
  // front trunnion: the block that holds the barrel and the bolt's lugs
  const outer = [[-0.0144, -0.031], [0.0144, -0.031], [0.0144, 0.0162], [-0.0144, 0.0162]];
  const slot = (a) => within(a, 0, 21) || within(a, 180, 21);
  const ramp = (a) => within(a, 270, 27);
  const down = (a) => 0.0195 / Math.max(0.6, Math.abs(Math.sin(a * deg)));
  void TWIST;
  add(extrudeZY(outer, [poly((a) => (slot(a) ? 0.0142 : ramp(a) ? down(a) : 0.0111))], -0.0165, -0.01222), st.block, { name: "trunnion shoulder" });
  add(extrudeZY(outer, [poly((a) => (ramp(a) ? down(a) : 0.0142), 96)], -0.0122, 0.00178), st.block, { name: "trunnion" });
  add(extrudeZY(outer, [circlePts(0, 0, BARREL.rBreech + 0.0001, 48)], 0.0018, 0.0355), st.block);
  // rear trunnion
  add(extrudeZY([[-0.0144, -0.041], [0.0144, -0.041], [0.0144, 0.028], [-0.0144, 0.028]], [], R.x0, -0.1925, { bevel: 0.001 }), st.block, { name: "rear trunnion" });
  // spring guide
  add(latheX([[-0.1935, 0], [-0.1935, 0.0017], [-0.1645, 0.0017], [-0.1635, 0.0008], [-0.1635, 0]], 14, { y: SPRING.y }), st.land, { name: "guide rod" });
  // pivot pins and rivets on both faces
  const dome = new THREE.SphereGeometry(1, 16, 10);
  const rivet = (x, y, r = 0.0026) => {
    for (const s of [-1, 1]) add(dome, st.block, { p: [x, y, s * (R.half + 0.0001)], s: [r, r, r * 0.45] });
  };
  for (const [x, y, r] of [[0.024, -0.024], [0.024, -0.008], [0.006, -0.028], [-0.196, -0.012], [-0.196, -0.032], [-0.1, -0.037, 0.0019], [HAMMER.x, HAMMER.y, 0.0033], [TRIGGER.x, TRIGGER.y + 0.002, 0.0033], [-0.137, -0.037, 0.0022]]) rivet(x, y, r);
  // selector lever, in the firing position
  add(extrudeXY(smoothPts([[-0.153, 0.001], [-0.144, 0.0035], [-0.12, -0.0045], [-0.09, -0.0165], [-0.0705, -0.0235], [-0.07, -0.0275], [-0.075, -0.0285], [-0.098, -0.0235], [-0.13, -0.0155], [-0.152, -0.0095], [-0.157, -0.004], [-0.153, 0.001]], 60).slice(0, -1), [], R.half + 0.0004, R.half + 0.0017, { bevel: 0.0004 }), st.sheet, { name: "selector" });
  add(new THREE.CylinderGeometry(0.0055, 0.0055, 0.003, 28), st.block, { p: [-0.149, -0.0035, R.half + 0.0015], r: [Math.PI / 2, 0, 0] });

  // ---------- dust cover ----------
  const arch = (a0, a1, grow = 0, n = 36) =>
    Array.from({ length: n + 1 }, (_, k) => {
      const a = (a0 + ((a1 - a0) * k) / n) * deg;
      const c = Math.cos(a);
      return [(0.0165 + grow) * Math.sign(c) * Math.abs(c) ** 0.8, 0.0105 + (COVER.top - 0.0105 + grow) * Math.max(0, Math.sin(a)) ** 0.75];
    });
  const cover = (a0, a1, x0, x1, grow = 0, t = 0.0013, bevel = 0) => add(extrudeZY(bandPts(arch(a0, a1, grow), t), [], x0, x1, { bevel }), st.sheet, { name: "cover" });
  cover(0, 180, COVER.x0, -0.1398);
  cover(8, 180, -0.14, -0.0908);
  cover(36, 180, -0.091, COVER.x1 - 0.0058);
  cover(20, 180, COVER.x1 - 0.006, COVER.x1 + 0.004);
  for (const x of [-0.182, -0.166, -0.128, -0.112]) cover(x < -0.14 ? 8 : 14, 172, x - 0.0035, x + 0.0035, 0.0009, 0.0014, 0.0004);
  for (const x of [-0.062, -0.034]) cover(42, 172, x - 0.0035, x + 0.0035, 0.0009, 0.0014, 0.0004);
  add(extrudeZY(arch(0, 180), [], COVER.x0 - 0.0012, COVER.x0 + 0.0002, { bevel: 0.0004 }), st.sheet);

  // ---------- trigger guard and grip ----------
  add(extrudeXY(bandPts(smoothPts([[-0.146, -0.0442], [-0.139, -0.0535], [-0.133, -0.0665], [-0.118, -0.0705], [-0.098, -0.0705], [-0.0855, -0.067], [-0.0815, -0.055], [-0.0805, -0.0442]], 48), 0.0016), [], -0.006, 0.006, { bevel: 0.0004 }), st.sheet, { name: "trigger guard" });
  // magazine catch
  add(extrudeXY([[-0.0795, -0.044], [-0.0765, -0.044], [-0.0755, -0.052], [-0.0775, -0.0625], [-0.0805, -0.0625], [-0.0795, -0.052]], [], -0.0045, 0.0045, { bevel: 0.0005 }), st.block);

  const wood = lib.make("wood", {
    clip, section: true, sectionColor: "#d9ac74", flat: "#9a5330", color: "#c07448", rough: 0.42, env: 0.75, physical: true, clearcoat: 0.45, clearcoatRough: 0.28,
    ph: { id: "wood_table_001", repeat: [3.2, 3.2], diffuse: true, normal: 0.5 },
  });
  if (lib.usesMaps) wood.color.setRGB(2.5, 3.2, 3.5); // the texture is a very dark stain: lift it to shellacked laminate
  {
    // pistol grip: a run of rounded sections down a slanted line
    const top = [-0.138, -0.0425];
    const bottom = [-0.174, -0.133];
    const L = Math.hypot(bottom[0] - top[0], bottom[1] - top[1]);
    const dir = [(bottom[0] - top[0]) / L, (bottom[1] - top[1]) / L];
    const fwd = [-dir[1], dir[0]];
    const rings = [];
    for (let k = 0; k <= 14; k++) {
      const s = k / 14;
      const depth = 0.033 + 0.007 * s + 0.003 * Math.sin(s * Math.PI * 2);
      const w = 0.0255 + 0.0035 * Math.sin(Math.PI * Math.min(1, s * 1.1));
      const end = s > 0.95 ? 0.0016 : 0;
      rings.push(rrect(0, 0, depth - end * 2, w - end * 2, Math.min(0.0115, w / 2 - 0.0005), 7).map(([n, z]) => [top[0] + dir[0] * L * s + fwd[0] * n, top[1] + dir[1] * L * s + fwd[1] * n, z]));
    }
    add(loftSolid(rings), wood, { name: "grip" });
  }

  // ---------- stock ----------
  {
    const keys = [
      // x, top, bottom, width
      [-0.2045, 0.0085, -0.0395, 0.028],
      [-0.215, 0.009, -0.0415, 0.0305],
      [-0.25, 0.0045, -0.0465, 0.0325],
      [-0.31, -0.0035, -0.062, 0.0345],
      [-0.37, -0.0115, -0.083, 0.0365],
      [-0.425, -0.019, -0.103, 0.038],
      [-0.432, -0.0205, -0.1045, 0.0372],
    ];
    const at = (x) => {
      let i = 1;
      while (i < keys.length - 1 && x < keys[i][0]) i++;
      const [a, b] = [keys[i - 1], keys[i]];
      const f = (x - a[0]) / (b[0] - a[0]);
      return a.map((v, k) => v + (b[k] - v) * f);
    };
    const rings = [];
    for (let k = 0; k <= 34; k++) {
      const [x, t, b, w] = at(-0.2045 + (-0.432 + 0.2045) * (k / 34));
      rings.push(rrect(0, (t + b) / 2, w, t - b, Math.min(0.0135, w / 2 - 0.001), 8).map(([z, y]) => [x, y, z]));
    }
    add(loftSolid(rings), wood, { name: "stock" });
    const butt = [0, 0.4, 1].map((f) => rrect(0, -0.0625, 0.0385 - 0.003 * f * f, 0.0855 - 0.003 * f * f, 0.0142, 8).map(([z, y]) => [-0.4322 - 0.004 * f, y, z]));
    add(loftSolid(butt), st.block, { name: "butt plate" });
  }

  // ---------- handguards ----------
  {
    // lower: a trough round the barrel, a little fuller in the middle
    const shape = (sw) => {
      const half = 0.0195 + 0.0022 * sw;
      const low = -0.0245 - 0.0018 * sw;
      const out = [[half, 0.0125]];
      const steps = 22;
      for (let k = 0; k <= steps; k++) {
        const a = (k / steps) * Math.PI;
        out.push([half * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.7, 0.002 + (low - 0.002) * Math.sin(a) ** 0.75]);
      }
      out.push([-half, 0.0125], [-0.0126, 0.0125]);
      for (let k = 0; k <= 16; k++) {
        const a = Math.PI + (k / 16) * Math.PI;
        out.push([0.0126 * Math.cos(a), 0.0126 * Math.sin(a)]);
      }
      out.push([0.0126, 0.0125]);
      return out;
    };
    const rings = [];
    for (let k = 0; k <= 18; k++) {
      const s = k / 18;
      const pinch = s < 0.04 || s > 0.96 ? -0.5 : 0;
      rings.push(shape(Math.sin(Math.PI * s) + pinch).map(([z, y]) => [0.0885 + 0.1155 * s, y, z]));
    }
    add(loftSolid(rings), wood, { name: "lower handguard" });
    // upper: a cap over the gas tube
    const cap = (sw) => {
      const half = 0.0165 + 0.001 * sw;
      const out = [[0.0108, 0.0145], [half, 0.0145]];
      for (let k = 0; k <= 22; k++) {
        const a = (k / 22) * Math.PI;
        out.push([half * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.75, 0.0225 + (0.0212 + 0.001 * sw) * Math.sin(a) ** 0.8]);
      }
      out.push([-half, 0.0145], [-0.0108, 0.0145]);
      for (let k = 0; k <= 16; k++) {
        const a = Math.PI - (k / 16) * Math.PI;
        out.push([0.0108 * Math.cos(a), PISTON.y + 0.0108 * Math.sin(a)]);
      }
      return out;
    };
    const up = [];
    for (let k = 0; k <= 14; k++) {
      const s = k / 14;
      const pinch = s < 0.05 || s > 0.95 ? -0.8 : 0;
      up.push(cap(Math.sin(Math.PI * s) + pinch).map(([z, y]) => [0.0905 + 0.1125 * s, y, z]));
    }
    add(loftSolid(up), wood, { name: "upper handguard" });
    // steel retainer at the front of the wood
    add(extrudeZY([[-0.0205, 0.0128], [-0.0205, -0.012], [-0.012, -0.0252], [0.012, -0.0252], [0.0205, -0.012], [0.0205, 0.0128]], [circlePts(0, 0, BARREL.rMid + 0.0009, 40)], 0.2045, 0.2115, { bevel: 0.0008 }), st.block, { name: "retainer" });
  }

  // ---------- magazine shell ----------
  const magS = [-0.012, 0.185]; // along the arc, from the lips to the floor
  {
    const ring = (s, w, t, r, ribbed) => {
      const { x, y, a } = magPoint(s);
      return rrect(0, 0, w, t, r, 5).map(([n, z]) => {
        let zz = z;
        if (ribbed && Math.abs(n) < w / 2 - 0.006) {
          // pressed ribs: three lengthways and a row across near the floor
          const long = Math.max(...[-0.014, 0, 0.014].map((c) => Math.exp(-(((n - c) / 0.0028) ** 2))));
          zz += Math.sign(z) * 0.0011 * long * (s > 0.05 && s < 0.165 ? 1 : 0);
        }
        return [x + n * Math.cos(a), y + n * Math.sin(a), zz];
      });
    };
    // finer sections across the flat sides so the ribs show
    const dense = (pts) => {
      const out = [];
      pts.forEach((p, i) => {
        const q = pts[(i + 1) % pts.length];
        const d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
        const k = Math.max(1, Math.min(24, Math.round(d / 0.0022)));
        for (let j = 0; j < k; j++) out.push(p.map((v, c) => v + ((q[c] - v) * j) / k));
      });
      return out;
    };
    const flat = (s, w, t, r) => dense(ring(s, w, t, r, false));
    const ribs = (s, w, t, r) => {
      const base = flat(s, w, t, r);
      const { x, y, a } = magPoint(s);
      const on = Math.min(1, Math.max(0, (s - 0.045) / 0.008)) * Math.min(1, Math.max(0, (0.172 - s) / 0.006));
      return base.map(([px, py, z]) => {
        const n = (px - x) * Math.cos(a) + (py - y) * Math.sin(a);
        if (Math.abs(z) < t / 2 - 0.0004) return [px, py, z];
        const long = Math.max(...[-0.0155, 0, 0.0155].map((c) => Math.exp(-(((n - c) / 0.003) ** 4))));
        return [px, py, z + Math.sign(z) * 0.0012 * long * on];
      });
    };
    const rings = [];
    const N = 40;
    for (let k = 0; k <= N; k++) {
      const s = magS[1] - 0.003 - (magS[1] - 0.003 - magS[0]) * (k / N);
      rings.push(flat(s, MAG.wIn, MAG.tIn, 0.003));
    }
    for (let k = 0; k <= N * 2; k++) {
      const s = magS[0] + (magS[1] - magS[0]) * (k / (N * 2));
      rings.push(ribs(s, MAG.wOut, MAG.tOut, 0.0042));
    }
    add(loftSolid(rings), st.mag, { name: "magazine" });
    // floor plate
    add(loftSolid([magS[1] - 0.004, magS[1] - 0.003, magS[1] + 0.003, magS[1] + 0.0045].map((s, k) => ring(s, MAG.wOut + (k % 3 ? 0.004 : 0.0025), MAG.tOut + (k % 3 ? 0.004 : 0.0025), 0.005, false))), st.block, { name: "floor plate" });
  }
  void tubeAlong;
  return { group: g, steels: st, wood };
}
