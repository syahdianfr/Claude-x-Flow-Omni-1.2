// The voiceover script, one entry per line. Until a voiceover is recorded the
// lines sit on the 60 s design grid in timeline.js; once it is, their start
// times come from the voice (vo-timing.js, made by tools/retime.mjs).
export const SCRIPT = [
  "Your air conditioner doesn't make cold air.",
  "It moves heat from your room to the outside.",
  "Let's open it up and follow the heat.",
  "A fan pulls warm room air across a cold metal coil.",
  "Inside, a refrigerant boils just above freezing and soaks up the heat.",
  "The air leaves cool, and its moisture drips away as water.",
  "Now a gas, it carries that heat outside through the thicker pipe.",
  "The compressor squeezes it, so it gets hotter than the air outside.",
  "In the outdoor coil, a fan blows the heat away, and the gas turns back to liquid.",
  "Then it squeezes through a tiny valve, the pressure drops, and it turns cold again.",
  "Back inside, it's ready to soak up more heat.",
  "That's why the outdoor unit blows hot air. It's your room's heat.",
  "An inverter speeds the compressor up or down to hold your temperature.",
  "Your AC never made cold. It just moved the heat outside.",
];

// Caption cards, as they read on screen: one entry per line, cards split by "|".
// Line 1 is the hook title, so it has no captions.
export const CAPTIONS = [
  "",
  "It moves heat | from your room | to the outside.",
  "Let's open it up | and follow the heat.",
  "A fan pulls warm room air | across a cold metal coil.",
  "Inside, a refrigerant | boils just above freezing | and soaks up the heat.",
  "The air leaves cool, | and its moisture | drips away as water.",
  "Now a gas, | it carries that heat outside | through the thicker pipe.",
  "The compressor | squeezes it, | so it gets hotter | than the air outside.",
  "In the outdoor coil, | a fan blows the heat away, | and the gas turns | back to liquid.",
  "Then it squeezes | through a tiny valve, | the pressure drops, | and it turns cold again.",
  "Back inside, it's ready | to soak up more heat.",
  "That's why the outdoor unit | blows hot air. | It's your room's heat.",
  "An inverter speeds | the compressor up or down | to hold your temperature.",
  "Your AC never made cold. | It just moved | the heat outside.",
];
