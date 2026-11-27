// "Five Minutes at Midway": our original ~72 s short in the flat-characters-in-a-3D-toon-world style (cartoon-3d-short
// skill). One three.js world (world.ts) posed per frame from the story timeline (story.ts). Post chain:
//   InkPass -> lens blur pre + main -> [bloom + NEUTRAL tone map + grade], MSAA 4. Every pixel parameter is specified at
// 1080x1920 and scaled with the output size. Place changes crossfade by stacking a second canvas.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { BlendFunction, BloomEffect, Effect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World } from "./world";
import { loadAssets, Assets } from "./sets";
import { InkPass, noInkFallback } from "./ink";
import { LensBlur, GrainEffect } from "./lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "./grade";

import { TOTAL, FLASHES, SHOTS, layersAt, dofAt } from "./story";
import { LIGHTS } from "./lights";

export const MIDWAY_FRAMES = TOTAL;

/** A/B switches for test stills only (Remotion inputProps `{ post: { ink: false, ... } }`); everything is on by default. */
type PostToggles = { ink: boolean; lens: boolean; pre: boolean; bloom: boolean; grade: boolean; grain: boolean };
const toggles = (): PostToggles => ({ ink: true, lens: true, pre: true, bloom: true, grade: true, grain: false, ...((getInputProps() as { post?: Partial<PostToggles> }).post ?? {}) });

/** Bloom for emissive sources only (depth.md 6.4). Its MIP chain always starts at 540x960 (half of 1080x1920),
 *  whatever the output size, so the glow keeps the same size relative to the frame (e-fold ~30 px at 1080p,
 *  ~1.5 % of the frame height) at 540, 1080 and 1440 widths. ADD blend: HDR-safe (SCREEN darkens values > 1). */
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const fwd = new THREE.Vector3(), fpt = new THREE.Vector3();

const useKit = () => {
  const [kit, setKit] = useState<Assets | null>(null);
  const [handle] = useState(() => delayRender("midway assets"));
  useEffect(() => { loadAssets().then((k) => { setKit(k); continueRender(handle); }); }, [handle]);
  return kit;
};

/** Post chain driven by useCurrentFrame() (Remotion rule: no useFrame()). ThreeCanvas renders the frame once in its
 *  own effect (plain gl.render); this effect runs right after it in the same commit and overwrites the canvas with the
 *  composer output: RenderPass -> InkPass -> lens pre -> lens main -> [bloom + Neutral tone map + grade (+ grain)]. */
const Inner: React.FC<{ id: number; kit: Assets }> = ({ id, kit }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl, size } = useThree();
  const world = useMemo(() => new World(kit), [kit]);
  const target = useMemo(() => new THREE.Vector3(), []);
  const on = useMemo(toggles, []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
    grain: new GrainEffect({ amount: 0.025, cellPx: 1.5 }), // film grain, OFF by default: the reference measures no grain
  }), [camera, scene]);
  const composer = useMemo(() => {
    const c = new EffectComposer(gl, { multisampling: (getInputProps() as { msaa?: number }).msaa ?? 4, frameBufferType: THREE.HalfFloatType });
    const cam = camera as THREE.PerspectiveCamera;
    c.addPass(new RenderPass(scene, cam));
    if (on.ink) c.addPass(fx.ink);
    if (on.lens && on.pre) c.addPass(new EffectPass(cam, fx.lens.pre));
    if (on.lens) c.addPass(new EffectPass(cam, fx.lens.main));
    const last = [on.bloom ? fx.bloom : null, fx.tone, on.grade ? fx.grade : null, on.grain ? fx.grain : null].filter(Boolean) as Effect[];
    c.addPass(new EffectPass(cam, ...last));
    return c;
  }, [gl, scene, camera, fx, on]);
  useEffect(() => () => { composer.dispose(); fx.ink.dispose(); }, [composer, fx]);
  const cam = camera as THREE.PerspectiveCamera;
  target.copy(world.update(id, f, cam, scene));
  noInkFallback(world.root);
  // thin-lens focus: distance along the view axis to the shot's focus point (default: the camera's look target)
  const d = dofAt(f);
  cam.getWorldDirection(fwd);
  if (d.focus) fpt.set(...d.focus(f)); else fpt.copy(target);
  fx.lens.focus = Math.max(0.3, fpt.sub(cam.position).dot(fwd));
  fx.lens.cInf = d.cInf;
  gradeFor(fx.grade, LIGHTS[SHOTS[id - 1].light].grade);
  fx.grain.seed = f; // deterministic per frame
  useEffect(() => {
    composer.setSize(size.width, size.height, false);
    composer.render();
    if ((getInputProps() as { dbg?: { log?: boolean } }).dbg?.log) { const c = gl.domElement; console.log("DBG gl", gl.getContext().isContextLost(), c.width, c.height, c.style.width, c.style.height, JSON.stringify(gl.info.render), gl.getContext().getError());
      const g2 = gl.getContext(), px = new Uint8Array(4); g2.readPixels(540, 960, 1, 1, g2.RGBA, g2.UNSIGNED_BYTE, px);
      const cs = [...document.querySelectorAll("canvas")].map((cv) => { const r = cv.getBoundingClientRect(); let o = 1, e: HTMLElement | null = cv; while (e) { o *= Number(getComputedStyle(e).opacity); e = e.parentElement; } return `${r.x},${r.y},${r.width}x${r.height} op${o}`; });
      console.log("DBG px", Array.from(px).join(","), "canvases", cs.join(" | "));
      gl.setRenderTarget(null); gl.render(scene, camera); g2.readPixels(540, 960, 1, 1, g2.RGBA, g2.UNSIGNED_BYTE, px);
      const c3 = camera as THREE.PerspectiveCamera;
      console.log("DBG direct", Array.from(px).join(","), "cam", c3.position.toArray().join(","), c3.near, c3.far, c3.fov, c3.aspect, JSON.stringify(c3.projectionMatrix.elements.slice(0, 6)), "inScene", scene.children.length, world.root.parent === scene, world.root.visible); }
  }, [composer, f, id, size.width, size.height]);
  return <primitive object={world.root} dispose={null} />;
};

/** test stills only: inputProps `{ post: { dpr: 0.5 } }` forces the WebGL buffer size (R3F clamps dpr to >= 1 by default) */
const dprOverride = () => (getInputProps() as { post?: { dpr?: number } }).post?.dpr;
const ShotView: React.FC<{ id: number; kit: Assets; alpha: number }> = ({ id, kit, alpha }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={1080} height={1920} {...(dprOverride() ? { dpr: dprOverride() } : {})} shadows gl={{ antialias: false, stencil: false, preserveDrawingBuffer: true, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 40, near: 0.4, far: 5000 }}>
      <Inner id={id} kit={kit} />
    </ThreeCanvas>
  </AbsoluteFill>
);

export const MidwayShort: React.FC = () => {
  const f = useCurrentFrame();
  const kit = useKit();
  if (!kit) return null;
  const fa = FLASHES.find((a) => f >= a && f < a + 4);
  const flash = fa !== undefined ? [1, 0.75, 0.45, 0.2][f - fa] : 0;
  return (
    <AbsoluteFill style={{ background: "#bcd3ee" }}>
      {layersAt(f).map((l, i) => <ShotView key={i ? "over" : "base"} id={l.id} kit={kit} alpha={l.alpha} />)}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: flash }} />}
    </AbsoluteFill>
  );
};
