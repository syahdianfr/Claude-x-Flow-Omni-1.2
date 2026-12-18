// Writes the caption and part-label clips into index.html from the timeline
// (assets/scene/timeline.js). Run: node tools/overlays.mjs
// Captions: each script line is split into short chunks timed by word count.
// When the voiceover's word timings exist (transcript.json), they replace the estimate.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { BEATS, TAGS, DURATION } from "../assets/scene/timeline.js";

const here = dirname(fileURLToPath(import.meta.url));
const indexPath = join(here, "..", "index.html");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const r2 = (n) => Math.round(n * 100) / 100;

function chunks(line) {
  const words = line.split(/\s+/);
  const out = [];
  let cur = [];
  for (const w of words) {
    cur.push(w);
    if (cur.length >= 4 || (cur.length >= 2 && /[,.!?]$/.test(w))) {
      out.push(cur);
      cur = [];
    }
  }
  if (cur.length) {
    if (cur.length === 1 && out.length) out[out.length - 1].push(...cur);
    else out.push(cur);
  }
  return out;
}

const lines = [];
let n = 0;
BEATS.forEach(([start, text], i) => {
  const end = i + 1 < BEATS.length ? BEATS[i + 1][0] : DURATION;
  const parts = chunks(text);
  const total = parts.reduce((a, p) => a + p.length, 0);
  const span = end - start - 0.12;
  let t = start + 0.05;
  for (const p of parts) {
    const d = (span * p.length) / total;
    n++;
    lines.push(
      `      <div id="cap-${n}" class="clip cap overlay" data-start="${r2(t)}" data-duration="${r2(d)}" data-track-index="2"><span>${esc(p.join(" "))}</span></div>`,
    );
    t += d;
  }
});

TAGS.forEach(([start, end, text, anchor, side, stem = 120], i) => {
  const a = Array.isArray(anchor) ? anchor.join(",") : anchor;
  lines.push(
    `      <div id="tag-${i + 1}" class="clip tag overlay ${side}" data-layout-allow-overflow style="--stem: ${stem}px" data-stem="${stem}" data-start="${r2(start)}" data-duration="${r2(end - start)}" data-track-index="3" data-anchor="${a}"><i class="dot"></i><i class="stem"></i><b class="pill">${esc(text)}</b></div>`,
  );
});

const html = readFileSync(indexPath, "utf8");
const startMark = "<!-- overlays:start -->";
const endMark = "<!-- overlays:end -->";
const a = html.indexOf(startMark);
const b = html.indexOf(endMark);
if (a < 0 || b < 0) throw new Error("overlay markers missing in index.html");
const next = `${html.slice(0, a + startMark.length)}\n${lines.join("\n")}\n      ${html.slice(b)}`;
writeFileSync(indexPath, next);
console.log(`captions: ${n}, tags: ${TAGS.length}${existsSync(join(here, "..", "transcript.json")) ? " (transcript found but not yet used)" : ""}`);
