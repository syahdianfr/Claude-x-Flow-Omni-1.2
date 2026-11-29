// Painted textures for the Nusantara sets (Canvas2D, cached, seams painted in as dark tints): palm-fibre (ijuk) and
// nipa thatch, woven bamboo walls (gedek), dark teak planks, andesite candi stone, Majapahit red brick, sand, packed
// earth, rice-paddy water, sail cloth, batik cloth and the relief-map land. Colours were checked against Poly Haven
// CC0 references (thatch_roof_angled, bamboo_wall, wood_planks, red_brick, castle_wall_slates, coast_sand) and pushed
// toward the storybook palette (muted, no lemon / lavender).
import * as THREE from "three";
import { ctex, jit } from "./paint";

const TAU = Math.PI * 2;
const U = (r: () => number, a: number, b: number) => a + (b - a) * r();
const blot = (g: CanvasRenderingContext2D, x: number, y: number, rad: number, rgb: string, a: number) => {
  const gr = g.createRadialGradient(x, y, 0, x, y, rad);
  gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(x - rad, y - rad, 2 * rad, 2 * rad);
};
const wrap = (S: number, x: number, y: number, m: number, fn: (x: number, y: number) => void) => {
  for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) if (x + ox > -m && x + ox < S + m && y + oy > -m && y + oy < S + m) fn(x + ox, y + oy);
};

/** thatch: overlapping courses of fibre strands; v runs down the slope. ijuk = black palm fibre, nipa = straw */
export const thatchTex = (kind: "ijuk" | "nipa" | "alang") => ctex("thatch" + kind, 1024, 1024, (g, r) => {
  const S = 1024;
  const pal = kind === "ijuk" ? ["#3a3430", "#2f2a28", "#45403a", "#36302c"] : kind === "nipa" ? ["#a8865a", "#9a7a50", "#b39265", "#8f7048"] : ["#c2a46a", "#b8985e", "#cbb077", "#ad8f58"];
  g.fillStyle = pal[0]; g.fillRect(0, 0, S, S);
  const C = 64;
  for (let row = 0; row < S / C; row++) {
    const y0 = row * C;
    for (let i = 0; i < 260; i++) {
      const x = U(r, 0, S), len = U(r, C * 0.9, C * 1.6), w = U(r, 1.5, 3.2), lean = U(r, -6, 6);
      g.strokeStyle = jit(r, pal[Math.floor(r() * 4)], 0.18, 4, 0.2); g.lineWidth = w; g.lineCap = "round";
      wrap(S, x, y0, 40, (xx, yy) => { g.beginPath(); g.moveTo(xx, yy - 6); g.quadraticCurveTo(xx + lean * 0.5, yy + len * 0.5, xx + lean, yy + len); g.stroke(); });
    }
    g.fillStyle = kind === "ijuk" ? "rgba(10,8,8,0.45)" : "rgba(60,40,20,0.35)"; g.fillRect(0, y0 + C - 6, S, 6); // course shadow
    g.fillStyle = kind === "ijuk" ? "rgba(120,110,100,0.12)" : "rgba(255,240,200,0.16)"; g.fillRect(0, y0 + C - 12, S, 4);
  }
  for (let i = 0; i < 14; i++) wrap(S, U(r, 0, S), U(r, 0, S), 160, (x, y) => blot(g, x, y, U(r, 60, 150), r() < 0.6 ? "40,30,20" : "255,240,210", 0.08));
});

/** woven bamboo wall (gedek): diagonal twill of split bamboo, 1024 px = 2 m */
export const gedekTex = () => ctex("gedek", 1024, 1024, (g, r) => {
  const S = 1024, N = 32, w = S / N;
  g.fillStyle = "#b89766"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const over = ((i + j) >> 1) % 2 === 0, x = i * w, y = j * w;
    g.fillStyle = jit(r, over ? "#cdb07c" : "#a88758", 0.08, 3, 0.12);
    g.fillRect(x + 1, y + 1, w - 2, w - 2);
    const gr = over ? g.createLinearGradient(x, y, x, y + w) : g.createLinearGradient(x, y, x + w, y);
    gr.addColorStop(0, "rgba(255,245,215,0.18)"); gr.addColorStop(1, "rgba(70,45,20,0.2)");
    g.fillStyle = gr; g.fillRect(x + 1, y + 1, w - 2, w - 2);
  }
  g.strokeStyle = "rgba(60,40,20,0.35)"; g.lineWidth = 2;
  for (let i = 0; i <= N; i++) { g.beginPath(); g.moveTo(i * w, 0); g.lineTo(i * w, S); g.stroke(); g.beginPath(); g.moveTo(0, i * w); g.lineTo(S, i * w); g.stroke(); }
  for (let i = 0; i < 10; i++) wrap(S, U(r, 0, S), U(r, 0, S), 160, (x, y) => blot(g, x, y, U(r, 60, 160), "80,55,30", 0.1));
});

/** dark tropical-hardwood planks (teak / ironwood), boards run along u; 1024 px = 4 m */
export const teakTex = (base = "#8a5a36") => ctex("teak" + base, 1024, 1024, (g, r) => {
  const S = 1024, BW = 64;
  g.fillStyle = "#2a1a12"; g.fillRect(0, 0, S, S);
  for (let row = 0; row < S / BW; row++) {
    let x = U(r, -200, 0);
    while (x < S) {
      const L = U(r, 280, 620), c = jit(r, base, 0.14, 4, 0.12);
      g.fillStyle = c; g.fillRect(x + 2, row * BW + 3, L - 4, BW - 6);
      g.strokeStyle = "rgba(40,22,12,0.22)"; g.lineWidth = 1.5;
      for (let k = 0; k < 5; k++) { const yy = row * BW + 8 + k * 11 + U(r, -2, 2); g.beginPath(); g.moveTo(x + 4, yy); g.bezierCurveTo(x + L * 0.3, yy + U(r, -4, 4), x + L * 0.7, yy + U(r, -4, 4), x + L - 4, yy); g.stroke(); }
      g.fillStyle = "rgba(255,235,200,0.12)"; g.fillRect(x + 2, row * BW + 3, L - 4, 4);
      g.fillStyle = "rgba(20,10,5,0.5)"; g.beginPath(); g.arc(x + 10, row * BW + BW / 2, 2.4, 0, TAU); g.arc(x + L - 10, row * BW + BW / 2, 2.4, 0, TAU); g.fill();
      x += L;
    }
  }
});

/** grey andesite of the Javanese candi: tight ashlar courses with weathering, lichen and dark seams; 1024 px = 3 m */
export const andesiteTex = () => ctex("andesite", 1024, 1024, (g, r) => {
  const S = 1024, RH = 72;
  g.fillStyle = "#4e4b48"; g.fillRect(0, 0, S, S);
  for (let row = 0; row < S / RH; row++) {
    let x = (row % 2) * 70 - U(r, 0, 60);
    while (x < S) {
      const w = U(r, 110, 220), c = jit(r, ["#8d8780", "#837d76", "#968f86", "#7c766f"][Math.floor(r() * 4)], 0.1, 4, 0.2);
      for (const ox of [0, S, -S]) {
        g.fillStyle = c; g.fillRect(x + ox + 3, row * RH + 3, w - 6, RH - 6);
        g.fillStyle = "rgba(255,250,240,0.14)"; g.fillRect(x + ox + 3, row * RH + 3, w - 6, 5);
        g.fillStyle = "rgba(30,28,26,0.18)"; g.fillRect(x + ox + 3, row * RH + RH - 8, w - 6, 5);
      }
      x += w;
    }
  }
  for (let i = 0; i < 26; i++) wrap(S, U(r, 0, S), U(r, 0, S), 140, (x, y) => blot(g, x, y, U(r, 40, 130), r() < 0.5 ? "70,90,55" : "40,36,32", 0.12));
  for (let i = 0; i < 500; i++) { g.fillStyle = r() < 0.6 ? "rgba(40,38,35,0.35)" : "rgba(230,225,215,0.3)"; g.beginPath(); g.arc(U(r, 0, S), U(r, 0, S), U(r, 1, 2.6), 0, TAU); g.fill(); }
});

/** Majapahit red brick (Menara Kudus, gates): thin long bricks, rubbed joints; 1024 px = 2.4 m */
export const redBrickTex = () => ctex("redbrickJ", 1024, 1024, (g, r) => {
  const S = 1024, RH = 40, BW = 150;
  g.fillStyle = "#8a4a34"; g.fillRect(0, 0, S, S);
  for (let row = 0; row < S / RH; row++) {
    const off = (row % 2) * BW / 2 + U(r, -10, 10);
    for (let i = -1; i < S / BW + 1; i++) {
      const x = i * BW - off, c = jit(r, ["#b8603e", "#a9553a", "#c06a46", "#9e4f36", "#c77650"][Math.floor(r() * 5)], 0.16, 5, 0.15);
      for (const ox of [0, S]) {
        g.fillStyle = c; g.fillRect(x + ox + 2, row * RH + 2, BW - 4, RH - 4);
        g.fillStyle = "rgba(255,225,200,0.13)"; g.fillRect(x + ox + 2, row * RH + 2, BW - 4, 3);
        g.fillStyle = "rgba(60,20,12,0.16)"; g.fillRect(x + ox + 2, row * RH + RH - 6, BW - 4, 4);
      }
    }
  }
  for (let i = 0; i < 14; i++) wrap(S, U(r, 0, S), U(r, 0, S), 160, (x, y) => blot(g, x, y, U(r, 60, 150), r() < 0.7 ? "60,30,20" : "255,220,190", 0.1));
});

/** white-washed plaster (modern mosque, warung walls) with soft stains */
export const plasterTex = (base: string) => ctex("plaster" + base, 512, 512, (g, r) => {
  const S = 512; g.fillStyle = base; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 18; i++) wrap(S, U(r, 0, S), U(r, 0, S), 120, (x, y) => blot(g, x, y, U(r, 40, 110), r() < 0.6 ? "120,105,90" : "255,255,250", 0.07));
  for (let i = 0; i < 300; i++) { g.fillStyle = "rgba(110,100,90,0.12)"; g.fillRect(U(r, 0, S), U(r, 0, S), 1.5, 1.5); }
});

/** ground: beach sand / packed earth yard / dry grass, 1024 px = 8 m */
export const groundTex = (kind: "sand" | "earth" | "grass" | "plaza") => ctex("ground" + kind, 1024, 1024, (g, r) => {
  const S = 1024;
  const base = { sand: "#e9d6a8", earth: "#a8845c", grass: "#74a44a", plaza: "#d8cbb4" }[kind];
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  const light = { sand: "255,245,215", earth: "214,180,130", grass: "150,200,90", plaza: "240,232,215" }[kind];
  const dark = { sand: "190,160,110", earth: "120,85,55", grass: "80,130,45", plaza: "170,155,135" }[kind];
  for (let i = 0; i < 22; i++) wrap(S, U(r, 0, S), U(r, 0, S), 300, (x, y) => blot(g, x, y, U(r, 120, 300), r() < 0.5 ? light : dark, 0.3));
  if (kind === "plaza") {
    g.strokeStyle = "rgba(120,105,90,0.35)"; g.lineWidth = 3;
    for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, S); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(S, i * 128); g.stroke(); }
  }
  const n = kind === "grass" ? 1600 : 900;
  for (let i = 0; i < n; i++) {
    const x = U(r, 0, S), y = U(r, 0, S);
    if (kind === "grass") { g.strokeStyle = r() < 0.4 ? "rgba(170,220,105,0.4)" : "rgba(70,125,35,0.45)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 3, y - 10); g.lineTo(x, y); g.lineTo(x + 3, y - 8); g.stroke(); }
    else { g.fillStyle = r() < 0.6 ? `rgba(${dark},0.4)` : `rgba(${light},0.5)`; g.beginPath(); g.arc(x, y, U(r, 1, kind === "sand" ? 2 : 3.5), 0, TAU); g.fill(); }
  }
});

/** flooded rice paddy: sky-tinted water with rows of young rice seedlings */
export const paddyTex = () => ctex("paddy", 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = "#8fb39a"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 12; i++) wrap(S, U(r, 0, S), U(r, 0, S), 300, (x, y) => blot(g, x, y, U(r, 120, 300), r() < 0.5 ? "190,215,205" : "110,150,120", 0.35));
  for (let row = 0; row < 48; row++) for (let i = 0; i < 48; i++) {
    const x = i * 21.33 + 10 + U(r, -3, 3), y = row * 21.33 + 10 + U(r, -3, 3);
    g.strokeStyle = jit(r, "#5d9a3a", 0.15, 5, 0.1); g.lineWidth = 2.2; g.lineCap = "round";
    for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(x, y + 6); g.lineTo(x + k * 3, y - 7 - Math.abs(k)); g.stroke(); }
  }
});

/** sail cloth: lateen cotton (cream) or junk mat sail (rust) with battens drawn by the geometry */
export const sailTex = (kind: "cotton" | "mat" | "indian") => ctex("sail" + kind, 512, 512, (g, r) => {
  const S = 512, base = kind === "cotton" ? "#f1e6cc" : kind === "mat" ? "#b0573a" : "#e8d8b2";
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  g.strokeStyle = kind === "mat" ? "rgba(70,25,15,0.35)" : "rgba(120,100,70,0.28)"; g.lineWidth = kind === "mat" ? 3 : 2;
  const n = kind === "mat" ? 28 : 7;
  for (let i = 1; i < n; i++) { g.beginPath(); g.moveTo((i * S) / n, 0); g.lineTo((i * S) / n, S); g.stroke(); }
  if (kind === "mat") for (let j = 1; j < 28; j++) { g.beginPath(); g.moveTo(0, (j * S) / 28); g.lineTo(S, (j * S) / 28); g.stroke(); }
  for (let i = 0; i < 10; i++) wrap(S, U(r, 0, S), U(r, 0, S), 120, (x, y) => blot(g, x, y, U(r, 50, 120), r() < 0.6 ? "120,90,60" : "255,250,235", 0.09));
});

/** batik cloth (kawung-like circles) for kain, the royal canopy and the iket */
export const batikTex = (base: string, motif: string) => ctex("rebung" + base + motif, 256, 256, (g) => {
  // songket-like cloth: rows of pucuk rebung (bamboo-shoot) triangles between thin gold bands, small dots between
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 2; row++) {
    const y0 = row * 128;
    g.fillStyle = motif; g.fillRect(0, y0 + 4, 256, 6); g.fillRect(0, y0 + 118, 256, 6);
    for (let i = 0; i < 8; i++) {
      const x = i * 32;
      g.beginPath(); g.moveTo(x + 2, y0 + 112); g.lineTo(x + 16, y0 + 20); g.lineTo(x + 30, y0 + 112); g.closePath(); g.fill();
      g.fillStyle = base; g.beginPath(); g.moveTo(x + 9, y0 + 104); g.lineTo(x + 16, y0 + 56); g.lineTo(x + 23, y0 + 104); g.closePath(); g.fill(); g.fillStyle = motif;
    }
  }
});

/** ship hull: long strakes running the whole length, thin dark seams, rare butt joints; 1024 px = 8 m along */
export const hullTex = (base: string) => ctex("hullS" + base, 1024, 512, (g, r) => {
  const S = 1024, H = 512, BW = 32;
  g.fillStyle = "#2a1a12"; g.fillRect(0, 0, S, H);
  for (let row = 0; row < H / BW; row++) {
    g.fillStyle = jit(r, base, 0.08, 3, 0.1); g.fillRect(0, row * BW + 2, S, BW - 3);
    g.fillStyle = "rgba(255,235,200,0.10)"; g.fillRect(0, row * BW + 2, S, 3);
    g.strokeStyle = "rgba(40,22,12,0.18)"; g.lineWidth = 1;
    for (let k = 0; k < 3; k++) { const yy = row * BW + 8 + k * 7; g.beginPath(); g.moveTo(0, yy); g.bezierCurveTo(S * 0.3, yy + U(r, -2, 2), S * 0.7, yy + U(r, -2, 2), S, yy); g.stroke(); }
    if (r() < 0.5) { const x = U(r, 100, 900); g.fillStyle = "rgba(30,15,8,0.6)"; g.fillRect(x, row * BW + 2, 2, BW - 3); }
  }
});

/** relief-map land colour: lowland green to highland ochre, with soft hills */
export const mapLandTex = () => ctex("mapland", 1024, 1024, (g, r) => {
  const S = 1024; g.fillStyle = "#86b45a"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 40; i++) wrap(S, U(r, 0, S), U(r, 0, S), 200, (x, y) => blot(g, x, y, U(r, 60, 200), ["120,170,70", "160,185,90", "100,150,60", "190,170,100"][Math.floor(r() * 4)], 0.35));
});
export const tex = THREE; // keep the three import used for type-only consumers
/** dried cloves spread on a tarp: thousands of small dark-brown nail shapes with round heads */
/** painted jungle slope: canopy crowns in three greens, darker ravines running down (u = around, v = down) */
export const jungleTex = () => ctex("jungle", 1024, 1024, (g, r) => {
  const S = 1024; g.fillStyle = "#4e8c4c"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 9; i++) { let x = U(r, 0, S); const w = U(r, 14, 30); g.strokeStyle = "rgba(34,74,52,0.5)"; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(x, -10); for (let y = 30; y <= S + 40; y += 40) { x += U(r, -12, 12); g.lineTo(x, y); } g.stroke(); }
  const greens = ["#5c9e54", "#3f7c46", "#6aae5c", "#4a8a4a"];
  for (let i = 0; i < 900; i++) { const x = U(r, 0, S), y = U(r, 0, S), rr = U(r, 9, 22), c = greens[i % 4]; wrap(S, x, y, 30, (xx, yy) => { g.fillStyle = c; g.beginPath(); g.arc(xx, yy, rr, 0, Math.PI * 2); g.fill(); g.fillStyle = "rgba(255,255,220,0.18)"; g.beginPath(); g.arc(xx - rr * 0.3, yy - rr * 0.3, rr * 0.45, 0, Math.PI * 2); g.fill(); }); }
});
export const cloveTarpTex = () => ctex("cloveTarp", 1024, 1024, (g, r) => {
  // stylised (oversized) cloves spread thin to dry on a blue plastic tarp (terpal), so single buds read against it
  const S = 1024; g.fillStyle = "#3a6fae"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 2600; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), a = U(r, 0, TAU), L = U(r, 22, 34), row = 0.5 + 0.5 * Math.sin((y / S) * TAU * 6);
    g.strokeStyle = jit(r, row > 0.5 ? "#9a5a36" : "#7e4528", 0.25, 6, 0.2); g.lineWidth = U(r, 5, 7); g.lineCap = "round";
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
    g.fillStyle = jit(r, "#5a2e1c", 0.2, 6, 0.2); g.beginPath(); g.arc(x, y, U(r, 5.5, 7.5), 0, TAU); g.fill();
    if (i % 3 === 0) { g.fillStyle = "rgba(255,210,170,0.35)"; g.beginPath(); g.arc(x - 1.5, y - 1.5, 2, 0, TAU); g.fill(); }
  }
});
