// Draws the 3D scene for HyperFrames. Setup is one buildReady promise; every
// frame is drawn from the seek time alone (no render loop, no clock).
import * as THREE from "three";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { createLibrary, readPass } from "./scene/mats.js";
import { buildBody } from "./scene/body.js";
import { buildBay } from "./scene/bay.js";
import { buildCircuit } from "./scene/circuit.js";
import { PARTS } from "./scene/layout.js";
import { EV, ramp, ease, shotAt } from "./scene/timeline.js";

const READY_KEY = "car-3d";
const root = document.querySelector("[data-composition-id]");
const canvas = document.getElementById("car-canvas");
const width = Number(root.dataset.width);
const height = Number(root.dataset.height);
const pass = readPass();
root.dataset.pass = pass;
const final = pass === "materials";

const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(width, height, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.localClippingEnabled = true;

const scene = new THREE.Scene();
const BG = "#0c0e12";
scene.background = new THREE.Color(BG);
scene.fog = new THREE.Fog(BG, 9, 21);
const camera = new THREE.PerspectiveCamera(38, width / height, 0.003, 60);

// light: warm key from the front left, cool rim from behind, a low sky fill
const key = new THREE.SpotLight("#fff0dc", 95, 0, 0.5, 0.75, 2);
key.position.set(-5.2, 6.2, 0.9);
key.target.position.set(-0.1, 0.5, -0.3);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.near = 4;
key.shadow.camera.far = 16;
key.shadow.bias = -0.0002;
key.shadow.normalBias = 0.01;
scene.add(key, key.target);
const rim = new THREE.DirectionalLight("#a9c8ff", 0.8);
rim.position.set(-3, 4, -5);
const front = new THREE.DirectionalLight("#ffe6cc", 0.45);
front.position.set(-2.5, 1.6, 5);
scene.add(front);
scene.add(rim);
const fill = new THREE.HemisphereLight("#a8b8d8", "#191512", 0.35);
scene.add(fill);
// a small bay light so the close-ups read in the cut-open engine bay
const bayLight = new THREE.PointLight("#ffe9d2", 0.55, 2.2, 2);
bayLight.position.set(-0.9, 1.35, 0.7);
scene.add(bayLight);
const cabinLight = new THREE.PointLight("#e8eeff", 0.3, 1.2, 2);
cabinLight.position.set(0.62, 1.25, -1.02);
scene.add(cabinLight);

let world = null;
const envMats = [];
let composer = null;
const tagEls = [...document.querySelectorAll(".tag[data-anchor]")];

function applyState(t) {
  const { body, circuit, lib } = world;
  const P = (k) => ramp(t, EV[k]);
  const shot = shotAt(t);
  const m = lib.m;

  // cutaway
  const amount = ease(P("slice")) * (1 - ease(P("unslice")));
  const cut = -1.25 + 1.19 * amount;
  body.setCut(cut);
  circuit.lampClip.constant = -Math.min(cut, -PARTS.lamp.x);
  body.ghost.uniforms.uOpacity.value = 0.5 * amount;

  // battery x-ray
  const xr = Math.max(0, ease(P("batteryXray")) - ease(P("batteryClose")));
  m.batteryCase.opacity = 1 - 0.66 * xr;
  m.batteryLid.opacity = 1 - 0.66 * xr;
  m.batteryLabel.opacity = 1 - 0.95 * xr;
  m.batteryCase.depthWrite = m.batteryLid.depthWrite = xr < 0.01;
  circuit.cells.forEach((c) => (c.visible = xr > 0.01));

  // relay x-ray: in the relay shots only
  const rx = shot.id === "coil" || shot.id === "contact" ? ease(P("relayXray")) : shot.id === "relayOff" ? 1 : 0;
  m.relayCover.opacity = 1 - 0.9 * rx;
  m.relayCover.depthWrite = rx < 0.01;

  // switch, relay armature
  const on = ease(P("stalkOn")) - ease(P("stalkOff"));
  body.stalkCollar.rotation.x = -1.047 * on;
  const closed = ease(P("armature")) - ease(P("armatureOpen"));
  circuit.armature.rotation.z = -0.11 * (1 - closed);

  if (final) {
    for (let k = 0; k < 6; k++) {
      const a = EV.cells[0] + k * 0.24;
      m[`cell${k}`].emissiveIntensity = 1.1 * ease(ramp(t, [a, a + 0.45])) * (xr > 0.01 ? 1 : 0);
    }
    m.telltale.emissiveIntensity = 3.2 * on;
    const coilOn = ease(P("coil")) * (1 - ease(P("relayOff")));
    m.coilCopper.emissiveIntensity = 0.38 * coilOn;
    m.coilCopperDark.emissiveIntensity = 0.2 * coilOn;

    const amberOff = 1 - ease(P("powerOff"));
    const F = circuit.flows;
    const big = ease(P("bigCurrent"));
    F.battToFuse.set(ease(P("cable")), (0.55 + 0.6 * big) * amberOff, t);
    F.busIn.set(P("busIn"), 1.1 * amberOff, t);
    F.fuseStrip.set(P("fuseStrip"), 1.6 * amberOff, t);
    m.zinc.emissiveIntensity = 1.8 * P("fuseStrip") * amberOff;
    F.busOut.set(P("busOut"), 1.1 * amberOff, t);
    F.relayToLampL.set(ease(P("lampWires")), 1.0 * amberOff, t);
    F.relayToLampR.set(ease(P("lampWires")), 0.8 * amberOff, t);
    F.groundLamp.set(P("groundLamp"), 0.95 * amberOff, t);
    F.groundPath.set(P("groundPath"), 0.75 * amberOff, t);
    F.groundBatt.set(P("groundBatt"), 0.95 * amberOff, t);
    F.control.set(ease(P("control")), 0.95 * (1 - ease(P("controlOff"))), t);
    const field = ease(P("field"));
    circuit.fieldFlows.forEach((f) => f.set(field, 0.9 * (1 - ease(P("relayOff"))), t));
    const sparkAt = EV.armature[1];
    circuit.spark.set(shot.id === "contact" && t >= sparkAt ? 2.6 * Math.exp(-(t - sparkAt) / 0.1) : 0, 1);

    // filament heat, lamp light, beams
    const heat = ease(P("filament")) * (1 - ease(P("filamentOff")));
    const hot = new THREE.Color("#ff4a0c").lerp(new THREE.Color("#ffe8c6"), heat);
    m.tungsten.emissive.copy(hot);
    m.tungsten.emissiveIntensity = 5 * heat ** 1.3;
    const beam = heat * ease(P("beam"));
    for (const fx of circuit.lampFx) {
      fx.glow.set(0.55 * heat, 0.5 + 0.3 * heat);
      fx.lensGlow.set(0.5 * heat * heat);
      fx.spot.intensity = 140 * heat;
      fx.inner.intensity = 0.03 * heat;
      fx.beam.set(beam);
    }
  }

  // the small bay and cabin lights only serve the close-ups; in the wide
  // shots the studio HDRI is turned so its softboxes miss the hood and grille
  const wide = shot.id === "hook" || shot.id === "end";
  bayLight.intensity = wide ? 0 : 0.55;
  cabinLight.intensity = wide ? 0 : 0.3;
  const envRot = wide ? 3.0 : 2.2;
  for (const mat of envMats) mat.envMapRotation.y = envRot;

  // camera
  camera.position.set(...shot.cam);
  camera.fov = shot.fov;
  camera.updateProjectionMatrix();
  camera.lookAt(...shot.target);
  camera.updateMatrixWorld();
}

const projected = new THREE.Vector3();
// Safe area for 9:16 platforms at 1440x2560 (TikTok / Reels / Shorts UI):
// y 384-1664, x 160-1184, and the right edge comes in to 1040 below y 1120.
const SAFE = { top: 384, left: 160, right: 1184, rightLow: 1040, lowFrom: 1120 };
const PILL_H = 93; // matches .tag .pill height in index.html
const measure = document.createElement("canvas").getContext("2d");
const pillWidth = new Map();
function widthOf(pill) {
  if (!pillWidth.has(pill)) {
    measure.font = "700 48px Inter, sans-serif";
    pillWidth.set(pill, Math.ceil(measure.measureText(pill.textContent).width) + 2 * 26 + 2 * 3);
  }
  return pillWidth.get(pill);
}

function placeTags() {
  for (const el of tagEls) {
    const a = el.dataset.anchor;
    const p = world.circuit.points[a];
    if (p) projected.copy(p);
    else projected.set(...a.split(",").map(Number));
    projected.project(camera);
    const x = ((projected.x + 1) / 2) * width;
    const y = ((1 - projected.y) / 2) * height;
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;

    // keep the label inside the safe area: flip it under the dot when the
    // dot is near the top, and slide it sideways instead of letting it clip
    const pill = el.querySelector(".pill");
    const w = widthOf(pill);
    const STEM = Number(el.dataset.stem) || 120;
    const below = y - STEM - PILL_H < SAFE.top;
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
  const body = buildBody(scene, lib);
  buildBay(scene, lib);
  const circuit = buildCircuit(scene, lib);
  circuit.fxGroup.visible = final;
  world = { lib, body, circuit };
  if (!final) for (const fx of circuit.lampFx) scene.remove(fx.spot, fx.spot.target, fx.inner);

  await document.fonts.ready;
  const hdr = await new HDRLoader().loadAsync("assets/hdri/studio_small_08_1k.hdr");
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromEquirectangular(hdr).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.45;
  // per-material reflection strength (scene.environment ignores envMapIntensity)
  for (const mat of Object.values(lib.m)) {
    if (!mat.isMeshStandardMaterial) continue;
    mat.envMap = envTex;
    mat.envMapIntensity = final ? mat.userData.env ?? 0.7 : 0.45;
    mat.needsUpdate = true;
    envMats.push(mat);
  }
  hdr.dispose();
  pmrem.dispose();

  const target = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, target);
  composer.setPixelRatio(1);
  composer.setSize(width, height);
  composer.addPass(new RenderPass(scene, camera));
  if (final) composer.addPass(new UnrealBloomPass(new THREE.Vector2(width, height), 0.45, 0.4, 2.0));
  composer.addPass(new OutputPass());

  applyState(0);
  await renderer.compileAsync(scene, camera);
  composer.render();
  waitForGpu();
}

function draw(time) {
  if (time === shownTime) return;
  applyState(time);
  placeTags();
  composer.render();
  waitForGpu();
  shownTime = time;
}

const ready = setup();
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

