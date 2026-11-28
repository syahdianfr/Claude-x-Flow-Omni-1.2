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
import { fxGlow } from "./fx2";
import { FPS, SHOTS, ShotDef, V3, smooth, backOut, clamp01, shotSpan } from "./story";
import { Ocean } from "./ocean";
import { buildSets, Sets } from "./sets";
import { ship, Ship, ShipKind } from "./props";

export type CamState = { pos: V3; look: V3; fov: number; roll: number };
export type Assets = { env: THREE.DataTexture | null; land: [number, number][][] };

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

// the first Islamic port towns and courts (lon, lat), the order they light up on the map, then the inland fill
const PORTS: [number, number, number][] = [
  [97.2, 5.15, 0], [97.9, 4.9, 0.1], [102.25, 2.2, 0.25], [95.3, 5.55, 0.35], [112.65, -7.15, 0.45], [112.05, -6.9, 0.55], [110.63, -6.89, 0.6],
  [108.55, -6.7, 0.7], [106.15, -6.03, 0.8], [110.84, -6.8, 0.85], [104.75, -2.98, 0.9], [110.67, -6.59, 0.95], [112.74, -7.25, 1.0], [114.6, -3.3, 1.15], [100.35, -0.95, 1.2],
];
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
  private ships: Record<ShipKind, Ship[]> = { dhow: [], junk: [], indian: [] };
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
    this.ocean = new Ocean(R, assets.env);
    this.sets = buildSets(R, assets.land);
    for (const k of ["dhow", "junk", "indian"] as ShipKind[]) for (let i = 0; i < 5; i++) { const s = ship(k); s.g.visible = false; R.add(s.g); this.ships[k].push(s); }
    // map lights: ports first, then a fill over Sumatra and Java (Bali stays Hindu: excluded)
    PORTS.forEach(([lo, la, d]) => this.dots.push({ p: this.sets.mapXZ(lo, la), t0: 65.45 + d * 1.0, big: true }));
    const land = assets.land;
    for (let lo = 95; lo <= 114.3; lo += 0.42) for (let la = -8.8; la <= 5.8; la += 0.42) {
      const sumatra = lo < 106.3 && la > -6.2 && la - (-0.62 * (lo - 95) + 5.7) < 0.9, java = lo > 105.1 && la < -5.8;
      if (!sumatra && !java) continue;
      if (!land.some((r) => inPoly(lo, la, r))) continue;
      let dn = 99; for (const [px, py] of PORTS) dn = Math.min(dn, Math.hypot(lo - px, la - py));
      const j = Math.sin(lo * 12.9898 + la * 78.233) * 43758.5453;
      const jr = j - Math.floor(j), jx = (Math.sin(lo * 7.13 + la * 3.7) * 0.5) * 0.3, jy = (Math.cos(lo * 5.3 - la * 9.1) * 0.5) * 0.3;
      this.dots.push({ p: this.sets.mapXZ(lo + jx, la + jy), t0: 66.7 + Math.min(1, dn / 3.2) * 2.0 + jr * 0.25, big: false });
    }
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
    this.sun.castShadow = s.light !== "night";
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
    // ---- ocean ----
    this.ocean.mesh.visible = s.set === "port" || s.set === "malacca";
    const U = this.ocean.U, wc = K.water;
    untone(wc.near, U.wNearC.value); untone(wc.mid, U.wMidC.value); untone(wc.far, U.wFarC.value);
    untone(wc.crest, U.wCrest.value); untone(wc.trough, U.wTrough.value); untone(wc.glint, U.wGlint.value); untone(L.fog, U.wFog.value);
    U.wShade.value.set(...wc.shade); U.wTime.value = t;
    U.wScroll.value.set(0, -0.5 * t);
    // ---- sets ----
    const S = this.sets;
    S.port.visible = s.set === "port"; S.malacca.visible = s.set === "malacca"; S.desa.visible = s.set === "desa";
    S.sawah.visible = s.set === "sawah"; S.volcano.visible = s.set === "sawah";
    S.kudus.visible = s.set === "kudus"; S.kudusOld.visible = s.set === "kudus" && !s.modern; S.kudusNew.visible = s.set === "kudus" && !!s.modern;
    S.today.visible = s.set === "today"; S.map.visible = s.set === "map";
    S.surau.visible = s.set === "port" && id >= 9;
    const POP = [34.35, 35.95, 37.15, 99];
    S.popMosques.forEach((g, i) => {
      g.visible = s.set === "port" && id >= 13;
      const k = id === 13 ? backOut((t - POP[i]) / 0.45) : 1;
      g.scale.set(Math.max(0.001, k), Math.max(0.001, k), Math.max(0.001, k));
      if (k <= 0.001) g.visible = false;
    });
    // ---- ships ----
    for (const k of Object.keys(this.ships) as ShipKind[]) for (const sh of this.ships[k]) sh.g.visible = false;
    for (const key of Object.keys(SHIP_SEATS)) delete SHIP_SEATS[key];
    const used: Record<ShipKind, number> = { dhow: 0, junk: 0, indian: 0 };
    for (const sp of shipsFor(id, t)) {
      const sh = this.ships[sp.kind][used[sp.kind]++];
      if (!sh) continue;
      sh.g.visible = true;
      const bob = 0.12 * Math.sin(t * 1.3 + sp.pos[0]), roll = 0.02 * Math.sin(t * 1.1 + sp.pos[2]);
      sh.g.position.set(sp.pos[0], bob, sp.pos[2]); sh.g.rotation.set(0.01 * Math.sin(t * 0.9), sp.yaw, roll);
      sh.full.visible = sp.sail === "full"; sh.limp.visible = sp.sail === "limp";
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
    return focus;
  }

  /** the map lights: big warm dots at the first Islamic port towns, then a soft fill across Sumatra and Java */
  private mapFx(t: number, out: import("./cast").FxPlace[]) {
    for (const d of this.dots) {
      const k = smooth((t - d.t0) / 0.35);
      if (k <= 0) continue;
      const pop = d.big ? backOut(clamp01((t - d.t0) / 0.35)) : k;
      const w = (d.big ? 7.0 : 9.0) * pop;
      out.push({ key: d.big ? "dotBig" : "dot", cw: 256, ch: 256, draw: (p) => fxGlow(p, d.big ? "#ffd56a" : "#ffe9a8"), x: d.p[0], y: 1.2, z: d.p[2], w, h: w, flat: true, soft: true, opacity: d.big ? 0.95 : 0.32, glow: d.big ? 1.6 : 1.15, nofog: true });
    }
  }
}
