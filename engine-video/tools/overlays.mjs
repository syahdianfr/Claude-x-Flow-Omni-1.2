// Writes the sound bed, voiceover, caption, title-card and part-label clips into
// index.html, and sets the composition length. Run: node tools/overlays.mjs
// (after tools/retime.mjs whenever the voiceover changes). Before the
// voiceover exists (VO = null) it writes the cards and labels on the design
// timing and no audio or captions.
// Captions: each spoken line is split into the cards written in script.js
// (CAPTIONS), or automatically into short cards of up to four words, each shown
// from its first word to the next card.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { TAGS, CARDS, DURATION, BEATS } from "../assets/scene/timeline.js";
import { VO } from "../assets/scene/vo-timing.js";
import { CAPTIONS } from "../assets/scene/script.js";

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

// The cards written in script.js (split by "|"), matched to the spoken words. Returns null
// when they do not spell the same words, and the line is split automatically instead.
const squash = (t) => t.toLowerCase().replace(/[^a-z0-9']/g, "");
function byHand(words, text) {
  if (!text) return null;
  const out = [];
  let k = 0;
  for (const card of text.split("|").map(squash)) {
    const got = [];
    let have = "";
    while (k < words.length && have.length < card.length) {
      got.push(words[k]);
      have += squash(words[k++].text);
    }
    if (have !== card) return null;
    out.push(got);
  }
  return k === words.length ? out : null;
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
  for (let i = 1; i < VO.lines.length; i++) {
    const words = VO.words.filter((w) => w.line === i);
    for (const c of byHand(words, CAPTIONS[i]) ?? chunks(words)) cards.push(Object.assign(c, { line: i }));
  }
}
// on screen from just before its first word to the next card, or 0.7 s past its last word in a
// long pause; the last card holds to the end of the film
const span = (k) => {
  const card = cards[k];
  const start = Math.max(0, card[0].start - 0.04);
  if (k === cards.length - 1) return [start, DURATION];
  const spoken = card[card.length - 1].end;
  return [start, Math.min(cards[k + 1][0].start - 0.06, spoken + 0.7)];
};
// a card read too fast to take in (under 0.75 x (0.5 s + 0.3 s a word)) joins a neighbour from
// the same line, up to seven words
const floor = (card) => 0.75 * (0.5 + 0.3 * card.length);
for (let changed = true; changed; ) {
  changed = false;
  for (let k = 0; k < cards.length; k++) {
    const [a, b] = span(k);
    if (b - a >= floor(cards[k])) continue;
    const join = (i) => i >= 0 && i < cards.length && cards[i].line === cards[k].line && cards[i].length + cards[k].length <= 7;
    // a card that ends a phrase joins the one before it; otherwise the one after
    const ends = /[,.!?:]$/.test(cards[k][cards[k].length - 1].text);
    const order = ends ? [k - 1, k + 1] : [k + 1, k - 1];
    const into = order.find(join) ?? -1;
    if (into < 0) continue;
    const [first, second] = into > k ? [k, into] : [into, k];
    cards.splice(first, 2, Object.assign([...cards[first], ...cards[second]], { line: cards[k].line }));
    changed = true;
    break;
  }
}
cards.forEach((card, k) => {
  const [start, end] = span(k);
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
