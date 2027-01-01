import type { ReactNode } from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { palette } from "../../../../src/current";
import { Canvas, Line, useCue, useProgress, useTiming } from "../../../../src/kit";
import { at, Bike, Flat, Globe, Ground3D, Jet, Lander, Rock, SunBall, type V3 } from "./Venus3D";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const smooth = { ...clamp, easing: Easing.inOut(Easing.cubic) };
/** Miles an hour at the equator; Earth days. */
const NIGHT = 8.4, BIKE = 10, SPIN = 243, YEAR = 225, DAYLIGHT = 58.4;

const Note = ({ children }: { children: ReactNode }) => (
  <div style={{ position: "absolute", left: 60, right: 60, top: 1254, textAlign: "center", fontSize: 34, fontWeight: 500, lineHeight: 1, color: palette.muted }}>{children}</div>
);
const Label = ({ x, y, size = 46, color = palette.ink, anchor = "middle", opacity = 1, children }: { x: number; y: number; size?: number; color?: string; anchor?: "start" | "middle" | "end"; opacity?: number; children: ReactNode }) => (
  <text x={x} y={y} fontSize={size} fontWeight={800} fill={color} textAnchor={anchor} dominantBaseline="central" opacity={opacity} stroke={palette.bg} strokeWidth={10} paintOrder="stroke" style={{ fontVariantNumeric: "tabular-nums" }}>{children}</text>
);
const Fade = ({ from = 1130 }: { from?: number }) => (
  <div style={{ position: "absolute", inset: 0, background: `linear-gradient(transparent ${from}px, ${palette.bg} 1240px)` }} />
);

const Hook = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const run = cue("outrun");
  const night = interpolate(frame, [0, run, run + 50], [-1.2, -1.0, -1.5], smooth);
  const scroll = frame * 0.055 + Math.max(0, frame - run) ** 1.5 * 0.0025;
  return (
    <>
      <Ground3D seed="a" from={[0.9 - frame * 0.003, 1.35, 8]} to={[0, 0.45, 0]} sun={[1, 0.55, 0.9]}>
        <group position={[1.9, 3.2, -24]}><SunBall radius={0.9} /></group>
        <Rock night={night} scroll={scroll} />
        <group rotation={[0, 0.12, 0]}><Bike go={scroll / 0.34} /></group>
      </Ground3D>
      <Fade />
      <Canvas><Label x={140} y={1160} size={60} color={palette.muted}>Night</Label></Canvas>
      {frame < run - 3 ? <Line at={-14} y={290} size={150}>On Venus</Line> : <Line at={run - 3} y={290} size={108} color={palette.accent}>Outrun the night</Line>}
      <Note>Illustration, clouds left out</Note>
    </>
  );
};

const EarthNight = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const R = 360, cy = 800, jet = p(cue("keep") - 4, 26), sun: V3 = [-1, 0, 0.12];
  const turn = 1.1 + frame * 0.02;
  return (
    <>
      <Flat seed="b" sun={sun}>
        <group position={at(540, cy)} rotation={[0.12, 0, 0]}><Globe earth radius={R} turn={turn} sun={sun} />
          {Array.from({ length: 48 }, (_, i) => { const a = (i * Math.PI) / 24 + turn; return <mesh key={i} position={[Math.sin(a) * R * 1.004, 0, Math.cos(a) * R * 1.004]}><sphereGeometry args={[4.5, 10, 8]} /><meshBasicMaterial color={palette.accent} /></mesh>; })}
        </group>
      </Flat>
      <Flat seed="none" sun={[-1, 0.8, 1]}>
        <group position={at(interpolate(jet, [0, 1], [1200, 440]), cy + 52 + Math.sin(frame / 14) * 4, 900)} rotation={[0.75, 0, 0]} scale={105}>{jet > 0 && <Jet />}</group>
      </Flat>
      <Canvas>
        <Label x={250} y={1205} size={54}>Day</Label>
        <Label x={830} y={1205} size={54} color={palette.muted}>Night</Label>
      </Canvas>
      {frame < cue("keep") - 4
        ? <><Line at={-14} y={265} size={92}>Night on Earth</Line><Line at={cue("over") - 4} y={370} size={92} color={palette.accent}>over 1,000 mph</Line></>
        : <><Line at={-99} y={265} size={92} color={palette.accent}>over 1,000 mph</Line><Line at={cue("supersonic") - 4} y={370} size={80}>Faster than sound</Line></>}
      <Note>Illustration, spin sped up, jet not to scale</Note>
    </>
  );
};

const Race = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const p = useProgress();
  const MILE = 70, X0 = 100, road = 1010, S = 115;
  const hour = interpolate(frame, [0, Math.min(cue("catches") + 8, frames - 14)], [0.12, 1], clamp);
  const night = X0 + hour * NIGHT * MILE, bike = X0 + hour * BIKE * MILE;
  const tilt = 0.5;
  return (
    <>
      <Flat seed="c" sun={[1, 0.8, 1.2]}>
        <group position={at(540, road)} rotation={[tilt, 0, 0]}>
          <group scale={[1, 1, 1]}><Rock night={night - 540 - 30} soft={30} grain={0.011} size={1400} far={4000} /></group>
          <mesh position={[0, 2, 60]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1400, 46]} /><meshBasicMaterial color="#000000" transparent opacity={0.45} /></mesh>
        </group>
      </Flat>
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(${palette.bg} 640px, transparent 760px, transparent 1180px, ${palette.bg} 1245px)` }} />
      <div style={{ position: "absolute", left: 0, top: 600, width: night, height: 645, background: `linear-gradient(90deg, #000C, #0009 80%, #0000)` }} />
      <Flat seed="none" sun={[1, 0.8, 1.2]}>
        <group position={at(bike + 0.9 * S, road + 26, 800)} rotation={[0.1, 0.1, 0]} scale={S}><Bike go={frame * 0.22} /></group>
      </Flat>
      <Canvas>
        {Array.from({ length: 11 }, (_, i) => (
          <g key={i}><line x1={X0 + i * MILE} x2={X0 + i * MILE} y1={1095} y2={i % 5 ? 1120 : 1135} stroke={palette.ink} strokeWidth={5} />
            {i % 5 === 0 && <Label x={X0 + i * MILE} y={1170} size={44}>{i ? `${i} mi` : "0"}</Label>}</g>
        ))}
        <rect x={X0} y={1078} width={night - X0} height={14} fill={palette.muted} />
        <rect x={X0} y={1056} width={bike - X0} height={14} fill={palette.accent} />
        <g opacity={p(cue("about") - 4, 12)}><Label x={250} y={470} size={170} color={palette.muted}>8</Label><Label x={250} y={590} size={50} color={palette.muted}>mph, night</Label></g>
        <g opacity={p(cue("10") - 4, 12)}><Label x={800} y={470} size={170} color={palette.accent}>10</Label><Label x={800} y={590} size={50} color={palette.accent}>mph, you</Label></g>
      </Canvas>
      {frame < cue("dark") - 4 ? <Line at={-14} y={290} size={96}>One hour on Venus</Line> : <Line at={cue("dark") - 4} y={290} size={96}>It never catches you</Line>}
      <Note>Distances to scale, bike enlarged</Note>
    </>
  );
};

const Spin = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const p = useProgress();
  const day = interpolate(frame, [0, Math.min(cue("225") + 14, frames - 10)], [0, SPIN], clamp);
  const A = 250, R = 66, cy = 730, a0 = -Math.PI / 2, a = a0 + (day / YEAR) * 2 * Math.PI, spin = (day / SPIN) * 2 * Math.PI;
  const x = Math.cos(a) * A, y = Math.sin(a) * A;
  const pin = Math.PI / 2 - spin, tip = (r: number): V3 => [Math.cos(pin) * r, Math.sin(pin) * r, 0];
  return (
    <>
      <Flat seed="d" sun={[-x, -y, 120]}>
        <group position={at(540, cy)}>
          <SunBall radius={52} />
          <mesh><torusGeometry args={[A, 2, 8, 200]} /><meshBasicMaterial color="#6A4B33" /></mesh>
          <mesh rotation={[0, 0, a0]}><torusGeometry args={[A, 6, 8, 240, Math.max(0.01, Math.min(1, day / YEAR) * 2 * Math.PI)]} /><meshBasicMaterial color={palette.ink} /></mesh>
          <group position={[x, y, 200]}>
            <group rotation={[0, 0, -spin]}><group rotation={[Math.PI / 2, 0, 0]}><Globe radius={R} turn={0} sun={[-x, -y, 200]} /></group></group>
            <mesh rotation={[0, 0, pin]}><torusGeometry args={[R + 20, 7, 8, 120, Math.max(0.01, spin)]} /><meshBasicMaterial color={palette.accent} /></mesh>
            <mesh position={tip(R + 4)} rotation={[0, 0, pin - Math.PI / 2]}><cylinderGeometry args={[6, 6, 62, 12]} /><meshBasicMaterial color={palette.accent} /></mesh>
            <mesh position={tip(R + 40)}><sphereGeometry args={[16, 24, 16]} /><meshBasicMaterial color={palette.accent} /></mesh>
          </group>
        </group>
      </Flat>
      <Canvas>
        <Label x={540} y={cy + 92} size={42} color={palette.muted}>{`Day ${Math.round(day)}`}</Label>
        <g opacity={p(cue("243") - 4, 12)}><Label x={790} y={1140} size={88} color={palette.accent}>243 days</Label><Label x={790} y={1207} size={44} color={palette.accent}>one spin</Label></g>
        <g opacity={p(cue("225") - 4, 12)}><Label x={290} y={1140} size={88}>225 days</Label><Label x={290} y={1207} size={44}>one year</Label></g>
      </Canvas>
      <Line at={-14} y={270} size={100}>{"Venus barely turns"}</Line>
      <Note>Sizes and distances not to scale</Note>
    </>
  );
};

const LongDay = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const day = interpolate(frame, [cue("rose") - 24, Math.min(cue("February") + 6, frames - 12)], [0, DAYLIGHT], clamp);
  const up = (day / DAYLIGHT) * Math.PI, low = Math.sin(up);
  const now = Math.min(58, Math.floor(day)), sx = Math.cos(up) * 5.0, sy = 0.6 + Math.sin(up) * 4.4;
  const date = now < 31 ? `January ${now + 1}` : `February ${now - 30}`;
  const C = 54, cell = (i: number, x0: number) => ({ x: x0 + (i % 7) * C, y: 975 + Math.floor(i / 7) * C });
  return (
    <>
      <Ground3D seed="e" from={[0, 1.6, 9]} to={[0, 0.16, -10]} sun={[sx, sy + 0.3, -8]}>
        <group position={[sx, sy - 0.1, -24]}><SunBall radius={0.95} /></group>
        <Rock night={-200} light={0.14 + 0.85 * low} far={60} />
        {[[-2.2, -3, 0.55], [0.7, -5, 0.5], [2.1, 0, 0.32], [-1.4, 1.2, 0.25]].map(([x, z, s], i) => <mesh key={i} position={[x, s * 0.25, z]} rotation={[i, i * 2, 0.4]} scale={[s * 1.4, s * 0.8, s]}><dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#9A5A30" roughness={1} flatShading /></mesh>)}
      </Ground3D>
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(transparent 850px, ${palette.bg} 940px)` }} />
      <Canvas>
        {[[31, 110, 0], [28, 595, 31]].map(([n, x0, first]) => Array.from({ length: n }, (_, i) => {
          const { x, y } = cell(i, x0), on = first + i <= now;
          return <rect key={`${first}${i}`} x={x} y={y} width={C - 8} height={C - 8} rx={6} fill={on ? palette.accent : "#3A281B"} />;
        }))}
        <Label x={110} y={935} size={42} anchor="start">January</Label>
        <Label x={595} y={935} size={42} anchor="start">February</Label>
      </Canvas>
      {frame < cue("rose") - 24 ? <Line at={-14} y={290} size={120}>One long day</Line> : <Line at={cue("rose") - 24} y={290} size={120} color={palette.accent}><span style={{ fontVariantNumeric: "tabular-nums" }}>{date}</span></Line>}
      <Note>Illustration, clouds left out</Note>
    </>
  );
};

const Heat = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const p = useProgress();
  const land = cue("no") - 4, melt = interpolate(frame, [cue("hot") - 10, cue("lead") + 14], [0, 1], smooth);
  const min = Math.round(interpolate(frame, [land + 8, Math.min(cue("hours") + 2, frames - 12)], [0, 127], clamp));
  const lander = frame >= land;
  return (
    <>
      {lander ? (
        <Ground3D seed="f" from={[Math.sin(frame * 0.004) * 2 + 0.6, 2.6, 11]} to={[0, 0.75, 0]} sun={[1, 0.8, 1]} ambient={0.45}>
          <Rock night={-200} light={0.5} heat={0.25} />
          <Lander />
        </Ground3D>
      ) : (
        <Ground3D seed="f" from={[0.3 - frame * 0.002, 2.3, 6]} to={[0, 0.0, 0]} sun={[1, 1.2, 0.9]} ambient={0.4}>
          <Rock night={-200} light={0.5} heat={0.35} />
          <mesh position={[0, 0.02 + 0.37 * (1 - melt), 0]} rotation={[0, 0.5, 0]} scale={[1 - melt * 0.35, Math.max(0.02, 1 - melt), 1 - melt * 0.35]}><boxGeometry args={[0.95, 0.76, 0.76]} /><meshStandardMaterial color="#9AA2AE" metalness={0.35} roughness={0.35} /></mesh>
          <mesh position={[0, 0.0, 0]} scale={[0.2 + melt * 0.78, 0.07, 0.2 + melt * 0.62]}><sphereGeometry args={[1, 64, 32]} /><meshStandardMaterial color="#AEB6C2" metalness={0.45} roughness={0.2} /></mesh>
          <mesh position={[0.5, 0.0, 0.3]} scale={[0.001 + melt * 0.72, 0.001 + melt * 0.06, 0.001 + melt * 0.45]}><sphereGeometry args={[1, 48, 24]} /><meshStandardMaterial color="#AEB6C2" metalness={0.45} roughness={0.2} /></mesh>
        </Ground3D>
      )}
      <Fade from={1150} />
      {!lander && <div style={{ position: "absolute", inset: 0, background: `linear-gradient(${palette.bg} 330px, transparent 620px)` }} />}
      {!lander && <Canvas><Label x={540} y={560} size={60} opacity={p(cue("ground") - 4, 12)}>Lead</Label></Canvas>}
      {lander
        ? <><Line at={land} y={265} size={76}>Longest-lasting lander</Line><Line at={land + 4} y={380} size={124} color={palette.accent}><span style={{ fontVariantNumeric: "tabular-nums" }}>{min} minutes</span></Line></>
        : frame < cue("hot") - 3 ? <Line at={-14} y={290} size={124}>The catch</Line> : <Line at={cue("hot") - 3} y={290} size={124} color={palette.accent}>It melts lead</Line>}
      <Note>{lander ? "Simplified drawing of Venera 13, 1982" : "Illustration"}</Note>
    </>
  );
};

const Last = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const sub = cue("Subscribe") - 4, other = cue("everything") - 4, s = p(sub, 26);
  // The planet turns to the left under the rider, who stays where it is day.
  const R = interpolate(s, [0, 1], [520, 265]), cy = interpolate(s, [0, 1], [1290, 962]), lean = interpolate(s, [0, 1], [0.22, 0.35]) , S = interpolate(s, [0, 1], [175, 120]);
  const q = new THREE.Vector3(Math.sin(lean) * R, Math.cos(lean) * R, 0), sun: V3 = [1, 0.35, 0.25];
  return (
    <>
      <Flat seed="g" sun={[1, 0.7, 1]}>
        <group position={at(540, cy)}>
          <group rotation={[0, 0, 0.3]}><group rotation={[1.45, 0, 0]}><group rotation={[0, frame * 0.008, 0]}><Globe radius={R} turn={0} sun={sun} /></group></group></group>
          <group position={[q.x, q.y - 3, 700]} rotation={[0, 0, -lean]} scale={S}><Bike go={frame * 0.22} /></group>
        </group>
      </Flat>
      <Fade from={1170 + s * 60} />
      {frame < other
        ? <Line at={-14} y={290} size={112}>Easy to outrun</Line>
        : frame < sub ? <Line at={other} y={290} size={112} color={palette.accent}>Everything else?</Line>
          : <><Line at={sub - 4} y={290} size={186} color={palette.accent}>Subscribe</Line><Line at={cue("measure") - 8} y={418} size={58}>Measure the worlds next door</Line></>}
      <Note>Illustration, bike not to scale</Note>
    </>
  );
};

export const scenes: (() => ReactNode)[] = [Hook, EarthNight, Race, Spin, LongDay, Heat, Last];
