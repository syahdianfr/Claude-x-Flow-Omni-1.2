import React from "react";
import {
  AbsoluteFill,
  Interactive,
  interpolate,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { easeOut } from "../lib/anim";
import { bodyFont, C, displayFont } from "../lib/theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Renders "**word**" segments in the accent color. */
const Highlighted: React.FC<{ text: string; accent: string }> = ({
  text,
  accent,
}) => (
  <>
    {text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith("**") ? (
        <span key={i} style={{ color: accent }}>
          {part.slice(2, -2)}
        </span>
      ) : (
        <React.Fragment key={i}>{part}</React.Fragment>
      ),
    )}
  </>
);

const CaptionInner: React.FC<{
  text: string;
  accent: string;
  top: number;
  size: number;
  duration: number;
}> = ({ text, accent, top, size, duration }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <Interactive.Div
        name="Caption"
        style={{
          position: "absolute",
          left: 90,
          right: 90,
          top,
          textAlign: "center",
          fontFamily: bodyFont,
          fontWeight: 800,
          fontSize: size,
          lineHeight: 1.15,
          color: C.white,
          letterSpacing: -0.5,
          textShadow: "0 4px 24px rgba(0,0,0,0.85), 0 0 2px rgba(0,0,0,0.9)",
          opacity: interpolate(
            frame,
            [0, 8, duration - 8, duration],
            [0, 1, 1, 0],
            clamp,
          ),
          translate: interpolate(frame, [0, 14], ["0px 40px", "0px 0px"], {
            ...clamp,
            easing: easeOut,
          }),
          filter: `blur(${interpolate(frame, [0, 10], [12, 0], clamp)}px)`,
        }}
      >
        <Highlighted text={text} accent={accent} />
      </Interactive.Div>
    </AbsoluteFill>
  );
};

/** One caption line. Keep `top` between 300 and ~1450 (9:16 safe zone). */
export const Caption: React.FC<{
  from: number;
  to: number;
  text: string;
  accent?: string;
  top?: number;
  size?: number;
}> = ({ from, to, text, accent = C.gold, top = 1240, size = 62 }) => (
  <Sequence from={from} durationInFrames={to - from} layout="none">
    <CaptionInner
      text={text}
      accent={accent}
      top={top}
      size={size}
      duration={to - from}
    />
  </Sequence>
);

/** Big hero word, e.g. "PASIR". */
export const HeroWord: React.FC<{
  from: number;
  to: number;
  text: string;
  color?: string;
  top?: number;
  size?: number;
}> = ({ from, to, text, color = C.gold, top = 1180, size = 210 }) => (
  <Sequence from={from} durationInFrames={to - from} layout="none">
    <HeroInner text={text} color={color} top={top} size={size} d={to - from} />
  </Sequence>
);

const HeroInner: React.FC<{
  text: string;
  color: string;
  top: number;
  size: number;
  d: number;
}> = ({ text, color, top, size, d }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <Interactive.Div
        name="HeroWord"
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top,
          textAlign: "center",
          fontFamily: displayFont,
          fontWeight: 700,
          fontSize: size,
          letterSpacing: interpolate(frame, [0, 20], [40, 6], {
            ...clamp,
            easing: easeOut,
          }),
          color,
          textShadow: `0 0 60px ${color}, 0 6px 30px rgba(0,0,0,0.9)`,
          opacity: interpolate(frame, [0, 4, d - 6, d], [0, 1, 1, 0], clamp),
          scale: interpolate(frame, [0, 10], [1.35, 1], {
            ...clamp,
            easing: easeOut,
            output: "perceptual-scale",
          }),
        }}
      >
        {text}
      </Interactive.Div>
    </AbsoluteFill>
  );
};

/** Chapter label shown near the top of each process scene. */
export const ChapterTag: React.FC<{
  num?: string;
  label: string;
  accent: string;
  duration: number;
}> = ({ num, label, accent, duration }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <Interactive.Div
        name="ChapterTag"
        style={{
          position: "absolute",
          top: 320,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          opacity: interpolate(
            frame,
            [4, 14, duration - 10, duration],
            [0, 1, 1, 0],
            clamp,
          ),
          translate: interpolate(frame, [4, 20], ["0px -30px", "0px 0px"], {
            ...clamp,
            easing: easeOut,
          }),
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 22,
            padding: "16px 34px",
            borderRadius: 999,
            background: "rgba(5,6,10,0.55)",
            border: `2px solid ${accent}`,
            boxShadow: `0 0 40px ${accent}55`,
            fontFamily: displayFont,
            fontWeight: 700,
            fontSize: 46,
            color: C.white,
            letterSpacing: 4,
          }}
        >
          {num ? <span style={{ color: accent }}>{num}</span> : null}
          <span>{label}</span>
        </div>
      </Interactive.Div>
    </AbsoluteFill>
  );
};

/** Flash used on cut points (TransitionSeries.Overlay). */
export const Flash: React.FC<{ color?: string }> = ({ color = "#ffffff" }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill
      style={{
        backgroundColor: color,
        opacity: interpolate(
          frame,
          [0, durationInFrames / 2, durationInFrames],
          [0, 0.9, 0],
          clamp,
        ),
      }}
    />
  );
};
