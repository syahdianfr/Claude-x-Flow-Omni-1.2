# How a writing automaton works — production package

Faceless 3D cutaway explainer of a machine that writes by itself. Vertical 9:16, rendered at 2K
(1440 × 2560), 30 fps, 60 seconds on the design grid. The final length will follow the recorded voiceover
plus a short tail.

- **Tools:** built in HyperFrames, with Three.js as the 3D engine inside it (no Remotion).
- **Voiceover:** English, to be recorded by the producer in ElevenLabs with the same voice as the earlier films.
  Until it arrives, captions run on an estimate of the reading pace (`tools/overlays.mjs`).
- **Sound:** full sound effects, no music.
- **Backdrop:** a real Poly Haven HDRI, a grand old hall, in every shot. No empty void.
- **No character:** the hand is a jointed wooden machine part. There is no doll and no face.

## 1. The real mechanism (cams as memory)

1. **Power.** A key winds a long flat steel spring inside a barrel. The spring wants to unwind, and turns the
   barrel and a set of gears.
2. **Steady speed.** The gears also drive a small fan. The faster it spins, the harder the air holds it back, so
   the machine runs at an even speed.
3. **Memory.** The slowest shaft carries three metal discs, called cams. The distance from the shaft to the edge
   changes all the way round, and that changing distance is the stored writing.
4. **Reading.** A small steel wheel rides on each edge. Each bump pushes a lever.
5. **Writing.** Disc 1 moves the arm left and right, disc 2 moves the hand up and down the page, and disc 3 lifts
   the pen between strokes. One full turn is one complete word. New discs give a new drawing.

What the film claims, and where it comes from:

| Claim | Source |
|---|---|
| Brass cams are the memory; three steel followers ride their edges and make the side-to-side, front-to-back and up-and-down motion | Maillardet's automaton, about 1800, [The Franklin Institute](https://fi.edu/en/science-and-education/collection/maillardets-automaton); [History of Information](https://www.historyofinformation.com/detail.php?id=3892) |
| People built such machines about 250 years ago | "The Writer" by Pierre Jaquet-Droz, finished by 1774: a stack of 40 cams with three followers, [Wikipedia](https://en.wikipedia.org/wiki/Jaquet-Droz_automata) |

**This is a teaching model, not a copy of a museum piece.** Spring barrel, gear train and fan are ordinary clockwork
practice, not taken from a drawing of either machine. Simplified: three discs instead of forty, one word per turn, and
the fan turns slower than its gear ratio would give, so the eye can follow it.

**It works in the 3D scene, too.** The cams are not decoration. `path.js` turns "Hello" and the sailing boat into a pen
path, `mech.js` runs the arm backwards from the paper to the levers, and that gives the edge of each cam. The ink on the
paper is drawn from the same path. `node tools/mechtest.mjs` checks it:

- the arm's joints put the nib on the path with no measurable error (0.000 mm);
- the wheels sit on the edges of the "Hello" discs to within 0.06 mm while the pen writes, 0.35 mm while it hops;
- on the boat's discs they are up to 1.1 mm off for a moment at sharp corners, where a wheel of this size cannot follow
  the edge exactly. Those discs are only seen standing still, while they are swapped.

## 2. Hook (under 8 words)

1. **"How does this machine write by itself?"** ← chosen, on screen from the first second
2. "No computer. It still writes."
3. "This metal remembers your words."

First spoken line: "This hand can write, and there's no computer inside."

## 3. Voiceover script — 158 words, 60 s

| Time | Line |
|---|---|
| 0:00.0 | This hand can write, and there's no computer inside. |
| 0:03.6 | It's called an automaton, and people were building machines like this two hundred and fifty years ago. |
| 0:09.4 | It starts with a key. Winding it coils up a long steel spring. |
| 0:14.0 | The spring wants to unwind, and as it does, it turns a set of gears. |
| 0:19.2 | A tiny spinning fan slows it down, so the speed stays steady. |
| 0:23.6 | Now look at these three metal discs. Their bumpy edges are the memory. |
| 0:28.2 | A small steel wheel rides along each edge, and every bump pushes a lever. |
| 0:33.2 | The first disc moves the hand left and right. |
| 0:36.6 | The second moves it up and down the page. |
| 0:39.8 | And the third lifts the pen off the paper between strokes. |
| 0:44.0 | Put all three together, and those bumps turn into handwriting. |
| 0:48.0 | One full turn of the discs, and the word is finished. |
| 0:51.8 | Swap the discs, and it draws something completely different. |
| 0:55.8 | No computer. Just metal that remembers. |

Copy-paste version, one block:

```
This hand can write, and there's no computer inside.

It's called an automaton, and people were building machines like this two hundred and fifty years ago.

It starts with a key. Winding it coils up a long steel spring.

The spring wants to unwind, and as it does, it turns a set of gears.

A tiny spinning fan slows it down, so the speed stays steady.

Now look at these three metal discs. Their bumpy edges are the memory.

A small steel wheel rides along each edge, and every bump pushes a lever.

The first disc moves the hand left and right.

The second moves it up and down the page.

And the third lifts the pen off the paper between strokes.

Put all three together, and those bumps turn into handwriting.

One full turn of the discs, and the word is finished.

Swap the discs, and it draws something completely different.

No computer. Just metal that remembers.
```

## 4. Master frame (replaces the AI image prompt)

No image or video model makes any of the frames: every frame is rendered from the 3D scene.

**Master frame: shot 2, "open", at 0:09.2.** A dark wooden case with brass lines on a round table in an old hall. The
front is cut away: spring, gears and three coloured discs show inside, and on top the wooden hand writes with a quill.

For a thumbnail or cover made outside this project, an image prompt in the same look:

> Photorealistic 3D cutaway render of an antique writing automaton, dark wooden case with thin brass inlay, front panel
> removed, coiled steel spring, brass gears and three stacked irregular metal cam discs in copper, brass and blued steel
> clearly visible inside, jointed wooden mechanical hand with a feather quill writing on cream paper on top, candles in
> bronze holders, grand old hall in soft focus behind, centered, vertical 9:16, ultra detailed, no people, no text

Negative prompt: `no people, no human skin, no doll, no face, no text, no watermark, no logo, no extra fingers, no extra objects, no deformed parts, no cartoon style`

## 5. Shots (16 shots, one camera move each, hard cuts)

| # | Start | Shot | What happens | Sound |
|---|---|---|---|---|
| 1 | 0:00.0 | hook | close on the hand as the quill starts the H; title on screen | nib scratch, bass hit |
| 2 | 0:03.6 | open | the whole machine in the hall; the front is sliced away | scan sweep |
| 3 | 0:09.4 | key | the key turns three times, the spring coils tighter | 30 ratchet clicks, spring creaks |
| 4 | 0:14.0 | gears | the spring lets go, the gear train runs | clack, twang, one tick per tooth |
| 5 | 0:19.2 | fan | the fan spins and holds the speed | vanes beating the air |
| 6 | 0:23.6 | discs | the three discs turn; their edges light up | three glints |
| 7 | 0:28.2 | wheel | a wheel rides a bump, the lever moves | wheel rolling, steel slide |
| 8 | 0:33.2 | side | only disc 1 works: the pen draws a line sideways | scratch, knocks at the bumps |
| 9 | 0:36.6 | page | only disc 2 works: the pen draws up and down the page | scratch, knocks at the bumps |
| 10 | 0:39.8 | third | only disc 3 is lit | rolling wheel |
| 11 | 0:41.3 | lift | close on the nib leaving the paper between strokes | tap down, click up |
| 12 | 0:44.0 | all | all three together, from the machine up to the paper | everything at once |
| 13 | 0:48.0 | turn | from above: "Hello" is finished | scratch, small chime |
| 14 | 0:51.8 | swap | the discs slide off, a new set slides on | slides, seating clack |
| 15 | 0:53.2 | ship | the same machine draws a sailing boat, the right-hand sail last | scratch, small chime |
| 16 | 0:57.0 | close | back to the opening view; the sheet slides off a clean one | paper slide, bass hit |

The last frame matches the first, so the video loops.

## 6. Voiceover settings

- **Tool:** ElevenLabs. **Voice:** the same one as the earlier films, with the same settings, so the series stays consistent.
- **Pace:** about 160 words a minute. One MP3 for the whole script, about 60 s (55–65 s is fine).
- **Pauses:** a short pause after the first line, and before "No computer."
- **Emphasis:** lean a little on "memory", "handwriting", "completely different" and "remembers".
- **Pronunciation:** "automaton" is *aw-TOM-uh-tun*. Listen to that word before exporting.
- **File:** name it anything; it goes to `assets/audio/voiceover.mp3`.

## 7. Edit and sound (in HyperFrames instead of CapCut)

1. The voiceover goes on the timeline first. Shots, events, labels and sounds follow its word timings.
2. Each shot starts on its line. Push-ins are camera moves in the 3D scene, not zooms on the picture.
3. Burned-in captions: **always one line, low on the screen, centred on the frame**.
   - 39 cards, cut by hand at phrase breaks (`CAPTIONS` in `assets/scene/script.js`). `tools/overlays.mjs` measures
     each card with the caption font's real widths; the widest is 843 px.
   - Inter ExtraBold 64 px, white, on a quiet dark rounded bar. No comma, colon or full stop at the end of a card.
   - One card replaces the next without a blink. The first line has no caption: the title carries it.
4. **Full sound effects, no music.** `tools/sfx.mjs` writes `assets/audio/sfx.mp3`. Every sound has a cause on screen and
   is computed from the same timeline and kinematics as the picture, so it stays in sync after a retime.
   - **Pen:** the scratch follows the nib's own speed, with a tap when it lands and a click when it lifts.
   - **Clockwork:** one tick for each of the cam wheel's 72 teeth that passes.
   - **Followers:** a low roll, and a knock where a wheel turns back over a bump.
   - **Room:** the hush of a large hall, candles, and a short echo on everything the machine does.
   - **Hits:** pops on labels and cards and two bass impacts, from the HyperFrames sound library.
   - **Levels:** −17 LUFS on its own; −24 LUFS and ducked under every word once there is a voice.
   - **Cue sheet:** `assets/audio/sfx-cues.json`.
5. **Visual effects**, only in the materials pass: glowing disc edges, light pulses that travel along the levers to the
   wrist, idle discs that turn to glass, motion arrows at the pen, contact sparks at the followers, fan blur, dust in the
   light, candle flames, the X-ray plane, lens punch on cuts, bloom.
6. Export 1440 × 2560 (2K), 30 fps, H.264.

## 8. Timing to the voiceover, and rendering

When the MP3 is ready:

1. Save it as `assets/audio/voiceover.mp3`, and write its word timings to `transcript.json` (whisper.cpp, word level).
2. `node tools/retime.mjs` — finds each script line in the recording and writes `assets/scene/vo-timing.js`.
3. `node tools/sfx.mjs`, then `node tools/overlays.mjs` — sound, captions, cards and labels on the new timing.
4. `npx hyperframes check`, then render:

```bash
HYPERFRAMES_NO_TELEMETRY=1 DO_NOT_TRACK=1 HYPERFRAMES_BROWSER_PATH="$PWD/tools/chrome-render.sh" \
  npx hyperframes render --fps 30 -q delivery -w 3 -o renders/automaton.mp4
```

**Draft, before the voiceover** (`review/storyboard-60s.jpg`): 1440 × 2560, 30 fps, 1800 frames, 60.0 s, −15.2 LUFS, true
peak −1.3 dBFS. No black or frozen stretch; the last frame matches the first. After this draft the boat's strokes were
put in a new order, so the hand no longer covers the finished drawing; the final render has it.

`hyperframes check` on the draft: 0 errors. Known warnings, accepted:

- 5 wide captions cross the checker's right-hand line for TikTok (x 1040), because captions are centred on the frame;
- 5 captions and the last card hold a little under the checker's read floor: they follow the pace of the voice;
- the renderer's KHR_parallel_shader_compile notice, the timeline-density note, and a z-index note for the shade behind
  the cards (it sits in its own stacking context, as the note asks).

Notes:

- In Claude Code cloud containers, `tools/chrome-render.sh` lets HyperFrames use the container's faster
  SwiftShader build. On a machine with a real GPU, leave the variable out.
- `HYPERFRAMES_NO_TELEMETRY=1` keeps the CLI from sending usage data (the producer's choice).
- For a quick look in a browser, serve the folder and open `index.html?scale=0.4&pass=model`.

## 9. Caption and hashtags

- On-screen title: **This Machine Writes by Itself**
- Caption: No computer, no battery. Just three metal discs that remember a word. What would you make it write?
- Hashtags: #automaton #howitworks #3danimation #engineering #mechanism #clockwork #satisfying #faktaunik
- Part 2 idea: how a music box remembers a song.

## 10. Build passes

The `pass` variable on `<html data-composition-variables>` chooses the pass: `blockout`, `model`, `color`, `texture` or
`materials` (default). Switch it in HyperFrames Studio, or with `?pass=` in a browser. `review/passes-sheet.jpg` shows all five.

1. **Blockout** (`assets/scene/blockout.js`): grey primitives at real scale, laid out from `layout.js`.
2. **Model:** real geometry, built as closed solids so any cut shows a true section.
   - **Machine** (`machine.js`): spring barrel with a coiling spring, key, gear train, fan, three cams, followers, levers.
   - **Arm** (`arm.js`): rocker, turning head, cranks and rods, forearm, jointed wooden hand, quill.
   - **Case** (`case.js`): wooden case with brass inlay, leather desk, paper, ink, ink pot.
   - **Set** (`set.js`): Poly Haven table, candle holders, books and pocket watch.
3. **Color:** flat base colours. Copper, blued steel and brass tell the three discs apart.
4. **Texture:** Poly Haven wood and leather; the set models' own textures.
5. **Materials:** brass, copper, blued and bright steel, oiled wood, leather, paper; HDRI reflections, sun with shadows, all effects.

## 11. Credits

From Poly Haven (all CC0):

| Asset | Type | Author | Used for |
|---|---|---|---|
| old_hall | HDRI | Sergej Majboroda | backdrop, light and reflections |
| round_wooden_table_01 | 3D model | Ulan Cabanilla | the table |
| brass_candleholders | 3D model | Tina | candles behind the machine |
| book_encyclopedia_set_01 | 3D model | John Malcolm | books on the table |
| vintage_pocket_watch | 3D model | Tal Swicegood | watch on the table |
| wood_table_001 | texture | Dimitrios Savva (photography), Rico Cilliers (processing) | the case |
| olive_veneer | texture | Jenelle van Heerden | the wooden hand |
| leather_red_03 | texture | Rob Tuytel | the leather desk pad (relief only, coloured green) |

"Hello" is drawn with single-line script letters from the Hershey fonts (A. V. Hershey, 1967; "Script 1-stroke"), as
packed in hersheytext 2.0.0 (MIT).

Code (vendored under `assets/lib/`):

| Library | Licence | Used for |
|---|---|---|
| three.js r180 with its loaders, GroundedSkybox and post-processing addons | MIT | 3D rendering |
| GSAP 3.13 | GreenSock standard licence (free) | title, label and caption motion |

Sound: synthesised in `tools/sfx.mjs`, plus `pop`, `impact-bass-1` and `impact-bass-2` from the
HyperFrames sound library (Pixabay Content License), read from the package at build time and not
stored here as loose files.

The case, the machine, the arm and the hand were modelled in code for this video.
