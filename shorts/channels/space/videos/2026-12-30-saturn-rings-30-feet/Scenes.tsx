import type { ReactNode } from "react";
import { Easing, interpolate, random, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, Line, useCue, useProgress, useTiming } from "../../../../src/kit";
import { at, City, Earth, EARTH, EDGE, Flat, House, Ice, PaperRing, Saturn, SATURN, Stars, SUN, View, type V3 } from "./Saturn3D";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const smooth = { ...clamp, easing: Easing.inOut(Easing.cubic) };
/** Pixels: the rings reach from x 90 to x 990. */
const R = 450, GLOBE = (R * SATURN) / EDGE;
const light = SUN.clone().multiplyScalar(1000).toArray() as V3;

const Note = ({ children }: { children: ReactNode }) => (
  <div style={{ position: "absolute", left: 60, right: 60, top: 1238, textAlign: "center", fontSize: 34, fontWeight: 500, lineHeight: 1, color: palette.muted }}>{children}</div>
);
const Fade = ({ from = 1040 }: { from?: number }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top: from, bottom: 0, background: `linear-gradient(transparent, ${palette.bg} 170px)` }} />
);
/** The rings seen exactly from the side: a hairline, drawn thicker than it is. */
const Hairline = ({ cy, show, half = R }: { cy: number; show: number; half?: number }) => (
  <Canvas><line x1={540 - half} x2={540 + half} y1={cy} y2={cy} stroke="#F3DDB4" strokeWidth={2.5} opacity={show} /></Canvas>
);

const Wide = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const tip = interpolate(frame, [cue("about") - 10, cue("30") + 12], [0, 1], smooth);
  const wide = p(cue("170,000") - 6, 26);
  const cy = 700;
  return (
    <>
      <Stars seed="a" />
      <Flat><group position={at(540, cy)}><Saturn radius={GLOBE} tilt={(0.5 - frame * 0.0012) * (1 - tip)} frame={frame} /></group></Flat>
      <Hairline cy={cy} show={interpolate(tip, [0.93, 1], [0, 1], clamp)} />
      <Canvas>
        <g stroke={palette.ink} strokeWidth={6} opacity={wide}>
          <line x1={540 - R * wide} x2={540 + R * wide} y1={985} y2={985} />
          <path d={`M${540 - R * wide} 965 V1005 M${540 + R * wide} 965 V1005`} />
        </g>
      </Canvas>
      <Line at={cue("170,000")} y={1080} size={104}>170,000 miles wide</Line>
      <Line at={-14} y={280} size={112}>Saturn's rings</Line>
      <Line at={cue("30")} y={410} size={104} color={palette.accent}>30 feet thick</Line>
      <Note>Planet and rings to scale. Edge line thickened</Note>
    </>
  );
};

const Earths = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const r = (R * EARTH) / EDGE;
  const n = interpolate(frame, [4, Math.min(cue("across"), frames - 12)], [1, 21], clamp);
  const cy = 700, slack = R - 21 * r;
  return (
    <>
      <Stars seed="b" />
      <Flat>
        <group position={at(540, cy, -900)}><Saturn radius={GLOBE} tilt={0.68 + frame * 0.001} frame={frame} /></group>
        {Array.from({ length: 21 }, (_, i) => {
          const grow = Math.min(1, Math.max(0, n - i));
          return grow > 0 && <group key={i} position={at(540 - R + slack + r * (2 * i + 1), cy, 900)} scale={grow}><Earth radius={r} turn={i * 1.3 + frame * 0.03} /></group>;
        })}
      </Flat>
      <Canvas>
        <path d={`M${540 - R} ${cy - 40} V${cy + 40} M${540 + R} ${cy - 40} V${cy + 40}`} stroke={palette.ink} strokeWidth={5} />
      </Canvas>
      <div style={{ position: "absolute", left: 0, right: 0, top: 215, textAlign: "center", fontSize: 150, fontWeight: 800, lineHeight: 1, color: palette.accent, fontVariantNumeric: "tabular-nums" }}>{Math.floor(n)} {Math.floor(n) === 1 ? "Earth" : "Earths"}</div>
      <Line at={cue("fit")} y={1130} size={84}>Side by side</Line>
      <Note>Earths, Saturn and rings to scale</Note>
    </>
  );
};

const Edge = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const home = p(cue("stand") - 2, 24), tall = p(cue("tall") - 14, 20);
  const from: V3 = [6 - frame * 0.03, 40, 168 - frame * 0.06];
  return (
    <>
      <Stars seed="c" />
      <View from={from} to={[2, 9, 0]} fov={40} far={900}>
        <fog attach="fog" args={[palette.bg, 170, 520]} />
        <directionalLight position={light} intensity={3.4} /><ambientLight intensity={0.16} />
        <Ice count={1900} place={(i) => {
          const s = 0.5 + random(`s${i}`) ** 5 * 4.2;
          return { at: [3 + s + random(`x${i}`) * 150, s + random(`y${i}`) * (30 - 2 * s), -s - random(`z${i}`) ** 2.4 * 380], size: s * 0.86, turn: frame * 0.012 * (random(`t${i}`) - 0.5) * 3 };
        }} />
        <group position={[-16, 0, 0]} scale={[home, home, home]}>{home > 0 && <House />}</group>
        {tall > 0 && <group position={[-0.8, 0, 1]}>
          <mesh position={[0, 15 * tall, 0]}><boxGeometry args={[0.45, 30 * tall, 0.1]} /><meshBasicMaterial color={palette.accent} fog={false} /></mesh>
          {[0, 30 * tall].map((y, i) => <mesh key={i} position={[0, y, 0]}><boxGeometry args={[2.6, 0.45, 0.1]} /><meshBasicMaterial color={palette.accent} fog={false} /></mesh>)}
        </group>}
      </View>
      <Fade from={1130} />
      <Line at={-14} y={280} size={100}>The rings' edge</Line>
      <Line at={cue("tall")} y={400} size={92} color={palette.accent}>About 3 stories tall</Line>
      <Note>House and thickness to scale. Ice is an illustration</Note>
    </>
  );
};

const Paper = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  // 0.1 mm paper x (273,550 km / 10 m) = 2.7 km across.
  const full = 1368;
  const grow = interpolate(frame, [cue("paper") + 4, Math.min(cue("half") + 6, frames - 14)], [0.13, 1], smooth);
  const a = 0.35 + frame * 0.0011, d = 7900;
  const miles = (grow * full * 2) / 1609.34;
  return (
    <>
      <View from={[Math.sin(a) * d * 0.62, d * 0.78, Math.cos(a) * d * 0.62]} to={[0, -420, 0]} fov={40} far={14000}>
        <fog attach="fog" args={[palette.bg, 7900, 10200]} />
        <directionalLight position={light} intensity={2.9} color="#FFF0DC" /><ambientLight intensity={0.35} />
        <City ring={grow * full} />
        <group position={[0, 190, 0]}><PaperRing radius={grow * full} /></group>
      </View>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 560, background: `linear-gradient(${palette.bg} 62%, transparent)` }} />
      <Fade from={1075} />
      <Line at={-14} y={280} size={100}>Cut from paper</Line>
      <div style={{ position: "absolute", left: 0, right: 0, top: 350, textAlign: "center", fontSize: 104, fontWeight: 800, lineHeight: 1, color: palette.accent, fontVariantNumeric: "tabular-nums" }}>{miles.toFixed(1)} miles wide</div>
      <Note>Ordinary paper, 0.1 mm thick. City to the same scale</Note>
    </>
  );
};

const Pieces = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const deep = 240;
  return (
    <>
      <Stars seed="e" />
      <View from={[Math.sin(frame * 0.01) * 1.5, 7 + Math.sin(frame * 0.013), 0]} to={[0, 5, -60]} fov={62} far={2400}>
        <directionalLight position={light} intensity={3.3} /><ambientLight intensity={0.12} />
        <group position={[60, 70, -1500]}><Saturn radius={345} tilt={0.05} rings={0} /></group>
        <Ice count={1500} place={(i) => {
          const s = 0.12 + random(`s${i}`) ** 7 * 5.5;
          const z = ((random(`z${i}`) * deep + frame * 0.22) % deep) - deep;
          let x = (random(`x${i}`) - 0.5) * 190;
          const y = -22 + s + random(`y${i}`) * (30 - 2 * s);
          // Keep the big ones out of the camera's path.
          if (Math.abs(x) < s + 5 && Math.abs(y - 6) < s + 4) x += (x < 0 ? -1 : 1) * (s * 2 + 6);
          return { at: [x, y, z + 6], size: s * Math.min(1, (z + deep) / 30), turn: frame * 0.02 * (random(`t${i}`) - 0.5) * 3 };
        }} />
      </View>
      <Fade from={945} />
      <Line at={-14} y={280} size={120}>Not solid</Line>
      <Line at={cue("ice")} y={410} size={92} color={palette.accent}>Pieces of water ice</Line>
      <Line at={cue("pebbles")} y={1140} size={78}>Pebbles to boulders</Line>
      <Note>Illustration</Note>
    </>
  );
};

const Vanish = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const gone = cue("vanish");
  const tilt = interpolate(frame, [0, cue("side")], [0.46, 0], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const cy = 760, r = 330, line = interpolate(frame, [cue("side") - 22, cue("side") - 12, gone, Math.min(gone + 16, frames - 2)], [0, 1, 1, 0.06], clamp);
  return (
    <>
      <div style={{ position: "absolute", left: 540 - 430, top: cy - 430, width: 860, height: 860, borderRadius: "50%", overflow: "hidden", background: "#0A0F1C", boxShadow: `0 0 0 10px #2A3447, 0 0 0 16px #55627A` }}>
        <div style={{ position: "absolute", left: -110, top: 430 - cy, width: 1080, height: 1920 }}>
          <Stars seed="f" />
          <Flat><group position={at(540, cy)}><Saturn radius={(r * SATURN) / EDGE} tilt={tilt} frame={frame} rings={interpolate(tilt, [0, 0.01], [0, 1], clamp)} /></group></Flat>
          <Hairline cy={cy} show={line} half={r} />
        </div>
      </div>
      <Line at={cue("March")} y={222} size={92}>March 2025</Line>
      <Line at={cue("side")} y={1080} size={64} color={palette.accent}>Rings edge-on</Line>
      <Note>Illustration. Years of tilting in seconds</Note>
    </>
  );
};

const Last = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const sub = cue("Subscribe") - 2;
  const open = interpolate(frame, [sub - 6, frames], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const swell = 1 + 0.0001 * frame;
  const cy = 790;
  return (
    <>
      <Stars seed="h" />
      <Flat><group position={at(540, cy)}><Saturn radius={GLOBE * swell} roll={0.22 * open} tilt={0.05 * (1 - frame / sub) * (frame < sub ? 1 : 0) + 0.62 * open} frame={frame} /></group></Flat>
      <Hairline cy={cy} half={R * swell} show={interpolate(frame, [sub - 24, sub - 8, sub, sub + 6], [0, 1, 1, 0], clamp)} />
      {frame < sub
        ? <Line at={cue("almost")} y={330} size={104}>Almost not there</Line>
        : <><Line at={sub} y={300} size={190} color={palette.accent}>Subscribe</Line><Line at={cue("real")} y={440} size={72}>The sky at its real size</Line></>}
      <Note>Planet and rings to scale. Edge line thickened</Note>
    </>
  );
};

export const scenes: (() => ReactNode)[] = [Wide, Earths, Edge, Paper, Pieces, Vanish, Last];
