# How a home air conditioner works — production package

Faceless 3D cutaway explainer of a wall-mounted split AC. Vertical 9:16, rendered at 2K
(1440 × 2560), 30 fps, 60 seconds on the design grid. The final length follows the recorded
voiceover plus a short tail: 55.3 s with the recorded voice (54.1 s of audio, speech ends at 53.4 s).

- **Tools:** built in HyperFrames, with Three.js as the 3D engine inside it (no Remotion).
- **Voiceover:** English, recorded by the producer in ElevenLabs (`assets/audio/voiceover.mp3`).
- **Sound:** full sound effects, no music.
- **Backdrops:** real Poly Haven HDRIs, a living room and a sunny courtyard, not an empty dark void.

## 1. The real mechanism (a generic inverter split AC, cooling mode)

1. **Indoor unit: the evaporator.** A cross-flow fan pulls warm room air (about 27 °C) through the
   filter and across a coil of copper tubes threaded through thin aluminium fins.
   - Inside the tubes, refrigerant at low pressure boils at about 5 °C.
   - Boiling takes in heat (latent heat), so the air leaves at about 13 °C.
   - Water vapour condenses on the cold fins, runs into the drain pan and leaves through the drain hose.
2. **Suction line.** The refrigerant, now a cool low-pressure gas, leaves through the thicker,
   insulated pipe. The pipe runs through the wall to the outdoor unit.
3. **Compressor.** A rotary compressor squeezes the gas. Its pressure rises, and its temperature rises
   to about 80 °C, hotter than the outside air (35 °C on a hot day). Heat only flows from hot to
   cold, so the gas has to be hotter than the outside air to give up its heat.
4. **Condenser.** In the outdoor coil, an axial fan blows outside air across the hot gas.
   - The gas gives up the heat it took from the room plus the compressor's work.
   - It condenses back to a liquid at about 45 °C.
5. **Expansion valve.** The liquid is forced through a tiny orifice. In inverter units this is an
   electronic expansion valve: a stepper-driven needle in the outdoor unit.
   - The pressure drops, part of the liquid flashes to vapour, and the mix turns cold (about 5 °C).
   - It flows back indoors through the thinner liquid pipe, and the loop starts again.
6. **Inverter.** The inverter board changes the compressor's drive frequency to match the heat
   load. It runs fast (about 90 Hz) to pull the room down, then slow (about 35 Hz) to hold the set
   temperature, instead of switching the compressor on and off.

Simplifications, stated honestly:

- The units are generic: no make, model, logo or styling of a real product.
- **Temperatures:** typical round values for R32 on a 35 °C day. Real values depend on the unit,
  the refrigerant and the weather.
- **Slow motion:** fans, the compressor roller and the refrigerant dashes run far slower than the
  real thing, so they can be followed by eye. The Hz counter shows the real number. The
  compressor's hum in the sound follows that number.
- **Colours:** coloured flow lines, dots and glows illustrate refrigerant, air and heat. You can't
  see them in a real unit.
  - blue = cold liquid
  - cyan = cool gas
  - red / orange = hot gas and heat
  - amber = warm liquid
- **The house:** the wall and floor are a cutaway slice of a house. The indoor unit hangs on the room
  side and the outdoor unit stands on concrete blocks in the yard.

## 2. Hook (under 8 words)

- **Your AC doesn't make cold air.** ← chosen. It is the first voice line and the title from 0 to 2.7 s.
- Where does your room's heat actually go?
- Your AC is a heat mover.

## 3. Voiceover script — 158 words, 60 s

The design times are on the 60 s grid (`DESIGN_LINES` in `assets/scene/timeline.js`). The read
did not have to hit them: the whole film is retimed to the voice (section 8). "Recorded" is where
each line starts in the producer's voiceover.

| Design | Recorded | Line |
|---|---|---|
| 0:00.0 | 0:00.1 | Your air conditioner doesn't make cold air. |
| 0:02.7 | 0:02.8 | It moves heat from your room to the outside. |
| 0:06.0 | 0:05.8 | Let's open it up and follow the heat. |
| 0:09.0 | 0:08.1 | A fan pulls warm room air across a cold metal coil. |
| 0:13.1 | 0:11.8 | Inside, a refrigerant boils just above freezing and soaks up the heat. |
| 0:17.5 | 0:16.4 | The air leaves cool, and its moisture drips away as water. |
| 0:21.6 | 0:20.2 | Now a gas, it carries that heat outside through the thicker pipe. |
| 0:26.0 | 0:24.3 | The compressor squeezes it, so it gets hotter than the air outside. |
| 0:30.4 | 0:28.2 | In the outdoor coil, a fan blows the heat away, and the gas turns back to liquid. |
| 0:36.6 | 0:33.2 | Then it squeezes through a tiny valve, the pressure drops, and it turns cold again. |
| 0:42.1 | 0:38.4 | Back inside, it's ready to soak up more heat. |
| 0:45.4 | 0:41.5 | That's why the outdoor unit blows hot air. It's your room's heat. |
| 0:49.9 | 0:45.6 | An inverter speeds the compressor up or down to hold your temperature. |
| 0:54.4 | 0:49.5 | Your AC never made cold. It just moved the heat outside. |

Copy-paste for the voice tool:

```
Your air conditioner doesn't make cold air. It moves heat from your room to the outside. Let's open it up and follow the heat. A fan pulls warm room air across a cold metal coil. Inside, a refrigerant boils just above freezing and soaks up the heat. The air leaves cool, and its moisture drips away as water. Now a gas, it carries that heat outside through the thicker pipe. The compressor squeezes it, so it gets hotter than the air outside. In the outdoor coil, a fan blows the heat away, and the gas turns back to liquid. Then it squeezes through a tiny valve, the pressure drops, and it turns cold again. Back inside, it's ready to soak up more heat. That's why the outdoor unit blows hot air. It's your room's heat. An inverter speeds the compressor up or down to hold your temperature. Your AC never made cold. It just moved the heat outside.
```

## 4. Master frame (replaces the AI image prompt)

No image or video model makes any of the frames: every frame is rendered from the 3D scene.

**Master frame: shot 2, "outside".**

- **Subject:** a cutaway slice of a house wall, seen end-on, so the wall's section (brick core between
  two plaster coats) runs up the middle of the frame.
  - Left: a white wall-mounted indoor unit on the beige room-side plaster, above a laminate floor.
  - Right: a white outdoor unit with a round fan grille, on two concrete blocks on brick pavers.
  - Two copper pipes, a drain hose and a cable run from the indoor unit through the wall and down
    to the outdoor unit's valves.
- **Background:** the sunny courtyard HDRI.

From shot 3 on, an X-ray plane slices the house and both units open:

- cut faces show their section colours: brick, plaster, steel and copper;
- the refrigerant inside each cut tube shows as a coloured disc.

For a thumbnail or cover made outside this project, an image prompt in the same look:

> Photorealistic 3D cutaway render of a white wall-mounted split air conditioner and its outdoor
> unit, a slice of house wall cut open between them, copper refrigerant pipes running through the
> wall, glowing blue cold refrigerant in the indoor coil and glowing red hot gas in the outdoor
> coil, warm living room on the left, sunny courtyard on the right, soft daylight, centered,
> vertical 9:16, ultra detailed, no people, no text

Negative prompt: `no hands, no people, no text, no watermark, no logo, no brand name, no extra objects, no deformed parts, no cartoon style`

## 5. Shots (14 shots, one camera move each, hard cuts)

The times are on the design grid. After recording, key beats are pinned to words:

- the coil turns blue on "cold";
- heat sinks into the tubes on "soaks";
- drips start on "moisture";
- the gas glows red on "hotter";
- the condenser blows heat on "blows";
- the coil turns amber on "liquid";
- the needle opens on "tiny";
- the pressure drops on "pressure";
- the tube turns blue on "cold";
- the heat card lands on "It's";
- the inverter slows on "up" and settles on "hold".

| # | Time | Shot | What happens | Sound (section 7) |
|---|---|---|---|---|
| 1 | 0:00–0:02.7 | Hook | Indoor unit on the room wall, cool air streaming from the louver; title "Your AC doesn't make *cold air*." | remote beep, fan hum, bass impact |
| 2 | 0:02.7–0:06.0 | Outside | The whole slice: indoor unit, wall, outdoor unit. Orange heat dots travel from the room through the wall and out of the outdoor unit | heat rush panned room → outside |
| 3 | 0:06.0–0:09.0 | X-ray | A cutting plane sweeps across the house and both units, and the refrigerant loop lights up | scan sweep, rising shimmer |
| 4 | 0:09.0–0:13.1 | Intake | Section of the indoor unit: warm orange air drawn through the grille and filter, across the three-slab coil, by the cross-flow fan; the coil turns blue | air rush, icy glints, pops |
| 5 | 0:13.1–0:17.5 | Boil | Close on the cut tubes: blue refrigerant, bubbles forming; orange heat from the air sinks into the tubes; "Boils at 5 °C" | bubbles, warm swell |
| 6 | 0:17.5–0:21.6 | Cool | Cool blue air leaves past the louver; beads of water run down the coil into the drain pan; "Air out 13 °C" | cool air whoosh, one plink per drop |
| 7 | 0:21.6–0:26.0 | Suction | Through the cut wall: the thick pipe passes the sleeve, and the camera follows the cyan gas down the wall to the outdoor unit's valve | gas rush in the pipe, falling |
| 8 | 0:26.0–0:30.4 | Compressor | Top-down section of the rotary compressor: roller and vane turn, the gas pocket shrinks and heats up, the shell glows; "Hot gas 80 °C", "outside air 35 °C" | hum, squeeze, a discharge puff per turn, riser and whomp |
| 9 | 0:30.4–0:36.6 | Condenser | Section through the outdoor unit from the back: the fan pulls outside air through the L-shaped coil, hot red lines carry the heat out, the tubes turn amber; "Liquid again 45 °C" | outdoor fan whum, heat whoosh, condensing gurgle |
| 10 | 0:36.6–0:42.1 | Valve | Section of the expansion valve: the needle lifts, the liquid squeezes through the orifice and turns blue; "Pressure drops: 5 °C" | stepper ticks, hiss, downward rush and thump, icy glints |
| 11 | 0:42.1–0:45.4 | Back | The camera rises with the blue liquid up the thin pipe, through the wall, back to the indoor unit | rising flow in the pipe |
| 12 | 0:45.4–0:49.9 | Hot air | The outdoor unit from the front, fan turning, hot air blasting out; "That's *your room's heat*" | hot air blast |
| 13 | 0:49.9–0:54.4 | Inverter | Compressor section and inverter board: the counter falls 90 → 35 Hz and the motor and flows slow down; "Room 27 → 24 °C" | hum falls with the counter, drive whine, counter ticks |
| 14 | 0:54.4–1:00 | End | The cut closes and the camera pulls back to the whole slice | reverse sweep, bass impact on the payoff |

On-screen part labels: Fan, Cold coil, Refrigerant, Drain pan, Thick pipe, Compressor,
Condenser coil, Fan (outdoor), Expansion valve, Thin pipe, Inverter board.

## 6. Voiceover settings

- **Tool:** ElevenLabs, or any voice tool.
- **Voice:** a calm adult voice, documentary tone, slightly curious on the hook.
- **Pace:** about 160 words a minute. One MP3 for the whole script, about 60 s (55–65 s is fine).
- **Pauses:** leave a short pause after the hook line, and after "Let's open it up and follow the heat."
- **Emphasis:** lean a little on "doesn't", "hotter", "tiny" and "your room's heat".
- **Abbreviation:** read "AC" as the letters "A-C".
- **File:** name it anything; it goes to `assets/audio/voiceover.mp3`. The film is retimed to the
  voice, never the other way (section 8).

## 7. Edit and sound (in HyperFrames instead of CapCut)

1. The voiceover goes on the timeline first. Shots, events, labels and sounds follow its word timings.
2. Each shot starts on its line. Reveals land on the named word.
3. Push-ins are camera moves in the 3D scene, not zooms on the picture.
4. Burned-in captions are added once the voice exists:
   - **always one line, never two:** each card must fit the 880 px caption box. `tools/overlays.mjs`
     measures every card with the caption font's real character widths (`tools/caption-font.json`,
     made by `tools/measure-font.cjs`). If a card would still overflow, the page sets that one card a
     little smaller instead of wrapping it;
   - cut by hand at phrase breaks (`CAPTIONS` in `assets/scene/script.js`). A line whose hand cards
     do not fit is cut automatically, at the cheapest phrase breaks that fit;
   - Inter ExtraBold 64 px, white, a clean black outline and a soft shadow, typographic apostrophes;
   - low in the TikTok / Reels / Shorts safe zone: top at y 1572, bottom edge about y 1642 (the zone ends at
     y 1664 at 2K), in the box x 160–1040 so it stays clear of the right-hand buttons;
   - 39 cards, the widest 865 px.
5. **Full sound effects, no music.** `tools/sfx.mjs` writes `assets/audio/sfx.mp3`, and
   `tools/overlays.mjs` places it on the timeline as one clip. Every sound has a cause on screen
   and is computed from the same timeline the picture uses, so it stays in sync after a retime.
   - **Indoor unit:** the cross-flow fan's airy hum, louder in the indoor shots; a double remote
     beep as the film opens on the unit and its display.
   - **Outdoor unit:**
     - The compressor hum is synthesised from the Hz counter: harmonics of the running frequency,
       shaped by the shell's resonance. It audibly drops from 90 to 35 Hz in the inverter shot.
     - The axial fan's "whum" pulses at the blade rate the picture shows.
   - **Refrigerant:**
     - bubbles in the boiling coil;
     - gas rushing down the thick pipe;
     - the compressor squeeze, with a discharge puff each time the roller completes a turn on screen;
     - the condensing gurgle;
     - the expansion valve's stepper ticks, hiss and pressure-drop rush;
     - the liquid running back up the thin pipe.
   - **Air and heat:**
     - heat crossing the wall, panned from the room (left) to the outside (right);
     - the intake rush, the cool air out of the louver, the hot blast out of the outdoor unit.
   - **Water:** a plink for each drop the picture lands in the drain pan.
   - **X-ray and cold:** scan sweeps as the house opens and closes; icy glints as the coil and the valve go cold.
   - **Camera air:** wind that follows the camera's speed and pans with its motion, plus a soft swish on each cut.
   - **Ambience:** a quiet room tone inside, soft open air in the yard.
   - **Hits:** pops on labels and cards and two bass impacts (hook, payoff), from the HyperFrames
     sound library (Pixabay Content License).
   - **Levels:** measured, not guessed. On its own the bed sits at −17 LUFS integrated, with peaks
     at −3 dBFS. Once a voiceover exists, re-run `tools/sfx.mjs`: it lowers the bed to −20 LUFS and
     ducks it about 7 dB under every word.
   - **Cue sheet:** `assets/audio/sfx-cues.json` lists every placed sound with its time.
6. **Visual effects.** They are computed from the timeline, like the sound, and appear only in the
   materials pass (the final look):
   - **Flows:**
     - additive dashed tubes for air (warm orange in, cool blue out, hot red out of the condenser);
     - refrigerant in every pipe, coloured by its state;
     - riders that travel the loop;
     - heat dots;
     - bubbles, drips and spray.
   - **Section colours:** every cut tube shows its refrigerant as a coloured disc that changes with
     the story: blue → cyan → red → amber → blue.
   - **Compressor:** the gas pocket between roller and vane shrinks and turns from cool to hot; the
     shell glows when the gas "gets hotter".
   - **Camera shake:** a fine compressor vibration in the compressor, hot-air and inverter shots, and a knock
     on the slice, the hotter beat and the pressure drop.
   - **Lens punch:** on every cut and impact, a quick zoom kick with a colour fringe
     (`assets/scene/lens.js`). There are flashes on the slice and the pressure drop.
   - **Bloom:** a soft glow on the brightest flows and on the sunlit backdrop.
7. Export 1440 × 2560 (2K), 30 fps, H.264.

## 8. Timing to the voiceover, and rendering

The shots, events, labels and cards are designed on a 60 s grid in `assets/scene/timeline.js`
(`DESIGN_SHOTS`, `DESIGN_EV`, `DESIGN_TAGS`, `DESIGN_CARDS`). They are warped onto the voice:

- each line's design start is pinned to the moment that line starts in the recording;
- 12 beats are pinned to single words (`buildPins`).

After the voice arrives:

1. Put the MP3 at `assets/audio/voiceover.mp3`.
2. Transcribe it for word timings into `transcript.json` (`[{text, start, end}]`, seconds).
   - Use whisper.cpp (github.com/ggml-org/whisper.cpp) with the `base.en` model; neither is committed here.
   - Run `./main -m ggml-base.en.bin -f vo16k.wav -ml 1 -sow -dtw base.en -ojf` on a 16 kHz mono
     WAV, then keep each segment's text and start/end.
   - Check the last words against the waveform: whisper tends to stretch the final word.
3. `node tools/retime.mjs`: matches the 14 lines in `assets/scene/script.js` to the words and writes
   `assets/scene/vo-timing.js`. Captions take their timing from the voice and their words from the
   script.
4. `node tools/sfx.mjs`: rebuilds the sound bed on the new timing, ducked under the voice.
5. `node tools/overlays.mjs`: rewrites the sound and voice clips, captions, cards, labels and
   durations in `index.html`.
6. `npx hyperframes check`, then look at snapshots at the beats (`npx hyperframes snapshot --at …`).

With the producer's recording (158 of 158 words matched), the film runs 55.3 s. The full check
passes with no errors. Its remaining warnings: the captions follow speech at about 3 words a second,
so some cards hold under the 0.5 s + 0.3 s-a-word read floor (the viewer also hears them), plus the
renderer's KHR_parallel_shader_compile notice and the timeline-density lint note.

Render (2K, 30 fps). The engine film took about 54 minutes per minute of video in a 4-core cloud container:

```
HYPERFRAMES_NO_TELEMETRY=1 HYPERFRAMES_BROWSER_PATH="$PWD/tools/chrome-render.sh" \
  npx hyperframes render --fps 30 -q delivery -w 3 -o renders/ac-explainer-2k.mp4
```

The final render (55.3 s, 1659 frames) took 29 min 47 s with 3 workers. It is H.264 1440 × 2560,
30 fps, about 123 MB, with AAC 48 kHz audio at −15.0 LUFS and a true peak of −1.4 dBFS after the
loudness pass below (`renders/ac-explainer-2k.mp4`; renders are not committed).

Then raise the mix to −15 LUFS, true peak −1.5 dBTP, for phones. Re-encode only the audio with a
two-pass ffmpeg `loudnorm`, and copy the video stream (the full commands are in
`engine-video/PRODUCTION.md`, section 8).

Notes:

- In Claude Code cloud containers, `tools/chrome-render.sh` lets HyperFrames use the container's
  faster SwiftShader build. The pictures are identical. On a machine with a real GPU, leave the variable out.
- `HYPERFRAMES_NO_TELEMETRY=1` keeps the CLI from sending usage data (the producer's choice).
- For a quick look in a browser, serve the folder and open `index.html?scale=0.4&pass=model`:
  - `scale` shrinks the drawing buffer;
  - `pass` picks a build pass.

## 9. Caption and hashtags

- On-screen title: **Your AC Doesn't Make Cold**
- Caption: Your AC never makes cold. It just moves your room's heat outside. Did you know the outdoor unit is blowing out YOUR heat?
- Hashtags: #howitworks #airconditioner #3danimation #hvac #engineering #science #faktaunik #satisfying
- Part 2 idea: a heat pump runs this same loop backwards to heat a house in winter (or: how a fridge does the same trick).

## 10. Build passes

The `pass` variable on `<html data-composition-variables>` chooses which pass the composition
renders: `blockout`, `model`, `color`, `texture` or `materials`. The default is `materials`, the
finished look. Switch it in HyperFrames Studio's variables panel, or with `?pass=` in a browser.
Every pass uses the same cameras, section cuts and HDRI backdrops. Titles, labels, flows and
glows show only in the `materials` pass.

1. **Blockout.** Grey primitives at real scale (`assets/scene/blockout.js`), laid out from
   `assets/scene/layout.js`, already cut by the same planes as the finished model:
   - wall, floor slab, indoor and outdoor unit casings, coil slabs, fans, compressor;
   - the pipe runs.
2. **Model.** Every part rebuilt in detail. Real geometry, not textures:
   - **House slice** (`assets/scene/room.js`):
     - the wall: plaster, brick core, plaster, with a hole and PVC sleeve for the pipes;
     - floor slab, laminate floor and yard paving, skirting board.
   - **Indoor unit** (`assets/scene/indoor.js`), modelled from its cross-section:
     - casing and front panel, top intake grille, filter;
     - three-slab evaporator: copper tubes in two staggered rows through aluminium fins every 4 mm,
       with tube sheets;
     - a 35-blade cross-flow fan with discs and motor;
     - scroll and tongue, drain pans, motorised louver, a small "24°" display.
   - **Outdoor unit** (`assets/scene/outdoor.js`):
     - sheet-steel casing with fan opening, bezel and wire guards, partition, feet, concrete blocks;
     - L-shaped condenser coil: two rows of 16 tubes with return bends, fins and tube sheets;
     - three-blade axial fan, motor and bracket;
     - rotary compressor: shell, stator and windings, rotor, shaft, eccentric, roller, vane, cylinder
       block with suction port, bearings, muffler and terminal;
     - accumulator, two brass service valves;
     - electronic expansion valve: body with orifice, needle, coil;
     - inverter board with chips, capacitors and heatsink.
   - **Piping** (`assets/scene/pipes.js`): copper suction and liquid lines with foam insulation,
     the discharge, condenser and liquid runs inside the outdoor unit, a ribbed drain hose and clamps.
3. **Color.** Flat base colours: white casings, copper, brass, aluminium fins, steel, rubber, brick and plaster.
4. **Texture.** Poly Haven textures (below) for the two plaster coats, the laminate floor and the
   yard paving. Normal and roughness maps are used; UVs are in metres.
5. **Materials.**
   - PBR: clearcoat painted steel and plastic, copper, brass, galvanised steel, aluminium.
   - Emissive flows, dots and section discs with a little bloom.
   - Lit by the Poly Haven HDRI of each shot (living room or courtyard) as both backdrop and
     reflections, plus a sun with shadows, a sky fill and a soft key light.

## 11. Credits

Textures and lighting (CC0, Poly Haven):

| Asset | Type | Author | Used for |
|---|---|---|---|
| plastered_wall_04 | texture | Rob Tuytel | room-side plaster |
| painted_plaster_wall | texture | Amal Kumar | outside plaster |
| laminate_floor_02 | texture | Dario Barresi, Charlotte Baglioni | room floor |
| concrete_pavers | texture | Amal Kumar | yard paving |
| lebombo | HDRI | Greg Zaal | living-room backdrop and reflections |
| courtyard | HDRI | Greg Zaal | courtyard backdrop and reflections |

Code (vendored under `assets/lib/`):

| Library | Licence | Used for |
|---|---|---|
| three.js r180, with its GroundedSkybox, HDRLoader, post-processing and BufferGeometryUtils addons | MIT | 3D rendering, HDRI backdrops |
| GSAP 3.13 | GreenSock standard licence (free) | title, label and caption motion |

Sound:

- **Synthesised in `tools/sfx.mjs`:** all fan, compressor, refrigerant, air, water, X-ray, camera-air and ambience sounds.
- **HyperFrames sound library:** `pop`, `impact-bass-1`, `impact-bass-2`, under the Pixabay Content
  License (commercial use allowed inside the video). They are read from the HyperFrames package at
  build time and are not stored in this repo as loose files.

All geometry was modelled in code for this video: no 3D model files were downloaded.
