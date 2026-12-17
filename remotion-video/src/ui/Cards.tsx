import { AbsoluteFill, Interactive, interpolate, Sequence, useCurrentFrame } from "remotion";
import { easeOut } from "../lib/anim";
import { bodyFont, displayFont } from "../lib/theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Pop: React.FC<{ d: number; children: React.ReactNode; style: React.CSSProperties; name: string }> = ({
  d,
  children,
  style,
  name,
}) => {
  const f = useCurrentFrame();
  return (
    <Interactive.Div
      name={name}
      style={{
        position: "absolute",
        ...style,
        opacity: interpolate(f, [0, 5, d - 6, d], [0, 1, 1, 0], clamp),
        scale: interpolate(f, [0, 12], [0.6, 1], { ...clamp, easing: easeOut, output: "perceptual-scale" }),
      }}
    >
      {children}
    </Interactive.Div>
  );
};

/** Soft clay label: white pill, dark text, coloured dot. */
export const Callout: React.FC<{
  from: number;
  to: number;
  text: string;
  sub?: string;
  color?: string;
  top: number;
  /** Horizontal placement; inset is the distance from that edge in px. */
  align?: "left" | "center" | "right";
  inset?: number;
}> = ({ from, to, text, sub, color = "#ff9d3c", top, align = "center", inset = 80 }) => (
  <Sequence from={from} durationInFrames={to - from} layout="none" name={`Callout ${text}`}>
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <Pop
        d={to - from}
        name="Callout"
        style={{
          top,
          left: align === "right" ? undefined : align === "left" ? inset : 0,
          right: align === "left" ? undefined : align === "right" ? inset : 0,
          display: "flex",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            padding: "18px 34px",
            borderRadius: 999,
            background: "rgba(255,255,255,0.92)",
            boxShadow: "0 14px 34px rgba(20,22,40,0.25), inset 0 -5px 0 rgba(0,0,0,0.08)",
            fontFamily: displayFont,
            fontWeight: 700,
            fontSize: 50,
            color: "#1b1d2a",
          }}
        >
          <span style={{ width: 26, height: 26, borderRadius: 13, background: color, boxShadow: `0 0 18px ${color}` }} />
          <span>{text}</span>
          {sub ? <span style={{ fontFamily: bodyFont, fontWeight: 600, fontSize: 36, color: "#5b5f73" }}>{sub}</span> : null}
        </div>
      </Pop>
    </AbsoluteFill>
  </Sequence>
);

/** Periodic-table style tile, e.g. 14 / Si / Silicon. */
export const ElementTile: React.FC<{
  from: number;
  to: number;
  top: number;
  left?: number;
  num: string;
  sym: string;
  name: string;
  color: string;
}> = ({
  from,
  to,
  top,
  left,
  num,
  sym,
  name,
  color,
}) => (
  <Sequence from={from} durationInFrames={to - from} layout="none" name={`Tile ${sym}`}>
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <Pop
        d={to - from}
        name="ElementTile"
        style={{ top, left: left ?? 0, right: left === undefined ? 0 : undefined, display: "flex", justifyContent: "center" }}
      >
        <div
          style={{
            width: 250,
            height: 270,
            borderRadius: 40,
            background: "#ffffff",
            border: `8px solid ${color}`,
            boxShadow: "0 20px 40px rgba(20,22,40,0.25), inset 0 -10px 0 rgba(0,0,0,0.07)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: displayFont,
            color: "#1b1d2a",
          }}
        >
          <div style={{ fontSize: 40, fontWeight: 600, alignSelf: "flex-start", marginLeft: 30, color }}>{num}</div>
          <div style={{ fontSize: 120, fontWeight: 700, lineHeight: 1 }}>{sym}</div>
          <div style={{ fontFamily: bodyFont, fontSize: 34, fontWeight: 700, color: "#5b5f73" }}>{name}</div>
        </div>
      </Pop>
    </AbsoluteFill>
  </Sequence>
);
