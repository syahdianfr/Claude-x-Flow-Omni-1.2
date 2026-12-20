// The voiceover script, one entry per line. Until a voiceover is recorded the
// lines sit on the 60 s design grid in timeline.js; once it is, their start
// times come from the voice (vo-timing.js, made by tools/retime.mjs).
export const SCRIPT = [
  "This engine fires four hundred times a second.",
  "Let's cut it open and see how.",
  "One thousand cc means the four pistons together sweep one litre.",
  "Every cylinder repeats four strokes.",
  "Intake: the piston drops, the intake valves open, and fuel and air rush in.",
  "Compression: the valves shut, and the piston squeezes the mix about thirteen times smaller.",
  "Power: the spark plug fires, and burning gas slams the piston down.",
  "Exhaust: the piston rises and pushes the hot gas out the pipe.",
  "Each piston pushes a connecting rod, and the rods spin the crankshaft.",
  "Up top, two camshafts open each valve right on time, driven by a chain from the crank.",
  "The cylinders take turns, one, two, four, three, so a power stroke lands every half turn.",
  "At twelve thousand rpm, each piston goes up and down two hundred times a second.",
  "The crank feeds the clutch and gearbox, and a chain turns the rear wheel.",
  "Four hundred fires a second, all to turn one wheel.",
];

// Caption cards, as they read on screen: one entry per line, cards split by "|".
// Numbers are written as digits. Line 1 is the hook title, so it has no captions.
export const CAPTIONS = [
  "",
  "Let's cut it open and see how.",
  "1000 cc means | the four pistons together | sweep one litre.",
  "Every cylinder repeats four strokes.",
  "Intake: the piston drops, | the intake valves open, | and fuel and air rush in.",
  "Compression: the valves shut, | and the piston squeezes | the mix about 13 times smaller.",
  "Power: the spark plug fires, | and burning gas | slams the piston down.",
  "Exhaust: the piston rises | and pushes the hot gas out the pipe.",
  "Each piston pushes | a connecting rod, | and the rods spin the crankshaft.",
  "Up top, two camshafts | open each valve right on time, | driven by a chain from the crank.",
  "The cylinders take turns, | one, two, four, three, | so a power stroke lands every half turn.",
  "At 12,000 rpm, | each piston goes up and down | 200 times a second.",
  "The crank feeds the clutch and gearbox, | and a chain turns the rear wheel.",
  "400 fires a second, | all to turn one wheel.",
];
