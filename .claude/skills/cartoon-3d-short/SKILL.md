---
name: cartoon-3d-short
description: Make a ~55-70 s vertical cartoon story short in the "2D characters in a colourful 3D world" style (flat bean-head cartoon cards with ink outlines, painted 3D town/world with black ink lines, saturated sky, depth-of-field backgrounds, gliding cameras, voice narration, synthesized SFX + march-style music), rendered with three.js inside Remotion. Proven on "The Bridge That Fell for a Song" (2026-10-31). Use when the user asks for another video "like the bridge video", "like the soldiers/bridge short", "in that cartoon 3D style", a history/science story short with cartoon characters in 3D, or says "use the cartoon short skill".
---

# Cartoon 3D story short (three.js + Remotion)

Proven example: **The Bridge That Fell for a Song**. It is an original 67 s short about the 1831 Broughton bridge and 74 soldiers marching in step.
- Code: `src/videos/bridge/` of your Remotion project (composition `BridgeShort`, 1080x1920, 30 fps).
- Script, voice and sound: `~/bridge-short/`.
- Style research: `references/`.

The style reference is a channel studied privately (`references/`: STYLE_BIBLE.md, reports/*.md, frames/).
- Those videos are private study material. Never upload, publish or send them.
- Never copy their scripts, characters or shots. Story, characters and voice are always OUR OWN.
- Never say the channel's name in a voice-over or description.

User rules that apply:
- No captions or labels in the video.
- English only.
- Voice: one steady tone.
- Jokes are researched real facts.
- Standard mix: music +3 dB, SFX -6 dB, voice unchanged.
- Final export 2K vertical: 1440x2560, `--scale 1.3333`.
- Opus max verifies every check.
- Save after every step.
- "Just do it" once the script is approved.

## Pipeline
1. **Topic and facts.** Pick one surprising true story with a physical cause and effect (it should be visual), plus a simple everyday analogy that explains it.
   - Write the facts with their source at the top of `SCRIPT.md`.
2. **Script** (~3.7 words/s, 55-70 s). Beat formula from the bridge short:
   - **Hook:** the absurd fact in one line ("Seventy-four soldiers knocked down an iron bridge just by walking across it.").
   - **Setting:** year, place, pride.
   - **Action:** escalation over three or four beats, each a little bigger.
   - **Snap:** the moment it breaks.
   - **Deadpan double line:** "Luckily ... / Unluckily ...".
   - **Explanation:** one physics idea through an everyday analogy (the kid on a swing).
   - **Consequence:** the rule it created.
   - **Callback twist:** the ending.
   - Never describe on screen what the viewer already sees.
3. **Voice.** Record or generate `voice.wav`, then make its word timings `words.json` (any speech-to-text with word times).
   - Put them in the project folder, e.g. `~/bridge-short/voice/`.
   - Hand-fix the word timings. Everything is timed to words.json.
4. **Shot plan** in `story.ts`: copy `templates/bridge/` (the final bridge source, same as `src/videos/bridge/` of your Remotion project) to `src/videos/<name>/`, register a new composition next to `BridgeShort` in `src/Root.tsx`, and rename it.
   - `SHOTS`: id, a/b frames, light day/golden, crowd mode, `tau` story time.
   - `XFADE`: crossfades at place/time changes.
   - `FLASH_AT`: a white flash after the hook.
   - `CAMS`: per-shot keys `{f, dur?, cut?, s: f => {pos, look, fov, roll}}`.
   - `KICKS`: impact flip-shakes.
   - `DOF`/`dofAt`: lens blur per beat.
   - `FOREGROUND`: near framing props.
   - Every visual reaction lands 0-3 frames before its word.
5. **World.**
   - `lights.ts`: LIGHTS plus the LOOK sky/river/cloud palette per light.
   - `shade.ts`: two-tone shading and `untone()`.
   - `build.ts`: town, houses and Kenney CC0 kit props, recoloured, with sight-line culling of anything blocking a camera.
   - `paint.ts`: HD Canvas2D painted textures with seams painted in as dark tints.
   - `world.ts`: sky shader, fog = horizon colour, river, per-frame posing, sun frozen per shot and camera-relative.
6. **Characters.**
   - `toon.ts`: the Canvas2D `Pen` drawing API, 600x1000 design canvas, soles at y = 975, bean heads, stick limbs, plum variable-width outline, face library.
   - `cast.ts`: camera-facing billboards, crowds, effect cards, blinks, walk cycles. All billboards go on the `NOINK` layer.
   - `cardshade.ts`: cards lit by the scene light, no emissive.
7. **Post** (`Bridge.tsx` + `ink.ts` + `lensblur.ts` + `grade.ts`).
   - Composer order: ink → lens pre → lens main → bloom → NEUTRAL tone map → grade (MSAA 4).
   - Every pixel parameter scales with output height / 1920.
8. **Sound** (`~/bridge-short/audio/`: timeline.py, sfx_gen.py, sfx.py, music.py, instruments.py, dsp.py, mix.py).
   - Event table → synthesized SFX plus an original score ducked under the voice.
   - Output: mix.wav (48 kHz, exact length), stems and cues.md.
   - Lock the picture's time constants before the sound is made. Any later timing change means re-running the sound.
9. **Look checks.** Run `node scripts/bridge-stills.mjs out/<name>/x_ 100,400 0.5`.
   - Set `BRIDGE_ENTRY=src/sandboxes/<n>/index.tsx` to render a sandbox copy.
   - Make side-by-sides against reference frames with `python scripts/sbs_sheet.py out.jpg --ours ... --ref ...`.
   - Send them to an Opus max verifier: 1-3 images, a ≤200-word verdict.
10. **Final render.**
    - `npx remotion render src/index.ts <Comp> out/<name>/video.mp4 --codec h264 --crf 16 --scale 1.3333`
    - Mux with `-map 0:v:0 -map 1:a:0` (Remotion writes a silent audio track).
    - QA: `python scripts/short_qa.py final.mp4 out/<name>/qa shots.json` checks every frame for black, white, frozen and pop frames, plus loudness and sheets.
    - Fix anything it finds, then run a deep Opus audit.
11. **Deliver.** SendUserFile the final mp4, update memory, write notes.

## Final look values (bridge after 4 verifier rounds; all in `templates/bridge/`)
Start every new short from `templates/bridge/` (copy to `src/videos/<name>/`): the look lives in these values, the
story lives in story.ts / build.ts layout / cast.ts roles. Opus max scores at the end: colour day 7, golden 5-6,
lighting 5-6, ink 6, textures 5-6, characters 7, depth 6-7, composition 6-7 (from 5/3/4/5/4/7/4/6 at the start).
- **Light presets** (`lights.ts`, sun camera-relative and frozen per shot):
  - day: az 75 / el 48, lit [1.58,1.5,1.33], shade [.30,.29,.36], lift [.05,.06,.11] (cool tint ONLY in shade), sky
    top #3e7fd2 → horizon #b8d0ec, fog = horizon, 25→300 m, uSat 1.08, ~15 % blue haze past 60 m.
  - golden: az 6 / el 7 (backlit low sun), key toward #FFB36B ×1.5, violet-blue shade (facade ≈ #444380), sky
    #ffc47c → #8a6f8a, peach fog only past 50 m, sun disc #ffcf9e + bloom, contact blobs + real card shadows.
- **Albedos** (`paint.ts`/`build.ts`): muted brick / cream / ochre / terracotta houses with plinth, cornice, sills,
  hoods, door step, chimney + pot, heights 7 / 8.4 / 9.8 m; warm grey/beige stone (saturation −35 % from "storybook");
  ochre wood deck C* ~51-58 with near-black seams; iron dark and desaturated. Never lemon, never lavender lit faces.
- **Ink** (`ink.ts`): #030303, 5.1 px near (6 m) → 3.3 px far (90 m) at 1080x1920, creases ×0.8 from 35°, depth
  jumps from 1 %, fog tint 0.3 only far; character cards on layer `NOINK` (they carry their own plum ink).
- **Lens** (`lensblur.ts` + `dofAt` in story.ts): cInf px at 1080: hook/river CU 15-16, close-ups 12-14, MS 10-12,
  park 7, golden sway 5, wides/aerials 0. Focus on the eyes of the front row.
- **Post** (`Bridge.tsx`): ink → lens pre → lens main → bloom (thr 1.0, int .5, 6 levels, radius .6) → NEUTRAL tone
  map → grade; MSAA 4. Film grain exists but is OFF (reference measures no grain; it quadruples the file size).
- **Characters** (`toon.ts`/`cast.ts`/`cardshade.ts`): bean heads h/w .94, plum ink #241726, eyes .26 W apart, no blush,
  14 expressions; adults 3.5 head-heights; walk bob 5 %, lean 1-7°, planted 0.8 m stride; blinks 0.5-2.3 s; tight
  contact shadow ~.5 under the feet + sun-direction tail by day; golden rim inner only (never an offset outer copy).
- **Camera** (`story.ts`): cuts on big jumps, smootherstep glides 18-40 f, every hold creeps (no static hold ≥4 f),
  flip kicks decaying over 7 f on impacts, 4-4.6° rolls, foreground props (`FOREGROUND`) in ~1/3 of shots.

## Look targets (measured from the reference; see references/reports/)
- **Ink:**
  - World lines: about 3 px at 1080 wide, near-black #0b0a0c, nearly constant with distance. Silhouettes, depth jumps and normal creases only. No line on wall/floor joins or the horizon. Character cards are never outlined by the world ink.
  - Character ink: dark plum #201628-#2f1d28, thicker on the bottom/shadow side.
- **Colour:**
  - Day median luma ~.57. Non-ink p5 ~.23 (no crushed blacks). Lit chroma C* p90 ~55. Day sky top ~#5e93d9, horizon 1.28x brighter.
  - Golden: peach horizon #ffd08a, violet-blue shadows (never brown), backlit sun.
- **Depth:**
  - DOF on about 1/3 of screen time (CU, MS, inserts), cInf 10-16 px at 1080, focus on the eyes. Establishing and wide shots stay sharp.
  - Fog = horizon colour, 25→420 m day, 20→360 m golden.
  - Bloom only on HDR emissives: threshold 1.0.
- **Camera:**
  - Hard cuts on big jumps. Everything else is a smootherstep glide of 18-40 f, peak ≤ 25 px/f at 720p.
  - Every hold pushes in 0.15-0.35 %/f, with 0.6 %/f on punch words.
  - Rolls of 4-5°.
  - No hand-held float. Impact shakes flip sign every frame and decay over 7 f.
- **Characters:**
  - About 3.5 head-heights tall, legs 1.4 HH.
  - Stick limbs about 0.055 of head width, ink-dot hands.
  - Bean head (h/w ~0.93, narrower chin, pointier crown).
  - No blush or eye highlights. Faces at brightness ~.93.
  - Walk bob 3-7 %, lean 1-7°, planted feet.
  - Blinks every 0.5-2.3 s, lasting 4 f.

## Look-match loop (how the bridge look was reached; reuse for any "make it look like X" pass)
1. **Measure the reference first.** One analysis agent per topic (motion, depth, textures, characters, lighting, outlines, grade), each writing numbers, not adjectives, to `references/reports/<topic>.md`. Shared brief: `compare/CONTEXT.md`. Reports are the source of truth for every agent after.
2. **Sandboxes, one owner per file.** Copy the project folder to `src/videos/<name>_{cam,world,mat,char,post}` with entries `src/sandboxes/<n>/index.tsx` (same `index.tsx` as main, only the import path changed). Ownership used for the bridge:
   - cam: story.ts (camera keys, cuts, kicks, DOF table, foreground props)
   - world: world.ts, lights.ts, shade.ts, grade.ts (sun, sky, fog, river, colour, grade)
   - mat: paint.ts, build.ts (painted textures, buildings, props)
   - char: toon.ts, cast.ts, cardshade.ts (character drawing, posing, card lighting, fx cards)
   - post: ink.ts, Bridge.tsx, lensblur.ts (outline pass, composer, lens blur, bloom)
   Agents only edit their own files in their own sandbox and render stills with `BRIDGE_ENTRY=src/sandboxes/<n>/index.tsx node scripts/bridge-stills.mjs out/<name>/<n>/x_ <frames> 0.5`.
3. **Merge** with `python scripts/bridge_merge.py [cam,world,mat,char,post]` (backs main up to `backup/bridge_<time>/`, copies owned files only). Then `npx tsc --noEmit` (filter to the project folder), then **re-sync every sandbox from main** (`cp -f src/videos/<name>/* src/videos/<name>_<n>/`) before the next round.
4. **Verify** with a fresh Opus max agent: side-by-side sheets (`python scripts/sbs_sheet.py out.jpg --ours a b --ref r1 r2`), score each area out of 10 (colour day / golden, lighting, ink, textures, characters, depth, composition) plus a numbered fix list with frame numbers. Map each fix to the file owner and resume that owner's agent with SendMessage (keeps its context). Bridge scores: round 1 5/3/4/5/4/7/4/6 → round 2 5/4/5/6/4/7/6/6 → round 3 see notes.
5. Contracts between owners live in exported constants (e.g. `NOINK` layer from ink.ts, `dofAt`/`FOREGROUND` from story.ts, `LIGHTS`/`LOOK` from lights.ts). Changing a contract means telling every owner that reads it.

## Gotchas
- Kenney nature-kit materials are teal: recolour them by material name in build.ts.
- Cameras end up inside houses: the sight-line culler in build.ts/world.ts removes anything blocking any camera ray.
- Ink in the same merged effect pass as DOF gets overwritten. Ink must be its own pass before the blur.
- Pixel-sized post parameters must scale with resolution: stills are at 0.5, the final at 1.333. R3F clamps dpr to ≥ 1, so `--scale 0.5` stills still render a 1080x1920 buffer.
- **Disk:** every Remotion bundle copies `public/` (~1.3 GB) into `the temp folder\remotion-webpack-bundle-*` and never deletes it. 60+ GB filled the system drive during the bridge passes and a render died with ENOSPC. Always render with `export TEMP='<big drive>/remotion-tmp' TMP='<big drive>/remotion-tmp'` (bridge-stills.mjs sets it itself) and ask the user before deleting old bundle folders in the shared the temp folder (auto mode blocks the sweep). <big drive>/remotion-tmp fills too (~500 folders / 110 GB after the 4 bridge rounds): when a project is finished and nothing is rendering, delete its `remotion-webpack-bundle-*` and `puppeteer_dev_chrome_profile-*` folders there.
- In JS strings write `"<big drive>/remotion-tmp"`, never `"<big drive>\remotion-tmp"` (`\r` becomes a carriage return).
- Remotion writes a silent audio track: mux with `-map 0:v:0 -map 1:a:0`.
- Sub-agents can't write report files in this harness: ask them for a ≤150-word final message and save it yourself to `out/<name>/<n>/REPORT.md`.
- Scratch `.ts` files inside `out/` break `tsc`: name them `.txt`.
- 2K renders run ~4 fps (≈10 min for 67 s). Stills at 0.5 take 3-8 s each after a ~40 s bundle.
- Film grain at 2.5 % made the 2K file 910 MB instead of ~250 MB and will turn to mush on YouTube; the reference has none. Keep it off.

## Readability traps the verifier caught (check every new prop/shot for these)
- **A swing drawn as one rope that disappears behind the kid reads as a HANGING.** Always two ropes to a wide plank
  with the kid between them (`swingKid` in toon.ts), and a frame whose legs clear the arc (A-frame at each end).
- Props or flotsam closer than ~2 m to a lens become huge cut-off blobs at the frame edge. When a camera moves, re-check
  every prop near its new position (the river cameras moved into the floating hats).
- A foreground bush cut by the frame edge reads as a "green ball"; a foreground prop must be recognisable or gone.
- Flags: red + yellow star/diamond reads as Vietnam's. Use a period-correct flag (St George's cross for England 1831).
- Painted signs lit by a side sun go grey-blue and unreadable: give the sign face an unlit material.
- Golden rim light done as an offset outer copy turns every hat into a picture frame: inner rim only, head/torso only.
- Balcony/railing rails at chest height through characters: put the lens ~2.5 m up so rails cross legs, not torsos.
- Flat holds read as freezes in QA (frozen span ≥12 f): every hold needs a creeping push-in.

## Environment notes (Claude-x-Flow-Omni-1.2)
- Remotion project: `remotion-video/` (Remotion 4.0.544, three 0.187, @react-three/fiber 9). Before the first render add
  `@react-three/postprocessing` and `postprocessing` (the templates import them) and put the Kenney CC0 nature-kit `.glb`
  files in `remotion-video/public/bridge/kenney/` (missing models load as `null` and are skipped).
- Copy `templates/scripts/*` to `remotion-video/scripts/`, set `ROOT` in `bridge_merge.py` to the absolute path of `remotion-video`.
- Linux/cloud: `bridge-stills.mjs` uses `CHROME_PATH` or `/opt/pw-browsers/chromium`; set `REMOTION_TMP` to the scratchpad.
  No GPU here: use `chromiumOptions: { gl: "swangle" }` if ANGLE fails.
- `references/frames/` and `references/sheets/` (private study images) are NOT committed because this repo is public.
  They live only in the local install `~/.claude/skills/cartoon-3d-short/references/`. Never push them.
- Lessons from "Midway" (2026-11-27, CPU-only container):
  - On Remotion 4.0.544, drive the postprocessing `EffectComposer` yourself in a `useEffect` keyed on `useCurrentFrame()`
    (`composer.setSize(...); composer.render()`), not `@react-three/postprocessing` / `useFrame` (blank frames).
  - Final render: `--gl=swangle --concurrency 1`. With `--concurrency 4` about a third of the frames came out as tiled
    garbage (a repeated top-left patch), and 1 tab was faster anyway (~3.4 s vs ~5 s per 1440x2560 frame).
  - 2K vertical: `--scale=1.3333333333333333` (a shorter decimal gives a non-integer height) and `--timeout=300000`
    (the scene build exceeds the 30 s default). Render in resumable chunks of ~270 frames; background tasks stop at 2 h.
  - Scan every chunk for broken frames before muxing (`python3 badscan.py chunk.mp4 <first frame>`: a frame that matches
    itself shifted by 1/8 of the height is the tiled defect) and look at a contact sheet of every 72nd frame.
  - A merged-geometry `Batch.build(parent)` must build into a fresh `Group` per set; returning the shared root hides the world.
  - swangle can also corrupt single frames deterministically (Midway f1054-1055: ocean lost fog and shadow with identical
    uniforms). If a re-render reproduces it, patch those frames from their neighbours: decode the chunk to raw yuvj420p,
    swap frames, re-encode, then remux with `-video_track_timescale 90000` so `concat -c copy` matches the other chunks
    (a mismatched time base silently froze the whole chunk). ffmpeg `freezeframes` / `overlay enable=` were unreliable here.

## HyperFrames variant ("No Army Needed", Nusantara, 2026-11-28)
When the user asks for HyperFrames (e.g. "pakai Hyperframes untuk kameranya"), keep the three.js world code and let
HyperFrames own the timeline, camera and render. Project: `hyperframes-video/nusantara/` (skills: `/hyperframes`,
`/hyperframes-cli`, installed project-local with `npx skills add https://github.com/heygen-com/hyperframes#v0.9.104
--agent claude-code --copy -y --skill ...`). Run the CLI as `node .claude/skills/hyperframes/scripts/plugin-cli.mjs
--cli-version 0.9.104 <cmd>` from the project folder.
- World code = plain TS modules (`src/`, from the Midway files minus Remotion) bundled by esbuild into
  `assets/js/world.js` (`./build.sh`; three + postprocessing resolved from `remotion-video/node_modules`, HDRI and
  land data embedded with `--loader:.hdr=binary` / JSON imports, so no fetch at render time). It exposes
  `window.NUS = { A (anchors), SHOTS, shotSpan, init(gl, overlay, camOf), render(t, camOf) }`.
- Camera = `compositions/world.html`: one nested GSAP timeline per shot (its own proxy object: pos / look / fov / roll
  keys; glides = `fromTo` with power2.inOut, cuts = `set`), push-in `k1` (linear) and punches `k2`, impact kicks as 7
  `set`s. `camOf(id, f)` seeks only that shot's timeline, so crossfades get two independent cameras. Register the scene
  timeline AFTER `window.__hf.buildReady.world` resolves; draw in the `hf-seek` listener.
- Push-in MUST be a fov zoom, not a dolly toward the look point: look points are often far behind the subject and a
  dolly drove the camera through the front row.
- Axis trap: looking toward +z, world +x is screen-LEFT (looking -z, +x is right). Compute vertical-frame half-width
  = d * tan(fov/2) * 0.5625 before placing people: at 6 m with fov 38 it is only ~1.2 m.
- Crossfades: draw the outgoing shot, copy the WebGL canvas into a 2D overlay canvas, fade the overlay out over the
  incoming shot.
- Fast stills without HyperFrames: a Playwright harness that loads gsap + world.js + the composition's own script at
  720x1280 and dispatches `hf-seek` (hyperframes-video/nusantara/scripts/stills.mjs) renders ~1 frame/s; `snapshot` is ~6 s/frame.
- Render: `render --quality delivery --crf 16 --workers 2 --start A --end B` per chunk (resumable script
  `scripts/render_chunks.sh`), concat, mux the mix. Software GL in this container: ~3.7 s/frame at 1440x2560 with
  crowds; 4 workers were slower than 2. Keep `.hyperframes/video-state.json` and `render-outputs.json` out of git.
- `Batch.build(parent)` empties the batch: anything added after `b.build(...)` silently disappears (the wedding dais and
  village plants went missing once).

## Cultural readability traps (Islam / Nusantara verifier rounds; check them on any religious or historical topic)
- A crescent finial must have its horns UP and sit on the spire tip; a rotated one reads as a "?".
- Round plates with a dark centre dot in rows read as eyes / evil-eye charms; use plain plates with a coloured rim.
  Two plates above a doorway read as a face.
- Long brown robe + matching headcloth reads as a Christian friar; local men wear a short shirt + kain + iket.
- An orange peaked turban with a badge reads Sikh; a Gujarati Muslim merchant gets a round white / maroon pagri + beard.
- Kawung batik (four ovals) reads as crosses behind a converting king; use pucuk rebung triangles.
- A face-framing white veil reads as a modern jilbab or a nun's wimple in a 14th-15th c scene; drape a coloured
  selendang loosely over a hair bun. A small girl in blue with a crown reads as the Virgin Mary.
- A revered figure (wali) never guffaws or hops; seat him cross-legged, closed smile. A stern figure in dark clothes
  standing by the wayang screen reads as that wali: dress antagonists in a clearly different colour.
- Puppets must read as wayang kulit: profile, long thin nose, swept-back crown, long arms on their own rods.
- A soft-edged gunungan reads as an onigiri; make it a tall leaf with a tree of life cut out.
- Soft overlapping glow blobs spreading on a map read as mould / contagion; use small crisp lamps.
- A straight beige cone reads as a pyramid / dune; volcanoes are concave and blue-green, and Java needs grass and
  banana / coconut trees, never bare sand.
- No Arabic script anywhere (it is easy to get wrong), no prayer postures, no depiction of the Prophet.

## Second HyperFrames short ("The Clove Island", 2026-11-29): cloned VO, Poly Haven API, auto-timing
Project `hyperframes-video/cloves/` (a copy of nusantara), audio + voice in `shorts/cloves/`.
- Cloned narrator when the user says "clone the voice from the previous video": F5-TTS (open source,
  `pip install f5-tts` in a venv, `F5TTS_v1_Base`, CPU ~3.5 min per sentence). Reference = the first ~11 s of the previous
  VO plus its exact transcript. Speak one sentence per take (`seed` fixed per sentence so re-runs match), spell
  numbers and local names for the TTS (`1486` -> "fourteen eighty-six", `Ternate` -> "Ter-nah-teh"), then
  `voice/assemble.py`: trim each take, join with 0.34 s gaps, rubberband 1.3x (F5 speaks slow), align per sentence with
  pocketsphinx (add dictionary entries for local names). Send the user a 1-2 sentence clone test before the full run.
  Hugging Face needs `huggingface.co`, `cdn-lfs.hf.co`, `us.aws.cdn.hf.co`, `cas-server.xethub.hf.co` and
  `HF_HUB_DISABLE_XET=1`. Cloned takes stay out of git (`voice/takes/` ignored) like the original VO.
- Poly Haven: ask for the network hosts with the environment tool when the user names polyhaven.com
  (`api.polyhaven.com`, `dl.polyhaven.org`, `cdn.polyhaven.com`, `polyhaven.com`); the API answers 403 without a
  User-Agent header. `scripts/fetch_polyhaven.py` pulls HDRIs, 1k diffuse textures and glTF models and writes
  `CREDITS.md` (all CC0). Simplify models with gltf-transform + meshoptimizer (register ALL_EXTENSIONS, keep only the
  base-colour map) to a few MB each, embed them in the bundle (`--loader:.glb=binary --loader:.jpg=dataurl`) and restyle
  with `toonify` (two-tone Lambert + map) so they sit in the cartoon world. Name a `.d.ts` differently from any `.ts`
  module (`assets.d.ts` next to `assets.ts` is shadowed).
- Auto-timing: shot starts are written as (sentence, offset) or (sentence, word index) and resolved from
  `assets/data/sentences.json` (written by assemble.py), and camera keys use `NUS.sw(sentence, word)`. A re-recorded VO
  only needs `python3 voice/assemble.py`, `python3 scripts/set_duration.py` (all `data-duration`s + chunk edges),
  `./build.sh`. Develop the whole world against a placeholder sentences.json while the TTS runs.
- Keep the 55 MB `assets/js/world.js` bundle out of git (rebuild with `./build.sh`).
- Story-specific traps: a historical murder is shown by absence (an empty seat, the victim's turban left on the table, a
  candle going out), never the act. A volcano island needs a cloud cap or summit wisp, or it reads as a green cone.
- Verifier traps from the clove short (two Opus rounds; check these on any history short):
  - Bare masts with yards read as crosses (worst behind a gloating colonial after a Muslim ruler's murder): set the
    sails, or keep ships out of the frame.
  - A tiered cone crown with single red dots reads as a Christmas tree: clove (and other fruit) trees get lumpy egg
    canopies with buds in small clusters.
  - Flames placed in the background can land exactly on a character's hat: check the projection, put fire in the
    tree crowns between people, and draw torch flames on the card at the torch tip.
  - A dropped turban split by a gold band reads as a hamburger: draw it exactly as worn (same dome, wraps, band).
  - Dotted iket caps + button shirts on everyone read as modern prayer caps / shirts and erase regions: wrapped
    headcloths, wrap tops (`wrap: true`), robes without buttons; regional headwear (tengkolok for Malacca).
  - A red pagri + full black beard reads Sikh; a Ming emperor's black cap with a front badge reads police; a black
    coat + flat cap reads priest; a black Dutch suit + wide hat reads undertaker. Use the period-correct cue
    (white turban, winged cap, breastplate + morion, white collar + orange sash).
  - Cloves on a brown tarp read as soil: use the blue plastic tarp (terpal) seen in Indonesian villages, and draw
    individual buds big in the foreground.
  - Photo textures tiled over km-scale terrain stripe and moire: paint a cartoon texture (jungleTex) and turn off
    shadow receiving on huge meshes; flat-faceted curved sails give a sawtooth two-tone edge (smooth normals via
    mergeVertices before computeVertexNormals).
  - The vertical frame is narrow: two people at a table never fit side by side; use a 3/4 view with the important
    one nearer the camera, and keep the camera low enough that the table edge meets chests, not necks.
  - "Shown by absence" beats need an exposure change the eye notices: a DOM vignette overlay in the composition
    (`#world-dim`, radial gradient with a pool of light on the empty place) works; dimming scene lights alone did not
    change the measured brightness (cards are unlit).
  - Debug tools: `scripts/dbgcam.mjs` (camera override stills) and a pixel/mesh probe found a 3x-scaled Poly Haven
    rock swallowing the market camera, and a fort merlon bug stretching 46 m across the courtyard.
  - GSAP trap behind "broken frame 0" AND a broken first frame at EVERY hard cut (both shorts shipped with it until
    found): `camOf` seeked the shot timeline to exactly 0 on a shot's first frame; the playhead was already at 0, so
    GSAP skipped the render and the opening `set()` never landed (camera = zeroed proxy: dark band over pale haze).
    Fixed in both world.html files: `CT[id].seek(Math.max(1e-4, (f - fa) / F))`. Contact sheets sampled every 8th
    frame miss it; run `scripts/glitch_scan.py video shots.json` (frame-diff scan) on every final.
  - Patching a finished chunk (frame 0, or a shot fixed after its chunk rendered) without breaking the lossless
    concat: re-encode only that chunk with the x264 options HF wrote into its SEI (`strings c00.mp4 | grep x264`):
    `-c:v libx264 -preset fast -profile:v high -bf 0 -crf 16 -x264-params aq-mode=3:aq-strength=0.8:threads=2:lookahead-threads=1
    -pix_fmt yuv420p -color_* bt709 -video_track_timescale 15360`. Compare SPS/PPS (`-bsf:v h264_mp4toannexb`, NAL
    types 7/8) against the other chunks; identical headers mean `concat -c copy` stays valid. Keep the replaced
    original under a name outside the `c[0-9]*` glob (e.g. `orig_c02.mp4`).
    `scripts/patch_chunks.py spec.json` does all of this (holds, segment splices, header check, concat, mux). One-frame
    runs in an ffmpeg concat filter carry no duration and collide: renumber with `setpts=N/(30*TB)` after the concat.
  - To fix one shot late, render just that span (`render --start a --end b`, start a few frames early: HF frame 0 is
    junk) and splice its frames into the chunk with a trim/concat filter at the same encoder settings. The world is
    stateless in t, so overlap frames match the chunk at ~50 dB PSNR: check that before splicing. HF renders one at a
    time per account, so a segment render queues behind a running chunk.
  - Rebuild `world.js` atomically (esbuild to `world.new.js`, then `mv`) if a chunk render is running: later chunks
    load the new bundle.
  - A prop placed dead behind a front-facing card reads as growing out of the head (a parasol pole in a turban):
    offset poles and posts to the side of the shoulder.

## Third HyperFrames short ("What If Britain Had Won?", 2026-11-30): walking full shots, tracking camera
Project `hyperframes-video/redcoats/` (copy of cloves with a new story / sets / cast), voice + audio in `shorts/redcoats/`.
- User direction "kamera 90% full shot ada karakternya berjalan": ~90 % of screen time is a FULL SHOT (head to toe) of
  someone WALKING with the camera moving. Script adjusted to a walking motif ("walk away", "walked out", "walk free").
- One source of truth for motion: `story.ts WALKS[id] = {p0, yaw, v, stop?, pace?, delay?}`; `walkAt(id, t)` (with
  `groundAt` for steps / porches), `walkKeys(id)` (start, delay end, stop) and `walkPhase` (1 cycle = 2 steps per
  second at any speed). The cast places the lead walker there; the composition's `track(id, o0, l0, fov, roll, o1, l1,
  push, kicks)` keys LINEAR glides between the walk key times so the walker holds its place in frame, offsets eased
  o0 -> o1 so the camera also arcs. Followers = `follow(P, dir, back, side)`.
- Walker drawing (`walker()` in cast.ts): side view when crossing (march cycle, stride = v * foreshortening / 1.6 / scale
  so the feet stay planted), front view when coming toward the lens (march with lift 38 for civilians: "stroll" barely
  moves the legs). Never walk a card AWAY from the lens: cards face the camera, so it reads as moonwalking.
- Carried things: `hold = true` bends the near arm ("tuck" side prop) or puts both hands in front ("hands"), and
  `held()` puts the fx at that hand. Props floating beside swinging arms were flagged twice. Money bags became a
  `bags` prop drawn inside the card.
- `scripts/export_timeline.sh` writes `assets/data/timeline.json` (shot spans, walker timings, phase offsets) so the
  sound script lands footsteps on the walkers' actual footfalls (`steps(id, surface)`), column boots in step.
- Lighting trap: shot `sunAz` is measured from the camera's forward axis, so az < 90 BACKLIGHTS the subject (facades
  went purple); use az 130-160 for front-lit facades. Strongly violet shade/lift read as tarmac, puddles and a purple
  highway to the verifier: keep shade near-neutral, cool only on snow.
- Poly Haven traps: simplified pine/fir GLBs lose their needles (bare poles): build procedural cones; `dark_rock` is
  too dark for steps / pavements (use `white_stucco` tinted); the `modular_wooden_pier` at 2x scale becomes a giant
  scaffold; `rock_moss_set_02` spreads wide and swallowed a walker.
- Flat fx cards for a map line rendered white in places: draw the line as a mesh ribbon in pieces and reveal them in
  `world.update`. An fx door leaf 5 mm from the doorway plane z-fought away: keep fx cards >= 5 cm off surfaces.
- Verifier traps from this short (check on any history short):
  - a black queue bow landing on a neighbour's upper lip reads as a toothbrush moustache: keep bows small and brown and
    keep figures from overlapping heads;
  - wig side rolls drawn as stacked discs read as headphones and a straight hairline reads as a helmet: small temple
    curls inside the head outline + a scalloped edge above the eyes;
  - pastel pink / white / light-blue arcs read as the trans flag: a rainbow must be a saturated full spectrum;
  - a red baseball cap on "America" reads as MAGA; red tape crossing on white reads as the Red Cross;
  - a red cloth turban drawn as a dome reads as a bike helmet, golden light turns brown skin orange (stereotype risk):
    pale calico turban, brown skin tones, front light;
  - British flags: the 1606 King's Colours (no red saltire) for 1776, the Red Ensign big enough that the canton reads
    (a small plain red flag reads communist / pirate), the 1801 Union flag only for the modern scenes.

## Fourth HyperFrames short ("How America Walked to the Moon", 2026-12-03): 1961-1972, walking + moon

Project `hyperframes-video/moonwalk/`, script `shorts/moonwalk/SCRIPT.md`, sound `shorts/moonwalk/audio/moonwalk_audio.py`.
Same pipeline as the third short (cloned F5-TTS VO at 1.3x, `track()` walking camera, `export_timeline.sh` footfalls).
About 89% of screen time is a moving full shot of walking characters; only three inserts (landing, pen in the switch,
flag site) have no walker.
- Poly Haven grass / concrete / asphalt diffuse maps are BROWN: tinting them gives mud. `assets.ts greyOf()` turns
  each ground texture into luminance (mean 0.82, contrast 0.6) so the material tint alone sets the colour.
- `box()` skips its bottom face by default: a room ceiling built with it is invisible from inside. Pass bottom = true.
- Model scale traps: `shelves` comes in at ~21 m (scale 0.1), moon rocks are pebbles (scale 2-12, mixed), and
  `street_lamp_02` is a lamp head, not a post (build the post from cylinders).
- Depth of field focused on the camera's look point blurred the walker when the look point sat ahead of them: in
  walking shots set the focus point to `walkAt(id, t)` + 1 m.
- Boot prints as flat fx cards 2 cm above the regolith flickered and vanished: lift them to 4.5 cm and enlarge them
  (0.24 x 0.48 m).
- Low gravity: `lope` on the walker = a hop (`lopeAt`) with a shadow blob that shrinks while airborne; prints trail
  behind with `trail(out, id, t, max)`. Moon light needs a long, hard shadow (`CONTACT.moon`).
- A step down from a ladder must be shot side-on from low and wide (the verifier could not see it from the front),
  with the ground height `groundAt` stepping rung -> footpad -> regolith on the walk distance.
- Things that sit on a bench must face the lens: the backrest hid three helmets until the bench turned 180°.
- The lunar module's thin footpad probe rods read as spikes or poles stuck in the ground: leave them out.
- Moving one shot boundary (the 1969 walkout running on to "Eagle") cut the insert after it to 2 s and raised the walking
  share. Every boundary change needs `export_timeline.sh` + a remix before the render.

## Fifth HyperFrames short ("The Tower Built in 410 Days", 2026-12-03): Empire State, 1929-1970 New York

Project `hyperframes-video/empire/`, script `shorts/empire/SCRIPT.md`, sound `shorts/empire/audio/empire_audio.py`.
Same pipeline as the moon short. 17 shots, 53.9 s, about 92% walking full shots (inserts: the Chrysler crown, the roof).
- `streets()` city-block slabs top out at 0.16 m. Any set ground (lot debris, asphalt, mounds) must sit above that,
  and each area needs its own walker height offset (`dyOf`: lot 0.17-0.2, observation deck 0.4).
- Tier cap boxes (0.4 m thick at y1+0.2) quietly raise a roof floor: the deck walkers sank to the shins until
  `dyOf(deck)` matched the cap. Check feet in a still after every new cap or slab.
- Actor shadow-map shadows falling on dark doors read as a ghost standing in the doorway. Turn `castShadow` off for
  that shot (`L.actorShadow && s.id !== 11`) and keep the contact blob.
- A stepped Art Deco crown reads from five tiers of crossed half-cylinders (`CylinderGeometry(..., 0, PI)`), a torus
  rim on each arch and radial dark triangle windows. Give the hero crown its own group so it can be hidden in the shot
  that builds it, and keep the spire a separate group hidden until the shot where it is raised.
- An unfinished tower reads as open steel (`steelFrame()`: columns every ~6 m, beams every 4 m, slabs only on the lower
  60%), not as a grey box. Derricks on top read as clutter and were removed.
- Cap the street buildings near the hero tower (52 m along the avenue) so the hero stands out against the skyline.
- A briefcase or broom in hand is an fx card on `carry()`; draw the hand grip only when a skin colour is passed, or
  it shows as a floating blob.
- Heavier steel geometry made `hyperframes check` take over 5 minutes and each 9 s 2K chunk about 33 minutes: run both
  in the background, one render invocation at a time.
- `glitch_scan.py` on a concat of chunks decoded 809 frames for 808 (frame 0 doubled), so hard cuts were flagged AT the
  shot start instead of one frame before. Tile the frames around a flagged cut with ffmpeg `select` before calling it
  broken.

## Sixth HyperFrames short ("The Day New York Walked Home", 2026-12-04): 1973-2014 World Trade Center

Project `hyperframes-video/wtc/`, sound `shorts/wtc/audio/wtc_audio.py`. Same pipeline as the Empire short. 17 shots,
73.2 s, almost all walking full shots. The two impacts are seen from the ground at a distance as a cartoon fireball
and black smoke, with walkers in the foreground. It shows no people in the windows, no one falling or hurt, no
hijackers and no detail of the collapse (only the dust cloud far behind).
- Tone: on a sombre subject, the toon faces `nervous` (sweat drop, wavy mouth), `dazed` (spiral eyes) and the
  half-lidded `lid` eyes read as comic or bored. The verifier flagged them as blockers. In `wtc/src/toon.ts` the
  `nervous`, `dazed`, `sad` and `stern` faces were redrawn: open dot or small eyes, inner brows raised, a small
  frown, no sweat drop.
- The profile card (`bodySide`) never draws a coat-dress. A woman seen both in profile and from the front in one shot
  changes costume when she turns. Strip the dress (`slacks()`) for anyone who switches views.
- `viewOf` draws a walker facing AWAY from the camera as a profile, which is how people "watch" something in the set
  (a TV window, a wire overhead). Stop them, then call `walker(..., dir toward the target, v 0, moving false)` and put
  the camera at a 3/4 angle so the profile faces the target on screen.
- Twin towers placed diagonally look like one block from along their diagonal, and a wire between them reads as a
  short steep stub. Put the camera perpendicular to the line between the roofs (here a new street east of the site,
  looking west, ~560 m away). Draw the walker on the wire about 5x life size, or he is a 3 px speck.
- Smoke and dust puffs must write depth (`FxPlace.depth`). A soft card with no depth is blurred by the lens blur as if
  it were the sky. Start a plume outside the tower faces, not inside the footprint. Plumes with high `rise` and big
  `smax` grow mushroom caps. Use more wind speed, less rise and `smax` about 150 for a leaning column.
- Stairs: a continuous ramp height sinks the feet into each tread. `stepY()` keeps walkers on the tread underfoot and
  drops them onto the next one early in its depth: they never sink, and float at most one riser for a moment.
- A gap between the road slab and the kerb shows the bright base ground. Under a low golden sun it glows as a white
  strip across the frame. Run the asphalt right up to the kerb.
- Pushing a cart while walking: `SideOpts.reach` draws the push arms over the march legs, with a forward lean, and the
  cart needs a handle at hand height about 0.35 m ahead of the walker.
- Followers lined up straight behind a walker coming toward the camera give 4-legged figures. Offset each follower's
  side by at least 0.4 m from the walker in front of them.

## Seventh HyperFrames short ("The Decade America Logged On", 2026-12-04): 1990-2000s internet

Project `hyperframes-video/online/`, sound `shorts/online/audio/online_audio.py`, VO `shorts/online/voice/` (F5-TTS
clone, `assemble.py` with `GAP_AFTER` = longer pauses after chosen sentences). 15 shots, 67.1 s.
- A featured sound effect gets its own scripted pause: "...and waited for this." is followed by a 3.6 s VO gap
  (`GAP_AFTER = {2: 3.6}`), the music is gated to silence there and the synthesized dial-up handshake (dial tone, DTMF,
  2100 Hz answer tone with a phase reversal, FSK warble, line-probe "bongs", training hiss through a small speaker)
  plays alone. Story beats (`T_SCREECH`, `T_POP`, ...) are exported in `timeline.json` `beats` for the sound script.
- "The bubble burst": the band before the pop is composed into a separate `Score` and tape-stopped at `T_POP`
  (playback rate falls to 0 over 0.7 s, reverb tails naturally), with the pop SFX on top.
- A receiver or phone at the ear of a profile card covers the face (it read as a bandage). Turn the caller to the
  camera (`stand`, front view) with the receiver beside the head on the phone's side, and draw the coiled cord to the
  phone base on one camera-facing card (`cord()` in online/cast.ts). Keep the phone base in frame.
- A payphone seen side-on reads as a parking meter: face its front (hood with a lit blue band, keypad) to the camera.
- Props spaced like real lots (one mailbox per 20 m house) never show in a tracking shot: the frame is only ~±1.4 m
  wide at 5 m. Put the camera ahead of the walker looking back down the row diagonally, so the row recedes in
  perspective, and space the props closer than life (a mailbox every 5 m).
- A board or screen far behind walkers coming toward the camera is hidden by their heads below ~12° elevation: raise
  it (y 32 m at 100 m) and start its animation partly drawn so it reads from the first frame.
- Interior shading: the sun azimuth is relative to the camera's view, and a big wall facing away from it goes lavender
  in shade. Set `sunAz` per shot so the wall that fills the frame is lit (the kitchen needed -150).
- Readability: 3.5-inch floppies must be dark squares with a silver shutter (stripes read as candy bars); trial discs
  must be round and fanned (sleeves read as cards); a palm crown over a round tree with its trunk hidden reads as a
  helicopter rotor; brown clothes + a cap + a parcel read as a delivery driver; tiny grey sticks in a case read as
  pens (fewer, bigger, red tips). `Outfit.vest` (online toon.ts) draws a zipped fleece vest over a shirt.
- Walk lines seen from the front bunch up into one blob: back offsets 1.2-1.3 m and sides alternating about +-1.1 m.
- Short beats: a walker who must do something at the end of a 2 s shot gets a computed `stop` (`STOP4`, `STOP9` in
  story.ts) so the action lands before the cut whatever the VO timing.
- Verifier rounds 2-3 (scores 6 -> 7.5): give a caller the `"phone"` arm prop (online toon.ts: hand raised to the ear)
  and put the receiver card at ear height (1.4 m above the feet, not 1.55) tilted ~0.38 rad toward the chin, or it
  reads as an antenna. Mirror the front card (`place.mirror = true`) when the phone is on the caller's left. Keep the
  receiver clear of the payphone's side wings (they hid it).
- Dark backings swallow dark props and arms: a felt-beige case backing with dark pens and an empty pen-shaped recess
  reads at once; navy did not. Put an empty slot where the actor's head cannot cover it from the camera.
- Light leaks: a set with no ground behind its houses shows the low sun's sky through every gap (an orange L around a
  garage). Add back gardens, fences and hedges. A cornice that overhangs shows its down-facing underside sky-blue in a
  low upward shot: build it flush. Two boxes with coplanar faces z-fight into a jagged edge (glass office lobby).
- Shop display windows as flat navy boxes read as boarded up: use lit interior textures (`store0-2` in assets.ts).
- Interiors in a vertical frame always show floor and ceiling: camera ~1.35 m, look ~0.72 m, fov ~60 keeps the
  ceiling under ~18 % without a sea of floor. Turn a desk computer ~45 deg to the lens so its screen reads.
- At dusk (golden, backlit), darken the cards with `charTint` ~[0.56, 0.46, 0.5]; the warm inner rim then shows.

## Eighth HyperFrames short ("The Two Missing Digits", 2026-12-06): Y2K, 1960s card-saving to 1 Jan 2000

Project `hyperframes-video/y2k/`, sound `shorts/y2k/audio/y2k_audio.py`, VO `shorts/y2k/voice/` (F5-TTS clone,
`assemble.py`; add any word pocketsphinx does not know to `DICT`, e.g. "unluckily"). 14 shots, 64.3 s.
- Numbers on screen only as story symbols (a "99" lamp board, an odometer 99999 -> 00000, punch-card holes); the
  calendar the date is circled on has blank cells. Seven-segment digits: draw every unlit segment dim FIRST, then the
  lit ones with their glow, or the glow brightens the dim segments and "99" reads as "88".
- Cached shared materials (`phMat`, `unlit`) leak edits: cloning brickwin to add an emissive night-window map lit the
  warehouses of another set too. Clone the material (copy `onBeforeCompile` + `customProgramCacheKey`) and assign the
  clone by traversing only the set you build.
- An in-car shot past a steering wheel: lens ~1.38 m, look ~0.7 m (1.48 put the roof/windscreen band across the
  driver's brow, 1.24 hid him behind the wheel). Put the odometer drum forward of the cluster box or it z-fights.
- A side-view walker ignores `dress`: an outfit that changes between front and side cards switches mid-shot.
- Two coplanar faces z-fight: slot-machine screens behind their gold frame vanished; move them 2 mm forward.
- Stripes on binders and shop signs read as flags: plain panels and two-tone spines.
- Overhead wires crossing a car-interior frame read as a render glitch: skip that span.
- A plain white truncated cone near the lens reads as a cup: traffic cones need the orange body, the white band and
  the dark square foot.
- A tiny hand-drawn action (a marker circling a date) needs its own close-up: end the last shot with a slow glide onto
  the calendar (`after(14, T_CIRCLE - 1.1, 1.2)`) so the circle fills the frame as the word lands.
- Fireworks are timed launch + bang in the sound script from the same `T_MIDNIGHT + 0.15 + k * 0.42` the picture uses.
- Verifier round 1 -> 2: readability 7, composition 6, characters 7, world 7; the round-2 list was all
  framing (static or tiny actions, props blocking the walker) and is fixed in the shots above.

## Ninth HyperFrames short ("The Telescope That Needed Glasses", 2026-12-07): Hubble, 1990 launch to the 1993 fix

Project `hyperframes-video/hubble/`, sound `shorts/hubble/audio/hubble_audio.py`, VO `shorts/hubble/voice/` (F5-TTS
clone, `assemble.py`; `DICT` gained "flaked"). 17 shots, 64.07 s. Shots are built in `buildShots()` after `N.init`
because their keys read runtime spots (`N.SPOTS.cap`, `N.SPOTS.bay`, `N.SCOPE`).
- `box()` leaves out the bottom face by default. Rotate a box (the COSTAR box stood on end with `rotation.z = PI/2`) and
  the missing face turns toward the camera: the box reads as a hollow shelf. Pass `bottom = true` for any box that is
  rotated or seen from below.
- A python `replace` that appended `// comment` in front of the next statement on the same line commented out
  `b2.build(table)`: the polishing mirror silently vanished. Put comments after the last statement on a line.
- The mirror's silvered `mirrorFace` sits at -t/2: with `rotateX(-PI/2)` it ends up on the underside and the top reads as
  a matte white cake. Use `rotateX(+PI/2)` for a face-up mirror, and give it its own texture (blue-silver plus the
  ceiling light strips as soft bands); the generic mirror tile went black seen from above.
- `bodyBack` is a figure seated on the floor (lap at the soles). Seated in chairs: `dy` +0.42. Standing back view:
  `dy` +0.62, and only where the frame cannot see below the waist (the card has no legs). Poly Haven "chair" is an
  ornate gothic chair: a press room needs plain folding chairs (`foldChair`) or the chairs swallow the frame.
- A laser drawn straight down the metering rod reads as the rod. Offset it along `cam.right`, tilt it with `rot`, and
  let it end on the cap. A falling paint fleck needs ~0.15 m and a slow fall (0.32 u + 0.12 u^2) to be seen.
- A magnified hair drawn as a broad band reads as a wooden plank. Draw a thin dark wavy strand, and put the error at the
  centre of the lens in red with a white edge and a ring. Gloves and cuffs on a hand card must match the suit.
- Orbit shots: astronauts ~9 m away are specks. Stay within ~5 m and frame from the side without solar arrays. The Earth
  sphere (r 3 km, 90 m down) needs its texture repeated 48 x 24 to show clouds at that scale, or it reads as a blue floor.
- The CSS blur tween on `#world-stage` (the optician) does not show in the stills harness unless the harness wraps the
  canvases in a `#world-stage` div (now in `scripts/stills.mjs`). `hyperframes snapshot` returned black frames while
  a render held the CPU; use the harness instead.
- Sound: the Quindar tones (2525 Hz opening, 2475 Hz closing each mission-control transmission) with wordless
  band-passed babble and helmet breathing sell a spacewalk; space itself stays silent. The music is low-passed in the
  optician's until the glasses go on (the score is as blurry as the kid's eyes).
- Verifier round 1: readability 5.6, composition 6, characters 7, world 6, continuity 6. Fixes are in the notes above
  (orbit framing and gold box, laser/fleck, magnifier, mirror, star tilt with a trail, bar picture redrawn as a tube
  with an open door and one pair of wings, museum framing).
- Sun direction is camera-relative: `sunAz` is measured from the shot's mean view direction, so the same light preset
  rakes differently in shots that look different ways. Set `sunAz` per shot, not per set.
- Render stalls: the HyperFrames CLI aborts a chunk when one frame takes over 60 s (slow when the CPU is shared with
  TTS or stills). `scripts/render_chunks.sh` now exports `HF_DE_STALL_MS=900000` (15 min budget) before rendering.
  With TTS + a render + stills on 4 cores, 2K frames took ~9.5 s each; do not run stills batches while a render is
  the priority.

## Tenth HyperFrames short ("Like Amber", 2026-12-08): the history of electricity, amber to power stations

Project `hyperframes-video/electric/`, sound `shorts/electric/audio/electric_audio.py`, VO `shorts/electric/voice/`
(`assemble.py` SPELL spells "elektron" as ay-lek-tron). 18 shots over 13 places (Greece, a market square, a palace
gallery with 180 guards, a ring of 200 monks, Franklin's storm, St Petersburg at night, Volta's study, Faraday's lab, a
garden pool, New York 1882, turbines, a turbine hall, a party). Placeholder sentence timings
(`0.07 + 0.038 * letters` per word, 0.1 s per comma) let the picture be built while the TTS runs; re-run
`export_timeline.sh` and the stills once the real `sentences.json` lands.
- `after(id, 1e9)` as a "linear ease" is wrong: `after()` holds 0 until its start time, so the camera never moved and
  the end framing never came. Pass no ease for linear, or `after(id, N.walkKeys(id)[1] - 0.8, 1.4)` to glide as the
  walker stops.
- Close tracking full shots: at fov 50 the vertical frame is only `0.26 * d` wide each side of centre. When the camera
  glides from the walker to a prop (pile, coil, disc, confetti), place the walker ~7-9 degrees one side and the prop
  ~5 degrees the other side, which needs ~2.8-2.9 m of distance; at 2.0-2.2 m the walker ended half out of frame.
- Aim a shot between two world points (walker and a window that flashes) with `a = (atan2(walker) + atan2(window)) / 2`
  from the camera position; offsets copied from another shot left the walker out of frame.
- A headland drawn as a box reads as a wall on the horizon; use a scaled hemisphere. A low camera on a cliff top sees
  the sea only as a strip `atan(camera height / distance to the edge)` tall: raise the camera to ~1.7 m.
- Flat white paving slabs with ink outlines read as sheets of paper; leave them out.
- Kite string cards: a 2.6 px line in a 32 px card 0.05 m wide is invisible at 10 m. Use a 9 px line and a 0.09 m card.
  A kite at 46 m is a speck; ~20 m away and 13 m up, 1.3 x 1.95 m, reads.
- A 12 m generator seen side-on from 9 m fills the frame as coloured stripes. Look down the hall along its axis so the
  round end with the rotor inside the copper bars shows, and move railings out of the camera's line.
- Night shots on a shared cobble material: dim it per shot in the sets' `pose()` (`cob.color.setScalar(0.42)`), or the
  street glows like daylight.
- Verifier rounds 1-2 (Opus max) on this short, and what fixed each catch:
  - **A long camera-facing card takes its depth from its middle.** So the scenery between the hand and that middle
    hides the near end of a kite string. Chain 12-14 short cards (`rope()` in cast.ts), shortest at the hand.
    `span()` must also slide both ends along their view rays to the middle's depth, or the chained cards meet off
    each other on screen and the line reads as dashes. Draw the line over the whole card width, with a minimum width
    of `0.0011 * distance` (~1.5 px), or a sub-pixel line breaks up.
  - **Evenly spaced dashes on window edges, curbs and path edges.** The cause is 1-3 cm boxes whose side faces are
    sub-pixel slivers, plus depth steps sitting right at the ink threshold (camera roll makes them flicker along the
    edge).
    - Draw panes and frames on walls as flat planes (`flat()` in sets.ts), 2-6 mm off the wall.
    - Make steps either clear (a curb 7 cm) or flush (a path or painted line 4-12 mm).
    - Ink `depthLo` 0.018 / `depthHi` 0.045.
  - **Props in the hand:**
    - In the side view the "point" arm is drawn behind the head, so a string tied there ends at the hair. Hold
      a short stick in the tucked hand (`hold = true`) and tie the string at its tip, clear of the face.
    - Front-view "point" puts the hand at about (0.42 m screen-right, 1.47 m up) for an adult.
    - A kid's held hand is at about (0.2 forward, 0.7 up).
  - **Someone working at a bench or table** (stacking discs, pushing a magnet into a coil) reads only in profile. Use
    `stand(..., { mode: "stand" }, 1, { mode: "push", pose }, faceTo(cam, P, target))`. A front pose beside the prop
    looked bored, and a table leg between the legs read as a third leg.
  - Amber held at mouth height reads as eating. Hold it at the chest (`prop: "hands"`, about 1.0 m).
  - A beard the same colour as the hair closes the face into a balaclava. Go clean-shaven or use a contrasting beard.
  - Walking toward the camera reads as standing in a still (the verifier counted only 58 % walking). Lateral or 3/4
    walks read as walking.
  - A dissolve between two shots of characters on a bright ground leaves a ghost figure. Hard-cut there.
- **Black render from a CSS filter (Hubble, 2026-12-08).** A GSAP `filter: blur()` on `#world-stage` makes the stage the
  containing block of its `position: absolute; height: 100%` canvases. The stage had no size of its own (height 0), so
  the canvases collapsed to 0 px and all six chunks (four hours) came out black. The stills harness looked fine.
  - Always give the stage a box: `#world-stage { position: absolute; inset: 0; }`.
  - Run `snapshot --at <t>` through the CLI after any composition-level CSS or filter change. The stills harness does
    not use the HyperFrames runtime.
  - Look at chunk 0 as soon as it finishes. `render_chunks.sh` now stops when a chunk is under 2 MB (a blank 10 s 2K
    chunk is about 300 KB).
