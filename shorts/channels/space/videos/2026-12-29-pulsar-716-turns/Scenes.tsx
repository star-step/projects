import type { ReactNode } from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, Line, useCue, useProgress, useTiming } from "../../../../src/kit";
import { Ball, direction, Dots, Glow, Pulsar, PX, Sky, Stage } from "./Pulsar3D";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const FPS = 30;
const HZ = 716;
const WARM = "#FFAA5C";
/** Turn of the star, in radians, `frames` later, slowed down a thousand times. */
const slowed = (frames: number) => (frames / FPS) * (HZ / 1000) * Math.PI * 2;

const Note = ({ children }: { children: ReactNode }) => (
  <div style={{ position: "absolute", left: 70, right: 70, top: 1240, textAlign: "center", fontSize: 34, fontWeight: 500, lineHeight: 1, color: palette.muted }}>{children}</div>
);

/** Turns the real star has made since the first frame of the video. */
const useTurns = () => {
  const frame = useCurrentFrame();
  return Math.floor(((useTiming().from + frame) / FPS) * HZ).toLocaleString("en-US");
};

const Tally = () => (
  <div style={{ position: "absolute", left: 70, right: 70, top: 205, display: "flex", justifyContent: "center", alignItems: "baseline", gap: 14, fontSize: 38, fontWeight: 500, lineHeight: 1, color: palette.muted }}>
    <span style={{ color: palette.accent, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>{useTurns()}</span>turns since you pressed play
  </div>
);

/** The bars are to scale: 500 turns a second is the top of the blender range. */
const Opening = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const compare = p(cue("faster"), 20);
  const full = 900;
  return (
    <>
      <Sky seed="a" />
      <Stage cy={800 - compare * 65} turn={frame * 0.002} lift={0.22}>
        <Pulsar radius={1.6 - compare * 0.5} angle={frame * 0.9} smear={1} beam={4 - compare * 1.2} />
      </Stage>
      <Tally />
      <Line at={0} y={335} size={150} color={palette.accent}>716 turns</Line>
      <Line at={cue("every")} y={445} size={60} weight={500}>every second</Line>
      <div style={{ opacity: compare, fontSize: 42, fontWeight: 800, lineHeight: 1 }}>
        <div style={{ position: "absolute", left: 90, top: 965 }}>This star: 716</div>
        <div style={{ position: "absolute", left: 90, top: 1100 }}>Blender blades: 250 to 500</div>
      </div>
      <Canvas>
        <rect x={90} y={1020} height={46} rx={6} width={full * compare} fill={palette.accent} />
        <rect x={90} y={1155} height={46} rx={6} width={full * (500 / HZ) * p(cue("blades"), 20)} fill={palette.muted} />
        <rect x={90} y={1155} height={46} rx={6} width={full * (250 / HZ) * p(cue("blades"), 14)} fill={palette.ink} opacity={0.55} />
      </Canvas>
      <Note>Illustration, turns per second</Note>
    </>
  );
};

const Slow = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const lap = ((frame / FPS) * HZ) / 1000;
  const part = lap % 1;
  const a = part * Math.PI * 2;
  const cx = 540, cy = 1110, r = 62;
  return (
    <>
      <Sky seed="b" />
      <Stage cy={700} lift={0.26}>
        <Pulsar radius={1.35} angle={slowed(frame)} beam={3.1} />
      </Stage>
      <Tally />
      <Line at={0} y={330} size={100}>1,000 times slower</Line>
      <Canvas>
        <circle cx={cx - 190} cy={cy} r={r} fill="none" stroke={palette.muted} strokeWidth={12} opacity={0.4} />
        <path d={`M${cx - 190} ${cy - r} A${r} ${r} 0 ${part > 0.5 ? 1 : 0} 1 ${cx - 190 + Math.sin(a) * r} ${cy - Math.cos(a) * r}`} fill="none" stroke={palette.accent} strokeWidth={12} />
      </Canvas>
      <div style={{ position: "absolute", left: 460, top: 1062, fontSize: 88, fontWeight: 800, lineHeight: 1, color: palette.accent, opacity: useProgress()(cue("full")) }}>1.4 seconds</div>
      <Note>One full turn at this slowed speed</Note>
    </>
  );
};

/** Ball, ruler and mountain share one scale: 33 px to the mile. */
const MILE = 33;
const Size = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const boom = cue("exploded");
  const show = p(cue("This") - 6, 20);
  const t = Math.max(0, frame - boom);
  const blast = 9 * (1 - Math.exp(-t / 38));
  const before = frame < boom;
  const swell = 2.1 + Math.sin(frame * 0.3) * 0.03 - interpolate(frame, [boom - 10, boom], [0, 0.9], clamp);
  const core = 0.45;
  const radius = core + ((10 * MILE) / PX - core) * show;
  const cx = 540 - 140 * show;
  const ground = 1010;
  const cy = 700 + (ground - 10 * MILE - 700) * show;
  const peak = 5.5 * MILE;
  return (
    <>
      <Sky seed="c" />
      <Stage cy={cy} lift={0.0}>
        <group position={[(cx - 540) / PX, 0, 0]}>
          {before ? <><Glow radius={swell} color="#FF7A20" strength={0.6} /><Ball radius={swell} warm /></> : (
            <>
              <Pulsar radius={radius} angle={slowed(frame)} beam={2.4 * (1 - show)} />
              <Glow radius={3 * interpolate(t, [0, 24], [1, 0.3], clamp)} color="#FFE2B8" strength={interpolate(t, [0, 24], [0.6, 0], clamp)} />
              <Dots count={1400} color="#FF8A3C" place={(i) => {
                const d = direction("s", i);
                const r = blast * (0.55 + 0.45 * random(`v${i}`));
                return { at: [d[0] * r, d[1] * r, d[2] * r], light: 0.75 * Math.exp(-t / 70) * (1 - show), size: 8 + random(`w${i}`) * 26 };
              }} />
            </>
          )}
        </group>
      </Stage>
      <Tally />
      <div style={{ opacity: 1 - show }}>
        <Line at={cue("more")} y={330} size={76}>More mass than the Sun</Line>
        <Line at={cue("tiny")} y={1130} size={84} color={palette.accent}>in a tiny ball</Line>
      </div>
      <Canvas>
        <g opacity={show}>
          <line x1={60} x2={1020} y1={ground + 2} y2={ground + 2} stroke={palette.muted} strokeWidth={4} />
          <path d={`M748 ${ground} L790 ${ground - peak * 0.3} L812 ${ground - peak * 0.36} L846 ${ground - peak * 0.72} L862 ${ground - peak * 0.74} L886 ${ground - peak} L908 ${ground - peak * 0.8} L926 ${ground - peak * 0.7} L950 ${ground - peak * 0.38} L974 ${ground - peak * 0.28} L1014 ${ground} Z`} fill="#4B5673" />
          <path d={`M846 ${ground - peak * 0.72} L862 ${ground - peak * 0.74} L886 ${ground - peak} L908 ${ground - peak * 0.8} L926 ${ground - peak * 0.7} L906 ${ground - peak * 0.62} L890 ${ground - peak * 0.72} L872 ${ground - peak * 0.56} Z`} fill={palette.ink} />
          <g stroke={palette.accent} strokeWidth={6}>
            <line x1={cx - 10 * MILE * p(cue("20"), 14)} x2={cx + 10 * MILE * p(cue("20"), 14)} y1={1055} y2={1055} />
            {p(cue("20"), 14) > 0.95 && <path d={`M${cx - 330} 1040 V1070 M${cx + 330} 1040 V1070`} />}
          </g>
        </g>
      </Canvas>
      <div style={{ opacity: show }}>
        <div style={{ position: "absolute", left: cx - 330, width: 660, top: 1095, textAlign: "center", fontSize: 76, whiteSpace: "nowrap", fontWeight: 800, lineHeight: 1, color: palette.accent, opacity: p(cue("20")) }}>20 miles at most</div>
        <div style={{ position: "absolute", left: 736, width: 290, top: 735, textAlign: "center", fontSize: 38, fontWeight: 800, lineHeight: 1.1 }}>Mount Everest<br />5.5 miles</div>
      </div>
      <Note>{frame < cue("This") - 6 ? "Illustration, not to scale" : "Star and mountain to the same scale"}</Note>
    </>
  );
};

/** Earth, Moon and the gap between them are to scale; the trip runs in real time. */
const KM_S = 70000, GAP = 384400;
const Moon = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const trip = GAP / KM_S;
  const start = cue("almost");
  const time = Math.min(trip, Math.max(0, (frame - start) / FPS));
  const x0 = 110, x1 = 970, y = 1010;
  const perKm = (x1 - x0) / GAP;
  const x = x0 + (x1 - x0) * (time / trip);
  const R = 1.25;
  return (
    <>
      <Sky seed="d" />
      <Stage cy={640} lift={0.3}>
        <Pulsar radius={R} angle={slowed(frame)} beam={0} />
        <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[R * 1.16, 0.014, 8, 160]} /><meshBasicMaterial color={palette.accent} transparent opacity={0.45} /></mesh>
        <Dots count={60} color={palette.accent} place={(i) => {
          const a = slowed(frame) - i * 0.03;
          return { at: [Math.sin(a) * R * 1.16, 0, Math.cos(a) * R * 1.16], light: 1 - i / 60, size: 40 - i * 0.5 };
        }} />
      </Stage>
      <Tally />
      <Line at={cue("quarter")} y={330} size={84} color={palette.accent}>Almost ¼ light speed</Line>
      <Canvas>
        <g opacity={p(start - 12, 12)}>
          <line x1={x0} x2={x1} y1={y} y2={y} stroke={palette.muted} strokeWidth={3} strokeDasharray="3 13" />
          <line x1={x0} x2={x} y1={y} y2={y} stroke={palette.accent} strokeWidth={7} strokeLinecap="round" />
          <circle cx={x0} cy={y} r={6371 * perKm} fill="#4E8FEA" />
          <circle cx={x1} cy={y} r={1737 * perKm} fill={palette.ink} />
          <circle cx={x} cy={y} r={19} fill={palette.accent} opacity={0.35} />
          <circle cx={x} cy={y} r={9} fill="#FFFFFF" />
        </g>
      </Canvas>
      <div style={{ opacity: p(start - 12, 12), fontSize: 46, fontWeight: 800, lineHeight: 1 }}>
        <div style={{ position: "absolute", left: 80, top: 925 }}>Earth</div>
        <div style={{ position: "absolute", right: 80, top: 925 }}>Moon</div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 1090, textAlign: "center", fontSize: 110, fontVariantNumeric: "tabular-nums" }}>{time.toFixed(1)} s</div>
      </div>
      <Note>Trip in real time and to scale. Star slowed down</Note>
    </>
  );
};

const Feed = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const pour = cue("Gas"), wound = cue("wound");
  const px = 1.35, sx = -2.5;
  // The spin builds up from slow, once the gas arrives.
  const late = Math.max(0, frame - pour);
  const angle = frame * 0.03 + late * late * 0.0011;
  const seen = p(cue("companion") - 8, 24);
  const flow = interpolate(frame, [pour - 12, wound], [0, 1], clamp);
  return (
    <>
      <Sky seed="e" />
      <Stage cy={690} lift={0.42} turn={-0.12 + frame * 0.0006}>
        <group position={[sx - (1 - seen) * 3.5, 0, 0]}>
          <Glow radius={1.45} color="#FF7A20" strength={0.55} />
          <group rotation={[0, frame * 0.006, 0]}><Ball radius={1.45} warm /></group>
        </group>
        <group position={[px, 0, 0]}><Pulsar radius={0.5} angle={angle} beam={2.2} /></group>
        <Dots count={1100} color={WARM} place={(i) => {
          // Each grain leaves the companion, then spirals in on the pulsar.
          const s = (random(`g${i}`) + frame * 0.0055) % 1;
          const wide = (random(`h${i}`) - 0.5) * 0.24, tall = (random(`k${i}`) - 0.5) * 0.12;
          const far = 1.75;
          const bridge = 0.3;
          let at: [number, number, number];
          if (s < bridge) {
            const u = s / bridge;
            at = [sx + 1.35 + (px - far - sx - 1.35) * u, tall * 1.5, wide + 0.5 * Math.sin(u * Math.PI) * 0.6];
          } else {
            const u = (s - bridge) / (1 - bridge);
            const r = far * (1 - u) + 0.52 * u + wide * (1 - u);
            const a = Math.PI + 14 * u ** 1.3;
            at = [px + Math.cos(a) * r, tall, Math.sin(a) * r];
          }
          return { at, light: 0.6 * (s < flow ? 1 : 0) * Math.min(1, s * 12), size: 9 + random(`q${i}`) * 13 };
        }} />
      </Stage>
      <Tally />
      <Line at={cue("companion")} y={330} size={92} color={WARM}>A companion star</Line>
      <Line at={wound} y={1130} size={92} color={palette.accent}>Faster and faster</Line>
      <Note>Illustration, not to scale</Note>
    </>
  );
};

const Fling = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const grow = useProgress()(cue("bigger") - 6, 24);
  const R = 1.1 + 0.4 * grow;
  const go = cue("material");
  return (
    <>
      <Sky seed="f" />
      <Stage cy={720} lift={0.36 + (frame / frames) * 0.08}>
        <Pulsar radius={R} angle={slowed(frame)} beam={0} />
        <Dots count={900} color={palette.accent} place={(i) => {
          const born = go - 6 + random(`b${i}`) * (frames - go);
          const age = Math.max(0, frame - born);
          const r = R + (0.25 + random(`r${i}`) * 1.35) * (1 - Math.exp(-age / 22));
          const a = random(`a${i}`) * Math.PI * 2 + slowed(born) + age * 0.15 * (R / r) ** 1.5;
          return { at: [Math.sin(a) * r, (random(`y${i}`) - 0.5) * 0.1, Math.cos(a) * r], light: age > 0 ? 0.85 : 0, size: 8 + random(`z${i}`) * 14 };
        }} />
      </Stage>
      <Tally />
      <Line at={0} y={335} size={104}>Any bigger?</Line>
      <Line at={cue("flung")} y={1130} size={92} color={palette.accent}>Flung into orbit</Line>
      <Note>Illustration, slowed down</Note>
    </>
  );
};

const Total = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const turns = useTurns();
  const pull = frame / frames;
  return (
    <>
      <Sky seed="g" />
      <Stage cy={610} lift={0.2} turn={frame * 0.002}>
        <Pulsar radius={1.5 - pull * 0.45} angle={frame * 0.9} smear={1} beam={3.1 - pull * 0.6} />
      </Stage>
      <div style={{ position: "absolute", left: 0, right: 0, top: 985, textAlign: "center", fontSize: 210, fontWeight: 800, lineHeight: 1, letterSpacing: "-0.03em", color: palette.accent, fontVariantNumeric: "tabular-nums" }}>{turns}</div>
      <Line at={cue("Since")} y={1222} size={56} weight={500}>turns since you pressed play</Line>
    </>
  );
};

export const scenes = [Opening, Slow, Size, Moon, Feed, Fling, Total];
