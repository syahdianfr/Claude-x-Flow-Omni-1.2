// The arm: two rocker bars that carry its head, the cranks and rods that turn
// and lift it, a turned wooden forearm, and a jointed wooden hand with a quill.
import * as THREE from "three";
import { mesh, lathe, roundedBox, loft, V } from "./geo.js";
import { extrudeXY, circlePts, bandPts } from "./shapes.js";
import { PLANE, ROCKER, ARM, HORN, CRANK_A, CRANK_B, WRIST_HORN, BACK, SHAFT } from "./layout.js";
import { FINGER, REST } from "./mech.js";
import { bar, rodZ, Rod } from "./parts.js";
import { roller } from "./machine.js";

export function buildArm(lib, m) {
  const group = new THREE.Group();
  group.name = "arm";
  const wood = lib.make("handWood", { flat: "#c99a62", color: "#e0b27c", rough: 0.5, physical: true, clearcoat: 0.35, clearcoatRough: 0.3, env: 0.75, ph: { id: "olive_veneer", diffuse: true, repeat: [16, 16], normal: 0.5 } });
  const woodDark = lib.make("foreWood", { flat: "#6e3f22", color: "#a8683e", rough: 0.42, physical: true, clearcoat: 0.5, clearcoatRough: 0.25, env: 0.8, ph: { id: "olive_veneer", diffuse: true, repeat: [12, 12], normal: 0.4 } });

  // ---------- rocker ----------
  const z1 = PLANE.side;
  const L = ROCKER.len;
  const bars = [0, 1].map((k) => {
    const g = new THREE.Group();
    g.position.set(ROCKER.x + k * ROCKER.gap, ROCKER.y, 0);
    const mat = m.armSide;
    g.add(bar([0, 0], [0, L], 0.0095, 0.0042, z1 - 0.0075, mat));
    for (const y of [0, L]) g.add(rodZ(0.0068, z1 - 0.0105, z1 - 0.004, mat, 0, y, 32), rodZ(0.003, z1 - 0.013, z1 - 0.002, m.blued, 0, y));
    group.add(g);
    return g;
  });
  // the finger with the wheel that reads the first cam
  {
    const g = bars[0];
    const [fx, fy] = FINGER;
    const curve = new THREE.SplineCurve([[0, fy - 0.03], [-0.02, fy - 0.012], [fx + 0.022, fy], [fx, fy]].map((p) => new THREE.Vector2(...p))).getSpacedPoints(30).map((p) => [p.x, p.y]);
    g.add(mesh(extrudeXY(bandPts(curve, 0.0082), [], z1 - 0.0092, z1 - 0.0056, { bevel: 0.0005 }), m.armSide));
    g.add(bar([0, fy + 0.02], [fx + 0.02, fy], 0.006, 0.003, z1 - 0.0074, m.armSide));
    const w = new THREE.Group();
    w.position.set(fx, fy, z1);
    roller(w, m.wheelSide, m);
    g.add(w);
    bars.wheel = w;
  }
  // pivots of the bars
  group.add(mesh(roundedBox(ROCKER.gap + 0.022, 0.016, 0.006, 0.003), m.brassDark, { p: [ROCKER.x + ROCKER.gap / 2, ROCKER.y, z1 - 0.018] }));
  group.add(mesh(roundedBox(ROCKER.gap + 0.022, 0.05, 0.012, 0.003), m.brassDark, { p: [ROCKER.x + ROCKER.gap / 2, ROCKER.y - 0.0265, z1 - 0.022] }));
  for (const k of [0, 1]) group.add(rodZ(0.0034, z1 - 0.024, z1 - 0.001, m.steel, ROCKER.x + k * ROCKER.gap, ROCKER.y));
  // a spring keeps the wheel against the cam
  const coilCurve = new THREE.CatmullRomCurve3(Array.from({ length: 220 }, (_, i) => V(0.0042 * Math.cos((i / 219) * 9 * 6.283), i / 219, 0.0042 * Math.sin((i / 219) * 9 * 6.283))));
  const pull = mesh(new THREE.TubeGeometry(coilCurve, 300, 0.0007, 6, false), m.steelDark);
  group.add(pull);
  const post = [0.075, -0.243];
  group.add(rodZ(0.0028, BACK, z1 - 0.002, m.brass, post[0], post[1]));

  // ---------- head: a plate that stays level ----------
  const head = new THREE.Group();
  group.add(head);
  head.add(bar([0, 0], [ROCKER.gap, 0], 0.0125, 0.004, z1 - 0.0025 - 0.012, m.brass));
  head.add(bar([0, 0], [ROCKER.gap, 0], 0.0125, 0.003, z1 - 0.0005, m.brass));
  // the bearing the arm turns in: a ring in front of the bars, open in the middle for the lift rod
  const ring = (ro, ri, y0, y1, mat) => mesh(new THREE.LatheGeometry([[ri, y0], [ro - 0.0006, y0], [ro, y0 + 0.0006], [ro, y1 - 0.0006], [ro - 0.0006, y1], [ri, y1], [ri, y0]].map((p) => new THREE.Vector2(...p)), 56), mat);
  const at = (o, x, y, z) => (o.position.set(x, y, z), o);
  head.add(at(ring(0.0128, 0.0088, -0.0075, 0.0005, m.brassBright), 0, -0.0105, PLANE.lift));
  head.add(mesh(roundedBox(0.012, 0.0075, PLANE.lift - z1 - 0.009, 0.0015), m.brass, { p: [0, -0.0138, (z1 + PLANE.lift) / 2 - 0.0045] }));
  // bracket for the page crank
  const Ax = -CRANK_A.link;
  const Ay = HORN.y - CRANK_A.out;
  {
    const strut = new THREE.CatmullRomCurve3([V(0.004, -0.0145, z1 + 0.006), V(0.012, -0.03, z1 + 0.012), V(0.004, Ay - 0.004, PLANE.page - 0.022), V(Ax, Ay, PLANE.page - 0.007)]);
    head.add(mesh(new THREE.TubeGeometry(strut, 40, 0.0026, 12, false), m.brass));
    head.add(rodZ(0.0024, PLANE.page - 0.008, PLANE.page + 0.0045, m.blued, Ax, Ay));
    head.add(rodZ(0.0046, PLANE.page - 0.0085, PLANE.page - 0.0045, m.brass, Ax, Ay));
  }
  const crankA = new THREE.Group();
  crankA.position.set(Ax, Ay, PLANE.page);
  crankA.add(bar([0, 0], [-CRANK_A.in, 0], 0.0062, 0.003, 0, m.armPage), bar([0, 0], [0, CRANK_A.out], 0.0056, 0.003, 0, m.armPage), rodZ(0.0044, -0.0022, 0.0022, m.armPage), rodZ(0.0016, -0.003, 0.0034, m.blued, 0, CRANK_A.out), rodZ(0.0018, -0.003, 0.0036, m.blued, -CRANK_A.in, 0));
  head.add(crankA);
  const linkA = new Rod(0.0014, m.armPage, 0.0024);
  group.add(linkA.group);

  // ---------- rods up from the levers ----------
  const rodPage = new Rod(0.0019, m.armPage, 0.0036);
  const rodLift = new Rod(0.0019, m.armLift, 0.0036);
  group.add(rodPage.group, rodLift.group);

  // ---------- forearm: local +Z runs to the hand, +X is the thumb's side ----------
  const fore = new THREE.Group();
  group.add(fore);
  // the hub that turns in the bearing
  fore.add(ring(0.0084, 0.0052, -0.03, 0.012, m.brass), at(ring(0.0116, 0.0052, 0, 0.0035, m.brassBright), 0, -0.0098, 0));
  {
    // horn, held square to the machine at rest
    const h = new THREE.Group();
    h.rotation.y = -REST.turn;
    h.add(mesh(roundedBox(HORN.r - 0.004, 0.004, 0.006, 0.0015), m.armPage, { p: [(HORN.r + 0.008) / 2 - 0.001, HORN.y, 0] }));
    h.add(mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.007, 20), m.armPage, { p: [HORN.r, HORN.y, 0] }));
    fore.add(h);
  }
  // fork from the hub to the wooden forearm
  fore.add(mesh(roundedBox(0.011, 0.011, 0.022, 0.003), m.brass, { p: [0, 0, 0.017] }));
  const turned = [[0.0078, 0.026], [0.0092, 0.0265], [0.0092, 0.031], [0.0078, 0.0325], [0.0088, 0.036], [0.0112, 0.05], [0.0126, 0.068], [0.0124, 0.085], [0.0108, 0.104], [0.009, 0.118], [0.0084, 0.124], [0.0098, 0.1265], [0.0098, 0.1305], [0.0082, 0.1325]];
  fore.add(mesh(lathe([[0, 0.0262], ...turned, [0, 0.1325]], 48), woodDark, { r: [Math.PI / 2, 0, 0] }));
  for (const [z, r] of [[0.029, 0.0098], [0.1285, 0.0103]]) fore.add(mesh(new THREE.TorusGeometry(r - 0.0012, 0.0022, 14, 44), m.brassBright, { p: [0, 0, z] }));
  fore.add(rodZ(0.0052, 0.13, ARM.fore - 0.008, m.brass));
  // wrist fork
  for (const s of [-1, 1]) fore.add(mesh(roundedBox(0.0026, 0.011, 0.022, 0.0012), m.brass, { p: [s * 0.0088, 0, ARM.fore - 0.004] }));
  fore.add(mesh(roundedBox(0.0202, 0.01, 0.004, 0.0015), m.brass, { p: [0, 0, ARM.fore - 0.0155] }));
  fore.add(mesh(new THREE.CylinderGeometry(0.0026, 0.0026, 0.024, 18), m.blued, { p: [0, 0, ARM.fore], r: [0, 0, Math.PI / 2] }));
  // lift crank on a post
  fore.add(mesh(roundedBox(0.004, CRANK_B.y - 0.006, 0.007, 0.0012), m.brass, { p: [0.0052, CRANK_B.y / 2 + 0.004, CRANK_B.at] }));
  const crankB = new THREE.Group();
  crankB.position.set(0, CRANK_B.y, CRANK_B.at);
  crankB.add(mesh(roundedBox(0.0032, 0.0056, CRANK_B.in + 0.004, 0.0012), m.armLift, { p: [0, 0, -CRANK_B.in / 2] }));
  crankB.add(mesh(roundedBox(0.0032, CRANK_B.out + 0.004, 0.005, 0.0012), m.armLift, { p: [0, CRANK_B.out / 2, 0] }));
  crankB.add(mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.0052, 26), m.armLift, { r: [0, 0, Math.PI / 2] }), mesh(new THREE.CylinderGeometry(0.0017, 0.0017, 0.012, 16), m.blued, { r: [0, 0, Math.PI / 2] }));
  fore.add(crankB);
  const linkB = new Rod(0.0014, m.armLift, 0.0025);
  group.add(linkB.group);

  // ---------- hand: origin at the wrist, pen point at (0, -hy, hx) ----------
  const hand = new THREE.Group();
  hand.position.z = ARM.fore;
  fore.add(hand);
  hand.add(mesh(new THREE.SphereGeometry(0.0094, 32, 24), m.brassBright, { s: [0.72, 1, 1] }));
  // the horn the lift link pushes
  const hornTop = CRANK_B.y + CRANK_B.out;
  hand.add(mesh(roundedBox(0.0034, hornTop + 0.003, 0.006, 0.0014), m.armLift, { p: [0, hornTop / 2, 0] }));
  void WRIST_HORN;
  // palm: two boards, softly rounded, pinned with brass
  const section = (c, w, h, ax) => {
    // superellipse ring round c; ax: the board's slope
    const up = V(0, Math.cos(ax), Math.sin(ax));
    return Array.from({ length: 40 }, (_, i) => {
      const a = (i / 40) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const x = Math.sign(ca) * Math.abs(ca) ** 0.62 * (w / 2);
      const y = Math.sign(sa) * Math.abs(sa) ** 0.72 * (h / 2);
      return V(c[0] + x, c[1], c[2]).addScaledVector(up, y);
    });
  };
  const board = (list) => {
    const cap = (s) => section(s[0], s[1] * 0.001, s[2] * 0.001, s[3]);
    const g = loft([cap(list[0]), ...list.map((s) => section(...s)), cap(list[list.length - 1])], { closed: true });
    return mesh(g, wood);
  };
  const flat = (g) => (g.material = wood, g);
  hand.add(flat(board([[[-0.003, -0.003, 0.009], 0.017, 0.013, 0.35], [[-0.005, -0.004, 0.0115], 0.0215, 0.0162, 0.35], [[-0.012, -0.0062, 0.02], 0.034, 0.0185, 0.35], [[-0.019, -0.0092, 0.0315], 0.047, 0.0185, 0.35], [[-0.0225, -0.012, 0.0415], 0.0535, 0.0172, 0.35], [[-0.0242, -0.0136, 0.0468], 0.0545, 0.015, 0.35], [[-0.0248, -0.0142, 0.0486], 0.052, 0.0115, 0.35]])));
  hand.add(mesh(new THREE.CylinderGeometry(0.0026, 0.0026, 0.0188, 18), m.brass, { p: [-0.0125, -0.0065, 0.021], r: [0.35, 0, 0] }));

  const joint = (p, r) => mesh(new THREE.SphereGeometry(r, 24, 18), m.brass, { p });
  const phalanx = (a, b, r0, r1, tip = false) => {
    const A = V(...a);
    const d = V(...b).sub(A);
    const len = d.length();
    const gap = 0.0021;
    const y0 = gap;
    const y1 = tip ? len : len - gap;
    const pts = tip
      ? [[0, y0], [r0 * 0.72, y0], [r0 * 0.94, y0 + 0.0014], [r0, y0 + 0.004], [(r0 + r1) / 2, (y0 + y1) / 2], [r1, y1 - r1 * 0.9], [r1 * 0.86, y1 - r1 * 0.42], [r1 * 0.5, y1 - r1 * 0.08], [0, y1]]
      : [[0, y0], [r0 * 0.72, y0], [r0 * 0.95, y0 + 0.0014], [r0 * 1.02, y0 + 0.005], [(r0 + r1) / 2, (y0 + y1) / 2], [r1, y1 - 0.004], [r1 * 0.9, y1 - 0.0012], [r1 * 0.7, y1], [0, y1]];
    const o = mesh(lathe(pts, 30), wood, { p: a });
    o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    return o;
  };
  const finger = (pts, r) => {
    for (let i = 0; i < pts.length - 1; i++) {
      hand.add(phalanx(pts[i], pts[i + 1], r[i], r[i + 1], i === pts.length - 2));
      hand.add(joint(pts[i], r[i] * 0.8));
    }
  };
  finger([[-0.0065, -0.0155, 0.0525], [-0.0075, -0.0235, 0.0815], [-0.0045, -0.0435, 0.0835], [0.0006, -0.0605, 0.0737]], [0.0068, 0.0062, 0.0056, 0.0046]);
  finger([[-0.0205, -0.0165, 0.0535], [-0.0195, -0.0315, 0.083], [-0.012, -0.0525, 0.077], [-0.0025, -0.0665, 0.0632]], [0.0069, 0.0063, 0.0057, 0.0048]);
  finger([[-0.0345, -0.0175, 0.0515], [-0.0345, -0.0385, 0.076], [-0.0275, -0.0595, 0.0665], [-0.0205, -0.0745, 0.0535]], [0.0066, 0.006, 0.0054, 0.0046]);
  finger([[-0.0478, -0.0195, 0.0465], [-0.049, -0.0435, 0.0645], [-0.0425, -0.0625, 0.056], [-0.0365, -0.076, 0.046]], [0.0058, 0.0052, 0.0047, 0.004]);
  finger([[0.008, -0.0095, 0.02], [0.0232, -0.0285, 0.0385], [0.0205, -0.047, 0.0565], [0.0078, -0.0575, 0.0665]], [0.0076, 0.0068, 0.006, 0.0049]);

  // ---------- quill ----------
  const quill = new THREE.Group();
  quill.position.set(0, -ARM.hy, ARM.hx);
  const lean = V(0.1, 0.86, -0.46).normalize();
  quill.quaternion.setFromUnitVectors(V(0, 1, 0), lean);
  hand.add(quill);
  buildQuill(lib, m, quill);

  function pose(l) {
    for (const g of bars) g.rotation.z = -l.a;
    bars.wheel.rotation.z = l.a - (l.turned ?? 0);
    head.position.set(l.E[0], l.E[1], 0);
    crankA.rotation.z = l.phi;
    linkA.set(l.outA, l.horn);
    rodPage.set(l.rodPage, l.inA);
    rodLift.set(l.rodLift, l.inB);
    fore.position.set(...l.E);
    fore.rotation.y = l.turn - Math.PI / 2;
    crankB.rotation.x = l.chi;
    linkB.set(l.outB, l.wristHorn);
    hand.rotation.x = -l.w;
    // the pull spring runs from its post to the first bar
    const hook = [ROCKER.x + 0.055 * Math.sin(l.a) - 0.004, ROCKER.y + 0.055 * Math.cos(l.a)];
    const dx = hook[0] - post[0];
    const dy = hook[1] - post[1];
    pull.position.set(post[0], post[1], z1 - 0.0075);
    pull.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
    pull.scale.set(1, Math.hypot(dx, dy), 1);
  }
  return { group, pose, hand, fore, quill, head, bars, wood };
}

// a goose feather, cut to a pen: barrel, shaft and two curved vanes
function buildQuill(lib, m, g) {
  const horn = lib.make("quillShaft", { flat: "#efe6cf", color: "#d8cba9", rough: 0.4, physical: true, clearcoat: 0.3, env: 0.7 });
  const ink = lib.make("inkWet", { flat: "#141a30", color: "#10162b", rough: 0.12, physical: true, clearcoat: 1, env: 1.3 });
  const len = 0.205;
  const bend = (y) => 0.028 * Math.max(0, (y - 0.03) / len) ** 2; // the shaft's gentle curve, away from the hand
  const axis = (y) => V(0.35 * bend(y), y, -bend(y));
  const line = Array.from({ length: 40 }, (_, i) => axis(0.007 + ((len - 0.007) * i) / 39));
  const curve = new THREE.CatmullRomCurve3(line);
  const shaft = new THREE.TubeGeometry(curve, 120, 1, 14, false);
  {
    // taper: 2.1 mm barrel to a hair at the tip
    const pos = shaft.attributes.position;
    const uv = shaft.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const u = uv.getX(i);
      const c = curve.getPointAt(u);
      const r = 0.0021 * (u < 0.3 ? 1 : 1 - 0.86 * ((u - 0.3) / 0.7)) * Math.min(1, 0.55 + u * 9);
      pos.setXYZ(i, c.x + (pos.getX(i) - c.x) * r, c.y + (pos.getY(i) - c.y) * r, c.z + (pos.getZ(i) - c.z) * r);
    }
    shaft.computeVertexNormals();
  }
  g.add(mesh(shaft, horn));
  // the cut nib, dark with ink
  g.add(mesh(lathe([[0.00022, 0], [0.00055, 0.0022], [0.00105, 0.0055], [0.00138, 0.0085], [0.0011, 0.0105], [0, 0.0105]], 18), ink, { s: [1, 1, 0.72] }));
  // vanes: thin curved sheets with barbs drawn on, edges a little ragged
  const tex = lib.canvas(512, 1024, (c) => {
    c.clearRect(0, 0, 512, 1024);
    const h = (n) => Math.abs(Math.sin(n * 127.1) * 43758.5453) % 1;
    for (let y = -120; y < 1030; y += 1.6) {
      const gap = h(Math.floor(y / 46)) < 0.2 && y % 46 < 5;
      if (gap) continue;
      const v = 226 + 26 * h(y);
      c.strokeStyle = `rgba(${v},${v - 5},${v - 17},1)`;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(0, y + 120);
      const reach = 470 + 38 * h(y * 0.37);
      c.quadraticCurveTo(reach * 0.55, y + 78, reach, y + 6 * h(y * 1.7));
      c.stroke();
    }
    const grad = c.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0, "rgba(176,150,112,0.5)");
    grad.addColorStop(0.25, "rgba(200,180,150,0.12)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    c.globalCompositeOperation = "source-atop";
    c.fillStyle = grad;
    c.fillRect(0, 0, 512, 1024);
  });
  const vaneMat = lib.make("feather", { flat: "#f1ead9", color: "#ddd8cc", map: lib.usesMaps ? tex : undefined, rough: 0.85, side: THREE.DoubleSide, env: 0.8 });
  if (lib.usesMaps) {
    vaneMat.alphaTest = 0.35;
    vaneMat.alphaToCoverage = true;
  }
  for (const s of [-1, 1]) {
    const rows = 60;
    const cols = 8;
    const rings = [];
    for (let i = 0; i <= rows; i++) {
      const u = i / rows;
      const y = 0.072 + (len + 0.004 - 0.072) * u;
      const wide = (s > 0 ? 0.0165 : 0.0105) * Math.min(1, (u / 0.16) ** 0.7) * (u < 0.55 ? 1 : Math.sqrt(Math.max(0, 1 - ((u - 0.55) / 0.45) ** 2.2)));
      const c = axis(Math.min(len, y));
      const ring = [];
      for (let k = 0; k <= cols; k++) {
        const q = k / cols;
        const out = wide * q;
        ring.push(V(c.x + s * out, c.y + 0.35 * out, c.z + 0.0032 * Math.sin(q * 1.9) * (wide / 0.0165) - 0.0007 * Math.sin(u * 40 + q * 3) * q));
      }
      rings.push(ring);
    }
    const geo = loft(rings);
    const uv = geo.attributes.uv;
    for (let i = 0; i <= rows; i++) for (let k = 0; k <= cols; k++) uv.setXY(i * (cols + 1) + k, k / cols, i / rows);
    g.add(mesh(geo, vaneMat));
  }
}
void circlePts;
void SHAFT;
