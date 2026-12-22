// Draws the 3D scene for HyperFrames. Setup is one buildReady promise; every
// frame is drawn from the seek time alone (no render loop, no clock).
import * as THREE from "three";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { GroundedSkybox } from "three/addons/objects/GroundedSkybox.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { createLibrary, readPass } from "./scene/mats.js";
import { buildRifle } from "./scene/rifle.js";
import { buildAction, placeCase } from "./scene/action.js";
import { buildSet } from "./scene/set.js";
import { buildBlast } from "./scene/blast.js";
import { buildBlockout } from "./scene/blockout.js";
import { lensPass, wobble, kick } from "./scene/lens.js";
import { hash } from "./scene/dots.js";
import { BORE, BULLET, MUZZLE, PISTON, GROUND, SPRING, HAMMER, TRIGGER, PORT, CRATE } from "./scene/layout.js";
import { cycle, P_EXIT, P_PORT, P_EJECT } from "./scene/mech.js";
import { EV, SHOTS, BURST, shotTimes, ramp, ease, shotAt, phaseAt, metresAt, ejectFlight, unwarp, warp } from "./scene/timeline.js";

const READY_KEY = "gun-3d";
const root = document.querySelector("[data-composition-id]");
const canvas = document.getElementById("gun-canvas");
const width = Number(root.dataset.width);
const height = Number(root.dataset.height);
const pass = readPass();
root.dataset.pass = pass;
const final = pass === "materials";
// a smaller drawing buffer for quick previews only (?scale=0.4); renders use 1
const SCALE = Math.min(1, Number(new URLSearchParams(location.search).get("scale")) || 1);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(Math.round(width * SCALE), Math.round(height * SCALE), false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.localClippingEnabled = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color("#8d949b");
const camera = new THREE.PerspectiveCamera(34, width / height, 0.006, 90);

// light: the sun, placed where the HDRI's own sun is, a sky fill, and a soft
// lamp from the camera's side for close-ups; the HDRI lights every surface too
const SUN = new THREE.Vector3(0.535, 0.727, 0.43);
const sun = new THREE.DirectionalLight("#fff0da", 3.0);
sun.position.copy(SUN).multiplyScalar(3);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -0.75, right: 0.75, top: 0.6, bottom: -0.75, near: 1, far: 5.5 });
sun.shadow.bias = -0.0002;
sun.shadow.normalBias = 0.0009;
scene.add(sun, sun.target);
const fill = new THREE.HemisphereLight("#cfdcf5", "#a78758", 0.55);
scene.add(fill);
const key = new THREE.DirectionalLight("#ffffff", 0.7);
scene.add(key, key.target);

// clipping planes (world): the fixed parts, the carrier, the bolt and the
// chambered round are opened separately, so a moving part can stay whole
const plane = () => new THREE.Plane(new THREE.Vector3(0, 0, -1), 10);
const planes = { body: plane(), carrier: plane(), bolt: plane(), round: plane() };
const OPEN = 0.066; // in front of the whole rifle

const gun = new THREE.Group();
scene.add(gun);
let world = null;
let composer = null;
let lens = null;
let sky = null;
let skyFast = null;
const envMats = [];
const tagEls = [...document.querySelectorAll(".tag[data-anchor]")];
const distEl = document.querySelector("#dist b");
const WHOLE_BOLT = new Set(["unlock", "eject", "feed"]); // the bolt and round stay whole here

function applyCuts(shot, t) {
  let z = 10;
  if (shot.mode === "slice") z = OPEN * (1 - ease(ramp(t, EV.slice)));
  if (shot.mode === "unslice") z = OPEN * ease(ramp(t, EV.unslice));
  if (shot.mode === "cut") z = 0;
  if ((shot.mode === "slice" && t < EV.slice[0]) || (shot.mode === "unslice" && t >= EV.unslice[1])) z = 10;
  for (const p of Object.values(planes)) p.constant = z;
  if (WHOLE_BOLT.has(shot.id)) planes.bolt.constant = planes.round.constant = 10;
  return z;
}

// ---------- the burst: which round is firing, and how far it has got ----------
function burstPhase(t) {
  let k = -1;
  for (let i = 0; i < shotTimes.length; i++) if (t >= shotTimes[i]) k = i;
  if (k < 0) {
    const p = P_EXIT - (shotTimes[0] - t) * 100;
    return { k, p: Math.max(0, p) };
  }
  const p = P_EXIT + (t - shotTimes[k]) * 100;
  if (p <= 10) return { k, p };
  return { k, p: k === shotTimes.length - 1 ? 10 : p - 10 };
}

let state = null; // the cycle's numbers for this frame (labels read them)
function applyState(t) {
  const shot = shotAt(t);
  const d = unwarp(t);
  const z = applyCuts(shot, t);
  const flying = shot.id === "flight";
  if (sky) {
    sky.visible = !flying;
    skyFast.visible = flying;
    skyFast.rotation.y = 0.35 + 0.5 * shot.progress;
  }

  let burst = null;
  let p = phaseAt(shot, d);
  if (shot.id === "burst") {
    burst = burstPhase(t);
    p = burst.p;
  }
  const s = cycle(p);
  // the thrown case keeps its own clock where the action holds still or starts again
  if (shot.id === "eject") s.flight = ejectFlight(d);
  if (shot.id === "feed") s.flight = 9;
  if (burst && burst.k === shotTimes.length - 1) s.flight = Math.max(-1, t - shotTimes[burst.k] - (P_EJECT - P_EXIT) * 0.01);
  state = s;
  if (!world.blockout) {
    gun.visible = !flying;
    world.set.group.visible = !flying;
    const spin = (2 * Math.PI * s.s) / BORE.pitch;
    world.action.pose(s, { spin, ground: -9, showBullet: shot.id !== "burst" || s.s === 0 });
    world.flyer.visible = flying;
    world.flyer.rotation.x = -t * 16;
    // recoil: the rifle jumps back and settles
    let back = 0;
    if (shot.id === "hook") back = push((t - EV.bang[0]) / 0.45);
    if (burst) for (const at of shotTimes) back += push((t - at) / 0.05);
    gun.position.set(-0.007 * back, 0, 0);
    gun.rotation.z = 0.006 * back;
    if (final) applyEffects(shot, t, d, s, z, burst);
  }

  const cam = new THREE.Vector3(...shot.cam);
  const target = new THREE.Vector3(...shot.target);
  if (shot.track === "bullet") {
    const x = BULLET.x0 + s.s + BULLET.len / 2;
    cam.x += x;
    target.x += x;
  }
  camera.position.copy(cam);
  camera.up.set(...shot.up).normalize();
  camera.fov = shot.fov;
  camera.updateProjectionMatrix();
  camera.lookAt(target);
  if (final && !world.blockout) {
    const a = shakeAt(shot, t);
    const w = wobble(t, 2.1);
    camera.rotateY(w[0] * a);
    camera.rotateX(w[1] * a);
    camera.rotateZ(w[2] * a * 0.6);
  }
  camera.updateMatrixWorld();
  key.position.copy(camera.position).add(new THREE.Vector3(-0.15, 0.25, 0.1));
  key.target.position.copy(target);
  key.target.updateMatrixWorld();
  // seen from outside, the bore is a dark hole: the sky does not reach down it
  if (final && !world.blockout) {
    const st = world.rifle.steels;
    st.land.envMapIntensity = shot.mode === "none" || shot.id === "burst" ? 0.06 : st.land.userData.env;
    st.groove.envMapIntensity = shot.mode === "none" || shot.id === "burst" ? 0.03 : st.groove.userData.env;
  }
  key.intensity = shot.mode === "cut" ? 0.75 : 0.6;
  if (final && !world.blockout) applyLens(shot, t);
}
const push = (x) => (x <= 0 ? 0 : Math.min(1, x * 6) * Math.exp(-x * 1.6));

// ---------- impacts: camera shake, lens punch, flash ----------
const CUTS = SHOTS.slice(1).map((s) => s.t);
const since = (t, at, tau, span = 0.9) => (t >= at && t < at + span ? kick(t, at, tau) : 0);
const HIT = warp(17.2); // the hammer lands, at the end of the trigger shot
function shakeAt(shot, t) {
  let a = 0;
  a += 0.009 * since(t, EV.bang[0], 0.16);
  a += 0.0025 * since(t, EV.slice[0], 0.12);
  a += 0.003 * since(t, HIT, 0.07, 0.3);
  a += 0.006 * since(t, EV.hit[1], 0.1);
  a += 0.003 * since(t, EV.light[0], 0.25);
  if (shot.id === "burn") a += 0.0012 * ease(ramp(t, EV.hotgas)) + 0.003 * since(t, EV.shove[0], 0.25);
  if (shot.id === "rifling") a += 0.0011;
  a += 0.003 * since(t, EV.escape[0], 0.15);
  a += 0.004 * since(t, EV.push[0], 0.15);
  a += 0.003 * since(t, EV.twist[1], 0.1);
  a += 0.004 * since(t, EV.kick[0], 0.1);
  a += 0.006 * since(t, EV.lock[1], 0.09);
  if (shot.id === "flight") a += 0.0022;
  if (shot.id === "burst") for (const at of shotTimes) a += 0.0045 * since(t, at, 0.05, 0.3);
  return a;
}

const flashCol = new THREE.Color();
const WARM = new THREE.Color("#ffb574");
const COOL = new THREE.Color("#9fd6ff");
const addLight = (c, amount) => flashCol.setRGB(flashCol.r + c.r * amount, flashCol.g + c.g * amount, flashCol.b + c.b * amount);
function applyLens(shot, t) {
  const u = lens.uniforms;
  let punch = 0;
  for (const c of CUTS) punch = Math.max(punch, 0.6 * since(t, c, 0.085, 0.6));
  for (const at of [EV.bang[0], EV.hit[1], EV.push[0], EV.kick[0], EV.lock[1]]) punch = Math.max(punch, 0.9 * since(t, at, 0.1, 0.6));
  punch = Math.max(punch, 0.6 * since(t, EV.slice[0], 0.12, 0.6), 0.6 * since(t, EV.twist[1], 0.1, 0.6));
  u.uPunch.value = punch;
  u.uBlur.value = 0;
  u.uCenter.value.set(0.5, 0.5);
  flashCol.setRGB(0, 0, 0);
  addLight(WARM, 0.2 * since(t, EV.bang[0], 0.09));
  addLight(COOL, 0.08 * since(t, EV.slice[0], 0.18));
  addLight(WARM, 0.12 * since(t, EV.hit[1], 0.07));
  addLight(WARM, 0.1 * since(t, EV.light[0], 0.16));
  addLight(WARM, 0.06 * since(t, EV.shove[0], 0.16));
  addLight(COOL, 0.06 * since(t, EV.twist[1], 0.12));
  // the burst adds no whole-frame flash: ten a second would strobe
  u.uFlashColor.value.copy(flashCol);
  u.uFlash.value = 1;
}

// ---------- effects ----------
const v = new THREE.Vector3();
const C = Object.fromEntries(Object.entries({ white: "#fff3d8", spark: "#ffc46b", fire: "#ff8a2e", gas: "#ff6a24", blue: "#8fd0ff" }).map(([k, c]) => [k, new THREE.Color(c)]));

function applyEffects(shot, t, d, s, z, burst) {
  const { blast } = world;
  const id = shot.id;
  const cut = shot.mode === "cut";
  blast.puffs.begin();
  blast.sparks.begin();
  const dots = blast.sparks;

  // hot gas on the cut face
  const bu = blast.bore.material.uniforms;
  const base = BULLET.x0 + s.s;
  // (the pressure is gone by the time the case is drawn out: no fire left in the chamber)
  const boreOn = cut && s.burn > 0 && s.gas > 0.01 && id !== "eject" && id !== "feed";
  blast.bore.visible = boreOn;
  if (boreOn) {
    bu.uFront.value = s.s > 0 ? Math.min(base, MUZZLE.x1) : 0.0038 + (BULLET.x0 - 0.0038) * Math.min(1, s.burn * 1.05);
    bu.uLevel.value = Math.min(1, s.gas * 4) * (s.p > 5 ? Math.max(0, 1 - (s.p - 5) / 0.8) : 1);
    bu.uHeat.value = (0.72 + 0.45 * Math.min(1, s.burn * 1.4)) * (1 - 0.55 * ramp(s.s, [0.05, 0.6])) * s.gas ** 0.5;
    bu.uTime.value = d;
    bu.uSpeed.value = s.s > 0 ? 0.05 : 0.012;
  }
  const portOn = cut && s.port > 0.01;
  blast.port.visible = blast.cyl.visible = portOn;
  if (portOn) {
    const pu = blast.port.material.uniforms;
    pu.uFront.value = ramp(s.p, [P_PORT - 0.01, P_PORT + 0.24]) * (blast.L + 0.05) + ramp(s.p, [4.1, 4.5]) * 0.12;
    pu.uLevel.value = s.port;
    pu.uHeat.value = 0.95 - 0.35 * ramp(s.p, [4.1, 5]);
    pu.uTime.value = d;
    blast.setRoom(s.c);
  }

  // muzzle flash, light and smoke
  let level = 0;
  let size = 0.24;
  let seed = 1;
  if (id === "hook") {
    const a = t - EV.bang[0];
    if (a >= 0) {
      level = Math.min(1, 0.55 + a * 9) * Math.exp(-(Math.max(0, a - 0.05) / 0.13));
      size = 0.12 + 0.16 * (1 - Math.exp(-a / 0.06));
      blast.muzzleSmoke(a, { n: 16, amount: 1.15, reach: 0.5, life: 3.4 });
      portSmoke(a, 0.8);
    }
  } else if (burst) {
    shotTimes.forEach((at, i) => {
      const a = t - at;
      if (a >= 0 && a < 0.066) {
        const l = 0.62 * Math.exp(-a / 0.022);
        if (l > level) {
          level = l;
          size = 0.12 + 0.05 * hash(i * 3.3);
          seed = i;
        }
      }
      if (i % 2 === 0) blast.muzzleSmoke(a, { n: 5, amount: 0.7, seed: i + 1, reach: 0.65, life: 2.6 });
    });
    if (t > BURST.start) portSmoke(t - BURST.start, 0.5);
  }
  blast.setFlash(level, size, seed);
  // empty cases still in the air from earlier rounds of the burst
  world.cases.forEach((c, i) => {
    const a = burst ? t - shotTimes[i] - (P_EJECT - P_EXIT) * 0.01 : -1;
    const mine = burst && i === burst.k && burst.p > P_EXIT; // the round being cycled is drawn by the action itself
    c.visible = a > 0 && a < 0.45 && !mine;
    if (c.visible) placeCase(c, a, -9);
  });
  // out of sight once it has flown past the camera
  world.action.spent.visible = s.flight < 0.45;

  // sparks and light at each step
  if (id === "trigger" && t >= HIT) strike(-0.0895, t - HIT, 0.9);
  if (id === "primer") {
    if (t >= EV.hit[0]) strike(-0.0895, t - EV.hit[0], 0.8);
    if (t >= EV.hit[1]) {
      strike(0.0002, t - EV.hit[1], 1.1);
      primerJet(t - EV.hit[1], 1 - 0.7 * ease(ramp(t, EV.light)));
    }
  }
  if ((id === "primer" || id === "burn") && s.burn > 0 && s.s === 0) emberDots(s, d);
  if (id === "port" && s.port > 0.01) portDots(s, d);
  if (id === "unlock") {
    const k = since(t, EV.twist[1], 0.16);
    for (const a of [0, 0.4, -0.4]) dots.push(v.set(-0.0075 - s.bolt, 0.0145 * Math.sin(a), 0.0145 * Math.cos(a) + 0.001), C.blue, 0.012, 1.4 * k);
  }
  if (id === "eject") {
    if (t >= EV.kick[0]) strike(-0.0745, t - EV.kick[0], 0.9, 0.004, 0.006);
    // a curl of smoke from the empty case's mouth
    const c = world.action.spent;
    v.set(0.0385, 0, 0).applyQuaternion(c.quaternion).add(c.position);
    for (let i = 0; i < 7; i++) {
      const age = ((d * 0.55 + i / 7) % 1);
      const on = ease(ramp(t, [EV.extract[0] + 0.5, EV.extract[0] + 1.2]));
      blast.puffs.push(v.x + 0.012 * age + 0.004 * Math.sin(i * 2 + d * 2), v.y + 0.03 * age, v.z + 0.003, 0.008 + 0.022 * age, i * 1.7 + d * 0.4, 0.34 * on * Math.sin(Math.PI * age));
    }
  }
  if (id === "feed") {
    if (t >= EV.lock[1]) strike(-0.004, t - EV.lock[1], 0.7, 0, 0.013);
  }

  // the slicing plane itself, seen as a sheet of light
  const moving = z > 0.0005 && z < 0.065;
  world.scan.visible = moving;
  if (moving) {
    world.scan.position.z = z + 0.0004;
    world.scan.material.uniforms.uLevel.value = Math.min(1, z / 0.01) * 0.9;
    world.scan.material.uniforms.uTime.value = d;
  }

  // the bullet alone in the air
  blast.setAir(id === "flight", t * 1.25);
  if (id === "flight" && distEl) distEl.textContent = String(metresAt(t));

  blast.puffs.end();
  blast.sparks.end();
}

// metal on metal: a few quick sparks thrown out from x
function strike(x, age, level, y = 0, z = 0.002) {
  if (age > 0.6) return;
  const { sparks } = world.blast;
  v.set(x, y, z);
  sparks.push(v, C.white, 0.012 + 0.02 * Math.exp(-age / 0.05), level * 1.5 * Math.exp(-age / 0.07));
  for (let i = 0; i < 26; i++) {
    const a = hash(i * 1.9 + x) * Math.PI * 2;
    const r = (0.004 + 0.02 * hash(i * 3.3)) * (1 - Math.exp(-age / 0.12));
    v.set(x + r * 0.5 * (hash(i * 5.1) - 0.5), y + r * Math.sin(a) - 0.03 * age * age, z + Math.abs(r * Math.cos(a)) * 0.5);
    sparks.push(v, C.spark, 0.0016, level * 1.6 * Math.exp(-age / 0.16) * hash(i * 7.7));
  }
}
// the primer's flame through the flash hole, into the powder
function primerJet(age, level) {
  const { sparks } = world.blast;
  const grow = 1 - Math.exp(-age / 0.18);
  sparks.push(v.set(0.0018, 0, 0.0006), C.white, 0.005, 1.6 * level);
  for (let i = 0; i < 120; i++) {
    const ph = (hash(i * 1.7) + age * (1.1 + 0.9 * hash(i * 2.9))) % 1;
    const reach = 0.0026 + (0.0035 + 0.0135 * hash(i * 6.3)) * ph * grow;
    const open = (hash(i * 4.1) * 2 - 1) * 0.0036 * ph ** 0.8;
    sparks.push(v.set(reach, open, 0.0007), ph < 0.35 ? C.white : C.spark, 0.0011 + 0.0016 * (1 - ph), 1.1 * level * (1 - ph) * Math.min(1, age * 8));
  }
}
// burning grains: bright specks along the flame front
function emberDots(s, d) {
  const { sparks } = world.blast;
  for (let i = 0; i < 90; i++) {
    const ph = (hash(i * 2.3) + d * (0.5 + hash(i * 4.7))) % 1;
    const front = 0.004 + 0.026 * Math.min(1, s.burn * 1.15);
    const x = front - 0.013 * hash(i * 1.1) * (1 - 0.3 * ph) + 0.004 * ph;
    if (x < 0.004 || x > 0.0305) continue;
    const y = (hash(i * 8.9) * 2 - 1) * 0.0044;
    sparks.push(v.set(x, y, 0.0006), hash(i) < 0.4 ? C.white : C.fire, 0.0009 + 0.0022 * hash(i * 6.1), 0.9 * Math.sin(Math.PI * ph) * Math.min(1, s.burn * 5));
  }
}
function portDots(s, d) {
  const { sparks } = world.blast;
  const [x0, y0] = PORT.from;
  const [x1, y1] = PORT.to;
  for (let i = 0; i < 80; i++) {
    const ph = (hash(i * 3.1) + d * (0.7 + 0.5 * hash(i * 1.9))) % 1;
    const side = (hash(i * 5.7) * 2 - 1) * 0.0012;
    if (ph < 0.55) v.set(x0 + (x1 - x0) * (ph / 0.55) + side, y0 + (y1 - y0) * (ph / 0.55) - side * 0.5, 0.0007);
    else {
      const f = (ph - 0.55) / 0.45;
      const a = hash(i * 9.1) * Math.PI * 2;
      v.set(x1 + 0.0065 * f * Math.cos(a), y1 + 0.004 + 0.0062 * f * Math.sin(a), 0.0007);
    }
    sparks.push(v, hash(i * 2.2) < 0.45 ? C.white : C.gas, 0.0016 + 0.0016 * hash(i * 7.3), 0.8 * s.port * Math.min(1, (1 - ph) * 4));
  }
}
// a little smoke from the gas system after a shot
function portSmoke(age, amount) {
  if (age > 2.4) return;
  for (let i = 0; i < 5; i++) {
    const a = age * (0.7 + 0.6 * hash(i * 2.1));
    world.blast.puffs.push(0.205 + 0.05 * hash(i * 3.9), 0.034 + 0.07 * a ** 0.8, 0.012 * (hash(i * 5.3) - 0.3), 0.02 + 0.07 * a, i * 2.1 + 0.5 * age, 0.26 * amount * Math.min(1, age * 5) * Math.max(0, 1 - age / 2.2));
  }
}

// the slicing plane: a thin sheet of light with a grid
function buildScan() {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(1.02, 0.42),
    new THREE.ShaderMaterial({
      uniforms: { uLevel: { value: 0 }, uTime: { value: 0 } },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: /* glsl */ `
        uniform float uLevel, uTime;
        varying vec2 vUv;
        void main() {
          vec2 e = min(vUv, 1.0 - vUv) * vec2(1.02, 0.42);
          float edge = exp(-min(e.x, e.y) / 0.0035);
          vec2 g = abs(fract(vUv * vec2(51.0, 21.0)) - 0.5);
          float grid = smoothstep(0.47, 0.5, max(g.x, g.y));
          float sweep = exp(-pow((fract(uTime * 0.7) - vUv.x) / 0.06, 2.0));
          float k = 0.035 + 0.9 * edge + 0.07 * grid + 0.12 * sweep;
          gl_FragColor = vec4(vec3(0.35, 0.72, 1.0) * k * uLevel, 1.0);
        }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
  );
  m.position.set(-0.004, -0.09, 0);
  m.renderOrder = 6;
  m.visible = false;
  return m;
}

// ---------- labels ----------
const projected = new THREE.Vector3();
const SAFE = { top: 384, left: 160, right: 1184, rightLow: 1040, lowFrom: 1120 };
const PILL_H = 93;
const measure = document.createElement("canvas").getContext("2d");
const pillWidth = new Map();
function widthOf(pill) {
  if (!pillWidth.has(pill)) {
    measure.font = "700 48px Inter, sans-serif";
    pillWidth.set(pill, Math.ceil(measure.measureText(pill.textContent).width) + 2 * 26 + 2 * 3);
  }
  return pillWidth.get(pill);
}
const A = new THREE.Vector3();
function anchorPoint(name) {
  if (world.blockout || !state) return null;
  const s = state;
  const a = Math.PI / 2 + s.hammerAngle;
  switch (name) {
    case "bulletTip": return A.set(BULLET.x0 + BULLET.len * 0.25 + s.s, 0, 0.0036);
    case "powder": return A.set(0.017, -0.001, 0.0005);
    case "primer": return A.set(0.0012, 0.0004, 0.0004);
    case "trigger": {
      const r = s.triggerAngle;
      return A.set(TRIGGER.x + 0.0015 * Math.cos(r) + 0.017 * Math.sin(r), TRIGGER.y - 0.017 * Math.cos(r), 0.0034);
    }
    case "hammer": return A.set(HAMMER.x + 0.026 * Math.cos(a), HAMMER.y + 0.026 * Math.sin(a), 0.0048);
    case "pin": return A.set(-0.018 - s.bolt, 0, 0.0015);
    case "groove": return A.set(BULLET.x0 + BULLET.len + s.s + 0.016, -0.0012, -0.004);
    case "port": return A.set((PORT.from[0] + PORT.to[0]) / 2, (PORT.from[1] + PORT.to[1]) / 2, 0.0004);
    case "pistonHead": return A.set(PISTON.head0 + 0.008 - s.c, PISTON.y + 0.002, PISTON.rHead * 0.8);
    case "carrier": return A.set(-0.013 - s.c, 0.0255, 0);
    case "boltHead": return A.set(-0.024 - s.bolt, -0.003, 0.0085);
    case "case": return A.set(0.02, 0, 0.0055).applyQuaternion(world.action.spent.quaternion).add(world.action.spent.position);
    case "spring": return A.set((SPRING.x0 - 0.0635 - s.c) / 2, SPRING.y, 0.005);
    case "feed": return A.set(0.008, 0, 0.0055).applyQuaternion(world.action.next.quaternion).add(world.action.next.position);
    default: return null;
  }
}
function placeTags() {
  for (const el of tagEls) {
    const p = anchorPoint(el.dataset.anchor);
    if (!p) continue;
    projected.copy(p).project(camera);
    const x = ((projected.x + 1) / 2) * width;
    const y = ((1 - projected.y) / 2) * height;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    const pill = el.querySelector(".pill");
    const w = widthOf(pill);
    const STEM = Number(el.dataset.stem) || 120;
    const below = el.classList.contains("down") || y - STEM - PILL_H < SAFE.top;
    el.classList.toggle("below", below);
    const pillTop = below ? y + STEM : y - STEM - PILL_H;
    const right = pillTop + PILL_H > SAFE.lowFrom ? SAFE.rightLow : SAFE.right;
    const wanted = el.classList.contains("left") ? x + 20 - w : x - 20;
    const left = Math.min(Math.max(wanted, SAFE.left), right - w);
    pill.style.left = `${left - x}px`;
    pill.style.right = "auto";
  }
}

const pixel = new Uint8Array(4);
function waitForGpu() {
  const gl = renderer.getContext();
  renderer.setRenderTarget(null);
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
}

// a copy of the panorama smeared sideways: the background of a camera that
// keeps up with the bullet
function smear(hdr, halfWidth = 38) {
  const { data, width: W, height: H } = hdr.image;
  const w = W >> 1;
  const h = H >> 1;
  const from = THREE.DataUtils.fromHalfFloat;
  const to = THREE.DataUtils.toHalfFloat;
  const out = new Uint16Array(w * h * 4);
  const row = new Float32Array(w * 3);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++)
      for (let c = 0; c < 3; c++) row[x * 3 + c] = Math.min(60, 0.5 * (from(data[(y * 2 * W + x * 2) * 4 + c]) + from(data[(y * 2 * W + x * 2 + 1) * 4 + c])));
    const sum = [0, 0, 0];
    for (let x = -halfWidth; x <= halfWidth; x++) for (let c = 0; c < 3; c++) sum[c] += row[((x + w) % w) * 3 + c];
    for (let x = 0; x < w; x++) {
      const k = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        out[k + c] = to(sum[c] / (2 * halfWidth + 1));
        sum[c] += row[((x + halfWidth + 1) % w) * 3 + c] - row[((x - halfWidth + w) % w) * 3 + c];
      }
      out[k + 3] = to(1);
    }
  }
  const t = new THREE.DataTexture(out, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.LinearSRGBColorSpace;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = THREE.RepeatWrapping;
  t.flipY = hdr.flipY;
  t.needsUpdate = true;
  return t;
}

// close-ups enlarge the panorama many times over: sample it with a smooth
// (cubic) filter, so it falls softly out of focus instead of showing its pixels
function smoothSampling(material, w, h) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", /* glsl */ `
        vec4 cubicTap(sampler2D tex, vec2 uv) {
          vec2 size = vec2(${w.toFixed(1)}, ${h.toFixed(1)});
          vec2 p = uv * size - 0.5;
          vec2 f = fract(p);
          p -= f;
          vec2 f2 = f * f, f3 = f2 * f;
          vec2 w0 = (1.0 - 3.0 * f + 3.0 * f2 - f3) / 6.0;
          vec2 w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0;
          vec2 w3 = f3 / 6.0;
          vec2 w2 = 1.0 - w0 - w1 - w3;
          vec2 g0 = w0 + w1, g1 = w2 + w3;
          vec2 a = (p - 0.5 + w1 / g0) / size;
          vec2 b = (p + 1.5 + w3 / g1) / size;
          return g0.y * (g0.x * texture2D(tex, a) + g1.x * texture2D(tex, vec2(b.x, a.y))) + g1.y * (g0.x * texture2D(tex, vec2(a.x, b.y)) + g1.x * texture2D(tex, b));
        }
        void main() {`)
      .replace("#include <map_fragment>", "diffuseColor *= cubicTap(map, vMapUv);");
  };
  material.customProgramCacheKey = () => `cubic:${w}x${h}`;
}

let shownTime = null;
async function setup() {
  const lib = await createLibrary(pass, renderer);
  let ground = GROUND;
  if (pass === "blockout") {
    world = { lib, blockout: buildBlockout(scene) };
  } else {
    const rifle = buildRifle(lib, planes);
    const action = buildAction(lib, planes, rifle.steels);
    gun.add(rifle.group, action.group);
    const set = await buildSet(scene, lib, planes);
    ground = set.ground;
    world = { lib, rifle, action, set };
    // the bullet on its own, for the flight shot (centred on the origin)
    const flyer = new THREE.Group();
    const body = action.bullet.clone();
    body.position.set(-(BULLET.x0 + BULLET.len / 2), 0, 0);
    flyer.add(body);
    flyer.visible = false;
    scene.add(flyer);
    world.flyer = flyer;
    // empty cases for the burst
    world.cases = shotTimes.map(() => {
      const c = new THREE.Group();
      for (const o of action.spent.children) if (o.isMesh && !o.isInstancedMesh) c.add(o.clone());
      c.visible = false;
      scene.add(c);
      return c;
    });
    if (final) {
      world.blast = buildBlast(gun, scene);
      world.scan = buildScan();
      scene.add(world.scan);
    }
    if (new URLSearchParams(location.search).has("debug")) window.__world = { world, scene, camera, renderer, THREE, planes, gun };
  }

  await document.fonts.ready;
  // backdrop: the HDRI is both the visible surroundings (projected onto a
  // ground plane under the crates) and the light on every surface
  const pmrem = new THREE.PMREMGenerator(renderer);
  const hdr = await new HDRLoader().loadAsync("assets/hdri/goegap_2k.hdr");
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  hdr.colorSpace = THREE.LinearSRGBColorSpace;
  const env = pmrem.fromEquirectangular(hdr).texture;
  pmrem.dispose();
  const H = 1.7;
  const dome = (map) => {
    const m = new GroundedSkybox(map, H, 30, 96);
    smoothSampling(m.material, map.image.width, map.image.height);
    m.position.y = H + ground - 0.002;
    m.receiveShadow = false;
    m.visible = false;
    scene.add(m);
    return m;
  };
  sky = dome(hdr);
  skyFast = dome(smear(hdr));

  for (const mat of Object.values(lib.m)) {
    if (!mat.isMeshStandardMaterial) continue;
    mat.envMap = env;
    mat.envMapIntensity = final ? mat.userData.env ?? 0.7 : 0.6;
    mat.needsUpdate = true;
    envMats.push(mat);
  }

  const target = new THREE.WebGLRenderTarget(Math.round(width * SCALE), Math.round(height * SCALE), { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, target);
  composer.setPixelRatio(1);
  composer.setSize(Math.round(width * SCALE), Math.round(height * SCALE));
  composer.addPass(new RenderPass(scene, camera));
  if (final) composer.addPass(new UnrealBloomPass(new THREE.Vector2(width * SCALE, height * SCALE), 0.4, 0.45, 1.5));
  composer.addPass(new OutputPass());
  if (final) {
    lens = lensPass(width / height);
    composer.addPass(lens);
  }

  // compile with everything in view once
  applyState(0);
  scene.traverse((o) => {
    o.userData.was = o.visible;
    o.visible = true;
  });
  await renderer.compileAsync(scene, camera);
  scene.traverse((o) => (o.visible = o.userData.was));
  applyState(0);
  composer.render();
  waitForGpu();
}

function draw(time) {
  if (time === shownTime) return;
  applyState(time);
  if (world.blast) world.blast.sparks.material.uniforms.uScale.value = Math.round(height * SCALE) / 2 / Math.tan((camera.fov * Math.PI) / 360);
  placeTags();
  composer.render();
  waitForGpu();
  shownTime = time;
}

const ready = setup();
ready.catch((err) => console.error("setup failed", err));
window.__hf = window.__hf || {};
window.__hf.buildReady = window.__hf.buildReady || {};
window.__hf.buildReady[READY_KEY] = ready;

let queue = ready;
window.addEventListener("hf-seek", (event) => {
  const { time } = event.detail;
  queue = queue
    .catch(() => {})
    .then(() => ready)
    .then(() => draw(time));
  event.detail.waitUntil(queue);
});
void CRATE;
