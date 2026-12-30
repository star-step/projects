import type { ReactNode } from "react";
import { Easing, interpolate, random, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, Line, useCue, useProgress, useTiming } from "../../../../src/kit";
import { at, Dust, Flat, Ground, HORIZON, Phobos, Planet, Sky, type V3 } from "./Mars3D";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const TAU = Math.PI * 2;
/** Hours: one orbit of Phobos, one turn of Mars, one Martian day. */
const ORBIT = 7.654, SPIN = 24.623, DAY = 24.66;
/** Kilometers: radius of Mars, of Phobos's orbit. */
const MARS = 3390, PATH = 9376;

const Note = ({ children }: { children: ReactNode }) => (
  <div style={{ position: "absolute", left: 70, right: 70, top: 1240, textAlign: "center", fontSize: 34, fontWeight: 500, lineHeight: 1, color: palette.muted }}>{children}</div>
);

const onOrbit = (r: number, a: number): V3 => [r * Math.cos(a), 0, -r * Math.sin(a)];

/** Mars and the path of Phobos to scale, at time `hours`. */
const System = ({ cy, orbit, lift, hours, start = 0, moon = 24, pin = false }: {
  cy: number; orbit: number; lift: number; hours: number; start?: number; moon?: number; pin?: boolean;
}) => {
  const a = start + (hours / ORBIT) * TAU;
  const mars = (orbit * MARS) / PATH;
  const spin = start + (hours / SPIN) * TAU;
  return (
    <Flat>
      <group position={at(540, cy)} rotation={[lift, 0, 0]}>
        <Planet radius={mars} turn={spin} />
        <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[orbit, 1.5, 6, 200]} /><meshBasicMaterial color={palette.muted} transparent opacity={0.45} /></mesh>
        <Dust count={150} color={palette.accent} place={(i) => ({ at: onOrbit(orbit, a - i * 0.011), light: 0.8 * (1 - i / 150) ** 1.5, size: 16 * (1 - i / 190) })} />
        <group position={onOrbit(orbit, a)}><Phobos radius={moon} turn={[0, a, 0]} /></group>
        {pin && <mesh position={onOrbit(mars + 16, spin)}><sphereGeometry args={[15, 24, 16]} /><meshBasicMaterial color="#FFFFFF" /></mesh>}
      </group>
    </Flat>
  );
};

const Laps = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const day = interpolate(frame, [0, frames - 8], [0, 1], clamp);
  const laps = Math.floor((day * DAY) / ORBIT);
  return (
    <>
      <Sky seed="a" />
      <System cy={720} orbit={425} lift={0.5} hours={day * DAY} start={-1.9} moon={30} />
      <Line at={-14} y={290} size={116}>One day on Mars</Line>
      <Canvas>
        {[0, 1, 2].map((i) => {
          const part = Math.min(1, Math.max(0, (day * DAY) / ORBIT - i));
          return (
            <g key={i}>
              <circle cx={360 + i * 180} cy={1065} r={56} fill={part === 1 ? palette.accent : "none"} stroke={palette.muted} strokeOpacity={0.4} strokeWidth={9} />
              <circle cx={360 + i * 180} cy={1065} r={56} fill="none" stroke={palette.accent} strokeWidth={9} pathLength={1} strokeDasharray={`${part} 2`} transform={`rotate(-90 ${360 + i * 180} 1065)`} />
              <text x={360 + i * 180} y={1086} textAnchor="middle" fontSize={62} fontWeight={800} fill={i < laps ? palette.bg : palette.ink}>{i + 1}</text>
            </g>
          );
        })}
        <rect x={140} y={1172} width={800} height={14} rx={7} fill={palette.muted} opacity={0.35} />
        <rect x={140} y={1172} width={800 * day} height={14} rx={7} fill={palette.ink} />
      </Canvas>
      <Note>Planet and orbit to scale. Moon enlarged</Note>
    </>
  );
};

const Meet = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const wide = p(cue("14") - 4);
  const go = cue("covers");
  const r = 270;
  // 2.14 km a second is 1.33 miles a second.
  const miles = (Math.max(0, frame - go) / 30) * 1.33;
  return (
    <>
      <Sky seed="b" drift={frame * 6 + Math.max(0, frame - go) * 26} />
      <Flat>
        <group position={at(540, 660)}><Phobos radius={r} turn={[0.25, -0.35 + frame * 0.0035, 0.06]} /></group>
      </Flat>
      <Line at={cue("Phobos")} y={270} size={150} color={palette.accent}>Phobos</Line>
      <Canvas>
        <g stroke={palette.ink} strokeWidth={6} opacity={wide}>
          <line x1={540 - r * wide} x2={540 + r * wide} y1={975} y2={975} />
          <path d={`M${540 - r * wide} 957 V993 M${540 + r * wide} 957 V993`} />
        </g>
      </Canvas>
      <Line at={cue("14")} y={1040} size={72}>14 miles wide</Line>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1112, textAlign: "center", fontSize: 92, fontWeight: 800, lineHeight: 1, color: palette.accent, fontVariantNumeric: "tabular-nums", opacity: p(go) }}>{miles.toFixed(1)} miles flown</div>
      <Note>Distance in real time. Average width shown</Note>
    </>
  );
};

/** Phobos on its way over, `u` from 0 (rising in the west) to 1 (setting in the east). */
const over = (u: number) => ({ x: 540 - 255 * Math.cos(u * Math.PI), y: HORIZON + 135 - 595 * Math.sin(u * Math.PI) });

const Directions = ({ west, east }: { west: number; east: number }) => {
  const p = useProgress();
  const base = { position: "absolute", top: 1098, fontSize: 60, fontWeight: 800, lineHeight: 1 } as const;
  return (
    <>
      <div style={{ ...base, left: 80, opacity: p(west, 10) }}>West</div>
      <div style={{ ...base, right: 80, opacity: p(east, 10) }}>East</div>
    </>
  );
};

const Trace = ({ u }: { u: number }) => (
  <Canvas>
    {Array.from({ length: 40 }, (_, i) => i / 40).filter((v) => v < u - 0.05 && over(v).y < HORIZON - 45).map((v) => <circle key={v} cx={over(v).x} cy={over(v).y} r={4.5} fill={palette.accent} opacity={0.75} />)}
  </Canvas>
);

const Outrun = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const cut = cue("So") - 3;
  const lift = 1.15, orbit = 420, cy = 740;
  const hours = frame * 0.085;
  const you = -0.9 + (hours / SPIN) * TAU;
  const r = (orbit * MARS) / PATH + 16;
  const u = interpolate(frame, [cue("rises") - 6, Math.min(cue("east") + 6, frames - 2)], [0.02, 0.96], clamp);
  if (frame < cut) {
    return (
      <>
        <Sky seed="c" />
        <System cy={cy} orbit={orbit} lift={lift} hours={hours} start={-0.9} moon={30} pin />
        <Line at={-14} y={270} size={78}>Faster than Mars turns</Line>
        <div style={{ position: "absolute", left: 540 + r * Math.cos(you) + 24, top: cy - r * Math.sin(you) * Math.sin(lift) - 6, fontSize: 50, fontWeight: 800, lineHeight: 1 }}>You</div>
        <Note>Planet and orbit to scale. Moon enlarged</Note>
      </>
    );
  }
  return (
    <>
      <Sky seed="d" />
      <Ground {...over(u)} up frame={frame} />
      <Trace u={u} />
      <Line at={cut} y={290} size={96}>Seen from Mars</Line>
      <Directions west={cue("west")} east={cue("east")} />
      <Note>Illustration. Moon enlarged</Note>
    </>
  );
};

/** Up for 4.24 hours of every 11.1, from the height of the orbit over the equator. */
const UP = 4.24, RISES = [3, 14.1];
const Twice = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const back = cue("back");
  const hour = interpolate(frame, [0, cue("hours") + 8, back, frames - 14, frames], [3.15, 7.3, 14.1, 18.5, 20], clamp);
  const rise = RISES.find((h) => hour >= h && hour <= h + UP);
  const u = rise === undefined ? 0 : (hour - rise) / UP;
  const X = (h: number) => 110 + (h / DAY) * 860;
  return (
    <>
      <Sky seed="d" />
      <Ground {...over(u)} up={rise !== undefined} frame={frame} />
      <Trace u={u} />
      {frame < cue("twice") - 2
        ? <Line at={cue("about")} y={290} size={110}>About 4 hours</Line>
        : <Line at={cue("twice") - 2} y={290} size={130} color={palette.accent}>Twice a day</Line>}
      <Directions west={-20} east={-20} />
      <Canvas>
        <rect x={110} y={1172} width={860} height={30} rx={4} fill="#5A4239" />
        {RISES.map((h) => <rect key={h} x={X(h)} y={1172} height={30} rx={4} width={Math.max(0, X(Math.min(hour, h + UP)) - X(h))} fill={palette.accent} />)}
        <rect x={X(hour) - 4} y={1158} width={8} height={58} rx={4} fill={palette.ink} />
      </Canvas>
      <Note>One Martian day, and when Phobos is up. Illustration</Note>
    </>
  );
};

/** One zoom, two scales: first Mars and Phobos, then the same drawing small enough for Earth and our Moon. */
const Heights = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const near = 0.062, far = 850 / (384400 + 6371 + 1737);
  const out = interpolate(frame, [cue("Our") - 8, cue("60") - 2], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const k = near * (far / near) ** out;
  const left = 110;
  const my = 640 - out * 70, ey = 930;
  const mx = left + MARS * k, ex = left + 6371 * k;
  const px = mx + PATH * k;
  const moonX = ex + 384400 * k;
  const low = p(cue("3,700") - 4);
  const bob = Math.sin(frame * 0.05) * 6 * (1 - out);
  const earthIn = interpolate(out, [0.45, 0.8], [0, 1], clamp);
  return (
    <>
      <Sky seed="e" drift={-out * 60} />
      <Flat>
        <group position={at(mx, my)} rotation={[0.3, 0, 0]}><Planet radius={MARS * k} turn={frame * 0.006} /></group>
        <group position={at(px, my + bob)}><Phobos radius={34 - 25 * out} turn={[0.2, frame * 0.01, 0]} /></group>
        {earthIn > 0 && <>
          <group position={at(ex, ey, -500)} rotation={[0.35, 0, 0]} scale={earthIn}><Planet earth radius={6371 * k} turn={frame * 0.01} /></group>
          <group position={at(moonX, ey)}><Phobos grey radius={Math.max(9, 1737 * k)} /></group>
        </>}
      </Flat>
      <Canvas>
        <line x1={mx + MARS * k} x2={mx + MARS * k + (PATH - MARS) * k * low} y1={my} y2={my} stroke={palette.accent} strokeWidth={7} strokeDasharray={out < 0.5 ? "14 12" : undefined} />
        <line x1={ex + 6371 * k} x2={Math.min(1080, moonX - 1737 * k)} y1={ey} y2={ey} stroke={palette.ink} strokeWidth={5} opacity={earthIn * 0.75} />
      </Canvas>
      <div style={{ opacity: 1 - Math.min(1, out * 3) }}>
        <Line at={cue("low")} y={290} size={130}>So low</Line>
        <Line at={cue("3,700")} y={1010} size={110} color={palette.accent}>3,700 miles up</Line>
      </div>
      <div style={{ opacity: p(cue("60") - 6), fontWeight: 800, lineHeight: 1, fontSize: 56 }}>
        <div style={{ position: "absolute", left: left + 80, top: my - 28, color: palette.accent }}>Phobos: 3,700 miles</div>
        <div style={{ position: "absolute", left, top: ey + 55 }}>Our Moon: about 235,000 miles</div>
      </div>
      <Line at={cue("60")} y={310} size={90}>Over 60 times higher</Line>
      <Note>Planets and distances to scale. Moons enlarged</Note>
    </>
  );
};

/** The drop is as tall as the figure: both are six feet. */
const Sink = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const p = useProgress();
  const drop = interpolate(frame, [cue("century"), Math.min(frames - 12, cue("closer") + 4)], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const H = 330, top = 640;
  const show = p(cue("Every") - 4);
  const y = top - 126 + H * drop + (1 - show) * frame * 0.35;
  const suit = <meshStandardMaterial color="#F4EDE6" roughness={0.8} />;
  return (
    <>
      <Sky seed="f" />
      <Flat>
        <group position={at(540, 2620, -2500)} rotation={[-0.75, 0, 0]}><Planet radius={1480} turn={frame * 0.0006} /></group>
        <group position={at(360, y)}><Phobos radius={150} turn={[0.2, 0.5, 0]} /></group>
        <group position={at(800, top + H, 300)} scale={(H / 6) * show}>
          <mesh position={[0, 5.42, 0]}><sphereGeometry args={[0.58, 40, 30]} />{suit}</mesh>
          <mesh position={[0, 5.44, 0.25]} scale={[1, 0.8, 1]}><sphereGeometry args={[0.44, 40, 30]} /><meshStandardMaterial color="#C9781F" roughness={0.25} metalness={0.3} /></mesh>
          <mesh position={[0, 3.75, 0]} scale={[1, 1, 0.75]}><capsuleGeometry args={[0.72, 1.1, 12, 30]} />{suit}</mesh>
          <mesh position={[0, 3.9, 0.55]}><boxGeometry args={[0.7, 0.5, 0.2]} /><meshStandardMaterial color="#8E99A8" /></mesh>
          {[-1, 1].map((s) => (
            <group key={s}>
              <mesh position={[s * 1.0, 3.55, 0]} rotation={[0, 0, s * 0.2]}><capsuleGeometry args={[0.25, 1.6, 10, 20]} />{suit}</mesh>
              <mesh position={[s * 0.4, 1.4, 0]}><capsuleGeometry args={[0.33, 1.9, 10, 20]} />{suit}</mesh>
              <mesh position={[s * 0.42, 0.22, 0.12]} scale={[1, 0.62, 1.4]}><sphereGeometry args={[0.36, 24, 16]} /><meshStandardMaterial color="#8E99A8" /></mesh>
            </group>
          ))}
        </group>
      </Flat>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1130, bottom: 0, background: "linear-gradient(rgba(4,2,3,0), rgba(4,2,3,0.88) 14%, #040203 60%)" }} />
      <Canvas>
        <g stroke={palette.accent} strokeWidth={5} opacity={show}>
          <line x1={110} x2={970} y1={top} y2={top} strokeDasharray="6 14" />
          <line x1={110} x2={970} y1={top + H} y2={top + H} strokeDasharray="6 14" />
          <line x1={610} x2={610} y1={top} y2={top + H * drop} strokeWidth={9} />
          {drop > 0.08 && <path d={`M588 ${top + H * drop - 26} L610 ${top + H * drop} L632 ${top + H * drop - 26}`} fill="none" strokeWidth={9} />}
        </g>
      </Canvas>
      <Line at={-14} y={270} size={130}>Sinking</Line>
      <div style={{ position: "absolute", left: 620, width: 360, top: 500, textAlign: "center", fontSize: 72, fontWeight: 800, lineHeight: 1, color: palette.muted, fontVariantNumeric: "tabular-nums", opacity: show }}>{Math.round(drop * 100)} years</div>
      <Line at={cue("six")} y={1060} size={110} color={palette.accent}>6 feet closer</Line>
      <Note>Drop and astronaut to the same scale. Rest not to scale</Note>
    </>
  );
};

const Ring = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const torn = cue("torn"), sub = cue("Subscribe") - 2;
  const spread = interpolate(frame, [torn, torn + 60], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const mars = 200;
  const orbit = interpolate(frame, [0, torn], [430, 335], clamp);
  const a = -2.6 + (frame < torn ? frame * 0.055 : torn * 0.055);
  const flow = Math.max(0, frame - torn) * 0.02;
  const cy = 690 - 40 * p(sub, 24);
  return (
    <>
      <Sky seed="g" />
      <Flat>
        <group position={at(540, cy)} rotation={[0.42, 0, -0.1]}>
          <Planet radius={mars} turn={frame * 0.004} />
          {frame < torn && <>
            <Dust count={120} color={palette.accent} place={(i) => ({ at: onOrbit(orbit + i * 0.08, a - i * 0.012), light: 0.7 * (1 - i / 120), size: 14 * (1 - i / 170) })} />
            <group position={onOrbit(orbit, a)}><Phobos radius={36} turn={[0, a, 0]} /></group>
          </>}
          {frame >= torn && <Dust count={9000} color="#E9B79C" place={(i) => {
            const lane = random(`l${i}`);
            const r = 335 + (lane - 0.5) * (34 + 126 * spread);
            const gap = Math.abs(lane - 0.62) < 0.025 ? 0.15 : 1;
            const b = a + flow * (335 / r) ** 1.5 + (random(`b${i}`) - 0.5) * (0.14 * Math.sqrt(1 - (2 * lane - 1) ** 2) * (1 - spread) + TAU * spread);
            const o = onOrbit(r, b);
            return { at: [o[0], (random(`h${i}`) - 0.5) * 30 * (1 - spread), o[2]], light: (0.35 + 0.5 * random(`q${i}`)) * gap, size: 2.5 + random(`s${i}`) ** 6 * 9 };
          }} />}
        </group>
      </Flat>
      {frame < sub ? <>
        <Line at={-14} y={290} size={78}>Tens of millions of years</Line>
        <Line at={torn} y={1110} size={120} color={palette.accent}>Torn into a ring</Line>
      </> : <>
        <Line at={sub} y={1045} size={168} color={palette.accent}>Subscribe</Line>
        <Line at={cue("racing")} y={1165} size={64}>More is racing out there</Line>
      </>}
      <Note>Illustration, not to scale</Note>
    </>
  );
};

export const scenes: (() => ReactNode)[] = [Laps, Meet, Outrun, Twice, Heights, Sink, Ring];
