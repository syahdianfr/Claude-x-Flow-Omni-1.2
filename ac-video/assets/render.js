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
import { buildRoom } from "./scene/room.js";
import { buildPipes } from "./scene/pipes.js";
import { buildIndoor } from "./scene/indoor.js";
import { buildOutdoor } from "./scene/outdoor.js";
import { buildFlows, COLORS, hash } from "./scene/flows.js";
import { buildBlockout } from "./scene/blockout.js";
import { lensPass, wobble, kick } from "./scene/lens.js";
import { BASE, ZC, ZF, PUMP, COMP, EEV, COND, SLABS, iduP } from "./scene/layout.js";
import { EV, DESIGN, SHOTS, DURATION, ramp, ease, shotAt, turns, hzAt, unwarp } from "./scene/timeline.js";

const READY_KEY = "ac-3d";
const root = document.querySelector("[data-composition-id]");
const canvas = document.getElementById("ac-canvas");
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
const camera = new THREE.PerspectiveCamera(34, width / height, 0.004, 60);

// light: the sun (it casts the shadows) and a sky fill; the backdrop's own
// image lights every surface as well (environment map)
const sun = new THREE.DirectionalLight("#fff1dc", 2.4);
sun.position.set(2.6, 4.2, 2.2);
sun.target.position.set(0.1, 0.9, 0);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 1.9, bottom: -1.6, near: 1, far: 9 });
sun.shadow.bias = -0.0003;
sun.shadow.normalBias = 0.004;
scene.add(sun, sun.target);
const fill = new THREE.HemisphereLight("#cfe0ff", "#7a6a58", 0.5);
scene.add(fill);
const key = new THREE.DirectionalLight("#ffffff", 0.6); // a soft lamp from the camera side for close-ups
scene.add(key, key.target);

// clipping planes (world): the house, the indoor unit, the outdoor unit, the
// compressor, the expansion valve and the pipe insulation each have one
const plane = () => new THREE.Plane(new THREE.Vector3(0, 0, 1), 10);
const planes = { wall: plane(), idu: plane(), odu: plane(), comp: plane(), eev: plane(), ins: plane() };
const set = (p, nx, ny, nz, c) => {
  p.normal.set(nx, ny, nz);
  p.constant = c;
};
const keepAll = (p) => set(p, 0, 0, 1, 10);
const keepZBelow = (p, z) => set(p, 0, 0, -1, z);
const keepZAbove = (p, z) => set(p, 0, 0, 1, -z);
const keepYBelow = (p, y) => set(p, 0, -1, 0, y);
const INS_CUT = 0.236; // behind both insulated pipes: the foam comes off, the copper shows
const OPEN_Z = 1.45; // in front of everything

let world = null;
let composer = null;
let lens = null;
const backdrops = {};
const envMats = [];
const tagEls = [...document.querySelectorAll(".tag[data-anchor]")];
const hzEl = document.querySelector("#hz b");

function applyCuts(shot, t) {
  const P = (k) => ramp(t, EV[k]);
  for (const p of Object.values(planes)) keepAll(p);
  const z = (zs) => {
    for (const k of ["wall", "idu", "odu", "comp"]) keepZBelow(planes[k], zs);
    keepZBelow(planes.ins, Math.min(zs - 0.064, 10));
  };
  switch (shot.mode) {
    case "slice":
      z(OPEN_Z - (OPEN_Z - ZC) * ease(P("slice")));
      break;
    case "unslice":
      z(ZC + (OPEN_Z - ZC) * ease(P("unslice")));
      break;
    case "xray":
      z(ZC);
      keepZBelow(planes.ins, INS_CUT);
      break;
    case "plan":
      keepYBelow(planes.odu, 0.4);
      keepYBelow(planes.comp, PUMP.mid);
      keepYBelow(planes.eev, 0.4);
      keepZBelow(planes.ins, INS_CUT);
      break;
    case "cond":
      keepZAbove(planes.odu, ZF);
      break;
    case "eev":
      keepZBelow(planes.odu, EEV.z);
      keepZBelow(planes.eev, EEV.z);
      keepZBelow(planes.ins, INS_CUT);
      break;
    default:
      break;
  }
}

function setBackdrop(shot) {
  for (const [name, b] of Object.entries(backdrops)) {
    b.sky.visible = name === shot.bg;
    b.sky.rotation.y = shot.bgTurn;
  }
  const b = backdrops[shot.bg];
  if (!b) return;
  for (const mat of envMats) {
    if (mat.envMap !== b.env) mat.envMap = b.env;
    mat.envMapRotation.y = shot.bgTurn;
  }
  const yard = shot.bg === "yard";
  sun.intensity = yard ? 2.0 : 1.3;
  renderer.toneMappingExposure = shot.id === "hotair" ? 0.85 : 1.0;
  sun.color.set(yard ? "#fff0d8" : "#ffe7c6");
  fill.intensity = yard ? 0.45 : 0.6;
}

function applyState(t) {
  const shot = shotAt(t);
  const d = unwarp(t);
  applyCuts(shot, t);
  setBackdrop(shot);

  if (!world.blockout) {
    const { indoor, outdoor } = world;
    indoor.update({ fanAngle: -2 * Math.PI * turns("iduFan", d), louverAngle: 0.35 });
    const lift = shot.id === "valve" ? 0.0012 * ease(ramp(t, EV.valve)) : 0.0008;
    outdoor.update({ fanAngle: 2 * Math.PI * turns("oduFan", d), phi: 2 * Math.PI * turns("pump", d), needleLift: lift });
    if (final) applyEffects(shot, t, d);
  }

  camera.position.set(...shot.cam);
  camera.up.set(...shot.up).normalize();
  camera.fov = shot.fov;
  camera.updateProjectionMatrix();
  camera.lookAt(...shot.target);
  if (final && !world.blockout) {
    const a = shakeAt(shot, t);
    const w = wobble(t, 2.1);
    camera.rotateY(w[0] * a);
    camera.rotateX(w[1] * a);
    camera.rotateZ(w[2] * a * 0.6);
  }
  camera.updateMatrixWorld();
  if (!world.blockout) for (const f of [...world.indoor.finStacks, ...world.outdoor.finStacks]) f.update(camera.position);
  // the camera-side lamp sits up and to the left of the camera
  key.position.copy(camera.position).add(new THREE.Vector3(-0.4, 0.6, 0.3));
  key.target.position.set(...shot.target);
  key.target.updateMatrixWorld();
  if (final && !world.blockout) applyLens(shot, t);
}

// ---------- impacts: camera shake, lens punch, flash ----------
const CUTS = SHOTS.slice(1).map((s) => s.t);
function shakeAt(shot, t) {
  let a = 0;
  if (shot.id === "compressor") a += 0.0007 + 0.0006 * ease(ramp(t, EV.hotter));
  if (shot.id === "hotair") a += 0.0004;
  if (shot.id === "inverter") a += 0.0007 * (1 - 0.6 * ease(ramp(t, EV.inverter)));
  a += 0.0025 * kick(t, EV.slice[0], 0.12) * (t < EV.slice[0] + 0.8 ? 1 : 0);
  a += 0.003 * kick(t, EV.drop[0], 0.1) * (t < EV.drop[0] + 0.8 ? 1 : 0);
  a += 0.0018 * kick(t, EV.hotter[0], 0.12) * (t < EV.hotter[0] + 0.8 ? 1 : 0);
  return a;
}

const flashCol = new THREE.Color();
const WARM = new THREE.Color("#ffc58f");
const COOL = new THREE.Color("#9fd6ff");
const addLight = (c, amount) => flashCol.setRGB(flashCol.r + c.r * amount, flashCol.g + c.g * amount, flashCol.b + c.b * amount);
function applyLens(shot, t) {
  const u = lens.uniforms;
  const near = (at, span = 0.6) => t >= at && t < at + span;
  let punch = 0;
  for (const c of CUTS) if (near(c)) punch = Math.max(punch, 0.7 * kick(t, c, 0.085));
  for (const k of ["slice", "drop", "hotter"]) if (near(EV[k][0])) punch = Math.max(punch, 0.9 * kick(t, EV[k][0], 0.1));
  u.uPunch.value = punch;
  u.uBlur.value = 0;
  u.uCenter.value.set(0.5, 0.5);
  flashCol.setRGB(0, 0, 0);
  if (near(EV.slice[0], 0.8)) addLight(COOL, 0.08 * kick(t, EV.slice[0], 0.18));
  if (near(EV.drop[0], 0.8)) addLight(COOL, 0.1 * kick(t, EV.drop[0], 0.14));
  if (near(EV.hotter[0], 0.8)) addLight(WARM, 0.08 * kick(t, EV.hotter[0], 0.14));
  u.uFlashColor.value.copy(flashCol);
  u.uFlash.value = 1;
}

// ---------- effects: air, refrigerant, heat, water ----------
const col = {};
for (const [k, v] of Object.entries(COLORS)) col[k] = new THREE.Color(v);
const tmpV = new THREE.Vector3();
const tmpW = new THREE.Vector3();
const BLUE = new THREE.Color(COLORS.cold);
const CYAN = new THREE.Color(COLORS.gas);
const RED = new THREE.Color(COLORS.hot);
const AMBER = new THREE.Color(COLORS.warmLiquid);
const LOOP = ["liquidOut", "suctionOut", "suctionIn", "accOut", "discharge", "condOut", "liquidIn"];

function applyEffects(shot, t, d) {
  const { indoor, outdoor, flows } = world;
  const P = (k) => ramp(t, EV[k]);
  const id = shot.id;
  const ft = turns("flow", d); // refrigerant and air dash time: slows with the inverter
  const off = (l) => l.set(0, 0, ft);
  for (const l of flows.all) off(l);
  for (const dots of flows.dots) dots.begin();
  outdoor.pocket.visible = shot.mode === "plan";
  indoor.setDisplay(24);

  // refrigerant cores in the coils: indoor boiling blue, outdoor red -> amber
  const em = indoor.coreMat.uniforms;
  em.uColor.value.copy(BLUE);
  em.uColor2.value.copy(BLUE);
  em.uLevel.value = 0.2;
  const cm = outdoor.condCoreMat.uniforms;
  cm.uColor.value.copy(RED);
  cm.uColor2.value.copy(AMBER);
  cm.uSplit.value = 0.62;
  cm.uLevel.value = 0.25;
  const pm = outdoor.pocketMat.uniforms;
  pm.uLevel.value = 1;
  world.lib.m.compShell.emissiveIntensity = 0;

  const room = (out, inn) => {
    for (const l of flows.roomOut) l.set(1, out, ft);
    for (const l of flows.roomIn) l.set(1, inn, ft);
  };
  const hot = (level) => {
    for (const l of flows.hotOut) l.set(1, level, ft);
  };
  const loop = (level, front = 1) => {
    for (const name of LOOP) flows.pipeFlow[name].set(front, level, ft);
  };

  switch (id) {
    case "hook":
      room(1, 0.55);
      break;
    case "outside": {
      room(0.9, 0.45);
      hot(ease(P("hotOut")));
      // heat carried out along the pipe, seen through the wall
      const trip = P("heatTrip");
      const curve = world.pipes.curves.suctionOut;
      for (let i = 0; i < 26; i++) {
        const s = (i / 26 + ft * 0.22) % 1;
        if (s > trip * 1.15) continue;
        curve.getPointAt(s, tmpV);
        flows.heatOver.push(tmpV, col.heat, 0.03, 0.9 * Math.min(1, (trip * 1.15 - s) * 8));
      }
      break;
    }
    case "xray": {
      const k = P("loopOn");
      room(0.75, 0.35);
      hot(0.75);
      LOOP.forEach((name, i) => {
        const f = ramp(k, [i / LOOP.length, (i + 1) / LOOP.length]);
        flows.pipeFlow[name].set(f, 1, ft);
      });
      em.uLevel.value = 0.2 + 0.8 * k;
      cm.uLevel.value = 0.25 + 0.75 * k;
      break;
    }
    case "intake":
    case "boil":
    case "cool": {
      const a = id === "intake" ? ease(P("airIn")) : 1;
      flows.airIn.forEach((l) => l.set(id === "intake" ? 0.05 + 0.95 * a : 1, id === "boil" ? 0.55 : 0.95, ft));
      em.uLevel.value = id === "intake" ? 0.3 + 0.7 * ease(P("coilCold")) : 1;
      flows.pipeFlow.liquidOut.set(1, 0.8, ft);
      flows.pipeFlow.suctionOut.set(1, 0.8, ft);
      if (id === "boil") boilDots(ease(P("bubbles")), ease(P("heatIn")), ft);
      if (id === "cool") {
        dripDots(ease(P("drips")), ft);
        flows.drainFlow.set(1, 0.9 * ease(P("drips")), ft);
      }
      break;
    }
    case "suction": {
      loop(0.45);
      flows.pipeFlow.suctionOut.set(1, 1.2 * (0.4 + 0.6 * ease(P("suction"))), ft);
      riders(world.pipes.curves.suctionOut, 34, ft, 0.2, col.heat, 0.014, ease(P("suction")));
      em.uLevel.value = 1;
      break;
    }
    case "compressor": {
      const h = ease(P("hotter"));
      flows.pipeFlow.suctionIn.set(1, 1, ft);
      flows.pipeFlow.accOut.set(1, 1.2, ft);
      riders(world.pipes.curves.accOut, 6, ft, 0.12, col.heat, 0.008, 1);
      pm.uHot.value.copy(RED).multiplyScalar(1 + 0.6 * h);
      world.lib.m.compShell.emissiveIntensity = 0.5 * h;
      pumpDots(d, h);
      break;
    }
    case "condenser": {
      flows.condAir.forEach((l) => l.set(1, 0.9, ft));
      cm.uLevel.value = 1;
      cm.uSplit.value = 1.25 - 0.75 * ease(P("liquid"));
      condDots(ease(P("condHeat")), ft);
      flows.pipeFlow.condOut.set(1, 0.8, ft);
      break;
    }
    case "valve": {
      flows.eevFlow.set(0.05 + 0.95 * ease(P("valve")), 1.2, ft);
      flows.pipeFlow.condOut.set(1, 1, ft);
      flows.pipeFlow.liquidIn.set(1, 0.4 + 0.8 * ease(P("drop")), ft);
      sprayDots(ease(P("drop")), ft);
      break;
    }
    case "back": {
      loop(0.7);
      flows.pipeFlow.liquidOut.set(0.03 + 0.97 * ease(P("backUp")), 1.3, ft);
      em.uLevel.value = 1;
      cm.uLevel.value = 1;
      break;
    }
    case "hotair": {
      hot(0.25 + 0.75 * ease(P("hotAir")));
      airDots(ease(P("hotAir")), ft);
      break;
    }
    case "inverter": {
      loop(1);
      em.uLevel.value = 1;
      cm.uLevel.value = 1;
      const k = ease(P("inverter"));
      world.lib.m.compShell.emissiveIntensity = 0.25 * (1 - k);
      // the power module on the board flickers with the switching
      outdoor.points.pcb && flows.water.push(outdoor.points.pcb, col.coolAir, 0.03, 0.5 + 0.3 * Math.sin(t * 40) * (1 - 0.5 * k));
      if (hzEl) hzEl.textContent = String(hzAt(d));
      break;
    }
    case "end": {
      const k = ease(P("unslice"));
      room(1, 0.5);
      hot(1);
      loop(1 - k);
      em.uLevel.value = 1 - 0.8 * k;
      cm.uLevel.value = 1 - 0.75 * k;
      break;
    }
    default:
      break;
  }
  for (const dots of flows.dots) dots.end();
}

// dots riding a curve, evenly spaced, drifting at `speed` (fraction per unit of flow time)
function riders(curve, n, ft, speed, color, size, level) {
  for (let i = 0; i < n; i++) {
    const s = (i / n + ft * speed) % 1;
    curve.getPointAt(s, tmpV);
    const fade = Math.min(1, s * 12, (1 - s) * 12);
    world.flows.heat.push(tmpV, color, size, level * fade);
  }
}

function boilDots(bubbleLevel, heatLevel, ft) {
  const { indoor, flows } = world;
  indoor.tubes.forEach((tube, i) => {
    // bubbles forming and bursting in the boiling refrigerant
    for (let j = 0; j < 3; j++) {
      const ph = (ft * 0.9 + hash(i * 7 + j)) % 1;
      const a = hash(i * 13 + j * 5 + Math.floor(ft * 0.9 + hash(i * 7 + j))) * Math.PI * 2;
      const r = 0.0013 * hash(i * 3 + j * 11);
      tmpV.set(...iduP(tube.u + r * Math.cos(a), tube.v + r * Math.sin(a) + 0.0008 * ph, ZC + 0.0015));
      flows.bubbles.push(tmpV, col.water, 0.0024 * Math.sin(Math.PI * ph), bubbleLevel * 0.9);
    }
    // heat from the passing air, drawn into the tube
    const n = flows.slabNormal[tube.slab];
    for (let j = 0; j < 2; j++) {
      const ph = (ft * 0.7 + hash(i * 17 + j * 3)) % 1;
      const side = (hash(i * 5 + j) - 0.5) * 0.012;
      const dist = 0.02 * (1 - ph);
      tmpV.set(...iduP(tube.u + n[0] * dist - n[1] * side * (1 - ph), tube.v + n[1] * dist + n[0] * side * (1 - ph), ZC + 0.003));
      flows.heat.push(tmpV, col.heat, 0.0055 * (1 - 0.55 * ph), heatLevel * Math.min(1, (1 - ph) * 6));
    }
  });
}

function dripDots(level, ft) {
  const { flows } = world;
  // beads run down the front slab's face and drop into the pan
  const A = SLABS[0];
  for (let i = 0; i < 7; i++) {
    const ph = (ft * 0.32 + i / 7) % 1;
    let u;
    let v;
    if (ph < 0.8) {
      const s = 1 - (ph / 0.8) ** 1.6;
      u = A.p0[0] + (A.p1[0] - A.p0[0]) * s + 0.004;
      v = A.p0[1] + (A.p1[1] - A.p0[1]) * s;
    } else {
      const f = (ph - 0.8) / 0.2;
      u = A.p0[0] + 0.004;
      v = A.p0[1] - 0.007 * f * f;
    }
    tmpV.set(...iduP(u, v, ZC + 0.003 + 0.002 * hash(i)));
    flows.water.push(tmpV, col.water, 0.0042, level * (ph > 0.97 ? 0 : 1));
  }
  // water lying in the pan
  for (let i = 0; i < 6; i++) {
    tmpV.set(...iduP(0.18 + i * 0.008, 0.0835 + 0.0006 * Math.sin(ft * 3 + i), ZC + 0.003));
    flows.water.push(tmpV, col.water, 0.006, 0.45 * level);
  }
}

function pumpDots(d, h) {
  const { flows } = world;
  // the compressed gas leaves through the discharge port, just before the vane
  const phi = (2 * Math.PI * turns("pump", d)) % (2 * Math.PI);
  const open = phi > 4.4 ? Math.sin(((phi - 4.4) / (2 * Math.PI - 4.4)) * Math.PI) : 0;
  const a = PUMP.vane - 0.3;
  tmpV.set(COMP.x + 0.026 * Math.cos(a), PUMP.mid + 0.002, COMP.z - 0.026 * Math.sin(a));
  flows.heat.push(tmpV, col.hot, 0.012 + 0.01 * h, 0.4 + 1.2 * open);
}

function condDots(level, ft) {
  const { outdoor, flows } = world;
  // heat leaves each tube on the cut and is carried off toward the fan
  for (let c = 0; c < 2; c++) {
    for (let k = 0; k < COND.rows; k++) {
      for (let j = 0; j < 2; j++) {
        const ph = (ft * 0.8 + hash(c * 31 + k * 7 + j * 3)) % 1;
        const y = outdoor.rowY(k) + (hash(k * 3 + j) - 0.5) * 0.012 * ph;
        tmpV.set(COND.backX[c] + 0.004 + 0.045 * ph, y, ZF - 0.003);
        flows.heat.push(tmpV, col.heat, 0.0065 * (1 - 0.4 * ph), level * Math.min(1, (1 - ph) * 4, ph * 10));
      }
    }
  }
}

function sprayDots(level, ft) {
  const { flows } = world;
  // the liquid flashes into a cold spray below the orifice
  for (let i = 0; i < 70; i++) {
    const ph = (ft * 1.1 + hash(i * 1.3)) % 1;
    const a = hash(i * 7.1) * Math.PI * 2;
    const r = 0.0046 * ph * (0.3 + 0.7 * hash(i * 2.7));
    tmpV.set(EEV.x + r * Math.cos(a), EEV.orifice - 0.0015 - 0.012 * ph, EEV.z + 0.0012 + 0.0005 * Math.sin(a));
    flows.spray.push(tmpV, ph < 0.3 ? col.water : BLUE, 0.0011 + 0.0012 * ph, level * Math.min(1, (1 - ph) * 3));
  }
}

function airDots(level, ft) {
  const { flows } = world;
  // a few warm glows carried off in the hot stream
  flows.hotOut.forEach((l, i) => {
    const s = (ft * 0.12 + hash(i * 3.3)) % 1;
    l.curve.getPointAt(s, tmpW);
    flows.heat.push(tmpW, col.hotAir, 0.03, level * 0.5 * Math.min(1, s * 8, (1 - s) * 3));
  });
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
const EXTRA = { pipeSuction: new THREE.Vector3(0.11, 0.64, 0.3), pipeLiquid: new THREE.Vector3(0.109, 1.05, 0.25) };
function anchorPoint(a) {
  if (world.blockout) return null;
  return EXTRA[a] ?? world.indoor.points[a] ?? world.outdoor.points[a] ?? null;
}
function placeTags() {
  for (const el of tagEls) {
    const a = el.dataset.anchor;
    const p = anchorPoint(a);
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

let shownTime = null;
async function setup() {
  const lib = await createLibrary(pass, renderer);
  if (pass === "blockout") {
    world = { lib, blockout: buildBlockout(scene, planes) };
  } else {
    const room = buildRoom(scene, lib, { wallPlane: planes.wall });
    const pipes = buildPipes(scene, lib, planes);
    const indoor = buildIndoor(scene, lib, { plane: planes.idu });
    const outdoor = buildOutdoor(scene, lib, { plane: planes.odu, compPlane: planes.comp, eevPlane: planes.eev });
    world = { lib, room, pipes, indoor, outdoor };
    if (final) {
      world.flows = buildFlows(scene, { indoor, outdoor, pipes, planes });
      const shell = lib.m.compShell;
      shell.emissive = new THREE.Color("#ff3a10");
      shell.emissiveIntensity = 0;
    } else {
      indoor.cores.visible = false;
      outdoor.condCores.visible = false;
    }
    if (new URLSearchParams(location.search).has("debug")) window.__world = { world, scene, camera, renderer, THREE, planes };
  }

  await document.fonts.ready;
  // backdrops: each HDRI is both the visible surroundings (projected onto a
  // ground plane at the base's underside) and the light on every surface
  const pmrem = new THREE.PMREMGenerator(renderer);
  const loader = new HDRLoader();
  const SKY = {
    room: { file: "assets/hdri/lebombo_2k.hdr", height: 1.3, radius: 7, tint: 0.85 },
    yard: { file: "assets/hdri/courtyard_2k.hdr", height: 1.6, radius: 14, tint: 0.9 },
  };
  for (const [name, s] of Object.entries(SKY)) {
    const hdr = await loader.loadAsync(s.file);
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    hdr.colorSpace = THREE.LinearSRGBColorSpace;
    const env = pmrem.fromEquirectangular(hdr).texture;
    const sky = new GroundedSkybox(hdr, s.height, s.radius, 96);
    sky.position.y = s.height + BASE.bottom - 0.002;
    sky.material.color.setScalar(s.tint);
    sky.receiveShadow = false;
    sky.visible = false;
    scene.add(sky);
    backdrops[name] = { sky, env };
  }
  pmrem.dispose();
  // a shadow catcher on the projected ground, so the house sits in the scene
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: 0.28 }));
  catcher.rotation.x = -Math.PI / 2;
  catcher.position.y = BASE.bottom + 0.001;
  catcher.receiveShadow = true;
  scene.add(catcher);

  for (const mat of Object.values(lib.m)) {
    if (!mat.isMeshStandardMaterial) continue;
    mat.envMap = backdrops.yard.env;
    mat.envMapIntensity = final ? mat.userData.env ?? 0.7 : 0.6;
    mat.needsUpdate = true;
    envMats.push(mat);
  }

  const target = new THREE.WebGLRenderTarget(Math.round(width * SCALE), Math.round(height * SCALE), { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, target);
  composer.setPixelRatio(1);
  composer.setSize(Math.round(width * SCALE), Math.round(height * SCALE));
  composer.addPass(new RenderPass(scene, camera));
  if (final) composer.addPass(new UnrealBloomPass(new THREE.Vector2(width * SCALE, height * SCALE), 0.35, 0.4, 1.4));
  composer.addPass(new OutputPass());
  if (final) {
    lens = lensPass(width / height);
    composer.addPass(lens);
  }

  // compile with every backdrop and every part in view once
  applyState(0);
  for (const b of Object.values(backdrops)) b.sky.visible = true;
  await renderer.compileAsync(scene, camera);
  applyState(0);
  composer.render();
  waitForGpu();
}

function draw(time) {
  if (time === shownTime) return;
  applyState(time);
  if (final && world.flows) {
    const s = (Math.round(height * SCALE) / 2) / Math.tan((camera.fov * Math.PI) / 360);
    for (const dots of world.flows.dots) dots.material.uniforms.uScale.value = s;
  }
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
void DESIGN;
void DURATION;
