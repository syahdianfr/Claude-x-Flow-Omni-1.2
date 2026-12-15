// Page-side runtime of "The Tower That Leaned Too Soon" for HyperFrames: builds the three.js world once (window.__hf.buildReady),
// then draws any frame on demand from the composition's hf-seek listener. Post chain (cartoon-3d-short look):
//   RenderPass -> InkPass -> lens blur pre + main -> [bloom + NEUTRAL tone map + grade], MSAA 4, HalfFloat.
// Every pixel parameter is specified at 1080x1920 and scaled with the output height. Crossfades between places draw
// the outgoing shot first and copy it to a 2D overlay canvas that the page fades out above the incoming shot.
import * as THREE from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { BlendFunction, BloomEffect, Effect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World, CamState } from "./world";
import { Pen, bodyFront } from "./toon";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";
import { LIGHTS } from "./lights";
import { TOTAL, FPS, SHOTS, XFADE, FLASHES, layersAt, shotSpan, dofAt, A, sw, ST, wt, walkAt, walkKeys, WALKS, T_ONE, T_SECOND, T_THIRD, T_TIP, T_AGAIN, T_MORE1, T_WEIGHT, T_SINKS, T_CEMENT, T_MORE2, T_CLOSES, T_LEAD, T_DRILL, T_STRAIGHT, T_METRE, T_OPENS, T_STOP, T_PURPOSE } from "./story";
import { SPOTS } from "./sets";
import { loadAssets } from "./assets";

const makeBloom = (H: number) => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass, setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  void H;
  return b;
};

type Ctx = { r: THREE.WebGLRenderer; scene: THREE.Scene; cam: THREE.PerspectiveCamera; world: World; composer: EffectComposer;
  ink: InkPass; lens: LensBlur; grade: GradeEffect; over: CanvasRenderingContext2D; overEl: HTMLCanvasElement; W: number; H: number };
let C: Ctx | null = null;
const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

const init = async (canvas: HTMLCanvasElement, overlay: HTMLCanvasElement, sampler: (id: number, f: number) => CamState) => {
  const W = canvas.width, H = canvas.height;
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  r.setPixelRatio(1); r.setSize(W, H, false);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(40, W / H, 0.25, 7000);
  await loadAssets();
  const env: THREE.DataTexture | null = null;
  const world = new World({ env });
  world.sampler = sampler;
  scene.add(world.root);
  const ink = new InkPass(scene, cam), lens = new LensBlur({ maxCoC: 24, nearScale: 1.2 });
  const grade = new GradeEffect(GRADES.day, GRADE_STRENGTH.day), tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
  const composer = new EffectComposer(r, { multisampling: 4, frameBufferType: THREE.HalfFloatType });
  composer.addPass(new RenderPass(scene, cam));
  composer.addPass(ink);
  composer.addPass(new EffectPass(cam, lens.pre));
  composer.addPass(new EffectPass(cam, lens.main));
  composer.addPass(new EffectPass(cam, ...([makeBloom(H), tone, grade] as Effect[])));
  composer.setSize(W, H, false);
  C = { r, scene, cam, world, composer, ink, lens, grade, over: overlay.getContext("2d")!, overEl: overlay, W, H };
};

/** one shot, frame f, into the WebGL canvas */
const draw = (id: number, f: number, cs: CamState) => {
  if (!C) return;
  const { world, cam, scene, composer, lens, grade } = C;
  const target = world.update(id, f, cs, cam, scene);
  noInkFallback(world.root);
  cam.getWorldDirection(fwd);
  fpt.copy(target);
  if (WALKS[id]) { const w = walkAt(id, f / FPS); fpt.set(w[0], w[1] + 1.0, w[2]); } // walking shots focus on the walker, not the look point
  lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  lens.cInf = dofAt(id, f);
  gradeFor(grade, LIGHTS[SHOTS[id - 1].light].grade);
  composer.render();
};

/** the frame at time t (s): one or two shots (crossfade) */
const render = (t: number, camOf: (id: number, f: number) => CamState) => {
  if (!C) return;
  const f = Math.min(TOTAL - 1, Math.round(t * FPS));
  const L = layersAt(f);
  if (L.length === 2) {
    draw(L[0].id, f, camOf(L[0].id, f));
    C.over.clearRect(0, 0, C.W, C.H);
    C.over.drawImage(C.r.domElement, 0, 0, C.W, C.H);
    C.overEl.style.opacity = String(1 - L[1].alpha);
    draw(L[1].id, f, camOf(L[1].id, f));
  } else {
    C.overEl.style.opacity = "0";
    draw(L[0].id, f, camOf(L[0].id, f));
  }
};

(window as unknown as { NUS: object }).NUS = { A, SHOTS, XFADE, FLASHES, TOTAL, FPS, shotSpan, init, render, sw, ST, wt, walkAt, walkKeys, WALKS, SPOTS, T_ONE, T_SECOND, T_THIRD, T_TIP, T_AGAIN, T_MORE1, T_WEIGHT, T_SINKS, T_CEMENT, T_MORE2, T_CLOSES, T_LEAD, T_DRILL, T_STRAIGHT, T_METRE, T_OPENS, T_STOP, T_PURPOSE, dbg: () => C,
  card: (o: object, opts: object) => { const cv = document.createElement("canvas"); cv.width = 600; cv.height = 1000; try { bodyFront(new Pen(cv.getContext("2d")!), o as never, opts as never); } catch (e) { return "ERR " + (e as Error).message + " " + (e as Error).stack?.slice(0, 300); } const d = cv.getContext("2d")!.getImageData(0, 0, 600, 1000).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++; return "px " + n; } };
