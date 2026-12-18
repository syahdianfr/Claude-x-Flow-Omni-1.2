// Real-scale layout of the car, in metres. The car faces +Z, Y is up, the
// origin is the middle of the front axle on the ground. Right-hand drive (as
// sold in Indonesia): the steering wheel sits on +X. The cutaway removes the
// left (-X) half of the body.
// Every pass (model, colour, texture, material) builds on these numbers.
// (The pass-1 blockout keeps its own numbers in blockout-layout.js.)

export const CAR = {
  halfWidth: 0.86,
  front: 0.97,
  rear: -2.98,
  wheelbase: 2.5,
  wheelR: 0.31,
  wheelW: 0.195,
  wheelX: 0.735,
  belt: 0.97,
  cowlZ: -0.31,
  sill: 0.3,
};

export const PARTS = {
  // 12 V lead-acid battery, 24 x 20 x 17 cm, posts along its front edge
  battery: { p: [-0.47, 0.52, -0.02], s: [0.24, 0.2, 0.17] },
  batteryPlus: [-0.39, 0.62, 0.03],
  batteryMinus: [-0.55, 0.62, 0.03],
  // under-hood fuse and relay box (lid off)
  fuseBox: { p: [-0.47, 0.585, 0.3], s: [0.2, 0.09, 0.14] },
  fuseInput: [-0.553, 0.63, 0.246],
  fuse: [-0.52, 0.63, 0.3], // our 15 A headlamp fuse, base centre
  relay: [-0.42, 0.63, 0.315], // our headlamp relay, base centre
  relayYaw: 0.75,
  engine: { p: [0.06, 0.6, 0.3], s: [0.58, 0.46, 0.46] },
  apronX: -0.632,
  firewallZ: -0.29,
  // cabin
  steering: { p: [0.37, 1.0, -0.82], r: 0.185, tilt: 0.42 },
  stalkRoot: [0.43, 0.955, -0.73],
  // headlamps: lamp centre x, y; reflector axis along +Z
  lamp: { x: 0.6, y: 0.72, hx: 0.165, hy: 0.06, backZ: 0.74, vertexZ: 0.775, mouthZ: 0.845, mouthR: 0.066 },
  // ground points on the left inner fender (apron)
  groundFront: [-0.624, 0.52, 0.6],
  groundBody: [-0.624, 0.5, -0.16],
};

const L = PARTS.lamp;
const focal = (L.mouthR * L.mouthR) / (4 * (L.mouthZ - L.vertexZ));
PARTS.lamp.focusZ = L.vertexZ + focal;
PARTS.bulbL = [-L.x, L.y, PARTS.lamp.focusZ];
PARTS.bulbR = [L.x, L.y, PARTS.lamp.focusZ];

// Wire centre lines. power = battery + > fuse box > fuse > relay > lamps,
// control = stalk switch > relay coil, ground = lamp > body > battery -.
export const WIRES = {
  battToFuse: [[-0.39, 0.655, 0.03], [-0.39, 0.7, 0.1], [-0.46, 0.69, 0.19], [-0.548, 0.662, 0.232], [-0.553, 0.645, 0.244]],
  busIn: [[-0.553, 0.6318, 0.246], [-0.553, 0.6318, 0.3], [-0.5255, 0.6318, 0.3]],
  busOut: [[-0.5145, 0.6318, 0.3], [-0.47, 0.6318, 0.3], [-0.47, 0.6318, 0.315], [-0.4305, 0.6318, 0.315]],
  relayToLampL: [[-0.405, 0.632, 0.33], [-0.4, 0.632, 0.372], [-0.42, 0.66, 0.45], [-0.52, 0.7, 0.6], [-0.6, 0.72, 0.68], [-0.6, 0.72, 0.715]],
  relayToLampR: [[-0.4, 0.632, 0.372], [-0.37, 0.7, 0.5], [-0.28, 0.83, 0.62], [0, 0.845, 0.64], [0.3, 0.83, 0.64], [0.55, 0.76, 0.67], [0.6, 0.72, 0.715]],
  control: [[0.44, 0.93, -0.7], [0.32, 0.86, -0.55], [0.05, 0.83, -0.4], [-0.12, 0.8, -0.29], [-0.24, 0.77, -0.18], [-0.32, 0.72, 0.06], [-0.37, 0.66, 0.2], [-0.42, 0.636, 0.26], [-0.428, 0.632, 0.3]],
  groundLamp: [[-0.615, 0.705, 0.715], [-0.62, 0.68, 0.68], [-0.62, 0.58, 0.64], [-0.62, 0.53, 0.605]],
  groundPath: [[-0.62, 0.52, 0.6], [-0.62, 0.54, 0.45], [-0.62, 0.545, 0.2], [-0.62, 0.53, 0.0], [-0.62, 0.5, -0.16]],
  groundBatt: [[-0.55, 0.655, 0.03], [-0.585, 0.67, -0.03], [-0.612, 0.62, -0.1], [-0.618, 0.54, -0.14], [-0.62, 0.505, -0.16]],
};
