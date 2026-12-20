# How a 1000cc motorcycle engine works — production package

Faceless 3D cutaway explainer. Vertical 9:16, rendered at 2K (1440 × 2560), 30 fps, 60 seconds on
the design grid (the final length follows the recorded voiceover plus a short tail).
Built in HyperFrames, with Three.js as the 3D engine inside it (no Remotion).
Voiceover: English, recorded later by the producer. Sound: full sound effects, no music.

## 1. The real mechanism (a generic 1000 cc inline-four superbike engine)

1. **Size.** Four cylinders, bore 76 mm × stroke 55 mm: each piston sweeps 249.5 cc, so the four
   together sweep 998 cc, "one litre" or "1000 cc".
2. **Four strokes, two crank turns per cycle.**
   - Intake: the piston moves down, the two intake valves open, and the injector sprays fuel into
     the air rushing in.
   - Compression: the valves close and the piston rises, squeezing the mix to about 1/13 of its
     volume (a compression ratio near 13 : 1 is typical for this class).
   - Power: the spark plug fires just before top dead centre. The burning gas pushes the piston down.
   - Exhaust: the two exhaust valves open and the rising piston pushes the burnt gas out into the header.
3. **Crank train.** Each piston drives a connecting rod. The four rods turn one crankshaft, whose
   crank pins are set so the cylinders fire in the order 1-2-4-3, one firing every 180° of crank.
4. **Valve train.** Two overhead camshafts (DOHC) open the 16 valves through bucket tappets. A chain
   from a sprocket on the crank drives them. They turn at half crank speed, so each valve opens once
   per four-stroke cycle.
5. **Drive line.** Crank → primary gear → wet clutch → six-speed gearbox → front sprocket → chain → rear wheel.
6. **The headline numbers.** At 12,000 rpm the crank turns 200 times a second.
   - Each piston goes up and down 200 times a second.
   - A four-cylinder four-stroke fires twice per crank turn: 2 × 200 = 400 firings a second.

Simplifications, stated honestly:

- The engine and the bike are generic: no make, model, logo or styling of a real product.
- The cutaways run in slow motion. The firing-order shot turns the crank at one turn a second so
  each firing can be seen. The rpm counter shows the real number while the picture stays slow.
  Only the sound runs at real speed in the rpm shot.
- Gas, fuel mist, flame and the swept-volume columns are colour illustrations of what happens
  inside a closed metal engine. Real combustion is not visible like this.
- Valve timing is simplified: each valve opens over 200° of crank with no overlap. Ignition is
  shown at top dead centre, not a few degrees before it.

## 2. Hook (under 8 words)

- **This engine fires 400 times a second.** ← chosen (on screen 0–2.8 s)
- What really happens inside a 1000cc engine?
- One litre, four pistons, twelve thousand rpm.

## 3. Voiceover script — 167 words, 60 s designed, 65.4 s recorded

"Design" is where each line starts on the 60 s design grid (`DESIGN_LINES` in
`assets/scene/timeline.js`). "Recorded" is where it starts in the voiceover (ElevenLabs, 65.4 s;
the film runs 66.5 s). The whole film is retimed to the voice (section 8), so the read did not
have to hit the design times.

| Design | Recorded | Line |
|---|---|---|
| 0:00.0 | 0:00.1 | This engine fires four hundred times a second. |
| 0:02.8 | 0:03.5 | Let's cut it open and see how. |
| 0:05.2 | 0:05.5 | One thousand cc means the four pistons together sweep one litre. |
| 0:09.0 | 0:10.1 | Every cylinder repeats four strokes. |
| 0:11.0 | 0:12.7 | Intake: the piston drops, the intake valves open, and fuel and air rush in. |
| 0:16.0 | 0:18.4 | Compression: the valves shut, and the piston squeezes the mix about thirteen times smaller. |
| 0:20.9 | 0:24.3 | Power: the spark plug fires, and burning gas slams the piston down. |
| 0:25.2 | 0:29.3 | Exhaust: the piston rises and pushes the hot gas out the pipe. |
| 0:29.4 | 0:33.8 | Each piston pushes a connecting rod, and the rods spin the crankshaft. |
| 0:33.6 | 0:38.0 | Up top, two camshafts open each valve right on time, driven by a chain from the crank. |
| 0:39.1 | 0:43.8 | The cylinders take turns, one, two, four, three, so a power stroke lands every half turn. |
| 0:44.6 | 0:50.6 | At twelve thousand rpm, each piston goes up and down two hundred times a second. |
| 0:49.9 | 0:56.5 | The crank feeds the clutch and gearbox, and a chain turns the rear wheel. |
| 0:54.6 | 1:00.8 | Four hundred fires a second, all to turn one wheel. |

Copy-paste for the voice tool:

```
This engine fires four hundred times a second. Let's cut it open and see how. One thousand cc means the four pistons together sweep one litre. Every cylinder repeats four strokes. Intake: the piston drops, the intake valves open, and fuel and air rush in. Compression: the valves shut, and the piston squeezes the mix about thirteen times smaller. Power: the spark plug fires, and burning gas slams the piston down. Exhaust: the piston rises and pushes the hot gas out the pipe. Each piston pushes a connecting rod, and the rods spin the crankshaft. Up top, two camshafts open each valve right on time, driven by a chain from the crank. The cylinders take turns, one, two, four, three, so a power stroke lands every half turn. At twelve thousand rpm, each piston goes up and down two hundred times a second. The crank feeds the clutch and gearbox, and a chain turns the rear wheel. Four hundred fires a second, all to turn one wheel.
```

## 4. Master frame (replaces the AI image prompt)

Nothing is generated by an image or video model: every frame is rendered from the 3D scene.
The master frame is shot 1:

- **Subject:** a generic naked sport bike seen from the front left on a dark asphalt studio floor.
  It has a teal tank, black twin-spar frame, upside-down fork, a single LED bar headlight and
  four gold-tinted headers curving under the engine.
- **Camera:** pushes in on the engine.
- **Title:** sits in the top safe zone.

From shot 2, an X-ray plane sweeps across the bike. Every later shot opens the engine with a clean
section cut:

- cut faces are painted brick red;
- piston faces are cream;
- the cut-away parts stay as a faint glass ghost.

## 5. Shots (14 shots, one camera move each, hard cuts)

Times are on the design grid. Key beats are pinned to words after recording:

- the intake valves open on "valves";
- the spark fires on "fires";
- cylinders 1, 2, 4 and 3 flash on "one, two, four, three";
- the drive-line glow reaches the clutch, gearbox, chain and wheel on those words.

| # | Time | Shot | What happens | Sound (built, see section 7) |
|---|---|---|---|---|
| 1 | 0:00–0:02.8 | Hook | Whole bike, push-in on the engine; title on screen | engine rev blip + bass impact |
| 2 | 0:02.8–0:05.2 | X-ray slice | A cutting plane sweeps across the bike and opens the engine | engine fades, scanner sweep |
| 3 | 0:05.2–0:09.0 | 1000 cc | Front cut of all four cylinders; the crank turns once and each bore fills with a glowing swept-volume column; "250 cc" ×4 then "4 × 250 cc = 1000 cc" | valve ticks, chain rattle, pops |
| 4 | 0:09.0–0:11.0 | Four strokes | Side cut through cylinder 1 | swish, pop |
| 5 | 0:11.0–0:16.0 | Intake | Piston drops, intake valves open, blue fuel–air mist and injector spray flow in | intake rush, injector pulses |
| 6 | 0:16.0–0:20.9 | Compression | Valves shut, mist squeezed and brightening; "squeezed 13 : 1" | valve tick, rising squeeze |
| 7 | 0:20.9–0:25.2 | Power | Spark flash, flame fills the chamber, piston slammed down | spark snap + deep boom, burn rumble |
| 8 | 0:25.2–0:29.4 | Exhaust | Exhaust valves open, brown gas pushed out through the port and header | exhaust rush through the pipe |
| 9 | 0:29.4–0:33.6 | Rods and crank | Front cut close on pistons, rods and crankshaft turning | a soft firing thump each half turn |
| 10 | 0:33.6–0:39.1 | Camshafts and chain | Over the head from the chain end: cams, buckets, cam chain down to the crank | valve ticks, chain rattle, thumps |
| 11 | 0:39.1–0:44.6 | Firing order | Cylinder numbers 1–4; each flashes and lights up as it fires, 1-2-4-3 | a louder thump on each firing |
| 12 | 0:44.6–0:49.9 | 12,000 rpm | Counter climbs 1,200 → 12,000; "200 up-and-downs a second" | real-time engine winds up to a 400 Hz scream |
| 13 | 0:49.9–0:54.6 | Power path | Engine turns to glass; clutch, gearbox, chain and rear wheel glow in turn | clutch clunk, gear click-clunk, chain, tyre |
| 14 | 0:54.6–1:00 | Close it up | The cut closes back into the whole bike; engine winds down and stops | wind-down, ignition off on the bass impact |

On-screen part labels: 250 cc, Intake valves, Spark plug, Exhaust valves, Piston, Connecting rod,
Crankshaft, Camshafts, Cam chain, cylinder numbers 1–4, Clutch, Gearbox, Chain.
Title cards: the four stroke names with numbers, 4 × 250 cc = 1000 cc, squeezed 13 : 1, Firing order 1 · 2 · 4 · 3,
the rpm counter, 200 up-and-downs a second.

## 6. Voiceover settings

- ElevenLabs (or any voice tool), English, one MP3 for the whole script, about 60 s
  (around 165 words a minute).
- Read the numbers as written: "four hundred", "thirteen", "twelve thousand rpm".
- Leave a short pause after "Let's cut it open and see how."
- Read "one, two, four, three" evenly, about half a second apart: the cylinder flashes are pinned to these words.
- Name the file anything. It goes to `assets/audio/voiceover.mp3`. The film is retimed to the voice,
  never the other way (section 8).

## 7. Edit and sound (in HyperFrames instead of CapCut)

1. The voiceover goes on the timeline first. Shots, events, labels and sounds follow its word timings.
2. Each shot starts on its line. Reveals land on the named word.
3. Push-ins are camera moves in the 3D scene, not zooms on the picture.
4. Burned-in captions (added once the voice exists):
   - bold white with a dark outline, up to 4 words a card;
   - inside the TikTok / Reels / Shorts safe zone (y 384–1664 at 2K).
5. **Full sound effects, no music.** `tools/sfx.mjs` writes `assets/audio/sfx.mp3`, and
   `tools/overlays.mjs` places it on the timeline as one clip. Every sound has a cause on screen
   and is computed from the same crank angle and camera the picture uses, so it stays in sync
   after a retime. The layers:
   - **Engine:** synthesised from rpm, one exhaust pulse per firing. It plays in the hook (rev
     blip), in the 12,000 rpm shot (in step with the counter, ending in a 400 Hz scream), in the
     power path, and in the wind-down.
   - **Mechanism:** valve ticks at the exact crank angles where valves open and seat, a chain
     rattle whose rate follows the crank, intake rush, injector pulses, the compression squeeze,
     spark snap + combustion boom, exhaust rush, and a thump for every firing in the running cutaways.
   - **Foley:** the X-ray scan sweep, clutch clunk, gear shift, drive chain and tyre roll.
   - **Air:** wind that follows the camera's speed and pans with its motion, plus a soft swish on each cut.
   - **Room tone:** a very low floor between sounds.
   - **Hits:** pops on labels and cards and two bass impacts (hook, payoff), from the HyperFrames
     sound library (Pixabay Content License).
   - **Levels:** measured, not guessed. On its own the bed sits at −17 LUFS integrated with peaks
     at −3 dBFS. With a voiceover, re-running `tools/sfx.mjs` lowers it to −20 LUFS and ducks it
     about 7 dB under every word.
   - **Cue sheet:** `assets/audio/sfx-cues.json` lists every placed sound with its time.
6. **Visual effects.** All are computed from the timeline, like the sound, so they stay in sync
   after a retime. They appear only in the materials pass (the final look):
   - **Camera shake:** a fine engine vibration during the opening rev, the 12,000 rpm climb, the
     power path and the wind-down; a knock on the combustion boom, on each firing in the
     firing-order shot, on the opening bass hit and when the ignition cuts out.
   - **Lens punch:** on every cut and impact, a 3 % zoom kick with a colour fringe that dies away in
     about a tenth of a second (`assets/scene/lens.js`).
   - **Flashes:** a warm flash on the combustion boom and the ignition cut, a cool one as the X-ray
     scan starts.
   - **Ignition burst:** at the spark, a thin shock front grows from the plug tip and 40 sparks fly
     out and die within 0.3 s (`assets/scene/gas.js`).
   - **Header heat:** the exhaust headers glow orange from the port down. They are hot in the hook,
     heat up as the exhaust gas passes in the exhaust stroke, and cool after the ignition cuts out.
   - **Speed blur:** a radial blur centred on the crank as the counter climbs to 12,000 rpm, which
     eases off so the pistons read while "200 up-and-downs" is on screen; a lighter one in the
     opening rev.
   - **Text:** "400 times" throbs with the opening rev; the rpm number glows hotter and shivers as
     it climbs.
   - **Vignette:** a soft darkening of the frame edges throughout.
7. Export 1440 × 2560 (2K), 30 fps, H.264.

## 8. Timing to the voiceover, and rendering

The shots, events, labels and cards are designed on a 60 s grid in `assets/scene/timeline.js`
(`DESIGN_SHOTS`, `DESIGN_EV`, `DESIGN_TAGS`, `DESIGN_CARDS`, and the crank angle `crankAt`). They
are warped onto the voice:

- each script line's design start is pinned to the moment that line starts in the recording;
- 18 beats are pinned to single words (`buildPins`).

Captions are cut from the words themselves, up to 4 words a card. The timings come from the
recording, the words from the script: `tools/retime.mjs` pairs them one to one, so a word whisper
mishears ("rod spins", "clutch in gearbox") still reads as written.

After the voice arrives:

1. Put the MP3 at `assets/audio/voiceover.mp3`.
2. Transcribe it for word timings into `transcript.json` (`[{text, start, end}]`, seconds).
   - This repo has whisper.cpp under `remotion-video/whisper.cpp` (models are not committed).
   - Run `./main -m ggml-base.en.bin -f vo16k.wav -ml 1 -sow -dtw base.en -ojf` on a 16 kHz mono
     WAV, then keep each segment's text and start/end. The base.en model takes about 10 minutes on
     a 4-core cloud container; medium.en did not finish in 30. The script is known, so the smaller
     model's word timings are enough.
   - Check the last words against the waveform: whisper tends to stretch the final word past the
     end of the speech.
3. `node tools/retime.mjs`: matches the 14 lines in `assets/scene/script.js` to the words and writes
   `assets/scene/vo-timing.js`.
4. `node tools/sfx.mjs`: rebuilds the sound bed on the new timing, ducked under the voice.
5. `node tools/overlays.mjs`: rewrites the sound and voice clips, captions, cards, labels and
   durations in `index.html`.
6. `npx hyperframes check`, then look at snapshots at the beats (`npx hyperframes snapshot --at …`).

Render (2K, 30 fps). The last render took 54 minutes for 66.5 s in a 4-core cloud container:

```
HYPERFRAMES_NO_TELEMETRY=1 HYPERFRAMES_BROWSER_PATH="$PWD/tools/chrome-render.sh" \
  npx hyperframes render --fps 30 -q delivery -w 3 -o renders/engine-1000cc-2k.mp4
```

The render's mix (voice + sound bed) came out at −17.1 LUFS, true peak −1.0 dBTP. For phones it
was raised to −15 LUFS, true peak −1.5 dBTP, by re-encoding only the audio (two-pass ffmpeg
`loudnorm`, measured values from the first pass; the video stream is copied, not re-encoded):

```
ffmpeg -i engine-1000cc-2k.mp4 -vn -af loudnorm=I=-15:TP=-1.5:LRA=11:print_format=json -f null -
ffmpeg -i engine-1000cc-2k.mp4 -map 0:v -map 0:a -c:v copy \
  -af "loudnorm=I=-15:TP=-1.5:LRA=11:measured_I=…:measured_TP=…:measured_LRA=…:measured_thresh=…:offset=…:linear=true,aresample=48000" \
  -c:a aac -b:a 256k -movflags +faststart engine-1000cc-2k.loud.mp4
```

Notes:

- In Claude Code cloud containers, `tools/chrome-render.sh` lets HyperFrames use the container's
  faster SwiftShader build. The pictures are identical. On a machine with a real GPU, leave the variable out.
- `HYPERFRAMES_NO_TELEMETRY=1` keeps the CLI from sending usage data (the producer's choice).
- For a quick look in a browser, serve the folder and open `index.html?scale=0.4&pass=model`:
  - `scale` shrinks the drawing buffer;
  - `pass` picks a build pass.

## 9. Caption and hashtags

- On-screen title: **How a 1000cc Engine Works**
- Caption: 400 tiny explosions every second, all to turn one wheel. Which stroke surprised you?
- Hashtags: #howitworks #3danimation #motorcycle #superbike #engine #engineering #inlinefour #faktaunik
- Part 2 idea: how the gearbox changes gear without stopping the engine.

## 10. Build passes

The `pass` variable on `<html data-composition-variables>` chooses which pass the composition
renders: `blockout`, `model`, `color`, `texture` or `materials`. The default is `materials`, the
finished look. Switch it in HyperFrames Studio's variables panel, or with `?pass=` in a browser.
Every pass uses the same cameras and section cuts. Titles, labels, gas and flames show only in
the `materials` pass.

1. **Blockout.** Grey primitives at real scale (`assets/scene/blockout.js`) laid out from
   `assets/scene/layout.js`:
   - the engine castings, cut open like the finished model, with pistons that already move with the crank;
   - wheels, fork, frame spars, tank, seat, tail, swingarm, chain and radiator.

   Review: `review/passes-sheet.jpg`, row 1.
2. **Model.** Every part rebuilt in detail. Real geometry, not textures:
   - Engine (`assets/scene/engine.js`, with the CSG library below):
     - cylinder block with four bores and a cam-chain tunnel;
     - cylinder head with pent-roof chambers, intake and exhaust ports, valve guides, bucket
       bores, plug wells and cam bores;
     - cam cover and coil packs; crankcase with sump; bulkheads; gearbox case; clutch and stator covers;
     - forged-style crankshaft with webs and pins, rods, pistons with wrist pins;
     - 16 valves with buckets, retainers and springs;
     - two camshafts whose lobes match the valve-lift curve exactly;
     - cam chain on its sprockets;
     - primary gear, clutch basket, two gearbox shafts with six gear pairs, front sprocket;
     - throttle bodies with injectors and fuel rail; four headers.
   - Bike (`assets/scene/bike.js`):
     - tyres with tread, five-split-spoke rims, discs and calipers;
     - upside-down fork, clamps and clip-ons;
     - twin-spar frame and subframe; swingarm, shock and spring;
     - tank, seat, tail and nose, LED bar; radiator; exhaust link and muffler;
     - drive chain on its sprockets.

   Review row 2.
3. **Color.** Flat base colours:
   - aluminium castings, dark cam and clutch covers;
   - steel crank, rods and gears; polished journals; bronze-tinted exhaust valves and headers;
   - teal paint, black frame, rubber tyres, leather seat;
   - cut faces brick red, piston cut faces cream.

   Review row 3.
4. **Texture.**
   - Poly Haven textures (below) for the road, seat, plastics and the cast-metal grain of the engine.
   - Tyre tread and the radiator core are drawn in code.

   Review row 4.
5. **Materials.**
   - PBR: clearcoat metallic paint, satin and polished steels, cast aluminium, rubber, leather,
     glass ghosts.
   - Emissive mist, flame, spark and swept-volume effects with a little bloom.
   - Lit by a Poly Haven studio HDRI plus a key, rim and fill light.

   Review row 5 and `review/storyboard-60s.jpg` (all 14 shots on the design timing).
   `review/storyboard-final.jpg` has 15 frames taken from the final render, on the voiceover timing.

## 11. Credits

Textures and lighting (CC0, Poly Haven):

| Asset | Type | Author | Used for |
|---|---|---|---|
| asphalt_pit_lane | texture | Dimitrios Savva | studio floor |
| fabric_leather_02 | texture | Rob Tuytel | seat |
| rubberized_track | texture | Charlotte Baglioni | plastics, tyre grain |
| white_stucco | texture | Amal Kumar | cast-metal grain on the engine castings |
| studio_small_08 | HDRI | Sergej Majboroda | reflections and ambient light |

Code (vendored under `assets/lib/`):

| Library | Licence | Used for |
|---|---|---|
| three.js r180 | MIT | 3D rendering |
| three-bvh-csg 0.0.19 (Garrett Johnson) | MIT | cutting ports, chambers and bores into the head (CSG) |
| three-mesh-bvh 0.10.1 (Garrett Johnson) | MIT | required by three-bvh-csg |
| GSAP 3.13 | GreenSock standard licence (free) | title, label and caption motion |

Sound:

- **Synthesised in `tools/sfx.mjs`:** all engine, mechanism, foley, air and room-tone sounds.
- **HyperFrames sound library:** `pop`, `impact-bass-1`, `impact-bass-2`, under the Pixabay Content
  License (commercial use allowed inside the video). They are read from the HyperFrames package at
  build time and are not stored in this repo as loose files.

All geometry was modelled in code for this video: no 3D model files were downloaded.
