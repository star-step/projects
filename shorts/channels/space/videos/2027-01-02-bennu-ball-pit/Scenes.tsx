import type { ReactNode } from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, Line, useCue, useProgress, useTiming } from "../../../../src/kit";
import { Arm, at, Bed, Bennu, Boot, bowl, giveWay, Probe, Space, Tower } from "./Bennu3D";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const smooth = { ...clamp, easing: Easing.inOut(Easing.cubic) };

const Note = ({ children }: { children: ReactNode }) => (
  <div style={{ position: "absolute", left: 60, right: 60, top: 1254, textAlign: "center", fontSize: 34, fontWeight: 500, lineHeight: 1, color: palette.muted }}>{children}</div>
);
/** Fades the drawing out above the captions. */
const Floor = ({ from = 1130 }: { from?: number }) => (
  <div style={{ position: "absolute", inset: 0, background: `linear-gradient(transparent ${from}px, ${palette.bg} 1240px)` }} />
);
const Label = ({ x, y, size = 46, color = palette.ink, anchor = "middle", opacity = 1, children }: { x: number; y: number; size?: number; color?: string; anchor?: "start" | "middle" | "end"; opacity?: number; children: ReactNode }) => (
  <text x={x} y={y} fontSize={size} fontWeight={800} fill={color} textAnchor={anchor} dominantBaseline="central" opacity={opacity} stroke={palette.bg} strokeWidth={10} paintOrder="stroke" style={{ fontVariantNumeric: "tabular-nums" }}>{children}</text>
);

/** The whole probe over the ground, `px` pixels to a foot, its head `deep` feet under the surface. */
const Wide = ({ px, surface, deep, t, fire = 0, lift = 1, step = 38, spread = 1 }: { px: number; surface: number; deep: number; t: number; fire?: number; lift?: number; step?: number; spread?: number }) => {
  const frame = useCurrentFrame();
  const R = px * 0.6 * spread, body = Math.max(0, deep - 10.5) * px, hz = -260;
  const arm = giveWay(R, Math.max(0, deep * px), hz, t, lift);
  const bus = giveWay(px * 5.2, body, hz, 0);
  return (
    <group position={at(540, surface)} rotation={[0.32, 0, 0]}>
      <group position={[0, -deep * px, hz]} rotation={[0, 0.35, 0]} scale={px}><Probe wing={0.55} fire={fire} flicker={Math.sin(frame * 2.1) * 0.4} /></group>
      <Bed size={[1500, 250, 620]} step={step} move={(r) => bus({ ...r, p: arm(r) })} />
    </group>
  );
};

const Hook = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const touch = cue("pressed"), back = cue("barely");
  const deep = interpolate(frame, [0, touch, touch + 110], [-0.9, 0, 1.5], clamp);
  const zoom = interpolate(frame, [touch, back + 20], [1, 1.9], smooth);
  return (
    <>
      <Space seed="a">
        <group position={at(540, 980)} scale={zoom}>
          <group position={[0, -at(540, 980)[1], 0]}><Wide px={34} surface={940} deep={deep} t={(frame - touch) / 30} lift={4} step={27} spread={2.2} /></group>
        </group>
      </Space>
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(transparent 1020px, ${palette.bg} 1130px)` }} />
      {frame < back - 4
        ? <Line at={-14} y={1175} size={92}>Touching an asteroid</Line>
        : <Line at={back - 4} y={1150} size={112} color={palette.accent}>It gave way</Line>}
      <Note>Illustration</Note>
    </>
  );
};

/** Meters. */
const WIDE = 490, TALL = 443;
const Size = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const R = 290, px = (2 * R) / WIDE, len = TALL * px;
  const rise = p(cue("Empire") - 12, 20), lay = interpolate(frame, [cue("Building"), cue("tall") + 6], [0, 1], smooth);
  const solid = frame >= cue("looks") - 6;
  const zoom = interpolate(frame, [cue("looks") - 10, cue("solid") + 6], [1, 1.14], smooth);
  const x = interpolate(lay, [0, 1], [890, 540 + len / 2]), y = interpolate(lay, [0, 1], [950, 1070]);
  const cx = interpolate(lay, [0, 1], [430, 540]);
  return (
    <>
      <Space seed="b">
        <group position={at(cx, 690)}><Bennu radius={R * zoom} turn={0.6 + frame * 0.006} /></group>
        {rise > 0 && !(zoom > 1.06) && <group position={at(x, y + (1 - rise) * 60, 500)} rotation={[0, 0, (lay * Math.PI) / 2]} scale={len * (0.9 + 0.1 * rise)}><group rotation={[0, -0.25, 0]}><Tower /></group></group>}
      </Space>
      <Line at={-14} y={275} size={132} color={palette.accent}>Bennu</Line>
      <Canvas>
        {!solid && <Label x={540} y={1200} size={42} opacity={p(cue("tall") - 2, 12)}>Empire State Building</Label>}
        {solid && <Label x={540} y={1165} size={76} opacity={p(cue("looks") - 4, 12)}>It looks solid</Label>}
      </Canvas>
      <Note>{solid ? "Illustration" : "Width and height to scale"}</Note>
    </>
  );
};

/** Centimeters a second. */
const FALL = 10, WALK = 131;
const Slow = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const px = 29, full = 900, you = interpolate(frame, [cue("walk") - 4, cue("faster") + 2], [0, 1], smooth), it = p(cue("4") - 4, 16);
  return (
    <>
      <Space seed="c">
        <group position={at(540, 960 + (frame / 30) * (4 / 12) * px)} rotation={[0.28, 0, 0]}>
          <group rotation={[0, 0.5 - frame * 0.002, 0]} scale={px}><Probe wing={0.35} /></group>
        </group>
      </Space>
      <Canvas>
        <g opacity={it}>
          <Label x={90} y={1040} size={42} anchor="start" color={palette.accent}>Probe</Label>
          <rect x={90} y={1068} width={(full * FALL) / WALK * it} height={34} rx={6} fill={palette.accent} />
        </g>
        <g opacity={p(cue("You") - 4, 10)}>
          <Label x={90} y={1146} size={42} anchor="start">You, walking</Label>
          <rect x={90} y={1174} width={full * you} height={34} rx={6} fill={palette.ink} />
        </g>
      </Canvas>
      {frame < cue("4") - 4
        ? <Line at={-14} y={275} size={112}>Coming down</Line>
        : <Line at={cue("4") - 4} y={275} size={112} color={palette.accent}>4 inches a second</Line>}
      <Note>{it > 0 ? "Speeds to scale" : "Illustration"}</Note>
    </>
  );
};

const Sink = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const FOOT = 265, top = 640, hz = -40;
  const end = Math.min(cue("half") + 6, frames - 30);
  const time = interpolate(frame, [0, end], [0, 9], clamp);
  /** Slows to a stop at nine seconds, having met the ground at a third of a foot a second. */
  const u = time / 9, deep = 1.5 * (2 * u - u * u);
  const y = (ft: number) => top + ft * FOOT;
  return (
    <>
      <Space seed="d">
        <group position={at(540, top)} rotation={[0.05, 0, 0]}>
          <group position={[0, -deep * FOOT, hz]} scale={FOOT}><Arm /></group>
          <Bed size={[1300, 700, 420]} step={50} move={giveWay(FOOT * 0.55, deep * FOOT, hz, time / 3, 0.5)} fill={0.66} />
        </group>
      </Space>
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(${palette.bg} 330px, transparent 470px)` }} />
      <Floor />
      <Canvas>
        <line x1={850} x2={850} y1={top} y2={y(1.5)} stroke={palette.ink} strokeWidth={6} />
        {[0, 0.5, 1, 1.5].map((f) => (
          <g key={f}>
            <line x1={828} x2={872} y1={y(f)} y2={y(f)} stroke={deep >= f - 0.01 ? palette.accent : palette.ink} strokeWidth={8} />
            {f > 0 && <Label x={890} y={y(f)} size={48} anchor="start" color={deep >= f - 0.01 ? palette.accent : palette.ink}>{["", "½ ft", "1 ft", "1½ ft"][f * 2]}</Label>}
          </g>
        ))}
        <line x1={850} x2={850} y1={top} y2={y(deep)} stroke={palette.accent} strokeWidth={14} />
        <Label x={220} y={425} size={130}>{Math.floor(time)}</Label>
        <Label x={220} y={515} size={42}>{Math.floor(time) === 1 ? "second" : "seconds"}</Label>
      </Canvas>
      {frame < cue("sank") - 4
        ? <Line at={-14} y={275} size={112}>It kept going</Line>
        : <Line at={cue("sank") - 4} y={275} size={112} color={palette.accent}>1½ feet deep</Line>}
      <Note>Arm and depth to scale, time sped up</Note>
    </>
  );
};

const Thrust = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const turn = cue("Without") - 4, go = cue("thrusters") - 4;
  const fire = interpolate(frame, [go, go + 8], [0, 1], clamp);
  const what = frame >= turn;
  const deep = what
    ? interpolate(frame, [turn, frames - 14], [1.5, 24], { ...clamp, easing: Easing.inOut(Easing.quad) })
    : interpolate(frame, [go + 6, turn], [1.5, -2.5], { ...clamp, easing: Easing.in(Easing.quad) });
  return (
    <>
      <Space seed="e"><Wide px={26} surface={1000} deep={deep} t={what ? 0 : (frame + 20) / 30} fire={what ? 0 : fire} lift={2.4} /></Space>
      <Floor />
      {what
        ? <Line at={turn} y={275} size={108}>Without thrusters</Line>
        : <Line at={-14} y={275} size={108} color={palette.accent}>Thrusters, firing</Line>}
      <Note>{what ? "Illustration of what did not happen" : "Illustration"}</Note>
    </>
  );
};

const Pit = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const step = cue("Stepping") - 6;
  if (frame < step) {
    const gaps = interpolate(frame, [cue("rocks") - 10, cue("loose") + 8], [0, 1], smooth);
    return (
      <>
        <Space seed="f">
          <group position={at(540, 790 - gaps * 40)} rotation={[0.3, frame * 0.0012 - 0.05, 0]}>
            <Bed size={[1300, 620, 420]} step={84} fill={0.72} move={({ p: [x, y, z], i }) => [x * (1 + gaps * 0.2), y * (1 + gaps * 0.25) + Math.sin(frame * 0.05 + i) * 9 * (0.3 + gaps), z * (1 + gaps * 0.2)]} />
          </group>
        </Space>
        <Floor />
        <Line at={-14} y={265} size={72}>Gravity on Bennu</Line>
        <Line at={cue("less") - 4} y={385} size={124} color={palette.accent}>{"< 1/100,000"}</Line>
        <Line at={cue("ours") - 4} y={490} size={60}>of Earth's</Line>
        <Note>Illustration</Note>
      </>
    );
  }
  const t = frame - step, deep = interpolate(t, [6, frames - step - 4], [-130, 330], { ...clamp, easing: Easing.out(Easing.quad) });
  return (
    <>
      <Space seed="f">
        <group position={at(540, 780)} rotation={[0.3, 0, 0]}>
          <group position={[-10, -deep, -190]} rotation={[0, -0.3, 0]}><Boot /></group>
          <Bed balls size={[1400, 560, 620]} step={82} move={giveWay(150, Math.max(0, deep), -190, 0)} />
        </group>
      </Space>
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(${palette.bg} 330px, transparent 440px)` }} />
      <Floor />
      <Line at={step - 6} y={275} size={112} color={palette.accent}>{"Like a ball pit"}</Line>
      <Note>Illustration</Note>
    </>
  );
};

const Hole = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const sub = cue("Subscribe") - 4, hole = cue("hole") - 6;
  if (frame < sub) {
    const px = 30, R = 13 * px, dig = interpolate(frame, [hole, hole + 14], [0.25, 1], smooth), tilt = 0.85, cy = 900;
    const up = interpolate(frame, [0, sub], [0, 35], clamp), span = p(cue("26") - 4, 14);
    return (
      <>
        <Space seed="g">
          <group position={at(540, cy)} rotation={[tilt, 0, 0]}>
            <group position={[0, 0, 620]}><Bed size={[1400, 60, 1240]} step={34} fill={0.7} move={bowl(R, 190 * dig, -620)} shade={({ p: [x, , z] }) => { const q = Math.hypot(x, z + 620) / R; return q > 1 ? 1 + 0.35 * dig * Math.exp(-(((q - 1.08) / 0.1) ** 2)) : 1 - dig * (0.25 + 0.5 * Math.min(1, (1 - q) * 2.2)); }} /></group>
          </group>
          <group position={at(540, 815 - up, 1500)} rotation={[0.3, 0.3, 0]} scale={px * 0.62}><Probe wing={0.2} fire={0.7} flicker={Math.sin(frame * 2) * 0.4} /></group>
        </Space>
        <div style={{ position: "absolute", inset: 0, background: `linear-gradient(${palette.bg} 330px, transparent 440px)` }} />
        <Floor from={1150} />
        <Canvas>
          <g opacity={span} stroke={palette.accent} strokeWidth={8}>
            <path d={`M${540 - R * span} ${cy} H${540 + R * span} M${540 - R * span} ${cy - 26} v52 M${540 + R * span} ${cy - 26} v52`} />
          </g>
          <Label x={540} y={cy + 75} size={88} color={palette.accent} opacity={span}>26 feet</Label>
        </Canvas>
        {frame < hole
          ? <Line at={-14} y={275} size={116}>Took 4 ounces</Line>
          : <Line at={hole} y={275} size={116} color={palette.accent}>Left a crater</Line>}
        <Note>Illustration, probe not to scale</Note>
      </>
    );
  }
  const t = frame - sub, near = p(sub, 50);
  return (
    <>
      <Space seed="h">
        <group position={at(540, 1180)}><Bennu radius={430} turn={2 + t * 0.005} /></group>
        <group position={at(540, 720 + near * 20, 900)} rotation={[0.25, 0.5 - t * 0.006, 0]} scale={11}><Probe wing={0.3} /></group>
      </Space>
      <Floor from={1080} />
      <Line at={sub - 6} y={290} size={186} color={palette.accent}>Subscribe</Line>
      <Line at={cue("touch") - 4} y={430} size={58}>Somewhere stranger every day</Line>
      <Note>Illustration, not to scale</Note>
    </>
  );
};

export const scenes: (() => ReactNode)[] = [Hook, Size, Slow, Sink, Thrust, Pit, Hole];
