import { createTikTokStyleCaptions, type TikTokPage } from "@remotion/captions";
import { useMemo } from "react";
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { easeOut } from "../lib/anim";
import { bodyFont } from "../lib/theme";
import { TIMELINE_CAPTIONS } from "./timeline";

const SWITCH_EVERY_MS = 1300;
const ACTIVE = "#ffd23f";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// A dark rim built from shadows reads on both the light clay sets and the
// dark hook / lithography scenes.
const rim = [
  "0 0 2px #10121a",
  "3px 3px 0 #10121a",
  "-3px 3px 0 #10121a",
  "3px -3px 0 #10121a",
  "-3px -3px 0 #10121a",
  "0 4px 0 #10121a",
  "0 10px 26px rgba(0,0,0,0.45)",
].join(", ");

const Page: React.FC<{ page: TikTokPage; dur: number }> = ({ page, dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const now = page.startMs + (frame / fps) * 1000;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: 70,
          right: 70,
          top: 1250,
          textAlign: "center",
          fontFamily: bodyFont,
          fontWeight: 900,
          fontSize: 84,
          lineHeight: 1.12,
          letterSpacing: -1,
          whiteSpace: "pre-wrap",
          color: "#ffffff",
          textShadow: rim,
          opacity: interpolate(frame, [0, 3, dur - 3, dur], [0, 1, 1, 0], clamp),
          translate: interpolate(frame, [0, 7], ["0px 24px", "0px 0px"], { ...clamp, easing: easeOut }),
        }}
      >
        {page.tokens.map((t, i) => {
          const active = t.fromMs <= now && t.toMs > now;
          const pop = interpolate(now - t.fromMs, [0, 120], [1.14, 1], clamp);
          return (
            <span
              key={`${t.fromMs}-${i}`}
              style={{
                display: "inline-block",
                color: active ? ACTIVE : "#ffffff",
                scale: active ? String(pop) : "1",
                whiteSpace: "pre",
              }}
            >
              {t.text}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** TikTok-style word captions on the final (gapped) timeline. */
export const Captions: React.FC = () => {
  const { fps } = useVideoConfig();
  const { pages } = useMemo(
    () => createTikTokStyleCaptions({ captions: TIMELINE_CAPTIONS, combineTokensWithinMilliseconds: SWITCH_EVERY_MS }),
    [],
  );
  return (
    <>
      {pages.map((page, i) => {
        const next = pages[i + 1];
        const from = Math.round((page.startMs / 1000) * fps);
        const lastEnd = page.tokens[page.tokens.length - 1].toMs;
        const endMs = Math.min(next ? next.startMs : Infinity, lastEnd + 450);
        const to = Math.round((endMs / 1000) * fps);
        if (to <= from) return null;
        return (
          <Sequence key={i} from={from} durationInFrames={to - from} name={`Caption ${page.text.trim()}`} layout="none">
            <Page page={page} dur={to - from} />
          </Sequence>
        );
      })}
    </>
  );
};
