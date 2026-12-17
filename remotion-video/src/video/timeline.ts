import type { Caption } from "@remotion/captions";
import raw from "../../public/audio/voiceover.captions.json";

export const FPS = 30;

/**
 * The voiceover is cut at its natural pauses (found with ffmpeg
 * silencedetect) into one piece per scene. Each piece starts `lead` frames
 * into its scene, so every cut gets a short breath before the next line.
 * seg = [start, end] in seconds of the original mp3.
 */
export type SceneDef = {
  id: string;
  dur: number;
  seg: [number, number];
  lead: number;
  step?: { num: string; label: string; accent: string };
};

export const SCENES: SceneDef[] = [
  { id: "S01-Hook", dur: 134, seg: [0, 4.05], lead: 0 },
  { id: "S02-Purify", dur: 173, seg: [4.05, 9.2], lead: 6, step: { num: "1", label: "PURIFY", accent: "#ff9d3c" } },
  { id: "S03-Grow", dur: 210, seg: [9.2, 15.6], lead: 6, step: { num: "2", label: "GROW", accent: "#ff7a2f" } },
  { id: "S04-Slice", dur: 155, seg: [15.6, 20.2], lead: 6, step: { num: "3", label: "SLICE & POLISH", accent: "#5cc8ff" } },
  { id: "S05-Clean", dur: 198, seg: [20.2, 26.15], lead: 6, step: { num: "4", label: "CLEANROOM", accent: "#ffd23f" } },
  { id: "S06-Print", dur: 206, seg: [26.15, 32.42], lead: 6, step: { num: "5", label: "PRINT", accent: "#b46cff" } },
  { id: "S07-Build", dur: 230, seg: [32.42, 39.5], lead: 6, step: { num: "6", label: "BUILD UP", accent: "#3fd6c4" } },
  { id: "S08-Test", dur: 158, seg: [39.5, 44.15], lead: 6, step: { num: "7", label: "TEST & CUT", accent: "#4ade80" } },
  { id: "S09-Package", dur: 191, seg: [44.15, 49.9], lead: 6, step: { num: "8", label: "PACKAGE", accent: "#ff6fb5" } },
  { id: "S10-Outro", dur: 196, seg: [49.9, 53.92], lead: 6 },
];

export const sceneStart = (i: number) => SCENES.slice(0, i).reduce((a, s) => a + s.dur, 0);
export const TOTAL_FRAMES = sceneStart(SCENES.length);

/** Scene-local frame at which the voiceover reaches `t` seconds of the mp3. */
export const voAt = (i: number) => (t: number) => SCENES[i].lead + (t - SCENES[i].seg[0]) * FPS;

/** Maps a time in the mp3 to milliseconds on the final timeline. */
const toTimeline = (ms: number) => {
  const t = ms / 1000;
  const i = Math.max(
    0,
    SCENES.findIndex((s) => t >= s.seg[0] && t < s.seg[1]),
  );
  const s = SCENES[i];
  return ((sceneStart(i) + s.lead) / FPS + (t - s.seg[0])) * 1000;
};

type Token = { text: string; startMs: number; endMs: number; timestampMs: number | null; confidence: number | null };

/**
 * Whisper tokens merged into words (a token without a leading space
 * belongs to the previous word), moved onto the final timeline, with a
 * page break after punctuation so captions follow the sentence rhythm.
 */
export const TIMELINE_CAPTIONS: Caption[] = (() => {
  const words: Caption[] = [];
  for (const tok of raw as Token[]) {
    const prev = words[words.length - 1];
    if (prev && !tok.text.startsWith(" ")) {
      prev.text += tok.text;
      // Whisper stamps trailing punctuation with the next sentence's time,
      // which may already be in the next scene: only real syllables extend.
      if (/\w/.test(tok.text)) prev.endMs = toTimeline(tok.endMs);
    } else {
      words.push({
        text: tok.text,
        startMs: toTimeline(tok.startMs),
        endMs: toTimeline(tok.endMs),
        timestampMs: tok.timestampMs === null ? null : toTimeline(tok.timestampMs),
        confidence: tok.confidence,
      });
    }
  }
  return words.map((w) => ({ ...w, pageBreakAfter: /[.,?!]$/.test(w.text.trim()) }));
})();
