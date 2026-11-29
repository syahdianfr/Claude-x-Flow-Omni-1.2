// The whole short as one three.js scene: sky + clouds + painted ocean, every set, the merchant ships, the relief map
// with its spreading lights, the cast and the effects. update(id, f, cam) poses everything for shot `id` at frame f
// with the camera state the HyperFrames composition's GSAP timeline gives for that shot (pure function of id, f, cam).
import * as THREE from "three";
import { V } from "./geo";
import { cloudHD } from "./paint";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, shipsFor, SHIP_SEATS } from "./cast";
import { fxLamp } from "./fx2";
import { korakora, carrack, balance } from "./props";
import { PH } from "./assets";
import { FPS, SHOTS, ShotDef, V3, smooth, backOut, clamp01, shotSpan, A, sw } from "./story";
import { Ocean } from "./ocean";
import { buildSets, Sets } from "./sets";
import { ship, Ship, ShipKind } from "./props";

export type CamState = { pos: V3; look: V3; fov: number; roll: number };
export type Assets = { env: THREE.DataTexture | null; land: [number, number][][] };
type AnyKind = ShipKind | "carrack" | "kora";

const discTex = () => {
  const cv = document.createElement("canvas"); cv.width = cv.height = 128;
  const g = cv.getContext("2d")!, gr = g.createRadialGradient(64, 64, 56, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(cv);
};
const starTex = () => {
  const cv = document.createElement("canvas"); cv.width = cv.height = 64;
  const g = cv.getContext("2d")!, gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,250,230,1)"); gr.addColorStop(0.25, "rgba(255,250,230,0.7)"); gr.addColorStop(1, "rgba(255,250,230,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
};

const inPoly = (x: number, y: number, ring: [number, number][]) => {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = []; private fxs: Fx[] = [];
  private sun: THREE.DirectionalLight; private hemi: THREE.HemisphereLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 100, 1600);
  private sunDisc: THREE.Sprite; private stars: THREE.Sprite[] = [];
  private sunCache = new Map<number, THREE.Vector3>();
  private clouds: THREE.Mesh[] = []; private cloudMaps: Record<string, THREE.Texture[]> = {};
  private ocean: Ocean; private sets: Sets;
  private ships: Record<AnyKind, { g: THREE.Group; full: THREE.Object3D | null; limp: THREE.Object3D | null; seats: THREE.Vector3[] }[]> = { dhow: [], junk: [], indian: [], carrack: [], kora: [] };
  private scale: THREE.Group;
  private dots: { p: V3; t0: number; big: boolean }[] = [];
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();
  /** camera state of shot id at frame f, from the composition (used to freeze the sun per shot) */
  sampler: (id: number, f: number) => CamState = () => ({ pos: [0, 10, 10], look: [0, 0, 0], fov: 40, roll: 0 });

  constructor(assets: Assets) {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el)); c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(5500, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunDisc.frustumCulled = false; this.sunDisc.layers.set(NOINK); R.add(this.sunDisc);
    const st = starTex();
    for (let i = 0; i < 70; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: st, color: new THREE.Color(1.4, 1.35, 1.2), fog: false, depthWrite: false }));
      s.layers.set(NOINK); s.frustumCulled = false; s.renderOrder = -0.9; R.add(s); this.stars.push(s);
    }
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    R.add(this.hemi, this.sun, this.sun.target);
    for (const k of ["day", "golden", "dawn", "night"] as const) this.cloudMaps[k] = [0, 1, 2, 3].map((i) => cloudHD(i, LOOK[k].cloud));
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      m.layers.set(NOINK); m.renderOrder = -0.8; this.clouds.push(m); R.add(m);
    }
    this.ocean = new Ocean(R, PH.env ?? assets.env);
    this.sets = buildSets(R, assets.land);
    for (const k of ["dhow", "junk", "indian"] as ShipKind[]) for (let i = 0; i < 6; i++) { const sh: Ship = ship(k); sh.g.visible = false; R.add(sh.g); this.ships[k].push(sh); }
    for (let i = 0; i < 2; i++) { const g = carrack(); g.visible = false; R.add(g); this.ships.carrack.push({ g, full: g.children[g.children.length - 1], limp: null, seats: [V(0, 3.2, 8)] }); }
    for (let i = 0; i < 10; i++) { const g = korakora(); g.visible = false; R.add(g); this.ships.kora.push({ g, full: null, limp: null, seats: [V(0, 1.25, -8.2), V(2.6, 1.25, -4), V(-2.6, 1.25, -1.5)] }); }
    for (const list of Object.values(this.ships)) for (const sh of list) sh.g.traverse((o) => { (o as THREE.Mesh).receiveShadow = false; });
    this.scale = balance(0); this.scale.position.set(A.table[0] + 0.4, A.table[1] - 0.05, A.table[2] - 0.1); this.scale.scale.setScalar(0.9); R.add(this.scale);
    // map lamps: Ternate first, then every island of the realm outward (by distance)
    const isl = this.sets.islets.map(([lo, la]) => ({ lo, la, d: Math.hypot(lo - 127.33, la - 0.79) })).sort((p, q) => p.d - q.d);
    const t0 = sw(9, 11), t1 = (SHOTS[15].b / FPS) - 0.75;
    isl.forEach((p, i) => this.dots.push({ p: this.sets.mapXZ(p.lo, p.la), t0: t0 + (t1 - t0) * (i / Math.max(1, isl.length - 1)) ** 0.8, big: i === 0 }));
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    const [a, b] = shotSpan(id);
    for (let f = Math.ceil(a); f < b; f += 4) { const c = this.sampler(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1; fx += x / n; fz += z / n; }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, c: CamState, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], K = LOOK[s.light];
    // ---- camera ----
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.25; cam.far = 7000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    // ---- light rig ----
    const sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    if (id === 12) { const k = smooth((t - (sw(6, 11) - 0.05)) / 0.3); if (k > 0) { this.hemi.intensity *= 1 - 0.5 * k; this.sun.intensity *= 1 - 0.75 * k; this.hemi.color.lerp(new THREE.Color("#6a7ab0"), 0.6 * k); } } // the candle is out
    this.sun.castShadow = s.light !== "night" && s.light !== "interior";
    const Rr = THREE.MathUtils.clamp(dist * 1.2 + 8, 14, s.set === "map" ? 400 : 200);
    this.sun.position.copy(focus).addScaledVector(sunDir, 600); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 1400; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog, sun disc, stars, clouds ----
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((d) => THREE.MathUtils.degToRad(d));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = s.fogNear ?? L.fogNear; this.fog.far = s.fogFar ?? L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden" || s.light === "dawn";
    this.sunDisc.visible = showSun;
    if (showSun) { this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 5000); this.sunDisc.scale.setScalar(2 * 5000 * Math.tan(THREE.MathUtils.degToRad(1.7))); }
    const night = s.light === "night";
    this.stars.forEach((m, i) => {
      m.visible = night;
      const a = (i * 2.399) % (Math.PI * 2), el = 0.18 + ((i * 0.618) % 1) * 1.2;
      m.position.set(cam.position.x + Math.cos(a) * Math.cos(el) * 4800, cam.position.y + Math.sin(el) * 4800, cam.position.z + Math.sin(a) * Math.cos(el) * 4800);
      m.scale.setScalar(14 + (i % 4) * 7);
    });
    const ck = s.light === "golden" ? "golden" : s.light === "dawn" ? "dawn" : night ? "night" : "day";
    this.clouds.forEach((m, i) => {
      m.visible = s.set !== "map";
      const a = (i / this.clouds.length) * Math.PI * 2 + 0.3, d = 3600 + (i % 3) * 400, w = 700 + (i % 4) * 180;
      m.position.set(cam.position.x + Math.cos(a) * d, 200 + (i % 4) * 140 + Math.max(0, cam.position.y * 0.3), cam.position.z + Math.sin(a) * d);
      m.scale.set(w, w / 2, 1); m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[ck][i % 4];
    });
    // ---- ocean (follows the camera; marks are world-fixed in the shader) ----
    const sea = ["ternate", "isles", "port", "malacca", "grove"].includes(s.set);
    this.ocean.mesh.visible = sea;
    this.ocean.mesh.position.set(Math.round(cam.position.x / 100) * 100, 0, Math.round(cam.position.z / 100) * 100);
    const U = this.ocean.U, wc = K.water;
    untone(wc.near, U.wNearC.value); untone(wc.mid, U.wMidC.value); untone(wc.far, U.wFarC.value);
    untone(wc.crest, U.wCrest.value); untone(wc.trough, U.wTrough.value); untone(wc.glint, U.wGlint.value); untone(L.fog, U.wFog.value);
    U.wShade.value.set(...wc.shade); U.wTime.value = t;
    U.wScroll.value.set(0, -0.5 * t);
    // ---- sets ----
    const S = this.sets;
    for (const k of ["ternate", "isles", "china", "europe", "giri", "ice", "grove", "dry", "map", "room", "port", "malacca"]) S[k].visible = s.set === k;
    this.scale.visible = s.set === "europe";
    if (id === 5) this.scale.children[1].rotation.z = -0.35 * smooth((t - sw(2, 16) + 0.07) / 0.6) + 0.06 * Math.sin(t * 5) * (1 - smooth((t - sw(2, 16)) / 1.2));
    // ---- ships ----
    for (const k of Object.keys(this.ships) as AnyKind[]) for (const sh of this.ships[k]) sh.g.visible = false;
    for (const key of Object.keys(SHIP_SEATS)) delete SHIP_SEATS[key];
    const used: Record<AnyKind, number> = { dhow: 0, junk: 0, indian: 0, carrack: 0, kora: 0 };
    for (const sp of shipsFor(id, t)) {
      const sh = this.ships[sp.kind][used[sp.kind]++];
      if (!sh) continue;
      sh.g.visible = true;
      const bob = 0.12 * Math.sin(t * 1.3 + sp.pos[0]), roll = 0.02 * Math.sin(t * 1.1 + sp.pos[2]);
      sh.g.position.set(sp.pos[0], sp.pos[1] + bob, sp.pos[2]); sh.g.rotation.set(0.01 * Math.sin(t * 0.9), sp.yaw, roll);
      if (sh.full) sh.full.visible = sp.sail === "full";
      if (sh.limp) sh.limp.visible = sp.sail === "limp";
      sh.g.updateMatrixWorld(true);
      sh.seats.forEach((p, j) => { const w = p.clone().applyMatrix4(sh.g.matrixWorld); SHIP_SEATS[`${sp.kind}${used[sp.kind] - 1 === 0 ? j : 9}`] = [w.x, w.y, w.z]; });
    }
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const stg = stage(id, t, { pos: cam.position, right, sun: sunDir });
    if (s.set === "map") this.mapFx(t, stg.fx);
    if ((window as unknown as { NUS_LOG?: boolean }).NUS_LOG) console.log("STAGE", id, f, stg.places.map((p) => p.key.slice(0, 18) + "@" + [p.x, p.y, p.z].map((v) => v.toFixed(1)).join(",")).join(" ; "), "cam", cam.position.toArray().map((v) => v.toFixed(1)).join(","));
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const usedA: Actor[] = [];
    for (const p of stg.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5 * sc2))) continue;
      const a = this.actor(ai++), [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true; a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), 0);
      const sx = p.card ? (p.card[0] / 1.296) * sc2 : sc2, sy = p.card ? (p.card[1] / 2.16) * sc2 : sc2;
      a.mesh.scale.set(p.mirror ? -sx : sx, sy, sc2);
      if (p.card) a.mesh.position.y -= 0.03 * sy;
      a.mesh.castShadow = L.actorShadow;
      usedA.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const usedF: Fx[] = [];
    for (const p of stg.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft, p.glow ?? 1, p.opacity ?? 1, !p.nofog);
      e2.mesh.visible = true; e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else if (p.face !== undefined) e2.mesh.rotation.set(0, p.face, 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      usedF.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of usedA) a.bind();
    for (const e3 of usedF) e3.bind();
    if (id === 21) focus.lerp(V(A.AFO[0] + 3.3, A.AFO[1] + 9.9, A.AFO[2] - 23), smooth((t - sw(13, 10)) / 0.6)); // focus pulls to Poivre
    return focus;
  }

  /** the map lights: big warm dots at the first Islamic port towns, then a soft fill across Sumatra and Java */
  private mapFx(t: number, out: import("./cast").FxPlace[]) {
    for (const d of this.dots) {
      const k = smooth((t - d.t0) / 0.35);
      if (k <= 0) continue;
      const pop = d.big ? backOut(clamp01((t - d.t0) / 0.35)) : k;
      const w = (d.big ? 30.0 : 13.0) * pop;
      out.push({ key: d.big ? "dotBig" : "dot", cw: 256, ch: 256, draw: (p) => fxLamp(p, d.big), x: d.p[0], y: 1.2, z: d.p[2], w, h: w, flat: true, soft: true, opacity: 1, glow: d.big ? 1.7 : 1.35, nofog: true });
    }
  }
}
