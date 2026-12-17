import { useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";

/**
 * An original, generic social feed for the phone screen (no app branding,
 * no people). Drawn once into a tall canvas, then copied into the screen
 * canvas at the current scroll offset every frame.
 */
const W = 780;
const H = 1634;
const CARD = 660;

type Painter = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => void;

const sky = (g: CanvasRenderingContext2D, y: number, h: number, stops: string[]) => {
  const gr = g.createLinearGradient(0, y, 0, y + h);
  stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c));
  return gr;
};

const pictures: Painter[] = [
  // desert dunes at sunset (a nod to the sand)
  (g, x, y, w, h) => {
    g.fillStyle = sky(g, y, h, ["#ff9a76", "#ffc38b", "#ffe1a8"]);
    g.fillRect(x, y, w, h);
    g.fillStyle = "#fff4d6";
    g.beginPath();
    g.arc(x + w * 0.68, y + h * 0.42, 54, 0, Math.PI * 2);
    g.fill();
    const dune = (y0: number, amp: number, col: string, ph: number) => {
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(x, y + h);
      for (let i = 0; i <= 40; i++) {
        const t = i / 40;
        g.lineTo(x + t * w, y + y0 + Math.sin(t * 5 + ph) * amp);
      }
      g.lineTo(x + w, y + h);
      g.fill();
    };
    dune(h * 0.62, 26, "#e9b77b", 0.4);
    dune(h * 0.74, 30, "#d99a5c", 2.1);
    dune(h * 0.88, 22, "#c78245", 4.0);
  },
  // a tiny chip illustration
  (g, x, y, w, h) => {
    g.fillStyle = sky(g, y, h, ["#b9f0dc", "#8fe0c6"]);
    g.fillRect(x, y, w, h);
    const cx = x + w / 2;
    const cy = y + h / 2;
    g.fillStyle = "#e7b75c";
    for (let i = 0; i < 7; i++) {
      const o = -96 + i * 32;
      g.fillRect(cx + o - 6, cy - 150, 12, 300);
      g.fillRect(cx - 150, cy + o - 6, 300, 12);
    }
    g.fillStyle = "#2b2f3d";
    g.beginPath();
    g.roundRect(cx - 120, cy - 120, 240, 240, 22);
    g.fill();
    g.fillStyle = "#4b5270";
    g.beginPath();
    g.roundRect(cx - 70, cy - 70, 140, 140, 14);
    g.fill();
  },
  // ocean waves
  (g, x, y, w, h) => {
    g.fillStyle = sky(g, y, h, ["#9ad8ff", "#5fb2f0", "#2f7fd0"]);
    g.fillRect(x, y, w, h);
    for (let k = 0; k < 6; k++) {
      g.strokeStyle = `rgba(255,255,255,${0.55 - k * 0.07})`;
      g.lineWidth = 10;
      g.beginPath();
      for (let i = 0; i <= 40; i++) {
        const t = i / 40;
        g.lineTo(x + t * w, y + h * (0.3 + k * 0.12) + Math.sin(t * 9 + k) * 14);
      }
      g.stroke();
    }
  },
  // mountains and a lake
  (g, x, y, w, h) => {
    g.fillStyle = sky(g, y, h, ["#cdb8ff", "#f6c7e3"]);
    g.fillRect(x, y, w, h);
    const peak = (px: number, ph: number, pw: number, col: string) => {
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(x + px - pw, y + h * 0.7);
      g.lineTo(x + px, y + h * 0.7 - ph);
      g.lineTo(x + px + pw, y + h * 0.7);
      g.fill();
    };
    peak(w * 0.3, 230, 220, "#7b6bc9");
    peak(w * 0.68, 290, 260, "#5f52b0");
    g.fillStyle = "#9fd3f5";
    g.fillRect(x, y + h * 0.7, w, h * 0.3);
  },
  // donut on yellow
  (g, x, y, w, h) => {
    g.fillStyle = "#ffe07a";
    g.fillRect(x, y, w, h);
    g.fillStyle = "#f2a65a";
    g.beginPath();
    g.arc(x + w / 2, y + h / 2, 150, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#ff8fc7";
    g.beginPath();
    g.arc(x + w / 2, y + h / 2 - 6, 132, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#ffe07a";
    g.beginPath();
    g.arc(x + w / 2, y + h / 2, 48, 0, Math.PI * 2);
    g.fill();
  },
];

const avatarCols = ["#ff8a65", "#4dd0e1", "#9575cd", "#81c784", "#ffb74d"];

const makeTall = () => {
  const n = 10;
  const pad = 140;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = pad + n * (CARD + 40) + 200;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fbf4ee";
  g.fillRect(0, 0, c.width, c.height);
  // story bubbles: plain colour rings, no faces
  for (let i = 0; i < 5; i++) {
    g.strokeStyle = ["#ff6fb5", "#ffb547", "#7c6cff", "#38bdf8", "#4ade80"][i];
    g.lineWidth = 8;
    g.beginPath();
    g.arc(90 + i * 150, pad + 60, 52, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = avatarCols[i];
    g.beginPath();
    g.arc(90 + i * 150, pad + 60, 40, 0, Math.PI * 2);
    g.fill();
  }
  for (let k = 0; k < n; k++) {
    const y = pad + 160 + k * (CARD + 40);
    const x = 40;
    const w = W - 80;
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.roundRect(x, y, w, CARD, 34);
    g.fill();
    g.fillStyle = avatarCols[k % avatarCols.length];
    g.beginPath();
    g.roundRect(x + 24, y + 22, 54, 54, 16);
    g.fill();
    g.fillStyle = "#d9d2cc";
    g.beginPath();
    g.roundRect(x + 96, y + 30, 220, 18, 9);
    g.fill();
    g.fillStyle = "#ebe5df";
    g.beginPath();
    g.roundRect(x + 96, y + 58, 140, 14, 7);
    g.fill();
    g.save();
    g.beginPath();
    g.roundRect(x + 20, y + 96, w - 40, 420, 24);
    g.clip();
    pictures[k % pictures.length](g, x + 20, y + 96, w - 40, 420);
    g.restore();
    // heart + bubble + share
    g.fillStyle = k % 3 === 0 ? "#ff4f7b" : "#c9c1ba";
    const hx = x + 46;
    const hy = y + 560;
    g.beginPath();
    g.moveTo(hx, hy + 12);
    g.bezierCurveTo(hx - 26, hy - 6, hx - 14, hy - 26, hx, hy - 12);
    g.bezierCurveTo(hx + 14, hy - 26, hx + 26, hy - 6, hx, hy + 12);
    g.fill();
    g.strokeStyle = "#c9c1ba";
    g.lineWidth = 5;
    g.beginPath();
    g.arc(x + 110, y + 556, 16, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.moveTo(x + 160, y + 570);
    g.lineTo(x + 180, y + 544);
    g.lineTo(x + 196, y + 570);
    g.stroke();
    g.fillStyle = "#e6dfd8";
    g.beginPath();
    g.roundRect(x + 24, y + 594, w * 0.62, 14, 7);
    g.fill();
    g.beginPath();
    g.roundRect(x + 24, y + 620, w * 0.4, 14, 7);
    g.fill();
  }
  return c;
};

/** Screen texture for the Phone's `screenMap`, scrolled `scroll` pixels down the feed. */
export const useFeedTexture = (scroll: number) => {
  const st = useMemo(() => {
    const tall = makeTall();
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = 8;
    return { tall, c, t };
  }, []);
  const g = st.c.getContext("2d")!;
  const maxScroll = st.tall.height - H;
  const s = Math.max(0, Math.min(maxScroll, scroll));
  g.drawImage(st.tall, 0, s, W, H, 0, 0, W, H);
  // status bar and home indicator stay put
  g.fillStyle = "#fbf4ee";
  g.fillRect(0, 0, W, 110);
  g.fillStyle = "#2a2522";
  g.font = "600 40px Inter, sans-serif";
  g.fillText("10:08", 70, 72);
  g.fillRect(W - 150, 46, 56, 26);
  g.fillStyle = "#fbf4ee";
  g.fillRect(W - 146, 50, 14, 18);
  g.fillStyle = "#2a2522";
  g.fillRect(W - 92, 53, 5, 12);
  for (let i = 0; i < 4; i++) g.fillRect(W - 240 + i * 14, 70 - i * 8, 9, 6 + i * 8);
  g.fillStyle = "rgba(40,35,32,0.75)";
  g.beginPath();
  g.roundRect(W / 2 - 120, H - 40, 240, 10, 5);
  g.fill();
  st.t.needsUpdate = true;
  return st.t;
};
