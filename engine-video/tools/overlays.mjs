// Writes the sound bed, voiceover, caption, title-card and part-label clips into
// index.html, and sets the composition length. Run: node tools/overlays.mjs
// (after tools/retime.mjs whenever the voiceover changes). Before the
// voiceover exists (VO = null) it writes the cards and labels on the design
// timing and no audio or captions.
// Captions: each spoken line is split into short cards of up to four words,
// each shown from its first word to the next card.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { TAGS, CARDS, DURATION, BEATS } from "../assets/scene/timeline.js";
import { VO } from "../assets/scene/vo-timing.js";

const here = dirname(fileURLToPath(import.meta.url));
const indexPath = join(here, "..", "index.html");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const r2 = (n) => Math.round(n * 100) / 100;

// Split a spoken line into cards: break at punctuation, then cut long
// phrases into even pieces of at most four words. A lone word joins the next
// phrase, except a word that ends the line ("Click.") keeps a card of its own.
function chunks(words) {
  const phrases = [];
  let cur = [];
  for (const w of words) {
    cur.push(w);
    if (/[,.!?]$/.test(w.text)) {
      phrases.push(cur);
      cur = [];
    }
  }
  if (cur.length) phrases.push(cur);
  for (let i = 0; i < phrases.length - 1; i++) {
    if (phrases[i].length === 1) {
      phrases[i + 1] = [...phrases[i], ...phrases[i + 1]];
      phrases.splice(i, 1);
      i--;
    }
  }
  const out = [];
  for (const p of phrases) {
    const k = Math.ceil(p.length / 4);
    const base = Math.floor(p.length / k);
    let extra = p.length % k;
    for (let i = 0; i < p.length; ) {
      const size = base + (extra-- > 0 ? 1 : 0);
      out.push(p.slice(i, i + size));
      i += size;
    }
  }
  return out;
}

const lines = [];
const cards = [];
// the sound bed (effects only, no music), built by tools/sfx.mjs
if (existsSync(join(here, "..", "assets", "audio", "sfx.mp3"))) {
  lines.push(`      <audio id="sfx" data-start="0" data-duration="${DURATION}" data-track-index="6" data-volume="1" src="assets/audio/sfx.mp3"></audio>`);
}
if (VO) {
  lines.push(`      <audio id="voiceover" data-start="0" data-duration="${VO.duration}" data-track-index="5" data-volume="1" src="${VO.audio}"></audio>`);
  // line 1 is the hook: the on-screen title carries it, so it gets no caption
  for (let i = 1; i < VO.lines.length; i++) cards.push(...chunks(VO.words.filter((w) => w.line === i)));
}
cards.forEach((card, k) => {
  const start = Math.max(0, card[0].start - 0.04);
  const spoken = card[card.length - 1].end;
  const next = k + 1 < cards.length ? cards[k + 1][0].start - 0.06 : DURATION;
  const end = Math.min(next, spoken + 0.7); // drop the card in long pauses
  lines.push(
    `      <div id="cap-${k + 1}" class="clip cap overlay" data-start="${r2(start)}" data-duration="${r2(end - start)}" data-track-index="2"><span>${esc(card.map((w) => w.text).join(" "))}</span></div>`,
  );
});
const n = cards.length;

CARDS.forEach(([start, end, id, cls, html]) => {
  lines.push(
    `      <div id="${id}" class="clip ${cls} overlay" data-start="${r2(start)}" data-duration="${r2(end - start)}" data-track-index="4">${html}</div>`,
  );
});

TAGS.forEach(([start, end, text, anchor, side, stem = 120], i) => {
  const a = Array.isArray(anchor) ? anchor.join(",") : anchor;
  lines.push(
    `      <div id="tag-${i + 1}" class="clip tag overlay ${side}" data-layout-allow-overflow style="--stem: ${stem}px" data-stem="${stem}" data-start="${r2(start)}" data-duration="${r2(end - start)}" data-track-index="3" data-anchor="${a}"><i class="dot"></i><i class="stem"></i><b class="pill">${esc(text)}</b></div>`,
  );
});

let html = readFileSync(indexPath, "utf8");
// the composition and the 3D canvas run for the whole film
const sync = [
  [/(<div\s+id="root"[^>]*?data-duration=")[\d.]+(")/, DURATION],
  [/(<canvas id="engine-canvas"[^>]*?data-duration=")[\d.]+(")/, DURATION],
  [/(<div id="hook"[^>]*?data-duration=")[\d.]+(")/, r2(BEATS[1][0] - 0.02)], // the title holds until line 2
];
for (const [re, value] of sync) {
  if (!re.test(html)) throw new Error(`no match for ${re}`);
  html = html.replace(re, `$1${value}$2`);
}
const startMark = "<!-- overlays:start -->";
const endMark = "<!-- overlays:end -->";
const a = html.indexOf(startMark);
const b = html.indexOf(endMark);
if (a < 0 || b < 0) throw new Error("overlay markers missing in index.html");
const next = `${html.slice(0, a + startMark.length)}\n${lines.join("\n")}\n      ${html.slice(b)}`;
writeFileSync(indexPath, next);
console.log(`duration: ${DURATION}s, sound bed: ${existsSync(join(here, "..", "assets", "audio", "sfx.mp3")) ? "yes" : "no"}, voiceover: ${VO ? "yes" : "not yet"}, captions: ${n}, cards: ${CARDS.length}, tags: ${TAGS.length}`);
