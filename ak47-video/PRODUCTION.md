# How an AK-47 fires — production package

Faceless 3D cutaway explainer of one firing cycle, in slow motion. Vertical 9:16, rendered at 2K
(1440 × 2560), 30 fps, 60 seconds on the design grid. The final length follows the recorded
voiceover plus a short tail: 58.5 s with the recorded voice (56.7 s of audio, speech ends at 55.9 s).

- **Tools:** built in HyperFrames, with Three.js as the 3D engine inside it (no Remotion).
- **Voiceover:** English, recorded by the producer in ElevenLabs (`assets/audio/voiceover.mp3`).
- **Sound:** full sound effects, no music.
- **Backdrop:** a real Poly Haven HDRI, a rocky desert hillside, in every shot. No empty void.
- **Scope:** a general "how it works" explanation, like a museum cutaway. It is not a guide to making,
  changing or repairing a weapon. No people, no targets, no brand marks.

## 1. The real mechanism (gas-operated, rotating bolt)

1. **Fire.** The trigger releases a spring-driven hammer. The hammer strikes the firing pin, the pin
   dents the primer, and the primer's flame lights the powder.
2. **Push.** The powder burns to hot gas at about 3,500 times air pressure. The gas pushes the bullet
   down the barrel. Spiral grooves (rifling) spin it about 3,000 times a second, which keeps it
   pointing forward.
3. **Gas system.** Once the bullet passes a small hole near the front of the barrel, some gas escapes
   through it into a cylinder above the barrel and pushes a piston back.
4. **Unlock and eject.** The piston is one piece with the bolt carrier. As the carrier moves back, an
   angled slot in it turns the bolt until its lugs leave their seats. The bolt then draws the empty
   case out, and a fixed ejector knocks it out of the side.
5. **Reload.** The carrier has squeezed a spring. The spring throws it forward again, the bolt pushes
   the next round out of the magazine into the chamber, and turns to lock. The hammer stays cocked.

The whole cycle takes about a tenth of a second, so it can repeat about 600 times a minute.

Simplifications, stated honestly:

- **A teaching model, not a drawing.** It was drawn by eye from how the mechanism works. Proportions are
  rounded; clearances, grooves and the gas port are exaggerated so they can be seen.
- **Trigger group:** reduced to a trigger and a hammer. The parts that hold and time the hammer are left
  out on purpose, and the script says only "It can repeat that".
- **Time:** each shot runs at its own slow-motion rate, from tens to thousands of times slower than
  life. Only the burst at the end is in real time (ten shots a second). The first shot (hook) is slowed too.
- **Order:** the gas port shot shows the bullet still in the barrel's front part when the piston starts,
  as in the real rifle. The bolt unlocks after the bullet has left.
- **Numbers:** round, typical values: 0.1 s a cycle, 3,500 × air pressure, 3,000 spins a second, about
  70 m of flight in 0.1 s, 600 rounds a minute.
- **Gas you can see:** the orange gas in the bore and cylinder is drawn. In a real barrel nobody sees it.
- **Section colours:** steel grey, carrier orange, bolt blue, brass yellow, bullet copper, wood tan.

## 2. Hook (under 8 words)

- **What happens inside an AK-47?** ← chosen, on screen from 0 to 3.2 s while the first line is spoken.
- One shot takes a tenth of a second.
- How does it reload itself?

## 3. Voiceover script — 161 words, 60 s

The design times are on the 60 s grid (`DESIGN_LINES` in `assets/scene/timeline.js`). The read does
not have to hit them: the film is retimed to the voice (section 8). "Recorded" is where each line starts in
the producer's voiceover.

| Design | Recorded | Line |
|---|---|---|
| 0:00.0 | 0:00.1 | Here's what happens inside an AK-47 when it fires. |
| 0:03.2 | 0:04.5 | One shot takes a tenth of a second, so let's slow it way down. |
| 0:08.2 | 0:09.5 | A cartridge sits locked in the chamber: a bullet, some powder, and a primer. |
| 0:13.2 | 0:14.5 | Pull the trigger, and a hammer swings up into the firing pin. |
| 0:17.5 | 0:18.1 | The pin hits the primer, and its spark lights the powder. |
| 0:21.4 | 0:21.5 | Burning powder turns into hot gas, and that gas shoves the bullet forward. |
| 0:26.0 | 0:26.4 | Spiral grooves in the barrel make it spin, so it flies straight. |
| 0:30.3 | 0:30.2 | Partway down the barrel, some gas escapes through a small hole and pushes a piston back. |
| 0:36.0 | 0:35.6 | The piston drives the bolt carrier, which twists the bolt until it unlocks. |
| 0:40.6 | 0:39.9 | The bolt pulls out the empty case and kicks it out the side. |
| 0:45.1 | 0:43.3 | Then a spring throws everything forward, and the next round slides in. |
| 0:49.4 | 0:47.9 | By now, the bullet is already about seventy meters away. |
| 0:52.9 | 0:51.8 | That was one shot. It can repeat that ten times a second. |

Copy-paste for the voice tool (the name is spelled out so the tool reads it in English):

```
Here's what happens inside an A K forty-seven when it fires. One shot takes a tenth of a second, so let's slow it way down. A cartridge sits locked in the chamber: a bullet, some powder, and a primer. Pull the trigger, and a hammer swings up into the firing pin. The pin hits the primer, and its spark lights the powder. Burning powder turns into hot gas, and that gas shoves the bullet forward. Spiral grooves in the barrel make it spin, so it flies straight. Partway down the barrel, some gas escapes through a small hole and pushes a piston back. The piston drives the bolt carrier, which twists the bolt until it unlocks. The bolt pulls out the empty case and kicks it out the side. Then a spring throws everything forward, and the next round slides in. By now, the bullet is already about seventy meters away. That was one shot. It can repeat that ten times a second.
```

## 4. Master frame (replaces the AI image prompt)

No image or video model makes any of the frames: every frame is rendered from the 3D scene.

**Master frame: shot 2, "slice", at 0:07.2.** The rifle rests on two slim olive steel stands on old
military crates, in front of a sunlit rocky hillside. The near half is cut away: receiver, barrel,
magazine, wood and gas tube show their section colours, with the action inside.

For a thumbnail or cover made outside this project, an image prompt in the same look:

> Photorealistic 3D cutaway render of a generic wood and steel rifle resting on two slim olive metal
> stands on an old military crate, near side removed like a museum cutaway model, bolt carrier, spring,
> cartridge in the chamber and stacked cartridges in the curved magazine clearly visible inside, sunlit
> rocky desert hillside in soft focus behind, centered, vertical 9:16, ultra detailed, no people, no text

Negative prompt: `no hands, no people, no text, no watermark, no logo, no brand name, no blood, no target, no extra objects, no deformed parts, no cartoon style`

## 5. Shots (13 shots, one camera move each, hard cuts)

The times are on the design grid. After recording, key beats are pinned to words (for example the
bolt's unlock clack on "unlocks", the case leaving on "kicks", the counter's 70 m on "seventy", the
burst on "ten").

| # | Time | Shot | What happens | Sound (section 7) |
|---|---|---|---|---|
| 1 | 0:00–0:03.2 | Hook | Three-quarter view of the rifle; one slow-motion shot: muzzle flash, smoke, recoil, the case flies out. Title "What happens inside an *AK-47*?" | slowed shot with echo, bullet whip, case ping |
| 2 | 0:03.2–0:08.2 | Slice | The camera comes round to the side; an X-ray plane sweeps through and the near half disappears; "1 shot = *0.1 second*" | slowing clock ticks, scan sweep |
| 3 | 0:08.2–0:13.2 | Cartridge | Push in on the chambered cartridge: bullet, powder grains, primer light up in turn | glints, powder rattle, pops |
| 4 | 0:13.2–0:17.5 | Trigger | The trigger turns, the hammer is freed and swings up | spring creak, click, whoosh, clack |
| 5 | 0:17.5–0:21.4 | Primer | The hammer drives the pin into the primer; its flame jets into the powder | clack, snap, fizz |
| 6 | 0:21.4–0:26.0 | Burn | The fire spreads through the grains, the case fills with glowing gas, the bullet is shoved into the barrel; "*3,500×* air pressure" | crackle, rising roar, boom |
| 7 | 0:26.0–0:30.3 | Rifling | The camera rides with the bullet as it spins along the grooves; "*3,000* spins a second" | whirr that turns with the bullet |
| 8 | 0:30.3–0:36.0 | Port | The gas passes the small hole, rushes up it into the cylinder and shoves the piston | hiss, thump, steel slide |
| 9 | 0:36.0–0:40.6 | Unlock | The carrier slides back and turns the bolt until its lugs are free; "*Unlocked*" | slide, ratchet, heavy clack |
| 10 | 0:40.6–0:45.1 | Eject | The bolt draws the case from the chamber and it tumbles out in a wisp of smoke | scrape, brass ping, tumbling air |
| 11 | 0:45.1–0:49.4 | Feed | The squeezed spring lets go; the bolt strips the top round and pushes it home; the bolt locks | spring zing, slide, lock clack |
| 12 | 0:49.4–0:52.9 | Flight | The bullet in the air with its shock cones and wake; the counter runs 0 → 70 m; "after *0.1 second*" | supersonic wind |
| 13 | 0:52.9–1:00 | Burst | The rifle closes, the camera swings back to the first view, and an 18-round burst runs in real time; "*600* rounds a minute". The last frame matches the first, so the video loops | reverse sweep, burst at 10 a second, echo, cases tinkling |

On-screen part labels: Bullet, Powder, Primer, Trigger, Hammer, Firing pin, Grooves, Gas port,
Piston, Bolt carrier, Bolt, Empty case, Spring, Next round.

## 6. Voiceover settings

- **Tool:** ElevenLabs, or any voice tool. The same voice as the earlier films keeps the series consistent.
- **Voice:** a calm adult voice, documentary tone, curious, never excited about the weapon itself.
- **Pace:** about 160 words a minute. One MP3 for the whole script, about 60 s (55–65 s is fine).
- **Pauses:** a short pause after the hook line, and after "That was one shot."
- **Emphasis:** lean a little on "slow", "hot gas", "spin", "twists" and "ten times a second".
- **Name:** type "A K forty-seven", not "AK-47". In the first recording the voice tool read the digits in
  Indonesian ("empat puluh tujuh"). The first line has no caption (the title carries it), so a new take of that
  one sentence, up to 4.3 s long, can replace it in the audio without rendering the picture again.
- **File:** name it anything; it goes to `assets/audio/voiceover.mp3`.

## 7. Edit and sound (in HyperFrames instead of CapCut)

1. The voiceover goes on the timeline first. Shots, events, labels and sounds follow its word timings.
2. Each shot starts on its line. Reveals land on the named word.
3. Push-ins are camera moves in the 3D scene, not zooms on the picture.
4. Burned-in captions: **always one line, low on the screen, centred on the frame**.
   - 41 cards of 2 to 5 words, cut by hand at phrase breaks (`CAPTIONS` in `assets/scene/script.js`).
     `tools/overlays.mjs` measures each card with the caption font's real widths: the widest is 851 px of the 868 px allowed.
   - Inter ExtraBold 64 px, white, on a quiet dark rounded bar, so the words read the same over brass, steel and
     sand. Typographic apostrophes; no comma, colon or full stop at the end of a card.
   - One card replaces the next without a blink, and the last one leaves 0.7 s after the voice, so the film ends on
     a clean frame.
   - The bar runs from y 1560 to y 1654 at 2K, above the apps' own caption area. Every part label stays above it.
5. **Full sound effects, no music.** `tools/sfx.mjs` writes `assets/audio/sfx.mp3`; `tools/overlays.mjs`
   places it on the timeline. Every sound has a cause on screen and is computed from the same timeline
   the picture uses, so it stays in sync after a retime.
   - **Shots:** the hook's shot is stretched 2.6 times, with a tail that comes back off the hills. The burst
     runs at the real ten a second, each round with its own bolt clatter, then a long echo.
   - **Metal:** damped steel partials for trigger, hammer, pin, carrier, bolt and lock, each placed at the
     moment the parts touch.
   - **Fire and gas:** primer snap and fizz, crackling powder, the boom as the bullet moves, the hiss
     through the port, the thump on the piston.
   - **Brass:** the case pinging out, and cases tinkling on the stony ground after the burst.
   - **Bullet:** a whirr that pulses with the grooves it turns past, then supersonic wind in flight.
   - **X-ray, camera, desert:** scan sweeps, wind that follows the camera's speed, a swish on each cut, open wind.
   - **Hits:** pops on labels and cards and two bass impacts, from the HyperFrames sound library.
   - **Levels:** the voice always leads. Under it the bed sits near −25 LUFS and ducks about 9 dB under every
     word, 11 to 23 dB below the voice in every line (median per word). The burst holds back under the last
     words, then has the sound to itself.
   - **Cue sheet:** `assets/audio/sfx-cues.json`, 81 cues.
6. **Visual effects**, only in the materials pass:
   - muzzle flash, sparks and drifting smoke; rifle recoil and camera knock on every shot;
   - animated glowing gas in the case, bore, port and cylinder; primer jet and embers in the powder;
   - smoke wisp from the open chamber; shock cones, wake and streaked background for the bullet in flight;
   - the X-ray plane; lens punch and colour fringe on cuts and impacts (`assets/scene/lens.js`); bloom.
7. Export 1440 × 2560 (2K), 30 fps, H.264.

## 8. Timing to the voiceover, and rendering

After the voice arrives:

1. Put the MP3 at `assets/audio/voiceover.mp3`.
2. Transcribe it for word timings into `transcript.json` (`[{text, start, end}]`, seconds) with whisper.cpp
   and `base.en`: `./main -m ggml-base.en.bin -f vo16k.wav -ml 1 -sow -dtw base.en -ojf` on a 16 kHz mono WAV.
   Check the last words against the waveform: whisper tends to stretch the final word.
3. `node tools/retime.mjs` matches the 13 lines in `assets/scene/script.js` to the words and writes
   `assets/scene/vo-timing.js`. Numbers match whether whisper writes "seventy" or "70".
4. `node tools/sfx.mjs`, then `node tools/overlays.mjs`.
5. `npx hyperframes check`, then look at snapshots at the beats.

Render (2K, 30 fps):

```
HYPERFRAMES_NO_TELEMETRY=1 HYPERFRAMES_BROWSER_PATH="$PWD/tools/chrome-render.sh" \
  npx hyperframes render --fps 30 -q delivery -w 3 -o renders/ak47-explainer-2k.mp4
```

Then raise the mix to −15 LUFS, true peak −1.5 dBTP, for phones: re-encode only the audio with a
two-pass ffmpeg `loudnorm` and copy the video stream (commands in `engine-video/PRODUCTION.md`, section 8).

**Final film** (`renders/ak47-explainer-2k.mp4`; renders are not committed): 58.5 s, 1755 frames, H.264
1440 × 2560, 30 fps, about 121 MB, rendered in 24 min 29 s with 3 workers in a 4-core cloud container. After the
loudness pass the mix measures −15.0 LUFS with a true peak of −1.3 dBFS. A speech recogniser still reads
every line correctly from the finished mix, except the name in line 1 (section 6).

The full HyperFrames check passes with no errors. Its warnings, all reviewed:

- 6 captions hold a little under the checker's read floor: they follow the voice, which the viewer also hears;
- 3 wide captions cross the checker's own right-hand line for TikTok (x 1040). Centring was chosen over that line:
  the widest bar ends at x 1178 of 1440, left of where the app's buttons usually start;
- the renderer's KHR_parallel_shader_compile notice and the timeline-density lint note.

`review/storyboard-final.jpg` shows the film as rendered; `review/storyboard-60s.jpg` is the draft before the voice.

Notes:

- In Claude Code cloud containers, `tools/chrome-render.sh` lets HyperFrames use the container's faster
  SwiftShader build. On a machine with a real GPU, leave the variable out.
- `HYPERFRAMES_NO_TELEMETRY=1` keeps the CLI from sending usage data (the producer's choice).
- For a quick look in a browser, serve the folder and open `index.html?scale=0.4&pass=model`.

## 9. Caption and hashtags

- On-screen title: **What Happens Inside an AK-47?**
- Caption: One shot takes a tenth of a second. Here's everything that happens inside, slowed way down. Which part surprised you?
- Hashtags: #howitworks #3danimation #engineering #mechanism #slowmotion #cutaway #science #faktaunik
- Part 2 idea: how a revolver turns its cylinder, or how a nail gun uses gas in the same way.
- **Before posting, check the platform's firearms rules.** TikTok restricts content that shows firearms,
  and YouTube can limit the age range or ads on it. Keep the educational framing in the title and caption,
  and never link to sales, parts or modifications.

## 10. Build passes

The `pass` variable on `<html data-composition-variables>` chooses the pass: `blockout`, `model`,
`color`, `texture` or `materials` (default). Switch it in HyperFrames Studio, or with `?pass=` in a
browser. `review/passes-sheet.jpg` shows all five.

1. **Blockout** (`assets/scene/blockout.js`): grey primitives at real scale, laid out from `layout.js`.
2. **Model:** real geometry, built as closed solids so any cut shows a true section.
   - **Rifle** (`rifle.js`): stamped receiver with trunnion, ribbed dust cover, barrel with rifled bore, gas
     block and tube, front and rear sights, cleaning rod, muzzle nut, ribbed curved magazine with
     follower, wooden stock, grip and handguards, trigger guard and selector.
   - **Action** (`action.js`): bolt carrier with piston, rotating bolt with lugs and extractor, firing pin,
     trigger and hammer, recoil spring that closes and opens, cartridge with separate case, bullet, primer
     and 420 powder grains, stacked rounds in the magazine.
   - **Set** (`set.js`): two crates and two steel rests.
3. **Color:** flat base colours.
4. **Texture:** Poly Haven wood for the furniture; the crate's own textures.
5. **Materials:** blued and bright steel, brass, copper, oiled wood; HDRI reflections, sun with shadows, all effects.

## 11. Credits

From Poly Haven (all CC0):

| Asset | Type | Author | Used for |
|---|---|---|---|
| goegap | HDRI | Greg Zaal | desert backdrop, light and reflections |
| old_military_crate | 3D model | Jack Mavar | the crates under the rifle |
| wood_table_001 | texture | Dimitrios Savva (photography), Rico Cilliers (processing) | stock, grip, handguards |

Code (vendored under `assets/lib/`):

| Library | Licence | Used for |
|---|---|---|
| three.js r180 with its GLTFLoader, GroundedSkybox, HDRLoader and post-processing addons | MIT | 3D rendering |
| GSAP 3.13 | GreenSock standard licence (free) | title, label and caption motion |

Sound: synthesised in `tools/sfx.mjs`, plus `pop`, `impact-bass-1` and `impact-bass-2` from the
HyperFrames sound library (Pixabay Content License), read from the package at build time and not
stored here as loose files.

The rifle, the cartridges and the stands were modelled in code for this video; no weapon model was downloaded.
