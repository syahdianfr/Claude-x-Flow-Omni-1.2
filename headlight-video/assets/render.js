// Draws the 3D scene for HyperFrames. Setup is one buildReady promise; every
// frame is drawn from the seek time alone (no render loop, no clock).
import * as THREE from "three";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { buildBlockout } from "./scene/blockout.js";
import { SHOTS } from "./scene/layout.js";

const READY_KEY = "car-3d";
const root = document.querySelector("[data-composition-id]");
const canvas = document.getElementById("car-canvas");
const width = Number(root.dataset.width);
const height = Number(root.dataset.height);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(width, height, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color("#2a2d33");
const camera = new THREE.PerspectiveCamera(34, width / height, 0.003, 60);

const key = new THREE.DirectionalLight("#fff1e0", 2.2);
key.position.set(-3, 6, 4);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = key.shadow.camera.bottom = -2.5;
key.shadow.camera.right = key.shadow.camera.top = 2.5;
key.shadow.bias = -0.0004;
scene.add(key);
const rim = new THREE.DirectionalLight("#b8d4ff", 0.8);
rim.position.set(4, 3, -4);
scene.add(rim);

buildBlockout(scene);

function poseAt(t) {
  const i = Math.min(SHOTS.length - 1, Math.max(0, Math.floor(t)));
  const s = SHOTS[i];
  camera.position.set(...s.cam);
  camera.fov = s.fov;
  camera.updateProjectionMatrix();
  camera.lookAt(...s.target);
}

const pixel = new Uint8Array(4);
function waitForGpu() {
  const gl = renderer.getContext();
  renderer.setRenderTarget(null);
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
}

let shownTime = null;
async function setup() {
  const hdr = await new HDRLoader().loadAsync("assets/hdri/studio_small_08_1k.hdr");
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(hdr).texture;
  scene.environmentIntensity = 0.6;
  hdr.dispose();
  pmrem.dispose();
  poseAt(0);
  await renderer.compileAsync(scene, camera);
  renderer.render(scene, camera);
  waitForGpu();
}

function draw(time) {
  if (time === shownTime) return;
  poseAt(time);
  renderer.render(scene, camera);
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
