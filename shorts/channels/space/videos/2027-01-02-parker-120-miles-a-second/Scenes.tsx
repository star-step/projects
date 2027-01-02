import type { ReactNode } from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, Line, useCue, useProgress, useTiming } from "../../../../src/kit";
import { at, Parker, Space, Sun, Venus } from "./Parker3D";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const smooth = { ...clamp, easing: Easing.inOut(Easing.cubic) };
const COOL = "#8FD3FF";

const Note = ({ children }: { children: ReactNode }) => (
  <div style={{ position: "absolute", left: 60, right: 60, top: 1254, textAlign: "center", fontSize: 34, fontWeight: 500, lineHeight: 1, color: palette.muted }}>{children}</div>
);
const Label = ({ x, y, size = 46, color = palette.ink, anchor = "middle", opacity = 1, children }: { x: number; y: number; size?: number; color?: string; anchor?: "start" | "middle" | "end"; opacity?: number; children: ReactNode }) => (
  <text x={x} y={y} fontSize={size} fontWeight={800} fill={color} textAnchor={anchor} dominantBaseline="central" opacity={opacity} stroke={palette.bg} strokeWidth={10} paintOrder="stroke" style={{ fontVariantNumeric: "tabular-nums" }}>{children}</text>
);

/** Miles a second: 430,000 miles an hour. */
const SPEED = 430000 / 3600;

const Hook = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const n = p(cue("120") - 4, 12);
  return (
    <>
      <Space seed="a" flow={46} sun={[-3000, 500, 900]} glow={{ x: -120, y: 760, r: 760 }}>
        <group position={at(-250, 760, -600)}><Sun radius={430} grain={6} /></group>
        <group position={at(650 + Math.sin(frame * 0.05) * 10, 760 + Math.cos(frame * 0.04) * 14)} rotation={[0.35, 0.3 + frame * 0.002, 1.35]} scale={46}><group position={[0, 4.5, 0]}><Parker hot={0.25} /></group></group>
      </Space>
      <Line at={-14} y={270} size={100}>Fastest spacecraft</Line>
      <Canvas>
        <g opacity={n}>
          <Label x={540} y={1110} size={150} color={palette.accent}>120 miles</Label>
          <Label x={540} y={1206} size={56}>every second</Label>
        </g>
      </Canvas>
      <Note>Illustration</Note>
    </>
  );
};

const MILES = 123;
const City = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const a = { x: 830, y: 560 }, b = { x: 250, y: 1000 };
  const lap = Math.round((MILES / SPEED) * 30), go = cue("takes") - 2, rest = 16;
  const t = frame - go, pass = Math.floor(t / (lap + rest));
  const u = t < 0 ? 0 : Math.min(1, (t - pass * (lap + rest)) / lap);
  const x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u;
  const name = cue("Parker") - 6;
  const pin = (c: { x: number; y: number }, q: number, color: string) => (
    <group position={at(c.x, c.y)} scale={Math.max(0.001, q)}>
      <mesh position={[0, 30 * q, 10]} scale={[1, Math.max(0.01, q), 1]}><cylinderGeometry args={[9, 9, 60, 20]} /><meshStandardMaterial color={palette.ink} /></mesh>
      <mesh position={[0, 74 * q, 10]}><sphereGeometry args={[27, 32, 24]} /><meshStandardMaterial color={color} /></mesh>
      <mesh rotation={[-0.9, 0, 0]}><cylinderGeometry args={[40, 40, 4, 40]} /><meshStandardMaterial color="#5B4638" /></mesh>
    </group>
  );
  if (frame >= name) {
    const k = frame - name;
    return (
      <>
        <Space seed="b2" flow={5} sun={[-600, 3000, 1600]}>
          <group position={at(540, 800)} rotation={[0.42, -0.3 + k * 0.012, 0.12]} scale={64}><group position={[0, 4.8, 0]}><Parker /></group></group>
        </Space>
        <Line at={name - 12} y={275} size={100} color={palette.accent}>Parker Solar Probe</Line>
        <Note>Simplified drawing</Note>
      </>
    );
  }
  return (
    <>
      <Space seed="b" flow={2} sun={[-1200, 2400, 2200]} ambient={0.5}>
        <group position={at(540, 800, -500)} rotation={[-0.9, 0, 0]}>
          {Array.from({ length: 13 }, (_, i) => <mesh key={i} position={[(i - 6) * 90, 0, 0]}><boxGeometry args={[2, 1000, 2]} /><meshBasicMaterial color="#3A2A22" /></mesh>)}
          {Array.from({ length: 12 }, (_, i) => <mesh key={i} position={[0, (i - 5.5) * 90, 0]}><boxGeometry args={[1080, 2, 2]} /><meshBasicMaterial color="#3A2A22" /></mesh>)}
        </group>
        {pin(a, 1, palette.accent)}
        {pin(b, p(cue("Washington") - 8, 12), COOL)}
        {t >= 0 && <group position={at(x, y - 74, 300)} rotation={[0.3, 0.3, 0.9]} scale={11}><group position={[0, 4, 0]}><Parker /></group></group>}
      </Space>
      <Canvas>
        {t >= 0 && <line x1={a.x} y1={a.y - 74} x2={x} y2={y - 74} stroke={palette.accent} strokeWidth={8} strokeLinecap="round" opacity={0.75} />}
        <Label x={a.x - 20} y={a.y + 70} size={54}>Philadelphia</Label>
        <Label x={b.x + 40} y={b.y + 70} size={54} opacity={p(cue("Washington") - 8, 12)}>Washington</Label>
        <Label x={760} y={880} size={52} color={palette.muted} opacity={p(cue("Washington"), 12)}>123 miles</Label>
      </Canvas>
      {t < 0 ? <Line at={-14} y={275} size={108}>At that speed</Line> : <Line at={go - 6} y={275} size={130} color={palette.accent}>1 second</Line>}
      <Note>{t < 0 ? "Illustration" : "Shown in real time, probe not to scale"}</Note>
    </>
  );
};

/** Parker's final orbit, in Earth-Sun distances: 3.8 million miles above the surface, out to 0.73. */
const NEAR = (3.83 + 0.4327) / 92.956, FAR = 0.73, A = (NEAR + FAR) / 2, E = (FAR - NEAR) / (FAR + NEAR);
/** Speed in miles an hour at r, from the vis-viva equation. */
const mph = (r: number) => Math.sqrt(887.13 * (2 / r - 1 / A)) * 2236.94;
const Fall = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const px = 1080, sx = 540, sy = 460, B = A * Math.sqrt(1 - E * E);
  const swing = cue("swings") + 4;
  /** Eccentric anomaly: pi is farthest, 2 pi closest. */
  const an = interpolate(frame, [0, cue("Sun"), swing, frames + 10], [1.08, 1.2, 2, 2.62], { ...clamp, easing: Easing.linear }) * Math.PI;
  const pt = (e: number) => ({ x: sx + B * Math.sin(e) * px, y: sy - A * (Math.cos(e) - E) * px });
  const r = A * (1 - E * Math.cos(an)), me = pt(an), v = mph(r);
  const path = Array.from({ length: 181 }, (_, i) => pt((i / 180) * 2 * Math.PI)).map((q, i) => `${i ? "L" : "M"}${q.x} ${q.y}`).join(" ");
  const trail = Array.from({ length: 30 }, (_, i) => pt(Math.max(1.0 * Math.PI, an - (29 - i) * 0.022)));
  const dir = Math.atan2(sy - me.y, sx - me.x);
  return (
    <>
      <Space seed="c" sun={[0, 2200, 1400]} glow={{ x: sx, y: sy, r: 120 + 20 * Math.sin(frame * 0.1) }}>
        <group position={at(sx, sy)}><Sun radius={(0.4327 / 92.956) * px} grain={2} /></group>
        <group position={at(me.x, me.y, 400)} rotation={[0, 0, -dir - Math.PI / 2]} scale={8}><group position={[0, 4.5, 0]}><Parker /></group></group>
      </Space>
      <Canvas>
        <path d={path} fill="none" stroke={palette.muted} strokeWidth={3} strokeDasharray="4 12" opacity={0.7} />
        {trail.slice(1).map((q, i) => <line key={i} x1={trail[i].x} y1={trail[i].y} x2={q.x} y2={q.y} stroke={palette.accent} strokeWidth={2 + i * 0.3} opacity={i / 34} strokeLinecap="round" />)}
        <Label x={sx + 175} y={sy + 2} size={50} anchor="start">Sun</Label>
        <Label x={540} y={800} size={62} color={palette.accent}>{(Math.round(v / 10000) * 10000).toLocaleString("en-US")}</Label>
        <Label x={540} y={855} size={36}>miles an hour</Label>
      </Canvas>
      {frame < cue("Sun") - 6 ? <Line at={-14} y={260} size={108}>Not its thrusters</Line> : <Line at={cue("Sun") - 6} y={260} size={108} color={palette.accent}>Falling sunward</Line>}
      <Note>Orbit to scale, probe enlarged, time sped up</Note>
    </>
  );
};

const Brake = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const sx = 540, sy = 600, far = 440;
  const start = cue("seven") - 4, lap = Math.floor((frames - 12 - start) / 7);
  const done = Math.max(0, (frame - start) / lap), n = Math.min(7, Math.floor(done) + 1);
  /** Nearest distance to the Sun, one step smaller after every pass of Venus. */
  const q = interpolate(done, [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [i, i + 0.25]), [165, 150, 150, 135, 135, 120, 120, 105, 105, 90, 90, 78, 78, 68, 68, 68], clamp);
  const a = (far + q) / 2, b = Math.sqrt(far * q), cy = sy + far - a;
  const ang = frame < start ? interpolate(frame, [0, start], [-1.5, 0], clamp) * Math.PI : Math.min(done, 7) * 2 * Math.PI;
  const x = sx + b * Math.sin(ang), y = cy + a * Math.cos(ang);
  return (
    <>
      <Space seed="d" sun={[0, 2600, 1500]} glow={{ x: sx, y: sy, r: 150 }} ambient={0.16}>
        <group position={at(sx, sy)}><Sun radius={42} grain={3} /></group>
        <group position={at(sx, 1120, -200)}><Venus radius={88} turn={frame * 0.015} /></group>
        <group position={at(x, y, 400)} rotation={[0, 0, Math.atan2(sx - x, y - sy) * -1]} scale={8}><group position={[0, 4.5, 0]}><Parker /></group></group>
      </Space>
      <Canvas>
        <ellipse cx={sx} cy={cy} rx={b} ry={a} fill="none" stroke={palette.accent} strokeWidth={6} opacity={0.85} />
        <ellipse cx={sx} cy={sy + far - (far + 165) / 2} rx={Math.sqrt(far * 165)} ry={(far + 165) / 2} fill="none" stroke={palette.muted} strokeWidth={3} strokeDasharray="4 12" opacity={0.6} />
        <Label x={660} y={1130} size={54} anchor="start">Venus</Label>
        <Label x={sx} y={sy + 84} size={44}>Sun</Label>
        {frame >= start && <><Label x={170} y={1090} size={130} color={palette.accent}>{n}</Label><Label x={170} y={1175} size={42}>{n === 1 ? "pass" : "passes"}</Label></>}
      </Canvas>
      {frame < cue("Venus") - 6 ? <Line at={-14} y={275} size={108}>Falling is hard</Line> : <Line at={cue("Venus") - 6} y={275} size={108} color={palette.accent}>Venus as a brake</Line>}
      <Note>Illustration, not to scale</Note>
    </>
  );
};

const Field = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const zoom = interpolate(frame, [cue("probe") - 14, cue("four") - 2], [1, 7], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const yd = 7.9 * zoom, tilt = 0.42, c = Math.cos(tilt);
  const top = interpolate(zoom, [1, 7], [400, 530]);
  /** Canvas height of a point `n` yards from the Sun's goal line. */
  const y = (n: number) => top + n * yd * c;
  const close = zoom > 6, four = p(cue("four") - 2, 12), earth = p(cue("Earth") - 6, 12);
  const sunR = 0.465 * yd;
  return (
    <>
      <Space seed="e" sun={[-700, 1800, 2400]} ambient={0.9} glow={undefined}>
        <group position={at(540, top)} rotation={[-tilt, 0, 0]}>
          <mesh position={[0, -50 * yd, -14]}><boxGeometry args={[53.3 * yd, 112 * yd, 10]} /><meshStandardMaterial color="#1E5B33" /></mesh>
          {Array.from({ length: 10 }, (_, i) => i % 2 ? null : <mesh key={i} position={[0, -(i * 10 + 5) * yd, -8.5]}><boxGeometry args={[53.3 * yd, 10 * yd, 2]} /><meshStandardMaterial color="#267040" /></mesh>)}
          {Array.from({ length: 21 }, (_, i) => <mesh key={i} position={[0, -i * 5 * yd, -6]}><boxGeometry args={[53.3 * yd, i % 20 ? 2 + zoom * 0.4 : 6 + zoom, 2]} /><meshBasicMaterial color={i % 20 ? "#9CC2A6" : "#FFFFFF"} /></mesh>)}
          {[-1, 1].map((s) => <mesh key={s} position={[s * 26.65 * yd, -50 * yd, -6]}><boxGeometry args={[6, 112 * yd, 2]} /><meshBasicMaterial color="#FFFFFF" /></mesh>)}
        </group>
        <group position={at(540, top, 300)}><Sun radius={Math.max(4, sunR)} grain={3} /></group>
        {zoom < 1.2 && <mesh position={at(540, y(100), 900)} scale={earth}><sphereGeometry args={[15, 32, 24]} /><meshStandardMaterial color="#4FA3FF" /></mesh>}
        {zoom > 2.5 && <group position={at(540 , y(4.07) + 0.465 * yd * c, 500)} rotation={[0.2, 0.4 + frame * 0.01, 0]} scale={13 * Math.min(1, (zoom - 2.5) / 3)}><Parker /></group>}
      </Space>
      <Canvas>
        <circle cx={540} cy={top} r={Math.max(4, sunR) + 12 + 5 * Math.sin(frame * 0.15)} fill="none" stroke={palette.accent} strokeWidth={5} opacity={0.9} />
        <Label x={540 + sunR + 42} y={top - 6} size={54} anchor="start" color={palette.accent}>Sun</Label>
        {zoom < 1.01 && <Label x={580} y={y(100) - 6} size={54} anchor="start" color={"#9CCBFF"} opacity={earth}>Earth</Label>}
        {zoom < 1.2 && <Label x={540} y={y(50)} size={54} opacity={p(cue("football") - 4, 12)}>100 yards</Label>}
        {close && (
          <g opacity={four}>
            <path d={`M440 ${y(0.465)} V${y(4.535)} M414 ${y(0.465)} h52 M414 ${y(4.535)} h52`} stroke={palette.accent} strokeWidth={9} />
            <Label x={395} y={y(2.5)} size={92} anchor="end" color={palette.ink}>4 yards</Label>
          </g>
        )}
      </Canvas>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 360, background: `linear-gradient(${palette.bg} 320px, transparent)` }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 1160, bottom: 0, background: `linear-gradient(transparent, ${palette.bg} 90px)` }} />
      {frame < cue("probe") - 14 ? <Line at={-14} y={265} size={108}>On a football field</Line> : <Line at={cue("probe") - 14} y={265} size={108} color={palette.accent}>Almost at the Sun</Line>}
      <Note>{zoom < 1.2 ? "Distance and Sun to scale, Earth enlarged" : "Distance and Sun to scale, probe enlarged"}</Note>
    </>
  );
};

const Shield = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const hot = interpolate(frame, [cue("built") - 6, cue("degrees") + 4], [0, 1], clamp), cold = p(cue("Behind") - 4, 16);
  const ft = interpolate(frame, [cue("thick") + 4, cue("built") + 6], [90, 68], smooth), top = interpolate(ft, [68, 90], [590, 660]);
  const thick = 0.375 * ft, inch = p(cue("four") - 4, 14), gone = interpolate(ft, [84, 90], [0, 1], clamp);
  return (
    <>
      <Space seed="f" sun={[0, 2600, 1100]} ambient={0.55} glow={{ x: 540, y: 160, r: 700, o: 0.35 + hot * 0.45 }}>
        <group position={at(540, top)} rotation={[0.045, frame * 0.004, 0]} scale={ft}><Parker hot={hot} /></group>
      </Space>
      <Canvas>
        {Array.from({ length: 9 }, (_, i) => {
          const d = (frame * 7 + i * 47) % 150, x = 540 + (i - 4) * ft * 0.92;
          return <line key={i} x1={x} x2={x} y1={top - 175 + d} y2={top - 145 + d} stroke="#FFC46B" strokeWidth={7} strokeLinecap="round" opacity={(1 - gone) * (0.25 + hot * 0.65) * Math.min(1, d / 40) * (d > 125 ? 0.3 : 1)} />;
        })}
        {gone > 0 && (
          <g opacity={inch * gone}>
            <path d={`M124 ${top} h32 M124 ${top + thick} h32 M140 ${top} V${top + thick}`} stroke={palette.accent} strokeWidth={7} />
            <Label x={120} y={top - 75} size={92} anchor="start" color={palette.accent}>4½ inches</Label>
          </g>
        )}
        <Label x={250} y={top + 250} size={54} color={COOL} opacity={cold}>In the shade</Label>
        {cold > 0 && <rect x={540 - 4 * ft * cold} y={top + thick + 8} width={8 * ft * cold} height={10.3 * ft - thick} fill={COOL} opacity={0.13} />}
      </Canvas>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1130, bottom: 0, background: `linear-gradient(transparent, ${palette.bg} 100px)` }} />
      {frame < cue("built") - 6 ? <Line at={-14} y={275} size={108}>One heat shield</Line>
        : frame < cue("Behind") - 4 ? <Line at={cue("built") - 6} y={275} size={112} color={palette.accent}>Built for 2,500 °F</Line>
        : <Line at={cue("Behind") - 4} y={275} size={96} color={COOL}>Room temperature</Line>}
      <Note>Shield width and thickness to scale</Note>
    </>
  );
};

const Star = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const sub = cue("Subscribe") - 5;
  if (frame < sub) {
    const go = interpolate(frame, [cue("nearest") - 8, sub + 30], [0, 1], clamp), from = 1120, to = 450, y = from + (to - from) * go;
    return (
      <>
        <Space seed="g" flow={9} sun={[0, -2200, 1800]} ambient={0.6} glow={{ x: 300, y: from + 20, r: 120 }}>
          <group position={at(300, from + 20)}><Sun radius={34} grain={3} /></group>
          <mesh position={at(300, to - 40)}><sphereGeometry args={[18, 32, 24]} /><meshBasicMaterial color="#FF6A4A" /></mesh>
          <group position={at(300, y - 10, 400)} rotation={[0.3, frame * 0.02, Math.PI]} scale={8}><group position={[0, 4, 0]}><Parker /></group></group>
        </Space>
        <Canvas>
          <line x1={300} x2={300} y1={from - 30} y2={to} stroke={palette.muted} strokeWidth={4} strokeDasharray="4 14" />
          <line x1={300} x2={300} y1={from - 30} y2={Math.min(from - 30, y)} stroke={palette.accent} strokeWidth={8} />
          <Label x={370} y={to - 40} size={54} anchor="start">Nearest star</Label>
          <Label x={370} y={from + 24} size={54} anchor="start">Sun</Label>
          <g opacity={p(cue("6,000") - 4, 10)}>
            <Label x={370} y={740} size={170} anchor="start" color={palette.accent}>6,000+</Label>
            <Label x={370} y={855} size={72} anchor="start">years</Label>
          </g>
        </Canvas>
        <Line at={-14} y={275} size={108}>Even at top speed</Line>
        <Note>Illustration, not to scale</Note>
      </>
    );
  }
  const t = frame - sub;
  return (
    <>
      <Space seed="h" flow={16} sun={[-900, -2400, 1500]} ambient={0.35} glow={{ x: 540, y: 1500, r: 900 }}>
        <group position={at(540, 1660, -900)}><Sun radius={620} grain={9} /></group>
        <group position={at(540, 790 - t * 0.35)} rotation={[-0.35, 0.4 + t * 0.008, Math.PI - 0.25]} scale={38}><group position={[0, 4.8, 0]}><Parker hot={0.3} /></group></group>
      </Space>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1060, bottom: 0, background: `linear-gradient(transparent, ${palette.bg} 180px)` }} />
      <Line at={sub - 8} y={290} size={186} color={palette.accent}>Subscribe</Line>
      <Line at={cue("impossible") - 4} y={430} size={58}>Space, brought down to Earth</Line>
      <Note>Illustration, not to scale</Note>
    </>
  );
};

export const scenes: (() => ReactNode)[] = [Hook, City, Fall, Brake, Field, Shield, Star];
