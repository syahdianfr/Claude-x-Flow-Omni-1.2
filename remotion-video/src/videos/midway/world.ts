// The whole Midway short as one three.js scene: ocean + sky + clouds, the Japanese fleet, Enterprise, Midway atoll,
// aircraft (posed per frame from story.ts flights), the four interiors, the cast and the effects (fires, smoke,
// wakes, bursts). update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { getInputProps } from "remotion";
import { V } from "./geo";
import { cloudHD } from "./paint";
import { Pen } from "./toon";
import { fxFlame, fxSmoke, fxWake, fxBow } from "./fx";
import { LIGHTS, LOOK, LightPreset } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage, Seat, CARTS, cartAt, FxPlace } from "./cast";
import {
  FPS, SHOTS, ShotDef, V3, CARRIERS, ESCORTS, camAt, fireOf, kate, scout, tbd, zero, sbd, SBD_V, KATE_V, SCOUT_V, TBD_V, KAGA, BOMB_AWAY, diveY,
  HANGAR, KITCHEN, smooth, clamp01, W, KATE_FORM, SBD_FORM, ENTERPRISE,
} from "./story";
import { Ocean, Assets, buildIsland, islandScars, buildBasement, buildHangar, bombPile, buildBedroom, buildKitchen, trolley, ordnance } from "./sets";
import { carrier, warship, plane, PlaneKind } from "./models";

const discTex = () => {
  const cv = document.createElement("canvas"); cv.width = cv.height = 128;
  const g = cv.getContext("2d")!, gr = g.createRadialGradient(64, 64, 56, 64, 64, 64);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(cv);
};
const yawOf = (v: V3) => Math.atan2(-v[0], -v[2]);
type Flyer = { kind: PlaneKind; pos: V3; vel: V3; pitch?: number; bank?: number };

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = []; private fxs: Fx[] = [];
  private sun: THREE.DirectionalLight; private hemi: THREE.HemisphereLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial;
  private fog = new THREE.Fog("#bccbec", 100, 1600);
  private sunDisc: THREE.Sprite;
  private sunCache = new Map<number, THREE.Vector3>();
  private clouds: THREE.Mesh[] = []; private cloudMaps: Record<string, THREE.Texture[]> = {};
  private high: { m: THREE.Mesh; p: V3; s: number }[] = [];
  private ocean: Ocean;
  private sets: Record<string, THREE.Object3D> = {};
  private carriers: THREE.Object3D[] = []; private escorts: THREE.Object3D[] = [];
  private planes: Record<PlaneKind, THREE.Object3D[]> = { zero: [], kate: [], scout: [], tbd: [], sbd: [] };
  private scars: THREE.Object3D; private farIsland: THREE.Object3D;
  private trolleys: { g: THREE.Object3D; kind: "bomb" | "torp" }[] = [];
  private pile: THREE.Object3D[] = [];
  private bombDrop: THREE.Object3D; private egg: THREE.Mesh;
  private frustum = new THREE.Frustum(); private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();

  constructor(assets: Assets) {
    const R = this.root;
    // ---- sky + light ----
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
        void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
          vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el)); c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el));
          gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(4500, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    R.add(this.sky);
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: discTex(), color: new THREE.Color(6.0, 4.4, 2.4), fog: false, depthWrite: false }));
    this.sunDisc.frustumCulled = false; this.sunDisc.layers.set(NOINK); R.add(this.sunDisc);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    R.add(this.hemi, this.sun, this.sun.target);
    // horizon clouds (re-centred on the camera) + a high cloud layer for the above-the-clouds shots
    for (const k of ["day", "golden", "dawn"] as const) this.cloudMaps[k] = [0, 1, 2, 3].map((i) => cloudHD(i, LOOK[k].cloud));
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      m.layers.set(NOINK); m.renderOrder = -0.8; this.clouds.push(m); R.add(m);
    }
    const lay: V3[] = [];
    for (let i = 0; i < 46; i++) lay.push([60 + ((i * 97) % 760), 540 + ((i * 31) % 70), -260 + ((i * 211) % 1700)]);
    for (let i = 0; i < 26; i++) lay.push([ENTERPRISE[0] - 760 + ((i * 131) % 900), 470 + ((i * 37) % 60), ENTERPRISE[2] - 200 + ((i * 173) % 700)]);
    for (let i = 0; i < 14; i++) lay.push([20 + ((i * 59) % 260), 330 + ((i * 43) % 150), -420 + ((i * 89) % 300)]); // for the empty-sky tilt
    lay.forEach((p, i) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.08, 1.08, 1.08), transparent: true, depthWrite: false }));
      m.layers.set(NOINK); m.renderOrder = 1.5; R.add(m);
      this.high.push({ m, p, s: 70 + ((i * 53) % 90) });
    });
    // ---- ocean, fleet, island, interiors ----
    this.ocean = new Ocean(R, assets.env);
    for (const c of CARRIERS) {
      const g = carrier(c); g.position.set(...c.pos); R.add(g); this.carriers.push(g);
      // a few planes parked aft on the deck (Japanese carriers) for scale
      if (c.flag === "jp") for (const [x, z, k] of [[-5, 40, "zero"], [5, 42, "zero"], [-5, 50, "kate"], [5, 52, "kate"]] as const) {
        const p = plane(k); p.scale.setScalar(0.8); p.position.set(x, 13 + 1.1, z); g.add(p);
      }
    }
    for (const e of ESCORTS) { const g = warship(e.len, e.us); g.position.set(...e.pos); g.rotation.y = e.yaw; R.add(g); this.escorts.push(g); }
    this.sets.island = buildIsland(R);
    this.scars = islandScars(R);
    // Midway as a far speck on the horizon ahead of the fleet (shot 3 only)
    this.farIsland = buildIsland(new THREE.Group());
    this.farIsland.position.set(60 + 4000 * 0.8, 0, -820); this.farIsland.scale.setScalar(0.8); R.add(this.farIsland);
    this.sets.basement = buildBasement(R);
    this.sets.hangar = buildHangar(R);
    this.sets.bedroom = buildBedroom(R);
    this.sets.kitchen = buildKitchen(R);
    for (let i = 0; i < 3; i++) for (const kind of ["bomb", "torp"] as const) {
      const g = trolley(kind === "torp" ? 5.8 : 3.0), o = ordnance(kind, kind === "torp" ? 5.6 : 1.7);
      o.position.y = kind === "torp" ? 0.68 : 0.78; g.add(o); g.visible = false; R.add(g); this.trolleys.push({ g, kind });
    }
    this.pile = [bombPile(R, [HANGAR[0] + 5, 0, HANGAR[2] + 4], 10), bombPile(R, [HANGAR[0] + 5, 0, HANGAR[2] + 4], 15), bombPile(R, [HANGAR[0] + 5, 0, HANGAR[2] + 4], 20)];
    this.bombDrop = ordnance("bomb", 1.8); this.bombDrop.visible = false; R.add(this.bombDrop);
    this.egg = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), new THREE.MeshLambertMaterial({ color: "#f6efe0" }));
    this.egg.scale.set(1, 1.3, 1); this.egg.castShadow = true; R.add(this.egg);
  }

  private shotSun(id: number, s: ShotDef, L: LightPreset) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) { const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1; fx += x / n; fz += z / n; }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(s.sunAz ?? L.az), el = THREE.MathUtils.degToRad(s.sunEl ?? L.el);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  /** which aircraft fly in shot id at time t (f = frame) */
  private flyers(id: number, t: number, f: number): Flyer[] {
    const out: Flyer[] = [];
    if (id === 6 || id === 7) KATE_FORM.forEach((_, i) => out.push({ kind: "kate", pos: kate(i, t), vel: KATE_V, bank: 0.02 * Math.sin(t + i) }));
    if (id === 10 && f < W(27.02) - 2) out.push({ kind: "scout", pos: scout(t), vel: SCOUT_V, bank: 0.03 * Math.sin(t * 1.3) });
    if (id === 13) {
      for (let i = 0; i < 4; i++) {
        let p = tbd(i, t), pitch = 0;
        if (i === 1 && t > 34.1) { const u = clamp01((t - 34.1) / 0.5); p = [p[0], p[1] - 14 * u * u, p[2]]; pitch = -0.5 * u; }
        if (!(i === 1 && t > 34.62)) out.push({ kind: "tbd", pos: p, vel: TBD_V, pitch, bank: 0.03 * Math.sin(t * 2 + i) });
      }
      for (let i = 0; i < 3; i++) out.push({ kind: "zero", pos: zero(i, t, 32.4, [470, 120, 20], [330, 24, 70], 2.6), vel: [-60, -30, 18], pitch: -0.25, bank: 0.2 });
    }
    if (id === 14) for (let i = 0; i < 5; i++) out.push({ kind: "zero", pos: zero(i, t, 36.3, [40, 160, -190], [240, 10, 20], 2.8), vel: [70, -50, 70], pitch: -0.4 * (1 - smooth((t - 36.3 - i * 0.25) / 2.8)), bank: -0.3 });
    if (id === 15) for (let i = 0; i < 4; i++) out.push({ kind: "zero", pos: zero(i, t, 39.3, [30, 9, -140], [230, 9, -100], 3.2), vel: [60, 0, 12], bank: 0.1 });
    if (id === 16) SBD_FORM.forEach((_, i) => out.push({ kind: "sbd", pos: sbd(i, t), vel: SBD_V, bank: 0.02 * Math.sin(t * 1.1 + i) }));
    if (id === 18) out.push({ kind: "sbd", pos: [KAGA[0] - 2, diveY(f), KAGA[2] + 12], vel: [0, -1, 0], pitch: -Math.PI / 2 + 0.08 });
    return out;
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS[s.light], K = LOOK[s.light], indoor = s.light === "interior";
    // ---- camera ----
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = indoor ? 0.15 : 0.4; cam.far = indoor ? 300 : 5000; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    // ---- light rig ----
    const sunDir = this.shotSun(id, s, L);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    this.sun.castShadow = !indoor; // closed rooms: the ceiling would shadow everything; N.L shading + contact blobs only
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 12, indoor ? 40 : 160);
    this.sun.position.copy(focus).addScaledVector(sunDir, 400); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 900; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    // ---- sky, fog, sun disc, clouds ----
    this.sky.visible = !indoor;
    const su = this.skyMat.uniforms;
    K.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = K.sky.e.map((d) => THREE.MathUtils.degToRad(d));
    su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar;
    scene.fog = this.fog; scene.background = null;
    const showSun = s.light === "golden" || s.light === "dawn";
    this.sunDisc.visible = showSun;
    if (showSun) { this.sunDisc.position.copy(cam.position).addScaledVector(sunDir, 4000); this.sunDisc.scale.setScalar(2 * 4000 * Math.tan(THREE.MathUtils.degToRad(1.7))); }
    const cmaps = this.cloudMaps[s.light === "golden" ? "golden" : s.light === "dawn" ? "dawn" : "day"];
    this.clouds.forEach((m, i) => {
      m.visible = !indoor;
      const a = (i / this.clouds.length) * Math.PI * 2 + 0.3, d = 3200 + (i % 3) * 300, w = 600 + (i % 4) * 160;
      m.position.set(cam.position.x + Math.cos(a) * d, 160 + (i % 4) * 120 + Math.max(0, cam.position.y * 0.3), cam.position.z + Math.sin(a) * d);
      m.scale.set(w, w / 2, 1); m.lookAt(cam.position.x, m.position.y, cam.position.z);
      (m.material as THREE.MeshBasicMaterial).map = cmaps[i % 4];
    });
    const highOn = !indoor && (s.light === "high" || id === 15 || id === 13 || id === 14);
    this.high.forEach((h, i) => {
      h.m.visible = highOn && h.m.position.distanceTo(cam.position) > 30;
      h.m.position.set(...h.p); h.m.scale.set(h.s, h.s / 2, 1); h.m.quaternion.copy(cam.quaternion);
      (h.m.material as THREE.MeshBasicMaterial).map = cmaps[i % 4];
    });
    // ---- ocean ----
    const outdoorSea = s.set === "sea" || s.set === "island";
    this.ocean.mesh.visible = outdoorSea;
    const U = this.ocean.U, wc = K.water;
    untone(wc.near, U.wNearC.value); untone(wc.mid, U.wMidC.value); untone(wc.far, U.wFarC.value);
    untone(wc.crest, U.wCrest.value); untone(wc.trough, U.wTrough.value); untone(wc.glint, U.wGlint.value); untone(L.fog, U.wFog.value);
    U.wShade.value.set(...wc.shade); U.wTime.value = t;
    U.wScroll.value.set(0, s.set === "sea" ? -7 * t : -0.4 * t);
    // ---- set visibility ----
    this.sets.island.visible = s.set === "island";
    this.farIsland.visible = id === 3;
    this.scars.visible = (id === 6 && t > 18.3) || id === 7;
    for (const k of ["basement", "hangar", "bedroom", "kitchen"]) this.sets[k].visible = s.set === k;
    const sea = s.set === "sea";
    this.carriers.forEach((g, i) => { g.visible = sea && (i < 4 ? !(id === 10 && f < W(27.02) - 2) : id === 10); });
    this.escorts.forEach((g, i) => { g.visible = sea && (ESCORTS[i].us ? id === 10 : !(id === 10)); });
    // ---- hangar props ----
    this.trolleys.forEach((tr) => (tr.g.visible = false));
    const carts = CARTS[id] ?? [];
    const used = { bomb: 0, torp: 0 };
    for (const cdef of carts) {
      const tr = this.trolleys.filter((x) => x.kind === cdef.kind)[used[cdef.kind]++];
      if (!tr) continue;
      const [x, z, yaw] = cartAt(cdef, t);
      tr.g.visible = true; tr.g.position.set(HANGAR[0] + x, 0, HANGAR[2] + z); tr.g.rotation.y = yaw + Math.PI;
    }
    const pileN = id === 12 ? (t > 30.97 ? 1 : 0) : id === 21 ? 2 : id === 11 ? 0 : -1;
    this.pile.forEach((p, i) => (p.visible = i === pileN));
    // ---- aircraft ----
    const fl = this.flyers(id, t, f), counts: Record<string, number> = {};
    for (const k of Object.keys(this.planes) as PlaneKind[]) for (const p of this.planes[k]) p.visible = false;
    const seats: Seat[] = [];
    fl.forEach((a, n) => {
      const i = (counts[a.kind] = (counts[a.kind] ?? 0) + 1) - 1;
      while (this.planes[a.kind].length <= i) { const p = plane(a.kind); p.visible = false; this.root.add(p); this.planes[a.kind].push(p); }
      const p = this.planes[a.kind][i];
      p.visible = true; p.position.set(...a.pos);
      p.rotation.order = "YXZ"; p.rotation.set(a.pitch ?? 0, yawOf(a.vel), a.bank ?? 0);
      p.updateMatrixWorld(true);
      const disc = p.children.find((ch) => (ch as THREE.Mesh).geometry?.type === "CircleGeometry");
      if (disc) disc.rotation.z = t * 40;
      if (a.kind !== "sbd" || id !== 18) (p.userData.seats as V3[]).forEach((sp, k) => {
        const w = V(...sp).applyMatrix4(p.matrixWorld);
        seats.push({ pos: [w.x, w.y, w.z], plane: a.kind, idx: n * 10 + k, scale: 1 });
      });
    });
    // the bomb leaving the diving Dauntless
    this.bombDrop.visible = id === 18 && f >= BOMB_AWAY;
    if (this.bombDrop.visible) { const u = (f - BOMB_AWAY) / FPS; this.bombDrop.position.set(KAGA[0] - 2, diveY(BOMB_AWAY) - 3 - 40 * u - 30 * u * u, KAGA[2] + 12); this.bombDrop.rotation.set(-Math.PI / 2, 0, 0); }
    // kitchen egg bobbing in the boil
    this.egg.visible = s.set === "kitchen";
    if (this.egg.visible) { this.egg.position.set(KITCHEN[0] + 0.05 * Math.sin(t * 5), 1.13 + 0.008 * Math.sin(t * 11), KITCHEN[2] - 0.12 + 0.04 * Math.cos(t * 4)); this.egg.rotation.z = 0.3 * Math.sin(t * 6); }
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { pos: cam.position, right, sun: sunDir }, seats);
    if (sea) this.seaFx(id, t, st.fx);
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0;
    const usedA: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5 * sc2))) continue;
      const a = this.actor(ai++), [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true; a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      a.mesh.castShadow = L.actorShadow;
      usedA.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const usedF: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e2.use(!!p.soft, p.glow ?? 1, p.opacity ?? 1, !p.nofog);
      e2.mesh.visible = true; e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      usedF.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    const dbg = (getInputProps() as { dbg?: Record<string, boolean> }).dbg ?? {};
    if (dbg.nosky) this.sky.visible = false;
    if (dbg.noocean) this.ocean.mesh.visible = false;
    if (dbg.nofx) for (const e4 of this.fxs) e4.mesh.visible = false;
    if (dbg.nofog) scene.fog = null;
    if (dbg.only) this.root.children.forEach((ch, i) => { ch.visible = dbg.only === true ? i === 0 : String(i) === String(dbg.only); });
    if (dbg.cube) { let cb = this.root.getObjectByName("dbgcube"); if (!cb) { cb = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.MeshBasicMaterial({ color: "red" })); cb.name = "dbgcube"; this.root.add(cb); } cb.visible = true; cb.position.copy(focus); }
    if (dbg.log) console.log("DBG cam", cam.position.toArray().map((x) => x.toFixed(1)).join(","), "fx", fi, "actors", ai, "children", this.root.children.length);
    this.pool.flush();
    for (const a of usedA) a.bind();
    for (const e3 of usedF) e3.bind();
    return focus;
  }

  /** wakes, bow waves, fires and smoke columns at sea */
  private seaFx(id: number, t: number, out: FxPlace[]) {
    const ships: { pos: V3; yaw: number; len: number; w: number; vis: boolean }[] = [
      ...CARRIERS.map((c, i) => ({ pos: c.pos, yaw: 0, len: 120, w: 22, vis: this.carriers[i].visible })),
      ...ESCORTS.map((e, i) => ({ pos: e.pos, yaw: e.yaw, len: e.len, w: e.len * 0.11, vis: this.escorts[i].visible })),
    ];
    for (const sh of ships) {
      if (!sh.vis) continue;
      const bx = Math.sin(sh.yaw), bz = Math.cos(sh.yaw), wl = sh.len * (id === 17 ? 9 : 2.6);
      out.push({ key: "wake", cw: 256, ch: 1024, draw: fxWake, x: sh.pos[0] + bx * (sh.len * 0.46 + wl / 2), y: 0.06, z: sh.pos[2] + bz * (sh.len * 0.46 + wl / 2), w: sh.w * 2.4, h: wl, flat: true, rot: sh.yaw, soft: true, opacity: 0.9 });
      out.push({ key: "bow", cw: 256, ch: 256, draw: fxBow, x: sh.pos[0] - bx * (sh.len * 0.44), y: 0.07, z: sh.pos[2] - bz * (sh.len * 0.44), w: sh.w * 1.6, h: sh.w * 1.6, flat: true, rot: sh.yaw, soft: true, opacity: 0.8 });
    }
    // burning carriers: flame tongues on the deck and a dark column leaning downwind
    CARRIERS.forEach((cr, ci) => {
      const k = fireOf(id, ci, t);
      if (k <= 0 || !this.carriers[ci].visible) return;
      const [X, , Z] = cr.pos;
      const spots: V3[] = [[-4, 13, -20], [3, 13, -2], [-2, 13, 18], [5, 13, 32], [0, 9.8, 8]];
      spots.forEach(([x, y, z], i) => {
        const ph = Math.round((((t * 1.6 + i * 0.37) % 1) + 1) % 1 * 12) / 12, hgt = (6 + 5 * (i % 3)) * (0.4 + 0.6 * k);
        out.push({ key: `flame${ph}${i % 3}`, cw: 300, ch: 500, draw: (p: Pen) => fxFlame(p, ph, i % 3), x: X + x, y: y + hgt * 0.45, z: Z + z, w: hgt * 0.6, h: hgt, glow: 1.9 });
      });
      for (let j = 0; j < 12; j++) {
        const a = ((t * 0.09 + j / 12) % 1), sz = (14 + a * 70) * (0.5 + 0.5 * k);
        out.push({ key: `smk${j % 4}`, cw: 256, ch: 256, draw: (p: Pen) => fxSmoke(p, 1, j % 4), x: X + 10 * Math.sin(j) + a * 90, y: 18 + a * 170, z: Z + 6 * Math.cos(j * 1.3) + a * 40, w: sz, h: sz, soft: true, opacity: 0.92 * (1 - a * 0.7) * k });
      }
    });
  }
}
