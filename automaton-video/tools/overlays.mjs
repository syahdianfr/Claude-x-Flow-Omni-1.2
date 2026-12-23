// Writes the sound bed, voiceover, caption, title-card and part-label clips into
// index.html, and sets the composition length. Run: node tools/overlays.mjs
// (after tools/retime.mjs whenever the voiceover changes). Before the
// voiceover exists (VO = null) everything sits on the design timing, and the
// captions are timed by an estimate of how fast each line would be spoken.
// Captions: one line each. A spoken line is split into the cards written in
// script.js (CAPTIONS) when they fit, or else cut automatically (cut() below);
// each card shows from its first word to the next card.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { TAGS, CARDS, DURATION, BEATS } from "../assets/scene/timeline.js";
import { VO } from "../assets/scene/vo-timing.js";
import { CAPTIONS, SCRIPT } from "../assets/scene/script.js";

const here = dirname(fileURLToPath(import.meta.url));
const indexPath = join(here, "..", "index.html");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const r2 = (n) => Math.round(n * 100) / 100;

// Captions sit on one line. Text width comes from the caption font's measured character
// widths (tools/caption-font.json, made by tools/measure-font.cjs) at the size set in
// index.html (.cap); a card may be at most CAP.max px wide, inside the 880 px box.
const FONT = JSON.parse(readFileSync(join(here, "caption-font.json"), "utf8"));
const CAP = { size: 64, max: 868 };
const textWidth = (t) => [...t].reduce((sum, ch) => sum + (FONT.widths[ch] ?? FONT.widths.M), 0) * (CAP.size / FONT.font.size);
// typographic apostrophe; a comma, colon or full stop at the end of a card is dropped: the
// line break already says it, and the row of captions looks cleaner
const cardText = (ws) => ws.map((w) => w.text).join(" ").replace(/'/g, "\u2019").replace(/[,.:;]$/, "");
// a card read too fast to take in: under 0.75 x (0.5 s + 0.3 s a word)
const floor = (n) => 0.75 * (0.5 + 0.3 * n);
// words that start a phrase (a good place to begin a new card) and words that should not end one
const OPENS = new Set(["and", "so", "but", "or", "than", "through", "across", "to", "from", "up", "that", "it", "its", "it's", "then", "just", "a", "the", "as"]);
const LEANS = new Set(["a", "an", "the", "to", "of", "your", "its", "it's", "and", "so", "than", "that", "through", "across", "from", "up", "or", "just", "back", "this"]);
const bare = (w) => w.text.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[^a-z']/g, "");

// Cut one spoken line into one-line cards: the cut with the lowest cost, where every card
// fits the width, costs 1, and costs more if it is read too fast, breaks mid-phrase, ends on
// a word that leans on the next one, or holds a lone word.
function cut(words, nextStart, lastOfFilm) {
  const n = words.length;
  const best = new Array(n + 1).fill(Infinity);
  const from = new Array(n + 1).fill(-1);
  best[0] = 0;
  for (let j = 1; j <= n; j++) {
    for (let i = j - 1; i >= 0; i--) {
      const ws = words.slice(i, j);
      if (j - i > 1 && textWidth(cardText(ws)) > CAP.max) break;
      let cost = 1;
      const start = ws[0].start - 0.04;
      const end = j === n && lastOfFilm ? Infinity : Math.min((j < n ? words[j].start : nextStart) - 0.06, ws[ws.length - 1].end + 0.7);
      cost += 6 * Math.max(0, floor(ws.length) - (end - start));
      if (end - start < 0.7) cost += 4; // a flash
      if (j < n) {
        if (/[,.!?:;]$/.test(ws[ws.length - 1].text)) cost += 0;
        else if (OPENS.has(bare(words[j]))) cost += 0.6;
        else cost += 1.6;
        if (LEANS.has(bare(ws[ws.length - 1]))) cost += 3;
      }
      if (ws.length === 1) cost += 1.5;
      if (best[i] + cost < best[j]) {
        best[j] = best[i] + cost;
        from[j] = i;
      }
    }
  }
  const out = [];
  for (let j = n; j > 0; j = from[j]) out.unshift(words.slice(from[j], j));
  return out;
}

// The cards written in script.js (split by "|"), matched to the spoken words. Returns null
// when they do not spell the same words or a card is too wide for one line, and the line is
// cut automatically instead.
const squash = (t) => t.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[^a-z0-9']/g, "");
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
    if (have !== card || textWidth(cardText(got)) > CAP.max) return null;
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
// the spoken words: from the voiceover, or a guess at a calm reading pace (0.066 s a letter)
function estimate() {
  const words = [];
  SCRIPT.forEach((text, line) => {
    const start = BEATS[line][0];
    const room = (BEATS[line + 1]?.[0] ?? DURATION - 1.2) - start - 0.25;
    const list = text.split(/\s+/);
    const weight = list.map((w) => w.length + 1.6 + (/[,.]$/.test(w) ? 3 : 0));
    const pace = Math.min(0.066, room / weight.reduce((a, b) => a + b, 0));
    let t = start;
    list.forEach((w, k) => {
      words.push({ text: w, line, start: t, end: t + pace * (w.length + 1.2) });
      t += pace * weight[k];
    });
  });
  return words;
}
const WORDS = VO ? VO.words : estimate();
if (VO) lines.push(`      <audio id="voiceover" data-start="0" data-duration="${VO.duration}" data-track-index="5" data-volume="1" src="${VO.audio}"></audio>`);
// line 1 is the hook: the on-screen title carries it, so it gets no caption
for (let i = 1; i < SCRIPT.length; i++) {
  const words = WORDS.filter((w) => w.line === i);
  const next = WORDS.find((w) => w.line === i + 1);
  const last = i === SCRIPT.length - 1;
  const hand = byHand(words, CAPTIONS[i]);
  if (CAPTIONS[i] && !hand) console.warn(`line ${i + 1}: the cards in script.js do not fit one line or the words; cut automatically`);
  for (const c of hand ?? cut(words, next ? next.start : Infinity, last)) cards.push(Object.assign(c, { line: i }));
}
// on screen from just before its first word to the next card, or 0.7 s past its last word in a
// long pause (the last card too, so the film ends on a clean frame and loops)
const span = (k) => {
  const card = cards[k];
  const start = Math.max(0, card[0].start - 0.04);
  const spoken = card[card.length - 1].end;
  if (k === cards.length - 1) return [start, Math.min(DURATION, spoken + 0.7)];
  return [start, Math.min(cards[k + 1][0].start - 0.04, spoken + 0.7)];
};
cards.forEach((card, k) => {
  const [start, end] = span(k);
  lines.push(
    `      <div id="cap-${k + 1}" class="clip cap overlay" data-start="${r2(start)}" data-duration="${r2(end - start)}" data-track-index="2"><span>${esc(cardText(card))}</span></div>`,
  );
});
const n = cards.length;
const slow = cards.filter((c, k) => { const [a, b] = span(k); return b - a < floor(c.length); }).length;
const widest = Math.max(0, ...cards.map((c) => textWidth(cardText(c))));
if (process.env.CAP_LIST) cards.forEach((c, k) => { const [a, b] = span(k); console.log(`${a.toFixed(2).padStart(6)} ${(b - a).toFixed(2)}s ${Math.round(textWidth(cardText(c))).toString().padStart(4)}px ${b - a < floor(c.length) ? "FAST " : "     "}${cardText(c)}`); });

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
  [/(<canvas id="machine-canvas"[^>]*?data-duration=")[\d.]+(")/, DURATION],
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
console.log(`duration: ${DURATION}s, sound bed: ${existsSync(join(here, "..", "assets", "audio", "sfx.mp3")) ? "yes" : "no"}, voiceover: ${VO ? "yes" : "not yet"}, captions: ${n} (${VO ? "" : "estimated timing, "}one line, widest ${Math.round(widest)} px, ${slow} under the read floor), cards: ${CARDS.length}, tags: ${TAGS.length}`);
