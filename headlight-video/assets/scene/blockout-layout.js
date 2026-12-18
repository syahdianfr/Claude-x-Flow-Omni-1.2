// Real-scale layout of the car front, in metres. The car faces +Z, Y is up,
// the origin is the middle of the front axle on the ground. Right-hand drive
// (as sold in Indonesia): the steering wheel sits on +X.
// Every later pass (model, colour, texture, material) builds on these numbers.

export const CAR = {
  halfWidth: 0.89,
  bumperZ: 0.97,
  cowlZ: -0.3,
  wheelR: 0.31,
  wheelW: 0.21,
  wheelX: 0.76,
  hoodY: 0.92,
  bayFloorY: 0.38,
};

export const PARTS = {
  // 12 V lead-acid battery, about 24 x 20 x 17 cm
  battery: { p: [-0.55, 0.52, 0.02], s: [0.24, 0.2, 0.17] },
  batteryPlus: [-0.47, 0.635, 0.07],
  batteryMinus: [-0.63, 0.635, 0.07],
  // under-hood fuse and relay box
  fuseBox: { p: [-0.5, 0.58, 0.34], s: [0.2, 0.1, 0.14] },
  fuse: { p: [-0.56, 0.64, 0.34], s: [0.019, 0.019, 0.004] },
  relay: { p: [-0.45, 0.645, 0.36], s: [0.028, 0.028, 0.028] },
  engine: { p: [0.05, 0.62, 0.3], s: [0.62, 0.5, 0.5] },
  radiator: { p: [0, 0.6, 0.72], s: [1.2, 0.42, 0.05] },
  firewall: { p: [0, 0.65, -0.26], s: [1.6, 0.6, 0.03] },
  dash: { p: [0, 0.86, -0.5], s: [1.6, 0.18, 0.3] },
  steering: { p: [0.37, 1.0, -0.78], r: 0.19 },
  stalk: { p: [0.5, 0.95, -0.7] },
  headlampL: { p: [-0.62, 0.72, 0.8], s: [0.42, 0.18, 0.28] },
  headlampR: { p: [0.62, 0.72, 0.8], s: [0.42, 0.18, 0.28] },
  bulbL: [-0.62, 0.72, 0.76],
  groundFront: [-0.72, 0.55, 0.7],
  groundBody: [-0.7, 0.44, -0.04],
};

// Wire routes (centre lines). power = battery + > fuse > relay > lamp,
// control = stalk switch > relay coil, ground = lamp > body and battery - > body.
export const WIRES = {
  battToFuse: [[-0.47, 0.64, 0.07], [-0.47, 0.7, 0.14], [-0.53, 0.68, 0.28], [-0.56, 0.645, 0.34]],
  fuseToRelay: [[-0.56, 0.645, 0.34], [-0.5, 0.66, 0.34], [-0.45, 0.66, 0.36]],
  relayToLampL: [[-0.45, 0.66, 0.36], [-0.42, 0.7, 0.45], [-0.66, 0.74, 0.55], [-0.7, 0.74, 0.66], [-0.62, 0.72, 0.68]],
  relayToLampR: [[-0.45, 0.66, 0.36], [-0.4, 0.84, 0.62], [0, 0.85, 0.66], [0.55, 0.84, 0.62], [0.62, 0.74, 0.68]],
  control: [[0.45, 0.95, -0.7], [0.42, 0.86, -0.5], [0.2, 0.8, -0.3], [-0.1, 0.8, -0.22], [-0.35, 0.74, 0.12], [-0.45, 0.68, 0.36]],
  groundLamp: [[-0.62, 0.68, 0.68], [-0.7, 0.62, 0.69], [-0.72, 0.55, 0.7]],
  groundBatt: [[-0.63, 0.64, 0.07], [-0.7, 0.62, 0.05], [-0.72, 0.5, 0.0], [-0.7, 0.44, -0.04]],
};

// One camera per beat of the script.
export const SHOTS = [
  { name: "1 Hook - wide cutaway", cam: [-3.4, 3.6, 5.6], target: [-0.05, 0.55, 0.15], fov: 36 },
  { name: "2 Battery", cam: [-1.15, 1.2, 0.85], target: [-0.55, 0.56, 0.08], fov: 30 },
  { name: "3 Headlight switch", cam: [1.0, 1.35, -1.15], target: [0.47, 0.95, -0.7], fov: 26 },
  { name: "4 Relay macro", cam: [-0.36, 0.73, 0.46], target: [-0.45, 0.648, 0.36], fov: 30 },
  { name: "5 Fuse and power wire", cam: [-1.05, 1.15, 1.15], target: [-0.5, 0.63, 0.5], fov: 34 },
  { name: "6 Headlamp bulb", cam: [-1.35, 1.05, 1.75], target: [-0.62, 0.72, 0.78], fov: 26 },
  { name: "7 Ground return", cam: [-1.6, 1.4, 1.4], target: [-0.6, 0.55, 0.35], fov: 34 },
  { name: "8 Loop - wide", cam: [-3.4, 3.6, 5.6], target: [-0.05, 0.55, 0.15], fov: 36 },
];
