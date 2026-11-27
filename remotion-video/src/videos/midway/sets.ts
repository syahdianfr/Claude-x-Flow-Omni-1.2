// The places of the Midway short, each built once: the open Pacific (painted-water shader with a soft reflection of a
// Poly Haven CC0 HDRI), Midway atoll, the codebreakers' basement, a carrier hangar, a bedroom and a kitchen.
// Interiors sit far from the ocean quad (x = 20 km) and are closed rooms, so one scene holds every set.
import * as THREE from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { staticFile, getInputProps } from "remotion";
import { Batch, V, box, plan, cyl, at, col, metal, lam, unlit, quad } from "./geo";
import { sandTex, runwayTex, basementTex, mapTex, steelTex, floorTex, wallpaperTex, woodFloorTex, tileTex, concreteTex } from "./paint2";
import { waterMarks } from "./paint";
import { LFB } from "./shade";
import { ISLAND, ISLAND_Y, RADIOMAN, TANK, BASEMENT, HANGAR, BEDROOM, KITCHEN, V3 } from "./story";
import { plane, ordnance, trolley } from "./models";

// ---------------- assets ----------------
export type Assets = { env: THREE.DataTexture | null };
let assetP: Promise<Assets> | null = null;
/** Poly Haven CC0 HDRIs (downloaded from their GitHub mirrors into public/midway/hdri) */
export const loadAssets = () => {
  if (!assetP && (getInputProps() as { dbg?: { nohdr?: boolean } }).dbg?.nohdr) assetP = Promise.resolve({ env: null });
  if (!assetP) {
    const l = new HDRLoader();
    assetP = l.loadAsync(staticFile("midway/hdri/venice_sunset_1k.hdr"))
      .then((t) => { t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; return { env: t as THREE.DataTexture }; })
      .catch(() => ({ env: null }));
  }
  return assetP;
};

const m4 = (x: number, y: number, z: number, ry = 0, rx = 0, rz = 0, s = 1) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(s, s, s));
const rep = (t: THREE.Texture, x: number, y: number) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(x, y); c.needsUpdate = true; return c; };
const texM = (key: string, t: () => THREE.Texture, rx: number, ry: number, side: THREE.Side = THREE.FrontSide) => lam(key, () => ({ map: rep(t(), rx, ry), side }));

// ---------------- ocean ----------------
const WATER_DECL = `#include <common>
varying vec3 vWP;
uniform vec3 wNearC, wMidC, wFarC, wCrest, wTrough, wGlint, wShade, wFog;
uniform sampler2D wNearTex, wFarTex, wEnv;
uniform float wTime, wEnvK;
uniform vec2 wScroll;`;
const WATER_COL = `
  vec3 wV = vWP - cameraPosition;
  float wd = length(wV);
  float wDep = asin(clamp(-wV.y / wd, 0.0, 1.0));
  float wf = 1.0 - smoothstep(0.0, 0.5, wDep);
  vec3 wc = mix(mix(wNearC, wMidC, smoothstep(0.0, 0.55, wf)), wFarC, smoothstep(0.55, 1.0, wf));
  vec2 wp = vWP.xz + wScroll;
  float scale = 1.0 + cameraPosition.y / 60.0;                       // marks scale with altitude so they stay painterly
  vec4 mk = mix(texture2D(wNearTex, wp / (10.0 * scale)), texture2D(wFarTex, wp / (46.0 * scale) + 0.37), smoothstep(30.0 * scale, 110.0 * scale, wd));
  vec4 mk2 = texture2D(wNearTex, (wp + vec2(wTime * 0.7, -wTime * 0.4)) / (17.0 * scale) + 0.53);
  wc = mix(wc, wTrough, max(mk.g, mk2.g) * 0.55);
  wc = mix(wc, wCrest, max(mk.r, mk2.r * 0.7) * 0.75);
  // soft sky reflection from the HDRI at grazing angles (fresnel), kept low so the water stays painted
  vec3 rd = reflect(normalize(wV), normalize(vec3((mk.r - 0.5) * 0.08, 1.0, (mk.g - 0.5) * 0.08)));
  vec2 euv = vec2(atan(rd.z, rd.x) / 6.2831853 + 0.5, asin(clamp(rd.y, -1.0, 1.0)) / 3.14159265 + 0.5);
  vec3 env = texture2D(wEnv, euv).rgb;
  float fres = pow(1.0 - clamp(-wV.y / wd, 0.0, 1.0), 5.0);
  wc = mix(wc, env / (1.0 + env), fres * wEnvK);
  wc = mix(wc, wGlint, mk.b * (0.3 + 0.5 * wf));
  diffuseColor.rgb = wc;`;
export class Ocean {
  mesh: THREE.Mesh;
  U: Record<string, THREE.IUniform>;
  constructor(parent: THREE.Object3D, env: THREE.Texture | null) {
    const near = waterMarks("seaNear", 34, 6), far = waterMarks("seaFar", 240, 34);
    for (const t of [near, far]) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 16; t.needsUpdate = true; }
    const blank = new THREE.DataTexture(new Uint8Array([128, 160, 200, 255]), 1, 1); blank.needsUpdate = true;
    this.U = {
      wNearC: { value: new THREE.Color() }, wMidC: { value: new THREE.Color() }, wFarC: { value: new THREE.Color() },
      wCrest: { value: new THREE.Color() }, wTrough: { value: new THREE.Color() }, wGlint: { value: new THREE.Color() }, wFog: { value: new THREE.Color() },
      wShade: { value: new THREE.Vector3(0.5, 0.56, 0.72) }, wNearTex: { value: near }, wFarTex: { value: far }, wTime: { value: 0 },
      wEnv: { value: env ?? blank }, wEnvK: { value: env ? 0.35 : 0 }, wScroll: { value: new THREE.Vector2() },
    };
    const m = new THREE.MeshLambertMaterial({ color: 0xffffff });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.U);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", WATER_DECL).replace("#include <map_fragment>", WATER_COL)
        .replace("#include <lights_fragment_begin>", "float sunVis = 1.0;\n" + LFB)
        .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n  reflectedLight.directDiffuse = diffuseColor.rgb * mix(wShade, vec3(1.0), sunVis);\n  reflectedLight.indirectDiffuse = vec3(0.0);");
    };
    m.customProgramCacheKey = () => "ocean1";
    const g = new THREE.PlaneGeometry(12000, 12000); g.rotateX(-Math.PI / 2);
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.receiveShadow = true;
    parent.add(this.mesh);
  }
}

// ---------------- Midway atoll ----------------
const ellipse = (rx: number, rz: number, n = 40, wob = 0.06, seed = 1): [number, number][] =>
  Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, k = 1 + wob * Math.sin(3 * a + seed) + wob * 0.6 * Math.sin(5 * a + seed * 2); return [rx * k * Math.cos(a), rz * k * Math.sin(a)]; });
/** palm tree at (x, y, z): bent trunk segments + drooping fronds */
const palm = (b: Batch, x: number, y: number, z: number, h: number, lean: number, yaw: number) => {
  const trunk = col("#8a6a48"), leaf = col("#4f9a45"), leaf2 = col("#3f8a3e");
  let px = x, py = y, pz = z;
  const n = 6, dx = Math.sin(yaw) * lean, dz = Math.cos(yaw) * lean;
  for (let k = 0; k < n; k++) {
    const u = (k + 1) / n, nx = x + dx * u * u * h, ny = y + h * u, nz = z + dz * u * u * h;
    const len = Math.hypot(nx - px, ny - py, nz - pz), seg = cyl(0.32 - 0.03 * k, 0.28 - 0.03 * k, len, 7);
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(nx - px, ny - py, nz - pz).normalize());
    b.add(seg, trunk, new THREE.Matrix4().compose(V((px + nx) / 2, (py + ny) / 2, (pz + nz) / 2), q, V(1, 1, 1)));
    px = nx; py = ny; pz = nz;
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + yaw, L = h * 0.42;
    const fr = plan([[0, 0], [0.5, L * 0.3], [0.2, L], [-0.2, L], [-0.5, L * 0.3]], -0.05, 0.05);
    fr.applyMatrix4(new THREE.Matrix4().makeRotationX(0.55 + 0.25 * (i % 2)));
    b.add(fr, i % 2 ? leaf : leaf2, m4(px, py, pz, a));
  }
};
export const buildIsland = (parent: THREE.Object3D) => {
  const b = new Batch(), [X, , Z] = ISLAND;
  const sand = texM("sandM", sandTex, 6, 6), beach = lam("beachM", () => ({ color: "#f5e6bf" }));
  // reef / lagoon: turquoise shallows ring (just above the sea), beach, raised sand
  const lag = plan(ellipse(300, 190, 48, 0.08, 2), 0.0, 0.06); b.add(lag, lam("lagoon", () => ({ color: "#4fc6c9" })), m4(X, 0, Z));
  b.add(plan(ellipse(160, 82, 44, 0.07, 1), -0.5, 0.45), beach, m4(X, 0, Z));
  b.add(plan(ellipse(150, 74, 44, 0.07, 1), -0.5, ISLAND_Y), sand, m4(X, 0, Z));
  // runways
  const rw = texM("runwayM", runwayTex, 1, 6);
  for (const [cx, cz, yaw, L] of [[-10, -5, 0.35, 230], [30, 10, -1.1, 150]] as const) {
    const g = new THREE.PlaneGeometry(22, L); g.rotateX(-Math.PI / 2); b.add(g, rw, m4(X + cx, ISLAND_Y + 0.03, Z + cz, yaw));
  }
  // buildings: hangars (vaulted roofs), barracks, a radio mast, the water distiller, sandbags, palms
  const wall = lam("islandWall", () => ({ map: rep(concreteTex(), 3, 1) })), roof = col("#7f8c78"), roofR = col("#a85a40");
  for (const [cx, cz, yaw] of [[-60, -30, 0.35], [-35, -42, 0.35]] as const) {
    b.add(box(0, 3, 0, 24, 6, 18), wall, m4(X + cx, ISLAND_Y, Z + cz, yaw));
    b.add(cyl(9, 9, 24, 14).applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.PI / 2)), roof, m4(X + cx, ISLAND_Y + 5, Z + cz, yaw));
  }
  for (let i = 0; i < 5; i++) {
    const cx = 40 + i * 14, cz = -22 + (i % 2) * 6;
    b.add(box(0, 1.6, 0, 10, 3.2, 6), wall, m4(X + cx, ISLAND_Y, Z + cz, 0.2));
    b.add(plan([[-5.4, -3.4], [5.4, -3.4], [5.4, 3.4], [-5.4, 3.4]], 3.2, 3.5), roofR, m4(X + cx, ISLAND_Y, Z + cz, 0.2));
  }
  // radio hut + mast behind the radioman
  const [rx, , rz] = RADIOMAN;
  b.add(box(0, 1.3, 0, 4, 2.6, 3), wall, m4(rx - 4.5, ISLAND_Y, rz - 4.5, 0.2));
  b.add(plan([[-2.3, -1.8], [2.3, -1.8], [2.3, 1.8], [-2.3, 1.8]], 2.6, 2.9), roofR, m4(rx - 4.5, ISLAND_Y, rz - 4.5, 0.2));
  const mastM = col("#3a3f48");
  b.add(cyl(0.14, 0.08, 16, 6), mastM, m4(rx - 7.5, ISLAND_Y + 8, rz - 6.5));
  for (let k = 1; k < 6; k++) b.add(box(0, 0, 0, 2.6 - k * 0.35, 0.06, 0.06), mastM, m4(rx - 7.5, ISLAND_Y + k * 2.6, rz - 6.5, 0.4));
  // radio table with a radio set next to the radioman
  b.add(box(0, 0.42, 0, 1.4, 0.08, 0.7), col("#8a6a48"), m4(rx + 1.05, ISLAND_Y + 0.38, rz - 0.4));
  for (const [ox, oz] of [[-0.6, -0.28], [0.6, -0.28], [-0.6, 0.28], [0.6, 0.28]]) b.add(box(0, 0.4, 0, 0.06, 0.8, 0.06), col("#6a4f38"), m4(rx + 1.05 + ox, ISLAND_Y, rz - 0.4 + oz));
  b.add(box(0, 0.25, 0, 0.7, 0.5, 0.45), metal("#5c6650", "#555555", 20), m4(rx + 1.1, ISLAND_Y + 0.84, rz - 0.45));
  for (let k = 0; k < 3; k++) b.add(cyl(0.05, 0.05, 0.04, 8).applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI / 2)), col("#e8c45a"), m4(rx + 0.9 + k * 0.18, ISLAND_Y + 1.12, rz - 0.22));
  // the water distiller: a tank on legs, a boiler box, pipes and a tap (perfectly fine, of course)
  const [tx, , tz] = TANK, tankM = metal("#7aa0b8", "#888888", 40), pipe = metal("#8d949c", "#999999", 50);
  b.add(cyl(1.15, 1.15, 2.2, 16), tankM, m4(tx, ISLAND_Y + 2.9, tz));
  b.add(cyl(1.2, 0.1, 0.6, 16), tankM, m4(tx, ISLAND_Y + 4.3, tz));
  for (const [ox, oz] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) b.add(box(0, 0.9, 0, 0.12, 1.8, 0.12), col("#3a3f48"), m4(tx + ox, ISLAND_Y, tz + oz));
  b.add(box(0, 0.7, 0, 1.6, 1.4, 1.2), metal("#b8613f", "#777777", 30), m4(tx - 2.2, ISLAND_Y, tz + 0.4));
  b.add(cyl(0.12, 0.12, 2.4, 8).applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.PI / 2)), pipe, m4(tx - 1.0, ISLAND_Y + 1.3, tz + 0.4));
  b.add(cyl(0.12, 0.12, 1.2, 8), pipe, m4(tx, ISLAND_Y + 1.25, tz + 0.95));
  b.add(box(0, 0, 0, 0.12, 0.12, 0.4), pipe, m4(tx, ISLAND_Y + 0.85, tz + 1.15));
  b.add(box(0, 0.25, 0, 0.5, 0.5, 0.5), col("#6b7b88"), m4(tx + 0.1, ISLAND_Y, tz + 1.4)); // bucket under the tap
  // sandbags
  for (let k = 0; k < 8; k++) b.add(box(0, 0.22, 0, 0.9, 0.42, 0.5), col("#b7a170"), m4(rx - 2.5 + k * 0.8, ISLAND_Y + (k % 2) * 0.01, rz - 2.1, 0.05 * k));
  // palms near the camera of shot 5 and across the island
  const palms: [number, number, number, number, number][] = [[rx + 5.5, rz - 3, 7.5, 0.25, 1.2], [rx - 2.2, rz - 8, 8.5, 0.18, -0.6], [rx + 9, rz - 9, 9, 0.22, 0.4],
    [X - 80, Z + 20, 9, 0.2, 1], [X - 100, Z - 10, 8, 0.25, 2], [X + 10, Z + 40, 10, 0.2, 0.3], [X + 60, Z + 30, 9, 0.22, 2.4], [X - 20, Z + 50, 8, 0.2, 1.7],
    [X + 100, Z - 5, 9, 0.2, 0.9], [X - 120, Z + 30, 7, 0.25, 0.2], [X + 80, Z + 45, 8.5, 0.2, 2.9], [X - 40, Z - 55, 9, 0.2, 1.1]];
  for (const [x, z, h, l, y] of palms) palm(b, x, ISLAND_Y, z, h, l, y);
  const g0 = b.build(new THREE.Group()); parent.add(g0); return g0;
};
/** crater scorch marks + wreck on the island for the dawn raid (toggled) */
export const islandScars = (parent: THREE.Object3D) => {
  const b = new Batch();
  for (const [x, z, r] of [[-55, -28, 9], [-20, -10, 7], [30, 8, 8], [55, -20, 10], [-75, 5, 6]]) {
    const g = plan(ellipse(r, r * 0.8, 18, 0.15, x), 0, 0.05); b.add(g, col("#3a302c"), m4(ISLAND[0] + x, ISLAND_Y + 0.02, ISLAND[2] + z));
  }
  const g = b.build(new THREE.Group()); parent.add(g);
  return g;
};

// ---------------- interiors ----------------
/** closed box room (walls facing in): x0..x1, z0..z1, height h, origin o */
const room = (b: Batch, o: V3, x0: number, x1: number, z0: number, z1: number, h: number, wall: THREE.Material, floor: THREE.Material, ceil: THREE.Material) => {
  const [X, Y, Z] = o, P = (x: number, y: number, z: number) => V(X + x, Y + y, Z + z);
  b.add(quad(P(x0, 0, z1), P(x1, 0, z1), P(x1, 0, z0), P(x0, 0, z0), (x1 - x0) / 4, (z1 - z0) / 4), floor);
  b.add(quad(P(x0, h, z0), P(x1, h, z0), P(x1, h, z1), P(x0, h, z1), (x1 - x0) / 4, (z1 - z0) / 4), ceil);
  b.add(quad(P(x0, 0, z0), P(x1, 0, z0), P(x1, h, z0), P(x0, h, z0), (x1 - x0) / 4, h / 4), wall); // back (faces +z)
  b.add(quad(P(x1, 0, z1), P(x0, 0, z1), P(x0, h, z1), P(x1, h, z1), (x1 - x0) / 4, h / 4), wall); // front
  b.add(quad(P(x0, 0, z1), P(x0, 0, z0), P(x0, h, z0), P(x0, h, z1), (z1 - z0) / 4, h / 4), wall); // left (faces +x)
  b.add(quad(P(x1, 0, z0), P(x1, 0, z1), P(x1, h, z1), P(x1, h, z0), (z1 - z0) / 4, h / 4), wall); // right
};
const desk = (b: Batch, x: number, y: number, z: number, w: number, d: number) => {
  const wood = col("#8a5a3a"), dark = col("#5a3a28");
  b.add(box(x, y + 0.76, z, w, 0.06, d), wood);
  for (const sx of [-1, 1]) b.add(box(x + sx * (w / 2 - 0.25), y + 0.37, z, 0.42, 0.74, d - 0.08), dark);
};
const lampBulb = (parent: THREE.Object3D, x: number, y: number, z: number, k = 2.2) => {
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.24, 14, 1, true), col("#3e5a4a"));
  shade.position.set(x, y, z); shade.castShadow = false;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), unlit("#fff1c8", k));
  bulb.position.set(x, y - 0.1, z);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.6, 4), col("#222222")); cord.position.set(x, y + 0.42, z);
  parent.add(shade, bulb, cord);
};
export const buildBasement = (parent: THREE.Object3D) => {
  const b = new Batch(), [X, , Z] = BASEMENT;
  room(b, BASEMENT, -6, 6, -5, 5.6, 3.2, texM("baseWall", basementTex, 1, 1), texM("baseFloor", concreteTex, 1, 1), col("#d9d2c0"));
  // the boss's desk (in front of him), papers, a typewriter; two more desks behind
  desk(b, X, 0, Z + 0.75, 1.9, 0.85);
  for (const [x, z] of [[-3.1, -2.4], [3.0, -2.6]]) desk(b, X + x, 0, Z + z + 0.75, 1.7, 0.8);
  const paper = col("#f4f1e6"), paper2 = col("#e9e2c9");
  for (const [x, z, n] of [[-0.55, 0.65, 6], [0.5, 0.85, 3], [0.15, 0.55, 2], [-3.4, -1.7, 5], [2.7, -1.9, 7]]) for (let k = 0; k < n; k++)
    b.add(box(0, 0, 0, 0.32, 0.012, 0.42), k % 2 ? paper : paper2, m4(X + x, 0.8 + k * 0.014, Z + z, 0.08 * k - 0.2));
  b.add(box(0, 0, 0, 0.5, 0.16, 0.38), col("#2e3036"), m4(X + 0.45, 0.87, Z + 0.62, 0.1));
  // punch-card cabinets and filing cabinets along the walls
  for (let k = 0; k < 5; k++) b.add(box(0, 0.7, 0, 0.9, 1.4, 0.6), metal("#7d8a7a", "#555555", 20), m4(X - 5.5, 0, Z - 3.6 + k * 1.0, Math.PI / 2));
  for (let k = 0; k < 4; k++) b.add(box(0, 0.65, 0, 0.8, 1.3, 0.6), metal("#8a8f96", "#555555", 20), m4(X + 5.5, 0, Z - 3.6 + k * 0.9, -Math.PI / 2));
  // the map on the back wall, pipes on the ceiling
  const map = new THREE.PlaneGeometry(3.6, 2.25); map.translate(X + 0.3, 1.85, Z - 4.98);
  b.add(map, lam("mapM", () => ({ map: mapTex() })));
  for (const x of [-4.5, -1.2, 2.8]) b.add(cyl(0.08, 0.08, 10.4, 8).applyMatrix4(new THREE.Matrix4().makeRotationX(Math.PI / 2)), metal("#9a8a6a", "#777777", 40), m4(X + x, 3.0, Z + 0.3));
  const g = b.build(new THREE.Group()); parent.add(g);
  lampBulb(g, X, 2.75, Z + 0.2, 2.6); lampBulb(g, X - 3.1, 2.75, Z - 1.6); lampBulb(g, X + 3.0, 2.75, Z - 1.8);
  return g;
};
/** the hangar: 24 x 6 x 60 m steel box, ceiling frames, lamps, Kates in a row on the left, carts and the bomb pile on the right */
export const buildHangar = (parent: THREE.Object3D) => {
  const b = new Batch(), [X, , Z] = HANGAR, steel = texM("hangWall", () => steelTex("#9aa3a8"), 6, 2), floor = texM("hangFloor", () => floorTex("#7f878c"), 6, 15);
  room(b, HANGAR, -12, 12, -30, 30, 6, steel, floor, texM("hangCeil", () => steelTex("#8c9499"), 6, 15));
  const frame = col("#6d767c");
  for (let z = -30; z <= 30; z += 3) { b.add(box(X, 5.75, Z + z, 24, 0.5, 0.25), frame); for (const sx of [-1, 1]) b.add(box(X + sx * 11.85, 3, Z + z, 0.3, 6, 0.25), frame); }
  // yellow safety stripe along the floor
  for (const x of [-0.8]) b.add(box(X + x, 0.01, Z, 0.25, 0.02, 60), col("#d4b03a"));
  // racks of spare drop tanks and drums along the right wall
  for (let k = 0; k < 10; k++) b.add(cyl(0.3, 0.3, 0.9, 10), metal(k % 3 ? "#7a3a32" : "#4d5a4a", "#666666", 30), m4(X + 11.2, 0.45, Z - 24 + k * 1.3));
  const g = b.build(new THREE.Group()); parent.add(g);
  for (let z = -27; z <= 27; z += 9) for (const x of [-6, 5]) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.3), unlit("#fff4d6", 2.4)); l.position.set(X + x, 5.45, Z + z); g.add(l); }
  // Kates in a row (nose to -z), 0.75 scale
  for (const z of [-21, -9, 3, 15]) { const p = plane("kate"); p.scale.setScalar(0.75); p.position.set(X - 4.2, 1.15, Z + z); p.rotation.y = 0.04; g.add(p); }
  return g;
};
/** loose bombs for the pile on the hangar floor (shots 12, 21): stacked like logs; returns the group */
export const bombPile = (parent: THREE.Object3D, o: V3, n: number) => {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / 5), k = i % 5, bm = ordnance("bomb", 1.7);
    bm.position.set(o[0] - 1.2 + k * 0.55 + (row % 2) * 0.27, o[1] + 0.25 + row * 0.42, o[2] + Math.sin(i * 2.1) * 0.25);
    bm.rotation.set(0, Math.PI / 2 + Math.sin(i) * 0.3, 0);
    g.add(bm);
  }
  parent.add(g);
  return g;
};
export const buildBedroom = (parent: THREE.Object3D) => {
  const b = new Batch(), [X, , Z] = BEDROOM;
  room(b, BEDROOM, -3.2, 3.2, -3, 5.8, 2.8, texM("paperM", wallpaperTex, 1, 1), texM("woodFloorM", woodFloorTex, 1, 1), col("#f4ecdc"));
  // bed (left), wardrobe with open doors (back right), a mirror, a window with a blue sky
  b.add(box(X - 2.2, 0.25, Z - 1.6, 1.8, 0.5, 2.6), col("#7a5038"));
  b.add(box(X - 2.2, 0.56, Z - 1.6, 1.7, 0.14, 2.5), col("#4f78c4"));
  b.add(box(X - 2.2, 0.68, Z - 2.55, 1.4, 0.14, 0.5), col("#f2efe6"));
  b.add(box(X - 2.2, 0.75, Z - 2.92, 1.8, 1.5, 0.1), col("#7a5038"));
  b.add(box(X + 1.6, 1.0, Z - 2.7, 1.8, 2.0, 0.55), col("#8a5a3a"));
  b.add(box(X + 1.6, 1.0, Z - 2.42, 1.6, 1.8, 0.02), col("#3a2a22"));
  for (const sx of [-1, 1]) b.add(box(0, 0, 0, 0.8, 1.9, 0.05), col("#9a6a48"), m4(X + 1.6 + sx * 1.15, 1.0, Z - 2.15, sx * 0.9));
  for (let k = 0; k < 5; k++) b.add(box(0, 0, 0, 0.12, 0.8, 0.3), col(["#d23b3b", "#3f6fb5", "#f3d35a", "#2f8a4f", "#f7f1e1"][k]), m4(X + 1.0 + k * 0.28, 1.35, Z - 2.55));
  b.add(box(X - 0.3, 1.55, Z - 2.98, 0.9, 1.2, 0.04), col("#7a5038"));
  b.add(box(X - 0.3, 1.55, Z - 2.95, 0.8, 1.1, 0.02), unlit("#cfe3ef", 1.0));
  b.add(box(X + 3.18, 1.6, Z + 0.5, 0.04, 1.1, 1.4), unlit("#a9d4f5", 1.15));
  b.add(box(X + 3.15, 1.6, Z + 0.5, 0.06, 1.2, 0.08), col("#f4ecdc"));
  b.add(box(X + 3.15, 1.6, Z + 0.5, 0.06, 0.08, 1.5), col("#f4ecdc"));
  const g = b.build(new THREE.Group()); parent.add(g);
  lampBulb(g, X, 2.45, Z + 0.3, 2.4);
  return g;
};
export const buildKitchen = (parent: THREE.Object3D) => {
  const b = new Batch(), [X, , Z] = KITCHEN;
  room(b, KITCHEN, -2.5, 2.5, -0.62, 3, 2.6, texM("tileM", tileTex, 2.5, 1.3), texM("kFloor", woodFloorTex, 1, 1), col("#f4ecdc"));
  b.add(box(X, 0.44, Z - 0.1, 3.4, 0.88, 1.0), col("#d9cfbd"));
  b.add(box(X, 0.9, Z - 0.1, 3.5, 0.04, 1.05), col("#7a8f9a"));
  b.add(box(X, 0.93, Z - 0.15, 0.9, 0.03, 0.7), col("#2a2c33")); // stove top
  b.add(cyl(0.2, 0.2, 0.012, 20), col("#4a4d55"), m4(X, 0.952, Z - 0.1));
  // pot: open cylinder wall (inside visible), handles
  const pot = new THREE.CylinderGeometry(0.24, 0.22, 0.24, 28, 1, true).toNonIndexed();
  b.add(pot, metal("#b7bec6", "#ffffff", 70), m4(X, 1.08, Z - 0.1));
  b.add(new THREE.CircleGeometry(0.22, 24).rotateX(-Math.PI / 2), col("#8a9098"), m4(X, 0.965, Z - 0.1));
  for (const sx of [-1, 1]) b.add(box(0, 0, 0, 0.12, 0.03, 0.05), col("#2a2c33"), m4(X + sx * 0.29, 1.17, Z - 0.1));
  // kitchen timer (tomato-red dome + dial ring)
  b.add(new THREE.SphereGeometry(0.08, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed(), metal("#d23b3b", "#ffffff", 60), m4(X + 0.45, 0.92, Z + 0.12, 0, 0, 0, 1));
  b.add(cyl(0.082, 0.082, 0.02, 20), col("#f2efe6"), m4(X + 0.45, 0.93, Z + 0.12));
  b.add(box(0, 0, 0, 0.03, 0.03, 0.03), col("#2a2c33"), m4(X + 0.45, 1.01, Z + 0.12));
  // shelf with jars on the tiled wall
  b.add(box(X, 1.75, Z - 0.5, 2.6, 0.04, 0.24), col("#8a5a3a"));
  for (let k = 0; k < 6; k++) b.add(cyl(0.07, 0.07, 0.2, 10), col(["#e8c45a", "#c94a3a", "#7aa0b8", "#e8c45a", "#5a8a4a", "#c98a4a"][k]), m4(X - 1.0 + k * 0.4, 1.87, Z - 0.5));
  const g = b.build(new THREE.Group()); parent.add(g);
  lampBulb(g, X + 0.2, 2.35, Z + 0.4, 2.2);
  return g;
};
export { trolley, ordnance, at, cyl };
