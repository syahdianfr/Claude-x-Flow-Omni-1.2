// The voiceover, one line per shot, and how each line is cut into one-line captions.
// The words here are the source for the captions; whisper only supplies the timing.
export const SCRIPT = [
  "Here's what happens inside an AK-47 when it fires.",
  "One shot takes a tenth of a second, so let's slow it way down.",
  "A cartridge sits locked in the chamber: a bullet, some powder, and a primer.",
  "Pull the trigger, and a hammer swings up into the firing pin.",
  "The pin hits the primer, and its spark lights the powder.",
  "Burning powder turns into hot gas, and that gas shoves the bullet forward.",
  "Spiral grooves in the barrel make it spin, so it flies straight.",
  "Partway down the barrel, some gas escapes through a small hole and pushes a piston back.",
  "The piston drives the bolt carrier, which twists the bolt until it unlocks.",
  "The bolt pulls out the empty case and kicks it out the side.",
  "Then a spring throws everything forward, and the next round slides in.",
  "By now, the bullet is already about seventy meters away.",
  "That was one shot. It can repeat that ten times a second.",
];

// Caption cards, as they read on screen: one entry per line, cards split by "|".
// The hook has none: the on-screen title carries it.
export const CAPTIONS = [
  "",
  "One shot takes | a tenth of a second, | so let's slow it | way down.",
  "A cartridge sits locked | in the chamber: | a bullet, some powder, | and a primer.",
  "Pull the trigger, | and a hammer swings up | into the firing pin.",
  "The pin hits the primer, | and its spark | lights the powder.",
  "Burning powder | turns into hot gas, | and that gas shoves | the bullet forward.",
  "Spiral grooves | in the barrel | make it spin, | so it flies straight.",
  "Partway down the barrel, | some gas escapes | through a small hole | and pushes a piston back.",
  "The piston drives | the bolt carrier, | which twists the bolt | until it unlocks.",
  "The bolt pulls out | the empty case | and kicks it out the side.",
  "Then a spring throws | everything forward, | and the next round | slides in.",
  "By now, the bullet | is already about | seventy meters away.",
  "That was one shot. | It can repeat that | ten times a second.",
];
