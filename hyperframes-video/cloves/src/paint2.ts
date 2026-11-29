// Hand-painted canvas textures for the Midway sets (cached via ctex): flight decks, hull plating, hangar steel,
// sand, runway, concrete, basement wall, a text-free Pacific map, wallpaper, wood floor, kitchen tiles.
// Seams are painted in as dark tints (skill: no world ink on wall/floor joins).
import { ctex, jit } from "./paint";

const SEAM = "rgba(30,22,26,0.55)";
/** flight deck, u across (1 = deck width), v along (1 = deck length): long planks, white edge stripes, elevators */
export const deckTex = (base: string, us = false) => ctex("deck" + base + us, 512, 2048, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 2048);
  const pw = 512 / 22;
  for (let i = 0; i < 22; i++) for (let y = -((i * 97) % 240); y < 2048; y += 240 + ((i * 53) % 80)) {
    g.fillStyle = jit(r, base, 0.07, 3, 0.1); g.fillRect(i * pw + 1, y + 1, pw - 2, 240 + ((i * 53) % 80) - 2);
    g.fillStyle = SEAM; g.fillRect(i * pw, y, pw, 3);
  }
  g.fillStyle = "rgba(30,22,26,0.35)"; for (let i = 0; i <= 22; i++) g.fillRect(i * pw - 1, 0, 2, 2048);
  // edge stripes and elevators
  g.fillStyle = us ? "#e9e6dc" : "#f2efe6";
  g.fillRect(14, 0, 10, 2048); g.fillRect(488, 0, 10, 2048);
  g.strokeStyle = "rgba(25,20,22,0.8)"; g.lineWidth = 6;
  for (const y of [360, 980, 1600]) g.strokeRect(150, y, 212, 190);
  if (!us) { g.fillStyle = "#f2efe6"; for (let y = 60; y < 2048; y += 160) g.fillRect(250, y, 12, 70); }
  else { g.fillStyle = "#f5f2e6"; for (let y = 80; y < 2048; y += 120) g.fillRect(248, y, 16, 60); }
});
/** hull plating: horizontal strakes + rivet rows, painted grime at the waterline */
export const hullTex = (base: string) => ctex("hull" + base, 1024, 256, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 256);
  for (let y = 0; y < 256; y += 32) for (let x = -((y * 7) % 90); x < 1024; x += 150) { g.fillStyle = jit(r, base, 0.04, 2, 0.05); g.fillRect(x + 1, y + 1, 148, 30); }
  g.fillStyle = "rgba(20,20,26,0.3)"; for (let y = 0; y < 256; y += 32) g.fillRect(0, y, 1024, 2);
  const gr = g.createLinearGradient(0, 200, 0, 256); gr.addColorStop(0, "rgba(40,30,30,0)"); gr.addColorStop(1, "rgba(40,30,30,0.35)");
  g.fillStyle = gr; g.fillRect(0, 200, 1024, 56);
});
/** hangar / interior steel walls: panels with frames */
export const steelTex = (base: string) => ctex("steel" + base, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 128) for (let x = 0; x < 512; x += 128) { g.fillStyle = jit(r, base, 0.05, 2, 0.06); g.fillRect(x + 2, y + 2, 124, 124); }
  g.fillStyle = "rgba(25,22,28,0.45)"; for (let k = 0; k < 512; k += 128) { g.fillRect(k, 0, 3, 512); g.fillRect(0, k, 512, 3); }
  g.fillStyle = "rgba(25,22,28,0.35)"; for (let y = 10; y < 512; y += 128) for (let x = 10; x < 512; x += 24) g.fillRect(x, y, 3, 3);
});
/** steel floor with tie-down rings */
export const floorTex = (base: string) => ctex("floor" + base, 512, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 256) for (let x = 0; x < 512; x += 256) { g.fillStyle = jit(r, base, 0.05, 2, 0.06); g.fillRect(x + 2, y + 2, 252, 252); }
  g.fillStyle = "rgba(25,22,28,0.4)"; g.fillRect(0, 0, 512, 3); g.fillRect(0, 256, 512, 3); g.fillRect(0, 0, 3, 512); g.fillRect(256, 0, 3, 512);
  g.strokeStyle = "rgba(25,22,28,0.6)"; g.lineWidth = 5;
  for (const [x, y] of [[128, 128], [384, 128], [128, 384], [384, 384]]) { g.beginPath(); g.arc(x, y, 14, 0, Math.PI * 2); g.stroke(); }
});
export const sandTex = () => ctex("sand", 1024, 1024, (g, r) => {
  g.fillStyle = "#ecd9a8"; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 900; i++) { g.fillStyle = jit(r, "#e3cd96", 0.08, 4, 0.1); const x = r() * 1024, y = r() * 1024, s = 6 + r() * 26; g.beginPath(); g.ellipse(x, y, s, s * 0.6, r() * 3, 0, Math.PI * 2); g.fill(); }
});
export const runwayTex = () => ctex("runway", 256, 1024, (g, r) => {
  g.fillStyle = "#8e8a84"; g.fillRect(0, 0, 256, 1024);
  for (let i = 0; i < 400; i++) { g.fillStyle = jit(r, "#86827c", 0.08, 2, 0.1); g.fillRect(r() * 256, r() * 1024, 10 + r() * 30, 4 + r() * 10); }
  g.fillStyle = "#f2eee4"; for (let y = 40; y < 1024; y += 160) g.fillRect(122, y, 12, 80);
  g.fillStyle = "rgba(30,26,26,0.4)"; for (let y = 0; y < 1024; y += 256) g.fillRect(0, y, 256, 3);
});
/** basement wall: cream lower band, sea-green upper, a dark dado line */
export const basementTex = () => ctex("basement", 512, 512, (g, r) => {
  g.fillStyle = "#9fbfae"; g.fillRect(0, 0, 512, 300);
  g.fillStyle = "#e7dcc0"; g.fillRect(0, 300, 512, 212);
  g.fillStyle = "#5a4a40"; g.fillRect(0, 294, 512, 10);
  for (let i = 0; i < 120; i++) { g.fillStyle = jit(r, "#9fbfae", 0.05, 3, 0.08); g.fillRect(r() * 512, r() * 290, 30 + r() * 60, 6 + r() * 12); }
  g.fillStyle = "rgba(40,30,30,0.25)"; for (let x = 0; x < 512; x += 128) g.fillRect(x, 0, 2, 512);
});
/** text-free Pacific map: ocean blue, islands, dotted routes, two red pins */
export const mapTex = () => ctex("pacmap", 1024, 640, (g, r) => {
  g.fillStyle = "#f1e6c8"; g.fillRect(0, 0, 1024, 640);
  g.fillStyle = "#8fc0d8"; g.fillRect(24, 24, 976, 592);
  g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 2;
  for (let x = 24; x < 1000; x += 80) { g.beginPath(); g.moveTo(x, 24); g.lineTo(x, 616); g.stroke(); }
  for (let y = 24; y < 616; y += 80) { g.beginPath(); g.moveTo(24, y); g.lineTo(1000, y); g.stroke(); }
  g.fillStyle = "#d9c489"; g.strokeStyle = "#5a4630"; g.lineWidth = 4;
  const land = (pts: number[][]) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); g.stroke(); };
  land([[24, 60], [170, 50], [200, 160], [150, 260], [90, 330], [24, 330]]); // Japan / Asia coast
  land([[890, 120], [1000, 90], [1000, 420], [930, 380], [880, 260]]); // America
  for (const [x, y, s] of [[560, 300, 10], [720, 360, 16], [740, 372, 9], [400, 420, 12], [300, 480, 8]]) { g.beginPath(); g.ellipse(x, y, s, s * 0.7, 0, 0, Math.PI * 2); g.fill(); g.stroke(); }
  g.setLineDash([12, 12]); g.strokeStyle = "#b8352e"; g.lineWidth = 6;
  g.beginPath(); g.moveTo(190, 200); g.quadraticCurveTo(380, 240, 556, 296); g.stroke();
  g.strokeStyle = "#2d4f8a"; g.beginPath(); g.moveTo(720, 352); g.quadraticCurveTo(650, 300, 572, 300); g.stroke();
  g.setLineDash([]);
  for (const [x, y, c] of [[560, 300, "#d23b3b"], [720, 360, "#2d6fd2"]]) { g.fillStyle = c as string; g.beginPath(); g.arc(x as number, (y as number) - 14, 14, 0, Math.PI * 2); g.fill(); g.strokeStyle = "#241726"; g.stroke(); }
});
export const wallpaperTex = () => ctex("wallpaper", 512, 512, (g) => {
  g.fillStyle = "#f2d9a6"; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 64) { g.fillStyle = "#e9c98a"; g.fillRect(x, 0, 28, 512); }
  g.fillStyle = "#d9886a"; for (let y = 32; y < 512; y += 96) for (let x = 46; x < 512; x += 64) { g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fill(); }
});
export const woodFloorTex = () => ctex("woodfloor", 512, 512, (g, r) => {
  for (let i = 0; i < 8; i++) for (let y = -((i * 131) % 300); y < 512; y += 300) {
    g.fillStyle = jit(r, "#b77b4e", 0.08, 4, 0.1); g.fillRect(i * 64, y, 64, 300);
    g.fillStyle = SEAM; g.fillRect(i * 64, y, 64, 3); g.fillRect(i * 64, y, 3, 300);
  }
});
export const tileTex = () => ctex("tiles", 512, 512, (g, r) => {
  g.fillStyle = "#c9c2b4"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) for (let x = 0; x < 512; x += 64) { g.fillStyle = jit(r, (x + y) % 128 ? "#eef3f1" : "#9fd0c6", 0.04, 2, 0.05); g.fillRect(x + 3, y + 3, 58, 58); }
});
export const concreteTex = () => ctex("concrete", 512, 512, (g, r) => {
  g.fillStyle = "#c8c1b2"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 300; i++) { g.fillStyle = jit(r, "#bfb8a8", 0.06, 3, 0.08); g.fillRect(r() * 512, r() * 512, 10 + r() * 50, 6 + r() * 20); }
  g.fillStyle = "rgba(40,30,30,0.3)"; for (let k = 0; k < 512; k += 256) { g.fillRect(k, 0, 3, 512); g.fillRect(0, k, 512, 3); }
});
