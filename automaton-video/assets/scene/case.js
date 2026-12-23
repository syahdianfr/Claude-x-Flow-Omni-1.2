// The case and writing desk, the paper with the writing on it, and the ink pot.
import * as THREE from "three";
import { mesh, lathe, roundedBox, V } from "./geo.js";
import { extrudeXY, extrudeXZ, circlePts, roundRectPts } from "./shapes.js";
import { CASE, SLOT, PAPER, KEY, TABLE_Y } from "./layout.js";
import { PROGRAMS, STEPS } from "./path.js";

export function buildCase(lib, m, planes) {
  const group = new THREE.Group();
  group.name = "case";
  const clip = [planes.front, planes.sweep];
  const walnut = (name, repeat, color = "#c9a183") => lib.make(name, { clip, section: true, sectionColor: "#c08a55", flat: "#5a3320", color, rough: 0.5, physical: true, clearcoat: 0.55, clearcoatRough: 0.22, env: 0.85, ph: { id: "wood_table_001", diffuse: true, repeat, normal: 0.5 } });
  const wood = walnut("caseWood", [3.2, 3.2]);
  const woodV = walnut("caseWoodV", [3.2, 3.2], "#b98f72");
  const trim = lib.make("trim", { clip, section: true, sectionColor: "#8a6428", flat: "#d9a548", color: "#cfa35a", metal: 1, rough: 0.36, env: 1.15 });
  const inside = lib.make("inside", { clip, section: true, sectionColor: "#c08a55", flat: "#4a2b1d", color: "#8f6a52", rough: 0.75, env: 0.5, ph: { id: "wood_table_001", diffuse: true, repeat: [3, 3], normal: 0.5 } });
  const { x0, x1, z0, z1, floor, wall, top } = CASE;
  const w = x1 - x0;
  const d = z1 - z0;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const low = floor - 0.012;
  const add = (o) => (group.add(o), o);

  // walls: front with the key hole, back, sides, floor
  add(mesh(extrudeXY(roundRectPts(x0 + 0.001, low, x1 - 0.001, -top, 0.001), [circlePts(KEY.x, KEY.y, 0.0085, 32)], z1 - wall, z1), wood));
  add(mesh(roundedBox(w - 0.002, -top - low, wall, 0.001), woodV, { p: [cx, (low - top) / 2, z0 + wall / 2] }));
  for (const x of [x0 + wall / 2, x1 - wall / 2]) add(mesh(roundedBox(wall, -top - low, d - 2 * wall, 0.001), inside, { p: [x, (low - top) / 2, cz] }));
  for (const x of [x0 + 0.0006, x1 - 0.0006]) add(mesh(new THREE.BoxGeometry(0.0012, -top - low, d - 0.002), wood, { p: [x, (low - top) / 2, cz] }));
  add(mesh(new THREE.BoxGeometry(w - 0.004, 0.012, d - 0.004), inside, { p: [cx, floor - 0.006, cz] }));
  // raised panels on the front, plinth, feet
  const frame = (ax, ay, bx, by) => {
    add(mesh(extrudeXY(roundRectPts(ax, ay, bx, by, 0.006), [roundRectPts(ax + 0.005, ay + 0.005, bx - 0.005, by - 0.005, 0.0035)], z1, z1 + 0.0026, { bevel: 0.0007 }), trim));
  };
  frame(x0 + 0.022, low + 0.04, x1 - 0.022, -top - 0.02);
  // the maker's rosette in the middle of the front: rings and rays
  {
    const c = [cx + 0.055, (low - top) / 2 + 0.012];
    for (const [r, t] of [[0.05, 0.0014], [0.044, 0.0008], [0.017, 0.0012]]) add(mesh(new THREE.TorusGeometry(r, t, 10, 90), trim, { p: [c[0], c[1], z1 + 0.0006] }));
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const r = k % 2 ? 0.034 : 0.041;
      const ray = [[0.0195, -0.0024], [r, 0], [0.0195, 0.0024]].map(([p, q]) => [c[0] + p * Math.cos(a) - q * Math.sin(a), c[1] + p * Math.sin(a) + q * Math.cos(a)]);
      add(mesh(extrudeXY(ray, [], z1, z1 + 0.0014, { bevel: 0.0004 }), trim));
    }
    add(mesh(new THREE.SphereGeometry(0.008, 32, 16), trim, { p: [c[0], c[1], z1], s: [1, 1, 0.45] }));
  }
  add(mesh(extrudeXZ(roundRectPts(x0 - 0.009, z0 - 0.009, x1 + 0.009, z1 + 0.009, 0.006), [], low - 0.004, low + 0.018, { bevel: 0.002 }), woodV));
  for (const x of [x0 + 0.02, x1 - 0.02]) for (const z of [z0 + 0.02, z1 - 0.016]) add(mesh(lathe([[0, 0], [0.009, 0], [0.0145, 0.004], [0.0152, 0.0075], [0.011, 0.012], [0.0095, 0.0142], [0, 0.0142]], 32), trim, { p: [x, TABLE_Y, z] }));
  // key plate
  add(mesh(extrudeXY(circlePts(KEY.x, KEY.y, 0.0195, 60), [circlePts(KEY.x, KEY.y, 0.0088, 32)], z1, z1 + 0.0026, { bevel: 0.0008 }), trim));
  for (let k = 0; k < 4; k++) add(mesh(new THREE.SphereGeometry(0.0016, 14, 10), trim, { p: [KEY.x + 0.0145 * Math.cos(0.785 + k * 1.571), KEY.y + 0.0145 * Math.sin(0.785 + k * 1.571), z1 + 0.0028] }));

  // desk top with the slot the arm comes through
  const slot = roundRectPts(SLOT.x0, SLOT.z0, SLOT.x1, SLOT.z1, 0.006);
  add(mesh(extrudeXZ(roundRectPts(x0 - 0.012, z0 - 0.012, x1 + 0.012, z1 + 0.012, 0.007), [slot], -top, 0, { bevel: 0.0022 }), wood));
  add(mesh(extrudeXZ(roundRectPts(SLOT.x0 - 0.005, SLOT.z0 - 0.005, SLOT.x1 + 0.005, SLOT.z1 + 0.005, 0.009), [roundRectPts(SLOT.x0 + 0.0008, SLOT.z0 + 0.0008, SLOT.x1 - 0.0008, SLOT.z1 - 0.0008, 0.0055)], -0.004, 0.0016, { bevel: 0.0005 }), trim));
  // leather inlay with a gold line
  const leather = lib.make("leather", { clip, flat: "#23463c", color: "#2c5a4c", rough: 0.7, env: 0.55, ph: { id: "leather_red_03", repeat: [2.6, 2.6], normal: 0.9 } });
  const pad = [x0 + 0.014, z0 + 0.016, 0.031, 0.05];
  add(mesh(extrudeXZ(roundRectPts(pad[0], pad[1], pad[2], pad[3], 0.007), [], -0.002, 0.0006, { bevel: 0.0003 }), leather));
  add(mesh(extrudeXZ(roundRectPts(pad[0] + 0.005, pad[1] + 0.005, pad[2] - 0.005, pad[3] - 0.005, 0.005), [roundRectPts(pad[0] + 0.0062, pad[1] + 0.0062, pad[2] - 0.0062, pad[3] - 0.0062, 0.0042)], 0, 0.0008), trim));

  // ---------- paper ----------
  const paperTex = lib.canvas(1024, 720, (g, W, H) => {
    g.fillStyle = "#f4ead2";
    g.fillRect(0, 0, W, H);
    const h = (n) => Math.abs(Math.sin(n * 91.7) * 43758.5453) % 1;
    for (let i = 0; i < 5200; i++) {
      g.fillStyle = `rgba(${150 + 70 * h(i)},${120 + 60 * h(i + 0.3)},${70 + 50 * h(i + 0.7)},${0.03 + 0.05 * h(i * 1.3)})`;
      g.fillRect(W * h(i * 2.1), H * h(i * 3.7), 1 + 14 * h(i * 5.3), 1 + 1.4 * h(i * 7.9));
    }
    const e = g.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, W * 0.62);
    e.addColorStop(0, "rgba(150,105,45,0)");
    e.addColorStop(1, "rgba(140,92,36,0.36)");
    g.fillStyle = e;
    g.fillRect(0, 0, W, H);
  });
  const paperMat = lib.make("paper", { flat: "#f2e8d0", color: "#ffffff", map: lib.usesMaps ? paperTex : undefined, rough: 0.92, env: 0.6, side: THREE.DoubleSide });
  const pg = new THREE.PlaneGeometry(PAPER.w, PAPER.h, 40, 28);
  pg.rotateX(-Math.PI / 2);
  {
    // lies flat where it is written on, corners lifting a little
    const p = pg.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / (PAPER.w / 2);
      const z = p.getZ(i) / (PAPER.h / 2);
      const c = Math.max(0, Math.abs(x) + Math.abs(z) - 1.62) / 0.38;
      p.setY(i, 0.0032 * c * c);
    }
    pg.computeVertexNormals();
  }
  add(mesh(pg, paperMat, { p: [PAPER.x, PAPER.y - 0.00035, PAPER.z] })); // the clean sheet underneath
  const sheet = add(new THREE.Group()); // the one being written on, with its ink
  const paper = mesh(pg, paperMat, { p: [PAPER.x, PAPER.y, PAPER.z] });
  sheet.add(paper);
  // brass bars that hold the sheet
  for (const s of [-1]) {
    add(mesh(roundedBox(0.0055, 0.0024, PAPER.h + 0.014, 0.001), m.brassBright, { p: [PAPER.x + s * (PAPER.w / 2 - 0.004), PAPER.y + 0.0011, PAPER.z] }));
    for (const z of [-1, 1]) add(mesh(new THREE.SphereGeometry(0.0034, 22, 14), m.brass, { p: [PAPER.x + s * (PAPER.w / 2 - 0.004), PAPER.y + 0.002, PAPER.z + z * (PAPER.h / 2 + 0.0035)], s: [1, 0.7, 1] }));
  }

  // ---------- writing: a ribbon along the pen's path, drawn up to where the pen has got ----------
  const inkMat = lib.make("ink", { flat: "#1a2140", color: "#10152c", rough: 0.75, env: 0.35, polygonOffset: true });
  const inks = {};
  for (const [name, p] of Object.entries(PROGRAMS)) {
    const pos = [];
    const index = [];
    const upTo = new Uint32Array(STEPS + 1);
    let run = 0; // samples since the pen touched down
    for (let i = 0; i < STEPS; i++) {
      const a = Math.max(0, i - 2);
      const b = Math.min(STEPS - 1, i + 2);
      const dx = p.x[b] - p.x[a];
      const dz = p.z[b] - p.z[a];
      const l = Math.hypot(dx, dz) || 1;
      // a broad nib held at an angle: thin upstrokes, fuller downstrokes
      const nib = Math.abs((dx * 0.55 + dz * 0.83) / l);
      let left = 0;
      while (left < 40 && i + left < STEPS && p.down[i + left]) left++;
      const taper = Math.min(1, 0.45 + run / 24) * Math.min(1, 0.45 + left / 24);
      const w = (0.00052 + 0.00062 * nib) * taper;
      pos.push(p.x[i] - (dz / l) * w, 0, p.z[i] + (dx / l) * w, p.x[i] + (dz / l) * w, 0, p.z[i] - (dx / l) * w);
      if (i > 0 && p.down[i] && p.down[i - 1]) {
        const k = i * 2;
        index.push(k - 2, k - 1, k, k - 1, k + 1, k);
      }
      run = p.down[i] ? run + 1 : 0;
      upTo[i + 1] = index.length;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    geo.setIndex(index);
    const o = new THREE.Mesh(geo, inkMat);
    o.material.side = THREE.DoubleSide;
    o.position.y = PAPER.y + 0.00012;
    o.receiveShadow = true;
    o.frustumCulled = false;
    sheet.add(o);
    inks[name] = { mesh: o, upTo };
  }
  // how much of the word is on the paper: cam angle in degrees, 0 to 360
  function setInk(program, deg) {
    for (const [name, k] of Object.entries(inks)) {
      k.mesh.visible = name === program && deg > 0;
      if (k.mesh.visible) k.mesh.geometry.setDrawRange(0, k.upTo[Math.min(STEPS, Math.max(0, Math.round((deg / 360) * STEPS)))]);
    }
  }

  // the finished sheet leaves towards the viewer, turning a little
  function slide(k) {
    sheet.visible = k < 1;
    sheet.position.set(-0.07 * k, 0.03 * Math.sin(Math.PI * Math.min(1, k * 1.2)) ** 1.0 * k + 0.012 * k, 0.24 * k);
    sheet.rotation.y = -0.5 * k;
  }

  // ---------- ink pot ----------
  const pot = new THREE.Group();
  pot.position.set(-0.17, 0.0006, -0.092);
  const glass = lib.make("potGlass", { flat: "#24405c", color: "#1b3550", rough: 0.06, physical: true, clearcoat: 1, env: 1.6 });
  pot.add(mesh(lathe([[0, 0], [0.017, 0], [0.0185, 0.002], [0.019, 0.013], [0.0165, 0.02], [0.0102, 0.0235], [0.0098, 0.027], [0.0082, 0.027], [0.0082, 0.021], [0, 0.021]], 56), glass));
  pot.add(mesh(new THREE.TorusGeometry(0.0101, 0.0014, 12, 44), m.brassBright, { p: [0, 0.0268, 0], r: [Math.PI / 2, 0, 0] }));
  pot.add(mesh(new THREE.TorusGeometry(0.0189, 0.0011, 12, 60), m.brass, { p: [0, 0.0035, 0], r: [Math.PI / 2, 0, 0] }));
  group.add(pot);
  void V;
  return { group, paper, setInk, inks, slide };
}
