import type { ReactNode } from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { palette } from "../../../../src/current";
import { Canvas, Line, useCue, useProgress, useTiming } from "../../../../src/kit";
import { Arc, EARTH_R, Planet, project, PX, R, spot, Sun, View, Voyager, type Cam, type V3 } from "./Neptune3D";

const TAU = Math.PI * 2, TOP = Math.PI / 2, YEAR = 164.8, BLUE = "#5FA8F0", DIM = "#33486E";
/** Where Neptune is drawn at its discovery: far side, left, so that its lit face is seen. */
const FOUND = 2.2;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const smooth = { ...clamp, easing: Easing.inOut(Easing.cubic) };
const minus = ([x, y, z]: V3): V3 => [-x, -y, -z];

const Note = ({ children }: { children: ReactNode }) => (
  <div style={{ position: "absolute", left: 60, right: 60, top: 1234, textAlign: "center", fontSize: 34, fontWeight: 500, lineHeight: 1, color: palette.muted }}>{children}</div>
);
const Label = ({ x, y, size = 44, color = palette.ink, anchor = "middle", opacity = 1, children }: { x: number; y: number; size?: number; color?: string; anchor?: "start" | "middle" | "end"; opacity?: number; children: ReactNode }) => (
  <text x={x} y={y} fontSize={size} fontWeight={800} fill={color} textAnchor={anchor} dominantBaseline="central" opacity={opacity} stroke={palette.bg} strokeWidth={10} paintOrder="stroke" style={{ fontVariantNumeric: "tabular-nums" }}>{children}</text>
);

const OneYear = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const end = cue("one") + 4;
  const out = interpolate(frame, [4, end * 0.62], [0, 1], smooth);
  const lap = interpolate(frame, [end * 0.4, end], [0, TAU], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const tilt = 0.55, p = spot(FOUND + lap, tilt);
  const d = Math.exp(interpolate(out, [0, 1], [Math.log(5.2), Math.log(64)])) + Math.max(0, frame - end) * 0.02;
  // Starts on Neptune, ends on the Sun.
  const hold = 1 - out * Math.min(1, d / 64), k = PX / d, home = spot(FOUND, tilt);
  const cam: Cam = { d, z: -home[2] * hold, x: 540 - home[0] * hold * k, y: 800 + home[1] * hold * k };
  return (
    <>
      <View cam={cam} shift={frame * 0.0006}>
        <Sun radius={0.5} />
        <Arc tilt={tilt} color={DIM} w={0.04} />
        <Arc tilt={tilt} color={palette.accent} from={FOUND} turn={lap} w={0.03 + out * 0.06} />
        <Planet at={p} radius={0.72 + out * 0.2} sun={minus(p)} turn={frame * 0.03} />
      </View>
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(${palette.bg} 310px, transparent 400px, transparent 1175px, ${palette.bg} 1225px)` }} />
      <Line at={-14} y={250} size={100}>Neptune</Line>
      <Line at={cue("one") - 3} y={365} size={120} color={palette.accent}>1 year finished</Line>
      <Note>Sun and planet enlarged</Note>
    </>
  );
};

const Dial = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const end = cue("2011") + 6;
  const go = interpolate(frame, [cue("1846") + 6, end], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const cam: Cam = { d: 73, y: 770 }, s = PX / 73, r = 9.2, a0 = TOP, a = a0 + go * TAU, p = spot(a, TOP, r);
  const year = Math.floor(1846.73 + go * 164.8), done = useProgress()(end, 14);
  return (
    <>
      <View cam={cam}>
        <Sun radius={0.45} />
        <Arc tilt={TOP} r={r} color={DIM} w={0.04} />
        <Arc tilt={TOP} r={r} color={palette.accent} from={a0} turn={go * TAU} w={0.09} />
        <Planet at={p} radius={0.85} sun={minus(p)} turn={frame * 0.03} />
      </View>
      <Canvas>
        {Array.from({ length: 165 }, (_, i) => {
          const t = a0 + (i / YEAR) * TAU, on = i / YEAR <= go, big = i % 10 === 0;
          const q0 = 10.35 * s, q1 = (big ? 11 : 10.7) * s;
          return <line key={i} x1={540 + Math.cos(t) * q0} y1={770 - Math.sin(t) * q0} x2={540 + Math.cos(t) * q1} y2={770 - Math.sin(t) * q1} stroke={on ? palette.accent : DIM} strokeWidth={big ? 7 : 4} />;
        })}
        <circle cx={540} cy={770 - r * s} r={46 + done * 34} fill="none" stroke={palette.accent} strokeWidth={6} opacity={done * (1 - done) * 4} />
        <Label x={540} y={888} size={120} color={go >= 1 ? palette.accent : palette.ink}>{year}</Label>
      </Canvas>
      <Line at={-14} y={232} size={76}>{go >= 1 ? "Back where we found it" : "Found in 1846"}</Line>
      <Note>Each tick is one Earth year</Note>
    </>
  );
};

const Seasons = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const p = useProgress();
  const go = interpolate(frame, [cue("born"), Math.min(cue("summer") + 4, frames - 10)], [0, 1], smooth);
  const tilt = 0.6, cam: Cam = { d: 66, y: 800 }, a = TOP + go * TOP, at = spot(a, tilt);
  const show = p(cue("baby") - 6, 16);
  const from = project(cam, spot(TOP, tilt)), to = project(cam, spot(Math.PI, tilt));
  const age = Math.floor(go * 41.2);
  return (
    <>
      <View cam={cam}>
        <Sun radius={0.55} />
        <Arc tilt={tilt} color={DIM} w={0.05} />
        <Arc tilt={tilt} color={palette.accent} from={TOP} turn={TAU * p(cue("lap") - 6, Math.max(20, cue("165") - cue("lap") + 14))} w={0.08} opacity={1 - show * 0.85} />
        <Arc tilt={tilt} color={palette.accent} from={TOP} turn={go * TOP} w={0.13} />
        {[0, 1, 2, 3].map((i) => { const q = spot(i * TOP, tilt); return (i !== 1 || go > 0.35) && (i !== 2 || go < 0.65) && <Planet key={i} at={q} radius={0.62} sun={minus(q)} axis turn={frame * 0.02} />; })}
        <Planet at={at} radius={1.0} sun={minus(at)} axis turn={frame * 0.03} />
      </View>
      {frame < cue("baby") - 4
        ? <><Line at={-14} y={250} size={88}>One lap</Line><Line at={cue("165") - 3} y={360} size={112} color={palette.accent}>165 Earth years</Line></>
        : <><Line at={cue("baby") - 4} y={245} size={76}>Born in spring</Line><Line at={cue("40") - 4} y={355} size={92} color={palette.accent}>Over 40 by summer</Line></>}
      <Canvas>
        <Label x={from.x + 70} y={from.y - 62} size={42} anchor="start" opacity={show}>Spring starts</Label>
        <Label x={to.x + 66} y={to.y} size={36} anchor="start" opacity={show}>Summer starts</Label>
        <Label x={540} y={1145} size={96} opacity={show}>{`Age ${age}`}</Label>
      </Canvas>
      <Note>Northern seasons. Sun and planet enlarged</Note>
    </>
  );
};

const Speed = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const p = useProgress();
  const cut = cue("Its") - 4;
  if (frame < cut) {
    const cam: Cam = { d: 10, x: 540 + interpolate(frame, [0, cut], [-60, 60]), y: 770 };
    return (
      <>
        <View cam={cam} shift={-frame * 0.028}>
          <Planet at={[0, 0, 0]} radius={1.15} sun={[-0.75, 0.35, 0.6]} turn={frame * 0.02} />
        </View>
        <Canvas>
          {Array.from({ length: 16 }, (_, i) => {
            const x = 1200 - ((frame * (26 + (i % 5) * 9) + i * 337) % 1500), y = 470 + ((i * 149) % 640);
            return Math.abs(y - 770) > 325 || x + 170 < 200 ? <line key={i} x1={x} x2={x + 170} y1={y} y2={y} stroke={BLUE} strokeWidth={4} opacity={0.4} strokeLinecap="round" /> : null;
          })}
          <Label x={540} y={1150} size={84}>{`${(3.37 * (frame / 30)).toFixed(1)} miles`}</Label>
        </Canvas>
        <Line at={-14} y={250} size={92}>Not slow</Line>
        <Line at={cue("3") - 3} y={360} size={104} color={palette.accent}>3+ miles a second</Line>
        <Note>Distance since this scene began. Illustration</Note>
      </>
    );
  }
  const t = frame - cut;
  const out = interpolate(frame, [cut + 8, Math.min(cue("wider") + 8, frames - 8)], [0, 1], smooth);
  const d = Math.exp(interpolate(out, [0, 1], [Math.log(2.9), Math.log(66)])), k = d / 66, cam: Cam = { d, y: 800 };
  const e = 0.6 + (t / 45) * TAU, n = 2.5 + (t / 45 / YEAR) * TAU, ep = spot(e, TOP, EARTH_R), np = spot(n, TOP);
  return (
    <>
      <View cam={cam}>
        <Sun radius={0.05 + 0.1 * out} />
        <Arc tilt={TOP} r={EARTH_R} color={palette.accent} w={Math.max(0.0035, 0.035 * k)} />
        <Arc tilt={TOP} color={BLUE} w={0.07} />
        <Planet at={ep} radius={0.045 * (1 - out) + 0.06 * out} sun={minus(ep)} earth />
        <Planet at={np} radius={0.9} sun={minus(np)} turn={frame * 0.02} />
      </View>
      <div style={{ position: "absolute", inset: 0, background: `linear-gradient(${palette.bg} 300px, transparent 390px, transparent 1175px, ${palette.bg} 1225px)` }} />
      <Canvas>
        <Label x={540} y={800 + EARTH_R * (PX / d) + 55} size={46} color={palette.accent}>Our path</Label>
        <Label x={540} y={1115} size={46} color={BLUE} opacity={p(cue("wider") - 2, 12)}>Neptune's path</Label>
      </Canvas>
      {frame < cue("30") - 3 && <Line at={cut} y={262} size={92}>Its path is huge</Line>}
      <Line at={cue("30") - 3} y={262} size={128} color={palette.accent}>30 times wider</Line>
      <Note>Orbits to scale. Sun and planets enlarged</Note>
    </>
  );
};

const Light = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const e8 = cue("eight"), e8b = cue("To") - 6, e4 = Math.min(cue("four") + 6, frames - 8);
  const au = frame <= e8b ? interpolate(frame, [0, e8], [0, 1], clamp) : interpolate(frame, [e8b, e4], [1, 30.07], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const d = 40, k = PX / d, sunY = 1150, unit = 640 / 30.07, cam: Cam = { d, y: sunY };
  const y = (a: number) => sunY - a * unit, w = (a: number) => (a * unit) / k;
  const minutes = au * 8.317, hours = Math.floor(minutes / 60);
  const pulse = (at: number) => { const q = interpolate(frame, [at, at + 18], [0, 1], clamp); return { r: 40 + q * 60, o: q > 0 && q < 1 ? 1 - q : 0 }; };
  const pe = pulse(e8), pn = pulse(e4 - 2);
  return (
    <>
      <View cam={cam}>
        <Sun radius={0.17} />
        <Planet at={[0, w(1), 0]} radius={0.1} sun={[-0.5, -1, 0.7]} earth />
        <Planet at={[0, w(30.07), 0]} radius={1.05} sun={[-0.35, -1, 0.75]} turn={frame * 0.03} />
      </View>
      <Canvas>
        <line x1={540} x2={540} y1={y(1) - 10} y2={y(30.07) + 72} stroke={DIM} strokeWidth={4} strokeDasharray="4 14" />
        <line x1={540} x2={540} y1={y(Math.max(0, au - 5))} y2={y(au)} stroke={palette.accent} strokeWidth={9} strokeLinecap="round" opacity={au < 27 ? 1 : 0} />
        <circle cx={540} cy={y(au)} r={13} fill={palette.accent} opacity={au < 27 ? 1 : 0} />
        <circle cx={540} cy={y(1)} r={pe.r} fill="none" stroke={palette.accent} strokeWidth={5} opacity={pe.o} />
        <circle cx={540} cy={y(30.07)} r={pn.r + 40} fill="none" stroke={palette.accent} strokeWidth={6} opacity={pn.o} />
        <Label x={600} y={y(0) + 24} size={46} anchor="start" color={palette.accent}>Sun</Label>
        <Label x={600} y={y(1) - 26} size={46} anchor="start">Earth</Label>
        <Label x={650} y={y(30.07)} size={54} anchor="start">Neptune</Label>
        <Label x={150} y={800} size={110} anchor="start" color={palette.ink}>{minutes < 60 ? Math.floor(minutes) : hours}</Label>
        <Label x={150} y={885} size={52} anchor="start" color={palette.muted}>{minutes < 60 ? (Math.floor(minutes) === 1 ? "minute" : "minutes") : hours === 1 ? "hour" : "hours"}</Label>
      </Canvas>
      {frame < cue("four") - 3
        ? <Line at={cue("eight") - 3} y={270} size={108} color={palette.accent}>8 minutes to us</Line>
        : <Line at={cue("four") - 3} y={270} size={96} color={palette.accent}>4 hours to Neptune</Line>}
      <Line at={-14} y={370} size={56}>Following a ray of sunlight</Line>
      <Note>Distances to scale. Sun and planets enlarged</Note>
    </>
  );
};

const Visit = () => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  const cue = useCue();
  const p = useProgress();
  const cut = cue("In") < cue("1989.") ? cue("Neptune") - 6 : cue("In") - 4;
  if (frame < cut) {
    const t = frame / cut;
    return (
      <>
        <View cam={{ d: 20, y: 780 }} shift={frame * 0.0008}>
          <directionalLight position={[-6, 5, 8]} intensity={3.8} /><ambientLight intensity={0.25} />
          <Planet at={[1.0, 0.1, -4]} radius={3.1} sun={[-0.7, 0.4, 0.6]} turn={frame * 0.006} />
          <group position={[-2.1 + t * 2.7, -1.75 + t * 0.95, 3]} rotation={[0.75, -0.35 + t * 0.5, 0.45]} scale={0.42}><Voyager /></group>
        </View>
        <Line at={-14} y={250} size={92}>Visited once</Line>
        <Line at={cue("Voyager") - 3} y={360} size={104} color={palette.accent}>Voyager 2, 1989</Line>
        <Note>Illustration, spacecraft enlarged</Note>
      </>
    );
  }
  const cam: Cam = { d: 68, y: 800 }, s = PX / 68, share = 37.35 / YEAR;
  const go = interpolate(frame, [cut + 6, Math.min(cue("quarter") + 4, frames - 10)], [0, share], smooth), a = TOP + go * TAU, at = spot(a, TOP);
  const wedge = (f: number) => { const b = TOP + f * TAU, r = 9.2 * s; return `M540 800 L540 ${800 - r} A${r} ${r} 0 0 0 ${540 + Math.cos(b) * r} ${800 - Math.sin(b) * r} Z`; };
  return (
    <>
      <View cam={cam}>
        <Arc tilt={TOP} color={DIM} w={0.06} />
        <Arc tilt={TOP} color={palette.accent} from={TOP} turn={go * TAU} w={0.13} />
        <Sun radius={0.5} />
        <Planet at={at} radius={0.95} sun={minus(at)} turn={frame * 0.03} />
      </View>
      <Canvas>
        {go > 0.002 && <path d={wedge(go)} fill={palette.accent} opacity={0.16} />}
        {[0, 1, 2, 3].map((i) => <line key={i} x1={540 + Math.cos(i * TOP) * 1.6 * s} y1={800 - Math.sin(i * TOP) * 1.6 * s} x2={540 + Math.cos(i * TOP) * 9.4 * s} y2={800 - Math.sin(i * TOP) * 9.4 * s} stroke="#7C93BC" strokeWidth={3} strokeDasharray="6 12" />)}
        <Label x={575} y={800 - 10.9 * s} size={46} anchor="start">1989</Label>
        <Label x={540 + Math.cos(a) * 6.9 * s + 14} y={800 - Math.sin(a) * 6.9 * s - 42} size={50} opacity={p(cue("quarter") + 2, 10)}>Now</Label>
      </Canvas>
      <Line at={cue("under") - 3} y={262} size={92} color={palette.accent}>Under ¼ of a year ago</Line>
      <Note>The full circle is one Neptune year</Note>
    </>
  );
};

const YearTwo = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const sub = cue("Subscribe") - 4;
  const tilt = 0.62, now = (2026.99 - 2011.53) / YEAR;
  if (frame < sub) {
    const cam: Cam = { d: 68, y: 790 };
    const people = cue("Everyone") - 4, one = p(cue("one") - 6, 14), two = p(cue("two") - 6, 14);
    const go = interpolate(frame, [0, 30], [0, now], smooth), at = spot(FOUND + go * TAU, tilt);
    const mark = project(cam, spot(FOUND, tilt));
    return (
      <>
        <View cam={cam} shift={frame * 0.0005}>
          <Sun radius={0.5} />
          <Arc tilt={tilt} r={8.4} color={BLUE} w={0.09 + one * 0.12} opacity={0.45 + one * 0.55} />
          <Arc tilt={tilt} color={DIM} w={0.05} />
          <Arc tilt={tilt} color={palette.accent} from={FOUND} turn={go * TAU} w={0.12 + two * 0.12} />
          <Planet at={at} radius={0.95} sun={minus(at)} turn={frame * 0.03} />
        </View>
        <Canvas>
          <line x1={mark.x + 10} y1={mark.y + 14} x2={mark.x - 14} y2={mark.y - 40} stroke={palette.ink} strokeWidth={5} />
          <Label x={mark.x - 14} y={mark.y - 70} size={48} opacity={p(cue("2176") - 4, 12)}>2176</Label>
          <Label x={540} y={872} size={38} color={BLUE} opacity={one}>Year one: 1846 to 2011</Label>
          <Label x={540} y={1150} size={44} color={palette.accent} opacity={two}>Year two: 2011 to about 2176</Label>
        </Canvas>
        {frame < people
          ? <><Line at={-14} y={250} size={92}>Year two ends</Line><Line at={cue("2176") - 3} y={360} size={112} color={palette.accent}>around 2176</Line></>
          : <><Line at={people} y={250} size={84}>Everyone you know:</Line><Line at={cue("one") - 3} y={355} size={92} color={palette.accent}>year one or two</Line></>}
        <Note>Sun and planet enlarged</Note>
      </>
    );
  }
  const t = frame - sub, rise = p(sub, 26);
  return (
    <>
      <View cam={{ d: 12, y: 1010 - rise * 130 }} shift={frame * 0.0008}>
        <Planet at={[0, 0, 0]} radius={1.32 + t * 0.0006} sun={[-0.7, 0.45, 0.55]} turn={frame * 0.012} />
        <Planet at={[1.75 - t * 0.004, 1.12, -1]} radius={0.1} sun={[-0.7, 0.45, 0.55]} earth />
      </View>
      <Line at={sub - 6} y={290} size={186} color={palette.accent}>Subscribe</Line>
      <Line at={cue("big") - 3} y={430} size={72}>Time gets big out there</Line>
      <Note>Illustration, not to scale</Note>
    </>
  );
};

export const scenes: (() => ReactNode)[] = [OneYear, Dial, Seasons, Speed, Light, Visit, YearTwo];
