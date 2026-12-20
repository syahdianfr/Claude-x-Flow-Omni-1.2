// Draws the 3D scene for HyperFrames. Setup is one buildReady promise; every
// frame is drawn from the seek time alone (no render loop, no clock).
import * as THREE from "three";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { createLibrary, readPass } from "./scene/mats.js";
import { buildEngine } from "./scene/engine.js";
import { buildBike } from "./scene/bike.js";
import { buildGas } from "./scene/gas.js";
import { buildBlockout } from "./scene/blockout.js";
import { CYL_Z, CRANK, TILT, RIDGE, PIN_TO_CROWN, slider, PHASE } from "./scene/layout.js";
import { EV, DESIGN, ramp, ease, shotAt, crankAt, crankSpeed, unwarp } from "./scene/timeline.js";

const READY_KEY = "engine-3d";
const root = document.querySelector("[data-composition-id]");
const canvas = document.getElementById("engine-canvas");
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
const BG = "#0c0e12";
scene.background = new THREE.Color(BG);
scene.fog = new THREE.Fog(BG, 6, 15);
const camera = new THREE.PerspectiveCamera(30, width / height, 0.005, 40);

// light: warm key from the front left, cool rim from behind, a low sky fill
// (the cut faces are drawn unlit, so they need no lamp of their own)
const key = new THREE.SpotLight("#fff0dc", 120, 0, 0.42, 0.7, 2);
key.position.set(2.4, 4.6, -3.4);
key.target.position.set(0.0, 0.5, 0.0);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.near = 3;
key.shadow.camera.far = 10;
key.shadow.bias = -0.0002;
key.shadow.normalBias = 0.006;
scene.add(key, key.target);
const rim = new THREE.DirectionalLight("#a9c8ff", 1.1);
rim.position.set(-3, 3.2, 4);
scene.add(rim);
const front = new THREE.DirectionalLight("#ffe6cc", 0.35);
front.position.set(3, 1.4, -1.5);
scene.add(front);
const fill = new THREE.HemisphereLight("#a8b8d8", "#191512", 0.35);
scene.add(fill);

// clipping planes (world): the engine castings, the exhaust headers, the
// bike, and the drive line each have a plane and a ghost plane (its opposite)
const plane = () => new THREE.Plane(new THREE.Vector3(0, 0, 1), 10);
const planes = {
  cast: plane(), castGhost: plane(), pipe: plane(), pipeGhost: plane(),
  bike: plane(), bikeGhost: plane(), drive: plane(), driveGhost: plane(),
};
const Z = new THREE.Vector3(0, 0, 1);
const FRONT_N = new THREE.Vector3(Math.cos(TILT), Math.sin(TILT), 0); // engine-local +X
const FRONT_C = -(FRONT_N.x * CRANK[0] + FRONT_N.y * CRANK[1]);
const SIDE_Z = CYL_Z[0] - 0.0145; // through the near valves of cylinder 1
function setPair(name, normal, constant) {
  planes[name].normal.copy(normal);
  planes[name].constant = constant;
  planes[`${name}Ghost`].normal.copy(normal).negate();
  planes[`${name}Ghost`].constant = -constant;
}
const keepAll = (name) => setPair(name, Z, 10);
const keepNone = (name) => setPair(name, Z, -10);
const keepZAbove = (name, z) => setPair(name, Z, -z);
const keepFront = (name) => setPair(name, FRONT_N, FRONT_C);

let world = null;
const envMats = [];
let composer = null;
const tagEls = [...document.querySelectorAll(".tag[data-anchor]")];
const rpmEl = document.querySelector("#rpm b");
const hotTags = tagEls.filter((el) => /^[1-4]$/.test(el.querySelector(".pill").textContent.trim()));

const col = new THREE.Color();
const lerpColors = (stops, k) => {
  k = Math.min(1, Math.max(0, k));
  const n = stops.length - 1;
  const i = Math.min(n - 1, Math.floor(k * n));
  return col.set(stops[i]).lerp(new THREE.Color(stops[i + 1]), k * n - i);
};
const FLAME = ["#fff3cf", "#ffc04a", "#ff7a1e", "#e0400f"];

// crown heights visited since the start of the displacement turn
function sweptRange(i, d) {
  let lo = Infinity;
  let hi = -Infinity;
  const from = 5.6;
  if (d <= from) return null;
  const n = 48;
  for (let k = 0; k <= n; k++) {
    const dd = from + ((d - from) * k) / n;
    const y = slider(((crankAt(dd) - PHASE[i]) * Math.PI) / 180).pinY + PIN_TO_CROWN;
    lo = Math.min(lo, y);
    hi = Math.max(hi, y);
  }
  return [lo, hi];
}

function applyCuts(shot, t) {
  const P = (k) => ramp(t, EV[k]);
  const mode = shot.mode;
  let scanZ = null;
  let ghostBike = 0;
  let ghostCast = 0;
  if (mode === "none") {
    for (const n of ["cast", "pipe", "bike", "drive"]) keepAll(n);
  } else if (mode === "slice") {
    scanZ = -0.62 + 1.24 * ease(P("scan"));
    keepZAbove("bike", scanZ);
    keepZAbove("drive", scanZ);
    keepZAbove("cast", Math.min(scanZ, SIDE_Z));
    keepZAbove("pipe", Math.min(scanZ, CYL_Z[0]));
    ghostBike = 0.5 - 0.3 * ease(ramp(t, [EV.scan[1], EV.scan[1] + 0.4]));
    ghostCast = 0.3 * (1 - ease(ramp(t, [EV.scan[1] - 0.3, EV.scan[1] + 0.2])));
  } else if (mode === "side") {
    keepZAbove("cast", SIDE_Z);
    keepZAbove("pipe", CYL_Z[0]);
    keepNone("bike");
    keepNone("drive");
    ghostBike = 0.03;
  } else if (mode === "front") {
    keepFront("cast");
    keepFront("pipe");
    keepNone("bike");
    keepNone("drive");
    ghostBike = 0.045;
    ghostCast = 0.05;
  } else if (mode === "ghost") {
    keepNone("cast");
    keepNone("pipe");
    keepNone("bike");
    keepAll("drive");
    ghostBike = 0.3;
    ghostCast = 0.42;
  } else if (mode === "unslice") {
    scanZ = 0.62 - 1.24 * ease(P("unslice"));
    keepZAbove("bike", scanZ);
    keepZAbove("cast", scanZ);
    keepZAbove("pipe", scanZ);
    keepAll("drive");
    ghostBike = 0.35 * (1 - ease(P("unslice")));
    ghostCast = 0.35 * (1 - ease(P("unslice")));
  }
  return { scanZ, ghostBike, ghostCast };
}

function applyState(t) {
  const shot = shotAt(t);
  const d = unwarp(t);
  const theta = crankAt(d);

  if (world.blockout) {
    world.blockout.update(theta);
    applyCuts(shot, t);
  } else {
    const { engine, bike, gas } = world;
    engine.update(theta);
    bike.update(engine.state.output);
    const cut = applyCuts(shot, t);
    engine.ghostMat.uniforms.uOpacity.value = cut.ghostCast;
    bike.ghostMat.uniforms.uOpacity.value = cut.ghostBike;
    bike.driveGhostMat.uniforms.uOpacity.value = cut.ghostBike;
    const sideCut = shot.mode === "side" || (shot.mode === "slice" && cut.scanZ > SIDE_Z);
    for (const m of engine.crankParts.near) m.visible = !sideCut;

    if (final) applyEffects(shot, t, d, theta);
  }

  // camera, and the camera-side lamp for the close-ups
  camera.position.set(...shot.cam);
  camera.up.set(...shot.up).normalize();
  camera.fov = shot.fov;
  camera.updateProjectionMatrix();
  camera.lookAt(...shot.target);
  camera.updateMatrixWorld();
}

function applyEffects(shot, t, d, theta) {
  const { engine, bike, gas } = world;
  const P = (k) => ramp(t, EV[k]);
  const strokes = ["strokes", "intake", "compression", "power", "exhaust"].includes(shot.id);
  const running = ["rodCrank", "cams", "firing", "rpm"].includes(shot.id);
  const speed = Math.abs(crankSpeed(d));
  let lightLevel = 0;
  let lightCyl = 0;

  gas.cyl.forEach((g, i) => {
    const crown = engine.state.pinY[i] + PIN_TO_CROWN;
    g.setCrown(crown, d);
    g.setMist("#58b4ff", 0);
    g.setFlame("#ffffff", 0, 0);
    g.spark.set(0);
    g.setTrace(0, 0, 0);
  });

  // displacement: the volume each piston sweeps
  if (shot.id === "displacement") {
    const level = 0.9 * ease(P("traces")) * (1 - ease(P("tracesOff")));
    gas.cyl.forEach((g, i) => {
      const r = sweptRange(i, d);
      if (r) g.setTrace(r[0], r[1], level);
    });
  }

  // the four strokes, cylinder 1 close up
  if (strokes) {
    const g = gas.cyl[0];
    const c = theta + 720; // 0..720 through the four strokes
    const sparkAt = DESIGN.spark[0];
    const burnt = d >= sparkAt;
    if (!burnt) {
      const fill = 0.62 * ease(ramp(d, DESIGN.mist));
      if (c <= 180) g.setMist("#4ea6ff", fill);
      else g.setMist(lerpColors(["#4ea6ff", "#c4ecff"], (c - 180) / 180).getStyle(), fill * (1 + 0.4 * ease((c - 180) / 180)));
    } else {
      const since = d - sparkAt;
      const k = Math.min(1, Math.max(0, (c - 360) / 180)); // through the power stroke
      const out = Math.min(1, Math.max(0, (c - 540) / 60)); // exhaust valve open
      const radius = 0.05 * (1 - (1 - ramp(d, DESIGN.flame)) ** 3) + 0.06 * k;
      const level = (1.15 * (1 - 0.45 * k) + 0.9 * Math.exp(-since / 0.25)) * (1 - out);
      g.setFlame(lerpColors(FLAME, k * 0.6 + 0.2 * ramp(since, [0, 0.4])).getStyle(), level, radius);
      lightLevel = level;
      g.spark.set(since < 0.5 ? 2.4 * Math.exp(-since / 0.07) : 0, 1 + 2 * since);
      if (c >= 540) g.setMist("#8f7867", 0.62 * Math.min(1, (c - 540) / 30) * (1 - ease(Math.min(1, (c - 560) / 160))));
    }
    gas.intakeFlow.set(ease(ramp(d, DESIGN.intakeFlow)), 1.1 * (1 - ease(ramp(d, DESIGN.intakeFlowOff))), d);
    gas.exhaustFlow.set(ease(ramp(d, DESIGN.exhaustFlow)), 1.2 * (1 - ease(ramp(d, DESIGN.exhaustFlowOff))), d);
    const sprayOn = ramp(d, [DESIGN.spray[0], DESIGN.spray[0] + 0.2]) * (1 - ramp(d, [DESIGN.spray[1] - 0.2, DESIGN.spray[1]]));
    gas.spray.set(sprayOn * (0.75 + 0.25 * Math.sin(d * 37)), d);
  } else {
    gas.intakeFlow.set(0, 0, d);
    gas.exhaustFlow.set(0, 0, d);
    gas.spray.set(0, d);
  }

  // engine running: each cylinder flashes as it fires
  if (running) {
    const scale = shot.id === "firing" ? 1.25 : shot.id === "rpm" ? 1.0 : 0.65;
    gas.cyl.forEach((g, i) => {
      const c = engine.state.cycle[i];
      if (c >= 360 && c < 500) {
        const k = (c - 360) / 140;
        const level = scale * 1.15 * (1 - k) ** 2;
        g.setFlame(lerpColors(FLAME, 0.1 + 0.8 * k).getStyle(), level, 0.1);
        g.spark.set(c < 390 ? scale * 1.8 * (1 - (c - 360) / 30) : 0, 1);
        if (level > lightLevel) {
          lightLevel = level;
          lightCyl = i;
        }
      }
    });
  }
  gas.light.position.set(0, RIDGE - 0.012, CYL_Z[lightCyl]);
  gas.light.intensity = 0.006 * lightLevel;

  // firing order labels light up as their cylinder fires
  for (const el of hotTags) {
    const i = Number(el.querySelector(".pill").textContent.trim()) - 1;
    const c = engine.state.cycle[i];
    el.classList.toggle("hot", shot.id === "firing" && c >= 355 && c < 470);
  }

  // rpm counter
  if (rpmEl) {
    const v = 1200 + 10800 * ease(P("rpmCount"));
    rpmEl.textContent = (Math.round(v / 100) * 100).toLocaleString("en-US");
  }

  // power path: the drive line glows as the power reaches each part
  const pp = shot.id === "powerPath";
  const glow = (k) => (pp ? 0.9 * ease(P(k)) : 0);
  engine.driveMats.gear.emissiveIntensity = Math.max(glow("glowClutch"), glow("glowGearbox")) * 0.8;
  bike.mats.chain.emissiveIntensity = glow("glowChain") * 0.9;
  bike.mats.sprocket.emissiveIntensity = glow("glowWheel") * 0.9;
  void speed;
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

function anchorPoint(a) {
  if (world.blockout) return null;
  return world.engine.points[a] ?? world.bike.points[a] ?? null;
}

function placeTags() {
  for (const el of tagEls) {
    const a = el.dataset.anchor;
    const p = anchorPoint(a);
    if (p) projected.copy(p);
    else if (/^-?[\d.]+,/.test(a)) projected.set(...a.split(",").map(Number));
    else continue;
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
  if (pass === "blockout") {
    world = { lib, blockout: buildBlockout(scene, { castPlane: planes.cast, bikePlane: planes.bike, drivePlane: planes.drive }) };
  } else {
    const engine = buildEngine(scene, lib, { castPlane: planes.cast, ghostPlane: planes.castGhost, pipePlane: planes.pipe });
    const bike = buildBike(scene, lib, { bikePlane: planes.bike, bikeGhostPlane: planes.bikeGhost, drivePlane: planes.drive, driveGhostPlane: planes.driveGhost });
    const gas = buildGas(engine, { castPlane: planes.cast });
    world = { lib, engine, bike, gas };
    if (new URLSearchParams(location.search).has("debug")) window.__world = { world, scene, camera, renderer, THREE };
    if (!final) {
      gas.light.visible = false;
      for (const g of gas.cyl) g.spark.sprite.visible = false;
    }
  }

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
    mat.envMapRotation.y = 2.4;
    mat.needsUpdate = true;
    envMats.push(mat);
  }
  hdr.dispose();
  pmrem.dispose();

  const target = new THREE.WebGLRenderTarget(Math.round(width * SCALE), Math.round(height * SCALE), { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(renderer, target);
  composer.setPixelRatio(1);
  composer.setSize(Math.round(width * SCALE), Math.round(height * SCALE));
  composer.addPass(new RenderPass(scene, camera));
  if (final) composer.addPass(new UnrealBloomPass(new THREE.Vector2(width * SCALE, height * SCALE), 0.4, 0.4, 2.6));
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
