import type { ReactNode } from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, Line, useCue, useProgress, useTiming } from "../../../../src/kit";
import { Saturn } from "../2026-12-30-saturn-rings-30-feet/Saturn3D";
import { at, Cassini, Cutaway, Earth, Moon, Pool, Space, Spray, Vapor } from "./Enceladus3D";

/** Miles. */
const MOON = 313, REACH = 6000, EARTH = 7918;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const smooth = { ...clamp, easing: Easing.inOut(Easing.cubic) };
/** Moon width and place shared by the first two scenes: 40 px wide, so the spray is 767 px long. */
const SMALL = 40, LONG = (SMALL * REACH) / MOON, TOP = 440;

const Note = ({ children }: { children: ReactNode }) => (
  <div style={{ position: "absolute", left: 60, right: 60, top: 1254, textAlign: "center", fontSize: 34, fontWeight: 500, lineHeight: 1, color: palette.muted }}>{children}</div>
);
const Label = ({ x, y, size = 46, color = palette.ink, anchor = "middle", opacity = 1, children }: { x: number; y: number; size?: number; color?: string; anchor?: "start" | "middle" | "end"; opacity?: number; children: ReactNode }) => (
  <text x={x} y={y} fontSize={size} fontWeight={800} fill={color} textAnchor={anchor} dominantBaseline="central" opacity={opacity} stroke={palette.bg} strokeWidth={10} paintOrder="stroke" style={{ fontVariantNumeric: "tabular-nums" }}>{children}</text>
);

const Hook = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const end = cue("6,000") + 12;
  const out = interpolate(frame, [cue("wide") - 4, end], [0, 1], smooth);
  const w = Math.exp(interpolate(out, [0, 1], [Math.log(520), Math.log(SMALL)]));
  const y = interpolate(out, [0, 1], [700, TOP]);
  const bar = p(end - 4, 14), y0 = TOP + SMALL / 2;
  return (
    <>
      <Space seed="a">
        <group position={at(540, y)}>
          <group position={[0, -w * 0.49 * Math.cos(0.3 * (1 - out)), w]}><Spray length={(w * REACH) / MOON} t={frame / 30 + 3} mouth={w * 0.07} spread={0.19} size={5} /></group>
          <Moon radius={w / 2} turn={frame * 0.004} lean={-0.3 * (1 - out)} />
        </group>
      </Space>
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(transparent 1215px, ${palette.bg} 1245px)` }} />
      <Canvas>
        <g opacity={bar}>
          <path d={`M800 ${y0} H840 M820 ${y0} V${y0 + LONG * bar} M800 ${y0 + LONG * bar} H840`} stroke={palette.accent} strokeWidth={6} fill="none" />
          <Label x={585} y={TOP} size={40} anchor="start">The moon</Label>
        </g>
      </Canvas>
      {frame < cue("spraying") - 2
        ? <Line at={-14} y={290} size={112}>300 miles wide</Line>
        : <Line at={cue("spraying") - 2} y={290} size={frame < cue("6,000") - 3 ? 112 : 128} color={palette.accent}>{frame < cue("6,000") - 3 ? "Spraying water" : "6,000 miles"}</Line>}
      <Note>{out < 1 ? "Illustration" : "Lengths to scale"}</Note>
    </>
  );
};

const Nineteen = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const p = useProgress();
  const go = interpolate(frame, [4, Math.min(cue("moon") + 4, frames - 20)], [0, 19], clamp);
  const n = Math.floor(go), y0 = TOP + SMALL / 2, slide = interpolate(frame, [0, 16], [540, 360], smooth);
  const past = p(cue("past") - 4, 14);
  return (
    <>
      <Space seed="a">
        <group position={at(slide, TOP)}>
          <group position={[0, -SMALL / 2, 0]}><Spray length={LONG} t={frame / 30 + 8} mouth={3} spread={0.19} size={5} /></group>
          <Moon radius={SMALL / 2} turn={frame * 0.01} />
        </group>
        {Array.from({ length: 19 }, (_, i) => {
          const q = p((i / 19) * (cue("moon") + 4) + 4, 10);
          return q > 0 && <group key={i} position={at(600 + (1 - q) * 60, y0 + SMALL * (i + 0.5))}><Moon radius={SMALL / 2} turn={i + frame * 0.01} /></group>;
        })}
      </Space>
      <Canvas>
        <Label x={820} y={790} size={230} color={palette.accent}>{Math.max(1, n)}</Label>
        <Label x={820} y={930} size={56}>{n > 1 ? "moons long" : "moon long"}</Label>
        <line x1={300} x2={300 + 400 * past} y1={y0 + LONG} y2={y0 + LONG} stroke={palette.accent} strokeWidth={5} opacity={past} />
      </Canvas>
      <Line at={-14} y={290} size={104}>Line them up</Line>
      <Note>Lengths to scale</Note>
    </>
  );
};

const Across = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const R = 400, cy = 830, top = cy - R, len = (2 * R * REACH) / EARTH, w = (2 * R * MOON) / EARTH;
  const reach = interpolate(frame, [cue("Earth") - 6, cue("quarters") + 4], [0.03, 1], smooth);
  const rise = interpolate(frame, [0, 24], [40, 0], smooth);
  return (
    <>
      <Space seed="c">
        <group position={at(540, cy + rise, -900)}><Earth radius={R} turn={0.1 + frame * 0.0012} /></group>
        <group position={at(540, top - w / 2, 300)}>
          <group position={[0, -w / 2, 0]}><Spray length={len} t={frame / 30 + 5} reach={reach} mouth={3} spread={0.17} size={5} alpha={1.3} /></group>
          <Moon radius={w / 2} turn={frame * 0.01} />
        </group>
      </Space>
      <Canvas>
        {[1, 2, 3, 4].map((i) => {
          const y = top + (i / 4) * 2 * R, on = reach * len >= (i / 4) * 2 * R - 8 ? 1 : 0;
          return (
            <g key={i} opacity={i === 4 ? 0.8 : 0.35 + on * 0.65}>
              <line x1={790} x2={960} y1={y} y2={y} stroke={on ? palette.accent : palette.ink} strokeWidth={on ? 7 : 4} />
              <Label x={985} y={y} size={54} color={on ? palette.accent : palette.ink}>{["¼", "½", "¾", "1"][i - 1]}</Label>
            </g>
          );
        })}
        <line x1={790} x2={960} y1={top} y2={top} stroke={palette.ink} strokeWidth={4} opacity={0.8} />
        <Label x={575} y={top - 18} size={38} anchor="start" opacity={p(4, 12)}>The moon</Label>
      </Canvas>
      {frame < cue("three") - 3
        ? <Line at={-14} y={290} size={108}>Next to Earth</Line>
        : <Line at={cue("three") - 3} y={290} size={108} color={palette.accent}>¾ of its width</Line>}
      <Note>Lengths to scale</Note>
    </>
  );
};

const Inside = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const open = cue("salty") - 8, R = 285, cy = 720;
  const sea = p(cue("ocean") - 4, 16), ice = p(cue("ice") - 4, 16), leak = p(cue("leaks") - 4, 24);
  const lean = -0.28, pole = at(540, cy + R * Math.cos(lean) - 4, 400);
  const cutting = frame >= open;
  return (
    <>
      <Space seed="d">
        <group position={at(540, cy)}>
          {cutting
            ? <group rotation={[lean, -0.42 - (frame - open) * 0.0009, 0]}><Cutaway radius={R} t={frame / 30} glow={sea} /></group>
            : <Moon radius={R} turn={-0.4 + frame * 0.004} lean={lean} />}
        </group>
        <group position={pole}><Spray length={1500} t={frame / 30 + 4} mouth={10} spread={0.24} size={6} alpha={cutting ? leak * 1.2 : 0.7} /></group>
      </Space>
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(transparent 1170px, ${palette.bg} 1240px)` }} />
      {cutting && (
        <Canvas>
          <g opacity={sea}><path d="M728 690 L870 610" stroke={palette.ink} strokeWidth={5} /><Label x={940} y={590} size={54} color={palette.accent}>Ocean</Label></g>
          <g opacity={ice}><path d="M758 785 L880 820" stroke={palette.ink} strokeWidth={5} /><Label x={940} y={830} size={54}>Ice</Label></g>
          <g opacity={p(cue("cracks") - 4, 12)}><path d="M565 982 L760 1060" stroke={palette.ink} strokeWidth={5} /><Label x={860} y={1075} size={54}>Crack</Label></g>
        </Canvas>
      )}
      {frame < open
        ? <><Line at={-14} y={265} size={124} color={palette.accent}>Enceladus</Line><Line at={cue("Saturn") - 6} y={368} size={60}>A moon of Saturn</Line></>
        : <Line at={open} y={290} size={100}>{frame < cue("leaks") - 4 ? "An ocean under ice" : "It leaks out"}</Line>}
      <Note>{cutting ? "Illustration, layers not to scale" : "Illustration"}</Note>
    </>
  );
};

const Fill = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const p = useProgress();
  const start = cue("That") - 2, end = Math.min(cue("hours") + 4, frames - 8);
  const level = interpolate(frame, [start, end], [0, 1], clamp);
  const minutes = Math.round(level * 139);
  return (
    <>
      <Space seed="e">
        <group position={at(540, 1010)} rotation={[0.5, -0.42 - frame * 0.0006, 0]}>
          <Pool level={0.02 + level * 0.9} t={frame / 30} />
        </group>
        <group position={at(540, 440, 900)}><Spray length={600} t={frame / 30 * 4 + 2} reach={interpolate(frame, [0, 10], [0.5, 0.95 - level * 0.16], clamp)} mouth={16} spread={0.03} size={8} alpha={1.5} /></group>
      </Space>
      <Canvas>
        <g opacity={p(start, 12)}>
          <Label x={820} y={590} size={120}>{`${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`}</Label>
          <Label x={820} y={680} size={42} color={palette.muted}>hours, minutes</Label>
        </g>
        <Label x={250} y={630} size={48} opacity={p(cue("Olympic") - 4, 12)}>Olympic pool</Label>
      </Canvas>
      <Line at={-14} y={265} size={124} color={palette.accent}>79 gallons</Line>
      <Line at={cue("every") - 4} y={370} size={72}>every second</Line>
      <Note>Illustration, pool depth stretched</Note>
    </>
  );
};

const Ring = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const R = 96, orbit = R * 3.95, tilt = 0.5;
  const lap = interpolate(frame, [0, Math.min(cue("builds") + 4, frames - 30)], [0.1, 1], { ...clamp, easing: Easing.inOut(Easing.quad) }) + Math.max(0, frame - cue("builds") - 4) * 0.0015;
  const a0 = 2.4, a = a0 + lap * Math.PI * 2;
  const done = frame >= cue("giant") - 3;
  return (
    <>
      <Space seed="f">
        <group position={at(540, 790)}>
          <Saturn radius={R} tilt={tilt} frame={frame} />
          <group rotation={[tilt, 0, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[orbit, 1.6, 8, 240]} /><meshBasicMaterial color="#3C5C5E" /></mesh>
            <Vapor r={orbit} thick={64} from={a0} to={a} t={frame / 30} />
            <group position={[Math.cos(a) * orbit, 0, -Math.sin(a) * orbit]}><group position={[0, -14, 0]}><Spray length={90} t={frame / 15} mouth={4} spread={0.25} size={4} count={500} /></group><Moon radius={19} turn={frame * 0.03} /></group>
          </group>
        </group>
      </Space>
      <Canvas>
        <Label x={540} y={1130} size={100}>{`${Math.min(33, Math.floor(lap * 33))} hours`}</Label>
      </Canvas>
      {done
        ? <Line at={cue("giant") - 3} y={290} size={108} color={palette.accent}>A ring of vapor</Line>
        : <Line at={-14} y={290} size={108}>One lap of Saturn</Line>}
      <Note>Orbit to scale. Moon and vapor: illustration</Note>
    </>
  );
};

const Meet = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const sub = cue("Subscribe") - 4, dig = cue("Nobody") - 4;
  if (frame < sub) {
    const mid = cue("through") + 4;
    const x = interpolate(frame, [0, mid, sub], [250, 560, 830], clamp);
    return (
      <>
        <Space seed="g" drift={0.5}>
          <group position={at(540, 570, -600)}><Moon radius={215} turn={0.5 + frame * 0.001} lean={-0.35} /></group>
          <group position={at(540, 768, -200)}><Spray length={800} t={frame / 30 + 4} mouth={16} spread={0.34} size={6} alpha={1.1} /></group>
          <group position={at(x, 1000 - frame * 0.25, 600)} rotation={[0.5, -0.5 + frame * 0.004, -0.5]} scale={44}><Cassini /></group>
        </Space>
        <div style={{ position: "absolute", inset: 0, background: `linear-gradient(${palette.bg} 230px, transparent 420px, transparent 1170px, ${palette.bg} 1240px)` }} />
        {frame < dig
          ? <Line at={-14} y={270} size={90}>Cassini flew through</Line>
          : frame < cue("It") - 3
            ? <Line at={dig} y={270} size={100}>No digging needed</Line>
            : <Line at={cue("It") - 3} y={270} size={100} color={palette.accent}>It came to meet us</Line>}
        <Note>Illustration, spacecraft enlarged</Note>
      </>
    );
  }
  const t = frame - sub, up = p(sub, 24);
  return (
    <>
      <Space seed="h" drift={0.3}>
        <group position={at(540, 1070 - up * 30)} rotation={[0, 0, Math.PI + 0.12]}>
          <group position={[0, -172, 0]}><Spray length={350} t={frame / 30 + 4} reach={0.35 + 0.65 * up} mouth={14} spread={0.34} size={6} alpha={1.2} /></group>
          <Moon radius={175} turn={t * 0.006} lean={-0.25} />
        </group>
      </Space>
      <Line at={sub - 6} y={290} size={186} color={palette.accent}>Subscribe</Line>
      <Line at={cue("small") - 4} y={430} size={76}>Small worlds, big things</Line>
      <Note>Illustration</Note>
    </>
  );
};

export const scenes: (() => ReactNode)[] = [Hook, Nineteen, Across, Inside, Fill, Ring, Meet];
