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
import { materials } from "./scene/parts.js";
import { buildMachine, GLOW } from "./scene/machine.js";
import { buildArm } from "./scene/arm.js";
import { buildCase } from "./scene/case.js";
import { buildSet } from "./scene/set.js";
import { buildFx } from "./scene/fx.js";
import { buildBlockout } from "./scene/blockout.js";
import { lensPass, wobble, kick } from "./scene/lens.js";
import { hash } from "./scene/dots.js";
import { CASE, PLANE, SHAFT, CAM_T, BARREL, KEY, TRAIN, GEAR, PAPER, TEXT, TABLE_Y, LEVER } from "./scene/layout.js";
import { machineAt, linkage, penOf } from "./scene/mech.js";
import { penAt } from "./scene/path.js";
import { EV, SHOTS, ramp, ease, shotAt, turnAt, programOf, soloOf, unwarp } from "./scene/timeline.js";

const READY_KEY = "automaton-3d";
const root = document.querySelector("[data-composition-id]");
const canvas = document.getElementById("machine-canvas");
const width = Number(root.dataset.width);
const height = Number(root.dataset.height);
const pass = readPass();
root.dataset.pass = pass;
const final = pass === "materials";
// a smaller drawing buffer for quick previews only (?scale=0.4); renders use 1
const params = new URLSearchParams(location.search);
const SCALE = Math.min(1, Number(params.get("scale")) || 1);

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
const camera = new THREE.PerspectiveCamera(34, width / height, 0.008, 60);

// light: daylight from the hall's windows (upper left, in front), and
// a soft light from the camera's side that reaches into the opened case
const sun = new THREE.DirectionalLight("#fff0d8", 1.9);
sun.position.set(-1.1, 1.75, 1.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -0.55, right: 0.6, top: 0.5, bottom: -0.55, near: 1, far: 4 });
sun.shadow.bias = -0.0002;
sun.shadow.normalBias = 0.0008;
scene.add(sun, sun.target);
const fill = new THREE.HemisphereLight("#d5dff2", "#7a5a3c", 0.35);
scene.add(fill);
const key = new THREE.DirectionalLight("#ffffff", 0.7);
scene.add(key, key.target);

// the case is cut away only where both planes agree: in front of `front`, and
// left of `sweep`, which runs across it in the slice shot
const planes = { front: new THREE.Plane(new THREE.Vector3(0, 0, -1), CASE.z1 - CASE.wall - 0.0005), sweep: new THREE.Plane(new THREE.Vector3(1, 0, 0), 10) };
let world = null;
let composer = null;
let lens = null;
let sky = null;
const tagEls = [...document.querySelectorAll(".tag[data-anchor]")];
const KEYS = ["side", "page", "lift"];
const Cap = (k) => k[0].toUpperCase() + k.slice(1);

function applyCut(shot, t) {
  let x = -10;
  if (shot.mode === "cut") x = 10;
  if (shot.mode === "slice") {
    const p = ease(ramp(t, EV.slice));
    x = p <= 0 ? -10 : p >= 1 ? 10 : CASE.x0 - 0.02 + p * (CASE.x1 - CASE.x0 + 0.04);
  }
  planes.sweep.constant = -x; // keeps what is right of x
  return x;
}

// ---------- key, spring and fan ----------
const TURN = Math.PI * 2;
const FULL = -13 * TURN; // the key's angle with the spring fully wound
function woundAt(shot, t, d) {
  let key = FULL;
  if (shot.id === "key") {
    // three twists of the wrist, each with a pause to take a new grip
    const p = ramp(t, EV.wind) * 3;
    const n = Math.min(2, Math.floor(p));
    const q = ease(Math.min(1, (p - n) / 0.78));
    key = FULL + 2.4 * TURN * (1 - (n + q) / 3);
  }
  let run = 1; // how fast the machine is going, 0 to 1
  let fan = d * TURN * 2.3;
  if (shot.id === "key") [run, fan] = [0, 0];
  if (shot.id === "gears") {
    run = ease(ramp(t, EV.letgo));
    const s = Math.max(0, d - 14.6);
    fan = TURN * 2.3 * (s < 0.6 ? (s * s) / 1.2 : s - 0.3);
  }
  if (shot.id === "swap") [run, fan] = [0, 1.1];
  return { key, fan, run };
}

let now = null; // this frame's linkage, for labels and effects
function applyState(t) {
  const shot = shotAt(t);
  const d = unwarp(t);
  const deg = turnAt(shot, d);
  const program = programOf(shot);
  const solo = soloOf(shot);
  const x = applyCut(shot, t);
  if (sky) sky.material.userData.soft.value = shot.id === "open" ? 0.35 : shot.id === "close" ? 1 - 0.35 * (1 - shot.progress) : 1;

  let l = machineAt(program, ((deg % 360) + 360) % 360, solo);
  if (shot.id === "swap") {
    // the wheels are held clear of the cams while these come off
    const k = ease(ramp(d, [51.8, 52.0]));
    l = linkage({ a: l.a + 0.03 * k, turn: l.turn, w: l.w + 0.06 * k });
  }
  l.turned = (-deg * Math.PI) / 180 * (0.05 / 0.0045);
  now = { l, deg, program, shot, pen: penOf(l) };

  if (!world.blockout) {
    const { machine, arm, box, set } = world;
    const wind = woundAt(shot, t, d);
    machine.pose(l, deg, { spring: wind, fanSpeed: wind.run });
    arm.pose(l);
    swapCams(shot, t);
    sheets(shot, t, deg, program, solo);
    // the candle flames waver
    set.flames.forEach((f, i) => f.scale.setScalar(1 + 0.05 * Math.sin(t * 9 + i * 2) + 0.03 * Math.sin(t * 23 + i)));
    if (final) applyEffects(shot, t, d, x, wind);
  }

  const cam = new THREE.Vector3(...shot.cam);
  const target = new THREE.Vector3(...shot.target);
  camera.position.copy(cam);
  camera.up.set(...shot.up).normalize();
  camera.fov = shot.fov;
  camera.updateProjectionMatrix();
  camera.lookAt(target);
  if (final && !world.blockout) {
    const a = shakeAt(t);
    const w = wobble(t, 2.1);
    camera.rotateY(w[0] * a);
    camera.rotateX(w[1] * a);
    camera.rotateZ(w[2] * a * 0.6);
  }
  camera.updateMatrixWorld();
  key.position.copy(camera.position).add(new THREE.Vector3(-0.15, 0.2, 0.1));
  key.target.position.copy(target);
  key.target.updateMatrixWorld();
  const inside = shot.mode === "cut" ? 1 : shot.mode === "slice" ? ramp(t, EV.slice) : 0;
  key.intensity = 0.4 + 0.25 * inside;
  if (final && !world.blockout) applyLens(shot, t);
}

// the set on the shaft: the old cams slide off, the new ones slide on
function swapCams(shot, t) {
  const { machine } = world;
  const { hello, ship } = machine.camSets;
  hello.group.visible = programOf(shot) === "hello" && shot.id !== "close";
  ship.group.visible = !hello.group.visible;
  hello.group.position.set(0, 0, 0);
  ship.group.position.set(0, 0, 0);
  machine.nut.position.set(0, 0, 0);
  machine.nut.rotation.z = 0;
  if (shot.id === "swap") {
    const out = ramp(t, EV.out);
    const into = ramp(t, EV.into);
    const o = ease(out);
    const n = 1 - ease(into);
    hello.group.visible = out < 1;
    ship.group.visible = into > 0;
    // the shaft stands turned: slide along it, then away to the side
    const place = (g, k, side) => {
      g.position.set(side * 0.34 * Math.max(0, k - 0.35) ** 1.5, 0.05 * Math.max(0, k - 0.35), 0.17 * Math.min(1, k / 0.6));
    };
    place(hello.group, o, -1);
    place(ship.group, n, 1);
    const nut = Math.max(ease(ramp(out, [0, 0.4])) * (1 - ease(ramp(into, [0.7, 1]))), 0);
    machine.nut.position.set(0, 0.09 * nut ** 2, 0.12 * nut);
    machine.nut.rotation.z = -9 * nut;
  }
}

// paper and ink; at the end the finished sheet slides off a clean one
function sheets(shot, t, deg, program, solo) {
  const { box, fx } = world;
  const show = shot.id === "close" ? ["ship", 360] : solo || shot.id === "swap" || shot.id === "key" ? ["hello", 0] : [program, deg];
  box.setInk(...show);
  const away = shot.id === "close" ? ease(ramp(t, EV.sheet)) : 0;
  box.slide(away);
  if (!fx) return;
  const line = [];
  if (solo) {
    const from = SOLO_FROM;
    for (let g = from; g <= deg; g += 1) line.push(world.solo[solo][Math.round(g)]);
    line.push([now.pen.x, now.pen.z]);
  }
  fx.setTrace(line);
}
const SOLO_FROM = 8;

// ---------- impacts: camera shake, lens punch, flash ----------
const CUTS = SHOTS.slice(1).map((s) => s.t);
const since = (t, at, tau, span = 0.9) => (t >= at && t < at + span ? kick(t, at, tau) : 0);
function shakeAt(t) {
  return 0.0016 * since(t, EV.slice[0], 0.12) + 0.002 * since(t, EV.letgo[0], 0.1) + 0.0022 * since(t, EV.out[0], 0.08) + 0.0035 * since(t, EV.into[1], 0.08) + 0.0014 * since(t, EV.done[0], 0.1);
}
const flashCol = new THREE.Color();
const WARM = new THREE.Color("#ffcf8c");
const addLight = (c, amount) => flashCol.setRGB(flashCol.r + c.r * amount, flashCol.g + c.g * amount, flashCol.b + c.b * amount);
function applyLens(shot, t) {
  const u = lens.uniforms;
  let punch = 0;
  for (const c of CUTS) if (c !== CUTS[CUTS.length - 1] || true) punch = Math.max(punch, 0.5 * since(t, c, 0.085, 0.6));
  for (const at of [EV.letgo[0], EV.bump[0], EV.off[0], EV.done[0], EV.into[1]]) punch = Math.max(punch, 0.7 * since(t, at, 0.1, 0.6));
  punch = Math.max(punch, 0.6 * since(t, EV.slice[0], 0.12, 0.6));
  u.uPunch.value = punch;
  u.uBlur.value = 0;
  u.uCenter.value.set(0.5, 0.5);
  flashCol.setRGB(0, 0, 0);
  addLight(WARM, 0.07 * since(t, EV.slice[0], 0.18));
  addLight(WARM, 0.06 * since(t, EV.done[0], 0.16));
  addLight(WARM, 0.09 * since(t, EV.into[1], 0.12));
  u.uFlashColor.value.copy(flashCol);
  u.uFlash.value = 1;
}

// ---------- effects ----------
const v = new THREE.Vector3();
const vec = (p) => new THREE.Vector3(...p);
const C = Object.fromEntries(Object.entries({ warm: "#ffdca0", side: GLOW.side, page: GLOW.page, lift: GLOW.lift }).map(([k, c]) => [k, new THREE.Color(c)]));
const GREY = new THREE.Color("#6a6d72");

// how strongly each cam (with its lever and rods) stands out in a shot
const FOCUS = { side: "side", page: "page", third: "lift", lift: "lift" };
const SHINE = { wheel: 0.55, gears: 0.75, swap: 0.8 };
// the cams that are not at work turn to glass, so the working one can be seen
function glass(mat, on) {
  if (mat.transparent === on) return;
  mat.transparent = on;
  mat.opacity = on ? 0.13 : 1;
  mat.depthWrite = !on;
  mat.needsUpdate = true;
}
function applyEffects(shot, t, d, x, wind) {
  const { fx, machine, m } = world;
  const id = shot.id;
  const { l, deg, pen } = now;
  // close up, flat metal faces mirror the windows behind the camera: held back per shot
  const shine = SHINE[id] ?? 1;
  for (const mat of world.metals) mat.envMapIntensity = mat.userData.env * shine;
  fx.dots.begin();
  fx.setScan(x, Math.abs(x) < 5 ? 1 : 0, t);

  // one cam at work: the other two sets of parts step back
  const focus = FOCUS[id] ?? null;
  for (const k of KEYS) {
    const off = focus && focus !== k ? 0.7 : 0;
    for (const part of [`cam${Cap(k)}`, `arm${Cap(k)}`, `wheel${Cap(k)}`]) {
      const mat = m[part];
      mat.userData.base ??= mat.color.clone();
      mat.color.copy(mat.userData.base).lerp(GREY, off);
      mat.envMapIntensity = mat.userData.env * shine * (1 - 0.5 * off);
      if (part.startsWith("cam")) glass(mat, off > 0);
    }
    let level = focus === k ? 0.9 : 0;
    let head = focus === k ? d * 0.45 : -1;
    if (id === "discs") {
      const at = EV.edges[0] + KEYS.indexOf(k) * 0.16;
      level = 1.1 * ease(ramp(t, [at, at + 0.35]));
      head = (t - at) * 0.7;
    }
    if (id === "wheel") level = k === "page" ? 0.55 : 0;
    if (id === "all") [level, head] = [0.7 * ease(ramp(t, EV.every)), d * 0.45 + KEYS.indexOf(k) * 0.33];
    if (id === "swap") level = 1.2 * since(t, EV.into[1], 0.3);
    for (const set of Object.values(machine.camSets)) {
      const u = set.parts[k].edge.material.uniforms;
      u.uLevel.value = level;
      u.uHead.value = level > 0 && id !== "wheel" ? ((head % 1) + 1) % 1 : -1;
      set.parts[k].edge.visible = level > 0.01;
    }
  }

  // light running from the cam through its parts to the hand
  const chains = {
    side: [vec(l.roller.side), vec([l.roller.side[0] + 0.05, l.roller.side[1] + 0.006, PLANE.side]), vec([l.E[0], l.E[1], PLANE.side]), vec(l.E), vec(l.W)],
    page: [...machine.leverLine("page", l), vec(l.rodPage), vec(l.inA), vec(l.A), vec(l.horn), vec(l.E), vec(l.W)],
    lift: [...machine.leverLine("lift", l), vec(l.rodLift), vec(l.inB), vec(l.B), vec(l.outB), vec(l.wristHorn)],
  };
  for (const k of KEYS) {
    const on = id === "lift" ? 0 : focus === k ? 1 : id === "all" ? ease(ramp(t, EV.every)) : 0;
    if (on > 0) {
      fx.pulse(chains[k], C[k], t, { speed: 0.3, gap: 0.16, size: 0.009, level: 1.1 * on });
      fx.dots.push(v.set(...l.roller[k]).add({ x: 0, y: 0, z: 0.006 }), C[k], 0.022, 0.8 * on);
    }
  }
  if (id === "wheel") {
    const c = l.roller.page;
    // the wheel's touch on the edge glows, brighter as a bump comes under it
    const push = Math.abs(machineAt("hello", deg + 1).gPage - l.gPage) * 400;
    fx.dots.push(v.set(c[0], c[1] + 0.0045, c[2] + 0.009), C.page, 0.007 + 0.004 * push, 0.5 + 0.7 * push);
    const on = ease(ramp(t, EV.bump));
    if (on > 0) fx.pulse([...machine.leverLine("page", l), vec(l.rodPage), vec(l.inA)], C.page, t, { speed: 0.12, gap: 0.045, size: 0.005, level: on });
  }

  // motion arrows by the paper
  for (const k of KEYS) {
    const o = fx.arrows[k];
    const start = { side: EV.first, page: EV.second, lift: EV.off }[k][0];
    const a = focus === k && id !== "third" ? ease(ramp(t, [start + 0.25, start + 0.6])) : 0;
    o.visible = a > 0.01;
    o.material.opacity = 0.95 * a;
    if (k === "side") o.position.set(TEXT.x + 0.006 * Math.sin(t * 5), 0.003, 0.064);
    if (k === "page") o.position.set(0.0155, 0.003, TEXT.z + 0.004 * Math.sin(t * 5));
    if (k === "lift") o.position.set(pen.x - 0.018, 0.018 + 0.0015 * Math.sin(t * 6), pen.z + 0.004), o.quaternion.copy(camera.quaternion).multiply(TURNED);
  }

  // the fan: air swirling off its vanes
  if (id === "fan" || id === "gears") {
    const on = (id === "fan" ? 0.35 + 0.65 * ease(ramp(t, EV.fan)) : 0.25) * wind.run;
    const { fly } = TRAIN;
    for (let i = 0; i < 70; i++) {
      const life = (hash(i * 2.7) + d * (0.5 + 0.4 * hash(i))) % 1;
      const a = hash(i * 1.3) * TURN + d * 6 + life * 2.4;
      const r = fly.r * (0.8 + 1.15 * life);
      v.set(fly.x + r * Math.cos(a), fly.y + r * Math.sin(a), 0.045 + 0.034 * hash(i * 5.9));
      fx.dots.push(v, C.warm, 0.0016 + 0.002 * hash(i * 3.1), on * 0.75 * Math.sin(Math.PI * life));
    }
  }
  // the key: a glint at each click of the ratchet
  if (id === "key") {
    const turned = (wind.key - FULL) / TURN;
    const click = (((turned * 12) % 1) + 1) % 1;
    const moving = ramp(t, EV.wind) > 0 && ramp(t, EV.wind) < 1;
    if (moving) fx.dots.push(v.set(BARREL.x + 0.012, BARREL.y + 0.006, 0.066), C.warm, 0.008, 0.9 * click ** 3);
    // tension: the coils brighten as they tighten
    const tight = 1 - turned / 2.4;
    m.spring.emissive.set("#4a78c8");
    m.spring.emissiveIntensity = 0.12 * tight;
  } else m.spring.emissiveIntensity = id === "gears" ? 0.1 : 0.03;

  // pen: wet ink shines at the nib, a spark when the word is finished
  if (id === "lift" || id === "turn" || id === "hook" || id === "ship" || id === "all") {
    if (pen.y < PAPER.y + 0.0006) fx.dots.push(v.set(pen.x, PAPER.y + 0.0006, pen.z), C.warm, 0.0035, 0.35);
  }
  if (t >= EV.off[0] && id === "lift") fx.spark(v.set(pen.x, PAPER.y + 0.002, pen.z).clone(), t - EV.off[0], 0.35, 10, 0.01, C.lift);
  if (id === "turn" && t >= EV.done[0]) for (let i = 0; i < 9; i++) fx.spark(new THREE.Vector3(TEXT.x - 0.045 + 0.011 * i, PAPER.y + 0.003, TEXT.z + 0.008 * Math.sin(i * 2)), t - EV.done[0] - i * 0.025, 0.6, 6, 0.012);
  if (id === "ship" && t >= EV.drawn[0]) for (let i = 0; i < 9; i++) fx.spark(new THREE.Vector3(TEXT.x - 0.045 + 0.011 * i, PAPER.y + 0.003, TEXT.z + 0.014 * Math.sin(i * 2)), t - EV.drawn[0] - i * 0.025, 0.6, 6, 0.012);
  if (id === "swap" && t >= EV.into[1]) for (const k of KEYS) fx.spark(new THREE.Vector3(SHAFT.x, SHAFT.y + 0.03, PLANE[k]), t - EV.into[1], 0.9, 16, 0.05);

  // dust in the window light
  const wide = id === "open";
  const c = v.set(...shot.target).clone();
  c.z += wide ? 0.25 : 0.06;
  fx.motes(camera, c, wide ? 1.1 : 0.32, t, wide ? 130 : 80, wide ? 0.5 : 0.34, wide ? 2.4 : 1);
  fx.dots.end();
}
const TURNED = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2);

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
  if (world.blockout || !now) return null;
  const { l } = now;
  switch (name) {
    case "key": return A.set(KEY.x - 0.012, KEY.y + 0.008, KEY.z + 0.018);
    case "spring": return A.set(BARREL.x + 0.026, BARREL.y + 0.026, BARREL.z1 - 0.003);
    case "gear": return A.set(SHAFT.x - 0.06, SHAFT.y + 0.036, GEAR.z + 0.004);
    case "fan": return A.set(TRAIN.fly.x + 0.006, TRAIN.fly.y + 0.012, TRAIN.fly.z1);
    case "discs": return A.set(SHAFT.x + 0.03, SHAFT.y + 0.036, PLANE.page + CAM_T / 2);
    case "roller": return A.set(l.roller.page[0], l.roller.page[1] - 0.001, l.roller.page[2] + 0.004);
    case "lever": {
      const line = world.machine.leverLine("page", l);
      return A.copy(line[1]).lerp(line[2], 0.3);
    }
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

// a smaller, averaged copy of the panorama: the background out of focus
function soften(hdr, w) {
  const { data, width: W, height: H } = hdr.image;
  const n = W / w;
  const h = H / n;
  const from = THREE.DataUtils.fromHalfFloat;
  const to = THREE.DataUtils.toHalfFloat;
  const half = data instanceof Uint16Array;
  const out = new Uint16Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const sum = [0, 0, 0];
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) {
        const q = data[((y * n + j) * W + x * n + i) * 4 + c];
        sum[c] += Math.min(40, half ? from(q) : q);
      }
      for (let c = 0; c < 3; c++) out[(y * w + x) * 4 + c] = to(sum[c] / (n * n));
      out[(y * w + x) * 4 + 3] = to(1);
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
// sampled with a smooth (cubic) filter, so it falls softly out of focus
// instead of showing its pixels; `soft` mixes sharp and out of focus
function softSky(material, hdr, small) {
  const soft = { value: 1 };
  material.userData.soft = soft;
  const size = (t) => `vec2(${t.image.width.toFixed(1)}, ${t.image.height.toFixed(1)})`;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSmall = { value: small };
    shader.uniforms.uSoft = soft;
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", /* glsl */ `
        uniform sampler2D uSmall;
        uniform float uSoft;
        vec4 cubicTap(sampler2D tex, vec2 uv, vec2 size) {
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
      .replace("#include <map_fragment>", `diffuseColor *= mix(cubicTap(map, vMapUv, ${size(hdr)}), cubicTap(uSmall, vMapUv, ${size(small)}), uSoft);\n// the windows keep their shape instead of glaring over the machine\ndiffuseColor.rgb = 1.35 * (1.0 - exp(-diffuseColor.rgb / 1.35));`);
  };
  material.customProgramCacheKey = () => "soft-sky";
}

let shownTime = null;
async function setup() {
  const lib = await createLibrary(pass, renderer);
  if (pass === "blockout") {
    world = { lib, blockout: buildBlockout(scene) };
  } else {
    const m = materials(lib, planes);
    const machine = buildMachine(lib, m);
    const arm = buildArm(lib, m);
    const box = buildCase(lib, m, planes);
    scene.add(machine.group, arm.group, box.group);
    const set = await buildSet(scene, lib);
    world = { lib, m, machine, arm, box, set };
    if (final) {
      world.fx = buildFx(scene);
      // the lines a single cam draws, one point a degree
      world.solo = Object.fromEntries(["side", "page"].map((k) => [k, Array.from({ length: 361 }, (_, g) => { const p = penOf(machineAt("hello", g % 360, k)); return [p.x, p.z]; })]));
    }
    if (params.has("debug")) window.__world = { world, scene, camera, renderer, THREE, planes };
  }

  await document.fonts.ready;
  // backdrop: the HDRI is both the visible room (its floor projected under the
  // table) and the light on every surface
  const pmrem = new THREE.PMREMGenerator(renderer);
  const hdr = await new HDRLoader().loadAsync("assets/hdri/old_hall_2k.hdr");
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  hdr.colorSpace = THREE.LinearSRGBColorSpace;
  // the windows are hundreds of times brighter than the room: capped for the
  // light and reflections, or every flat metal face turns white
  const capped = hdr.clone();
  const cap = THREE.DataUtils.toHalfFloat(Number(params.get("cap") ?? 7)); // (positive half floats sort like whole numbers)
  capped.image = { ...hdr.image, data: hdr.image.data.map((h, i) => (i % 4 === 3 ? h : Math.min(h, cap))) };
  capped.needsUpdate = true;
  const env = pmrem.fromEquirectangular(capped).texture;
  capped.dispose();
  pmrem.dispose();
  const H = 1.6;
  sky = new GroundedSkybox(hdr, H, 14, 96);
  softSky(sky.material, hdr, soften(hdr, 512));
  sky.position.y = H + TABLE_Y - 1.004 - 0.002;
  sky.rotation.y = Number(params.get("sky") ?? SKY_TURN);
  sky.receiveShadow = false;
  scene.add(sky);

  for (const mat of Object.values(lib.m)) {
    if (!mat.isMeshStandardMaterial) continue;
    mat.envMap = env;
    mat.envMapRotation.set(0, sky.rotation.y, 0);
    mat.userData.env = (mat.userData.env ?? 0.7) * ENV;
    mat.envMapIntensity = final ? mat.userData.env : 0.5;
    mat.needsUpdate = true;
  }

  world.metals = Object.values(lib.m).filter((mat) => mat.metalness > 0.5);

  const target = new THREE.WebGLRenderTarget(Math.round(width * SCALE), Math.round(height * SCALE), { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, target);
  composer.setPixelRatio(1);
  composer.setSize(Math.round(width * SCALE), Math.round(height * SCALE));
  composer.addPass(new RenderPass(scene, camera));
  if (final) composer.addPass(new UnrealBloomPass(new THREE.Vector2(width * SCALE, height * SCALE), 0.22, 0.4, 1.8));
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
const SKY_TURN = 0;
const ENV = Number(params.get("env") ?? 1.2);

function draw(time) {
  if (time === shownTime) return;
  applyState(time);
  if (world.fx) world.fx.dots.material.uniforms.uScale.value = Math.round(height * SCALE) / 2 / Math.tan((camera.fov * Math.PI) / 360);
  placeTags();
  if (params.has("debug") && window.__view) window.__view(camera);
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
void LEVER;
void penAt;
