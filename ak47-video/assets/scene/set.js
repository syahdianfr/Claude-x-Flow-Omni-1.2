// What the rifle stands on: two padded steel rests on a pair of old military
// crates (Poly Haven, CC0), out on the ground of the desert HDRI.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { extrudeZY, bandPts } from "./shapes.js";
import { mesh, roundedBox } from "./geo.js";
import { CRATE, GROUND } from "./layout.js";

export async function buildSet(scene, lib, planes) {
  const group = new THREE.Group();
  group.name = "set";
  scene.add(group);

  const gltf = await new GLTFLoader().loadAsync("assets/models/old_military_crate/old_military_crate_1k.gltf");
  const parts = gltf.scene.children.filter((o) => /_a$/.test(o.name));
  const maps = lib.usesMaps ? parts.find((o) => o.isMesh)?.material : null;
  const crateMat = lib.make("crate", {
    flat: "#59604a", color: "#ffffff", rough: 0.85, env: 0.55,
    ...(maps ? { map: maps.map, normalMap: maps.normalMap, roughnessMap: maps.roughnessMap } : {}),
  });
  const crate = new THREE.Group();
  for (const p of parts) {
    const c = p.clone();
    c.position.x += 0.5; // the pair stands at x = -0.5 and 0.5: take one, centred
    c.traverse((o) => {
      if (!o.isMesh) return;
      o.material = crateMat;
      o.castShadow = o.receiveShadow = true;
    });
    crate.add(c);
  }
  const box = new THREE.Box3().setFromObject(crate);
  const h = box.max.y - box.min.y;
  const put = (x, y, z, turn, s = 1) => {
    const c = crate.clone();
    c.position.set(x, y - box.min.y * s, z);
    c.rotation.y = turn;
    c.scale.setScalar(s);
    group.add(c);
  };
  put(0.0, CRATE.top - h, 0, 0.02);
  put(-0.05, CRATE.top - 2 * h, 0.03, -0.1);

  // rests: a painted steel foot and post with a padded fork
  // the fork opens with the rifle; the post and foot stay whole
  const paint = lib.make("rest", { metal: 0.2, flat: "#4e5340", color: "#565c46", rough: 0.55, env: 0.8 });
  const fork = lib.make("fork", { clip: [planes.body], section: true, sectionColor: "#c4c9d0", metal: 0.2, flat: "#4e5340", color: "#565c46", rough: 0.55, env: 0.8 });
  const pad = lib.make("pad", { clip: [planes.body], section: true, sectionColor: "#5a4636", flat: "#3b2e25", color: "#42342a", rough: 0.9, env: 0.4 });
  const rest = (x, y, half) => {
    const low = CRATE.top + 0.001;
    const add = (geo, mat, opts) => group.add(mesh(geo, mat, opts));
    add(roundedBox(0.07, 0.007, 0.12, 0.003), paint, { p: [x, low + 0.0035, 0] });
    add(new THREE.CylinderGeometry(0.0105, 0.014, 0.016, 28), paint, { p: [x, low + 0.0145, 0] });
    add(new THREE.CylinderGeometry(0.0058, 0.0058, y - low - 0.03, 24), paint, { p: [x, (low + 0.015 + y - 0.015) / 2, 0] });
    add(new THREE.CylinderGeometry(0.0085, 0.0085, 0.022, 24), paint, { p: [x, low + 0.085, 0] });
    for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.0022, 0.0022, 0.016, 12), paint, { p: [x, low + 0.085, s * 0.014], r: [Math.PI / 2, 0, 0] });
    const u = (r, top) => [[r, top], ...Array.from({ length: 17 }, (_, k) => [r * Math.cos((k / 16) * Math.PI), y + r - 0.0035 - r * Math.sin((k / 16) * Math.PI) ** 0.8]), [-r, top]];
    add(extrudeZY(bandPts(u(half + 0.006, y + half + 0.013), 0.0032), [], x - 0.012, x + 0.012, { bevel: 0.0006 }), fork, { name: "fork" });
    add(extrudeZY(bandPts(u(half + 0.0024, y + half + 0.012), 0.0036), [], x - 0.0135, x + 0.0135, { bevel: 0.0008 }), pad, { name: "pad" });
    add(new THREE.CylinderGeometry(0.0085, 0.0068, 0.012, 24), paint, { p: [x, y - 0.0135, 0] });
  };
  rest(0.15, -0.0268, 0.0212);
  rest(-0.33, -0.0735, 0.0178);

  // the ground's shadow: the HDRI's own ground is only a picture
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShadowMaterial({ opacity: 0.45 }));
  catcher.rotation.x = -Math.PI / 2;
  catcher.position.y = CRATE.top - 2 * h + 0.001;
  catcher.receiveShadow = true;
  group.add(catcher);
  void GROUND;
  return { group, crateHeight: h, ground: CRATE.top - 2 * h };
}
