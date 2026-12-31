import type { ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import * as k from "../../../../skills/anatomy/kit/iso-kit";
import "../../../../skills/anatomy/kit/iso.css";
import { Canvas, useCue, useProgress, useTiming } from "../../../../src/kit";

type P = k.Projection;
type XZ = [number, number];
type Paint = { front: string; light: string; dark: string };
const RAD = Math.PI / 180, TAU = Math.PI * 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const ease = (t: number) => { const c = clamp01(t); return c * c * (3 - 2 * c); };
const smooth = (f: number, from: number, to: number) => ease((f - from) / (to - from));
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

const INK = "#14282B", BG = "#E9F3F1", ONE = "#E4572E", ONE_INK = "#B23A10", TWO = "#1E6FD9", TWO_INK = "#1553A6";
const STEP: Paint = { front: "#C3CFD1", light: "#F4F8F8", dark: "#87989B" };
const LIT: Paint = { front: "#FFC93C", light: "#FFE690", dark: "#C98E0A" };
const FLOOR: Paint = { front: "#8FA3A5", light: "#D3DEDE", dark: "#6B7F82" };
const RAIL1: Paint = { front: ONE, light: "#FF9270", dark: "#A53A17" };
const RAIL2: Paint = { front: TWO, light: "#7DB2F5", dark: "#124A94" };
const SHOE: Paint = { front: "#3B4E8C", light: "#6E83C8", dark: "#26345F" };

/* ---------- camera and solids: x runs uphill, z is up, y runs toward the viewer ---------- */

type Shot = { x: number; z: number; scale: number; sy?: number; sx?: number };
const AZ = 108, EL = 17, FRONT = 34;
const camera = ({ x, z, scale, sx = 540, sy = 790 }: Shot): P => {
  const base: P = { origin: [0, 0], scale, azimuth: AZ, elevation: EL };
  const [a, b] = k.iso([x, FRONT, z], base);
  return { ...base, origin: [sx - a, sy - b] };
};
const between = (a: Shot, b: Shot, t: number): Shot => ({ x: mix(a.x, b.x, t), z: mix(a.z, b.z, t), scale: a.scale * (b.scale / a.scale) ** t, sx: mix(a.sx ?? 540, b.sx ?? 540, t), sy: mix(a.sy ?? 790, b.sy ?? 790, t) });
const line = (p: P, pts: k.Point3[], closed = false) => k.pathOf(pts.map((q) => k.iso(q, p)), closed);
const at = (y: number) => ([x, z]: XZ): k.Point3 => [x, y, z];
const hex = (c: string, i: number) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
const blend = (a: string, b: string, t: number) => `rgb(${[0, 1, 2].map((i) => Math.round(mix(hex(a, i), hex(b, i), t))).join(",")})`;
const area = (poly: XZ[]) => poly.reduce((s, [x, z], i) => { const [u, w] = poly[(i + 1) % poly.length]; return s + x * w - u * z; }, 0);

/** An outline in the x-z plane, given thickness from y0 (back) to y1 (front). */
const Prism = ({ p, poly, y0, y1, c, w = 2.5 }: { p: P; poly: XZ[]; y0: number; y1: number; c: Paint; w?: number }) => {
  const [vx] = k.towardViewer(p), e = (p.elevation ?? 30) * RAD, turn = Math.sign(area(poly)), n = poly.length;
  const sides = poly.flatMap(([x, z], i) => {
    const [u, v] = poly[(i + 1) % n], l = Math.hypot(u - x, v - z) || 1;
    const nx = ((v - z) / l) * turn, nz = (-(u - x) / l) * turn;
    if (nx * vx * Math.cos(e) + nz * Math.sin(e) <= 0.001) return [];
    return [{ i, depth: k.depthOf([(x + u) / 2, y0, (z + v) / 2], p), d: line(p, [[x, y0, z], [u, y0, v], [u, y1, v], [x, y1, z]], true), color: blend(c.dark, c.light, clamp01(0.15 + 0.85 * nz)) }];
  }).sort((a, b) => a.depth - b.depth);
  const front = line(p, poly.map(at(y1)), true);
  return (
    <g strokeLinejoin="round">
      <path d={sides.map((s) => s.d).join("") + front} fill={INK} stroke={INK} strokeWidth={w * 2} />
      {sides.map((s) => <path key={s.i} d={s.d} fill={s.color} stroke={s.color} strokeWidth={1.5} />)}
      <path d={front} fill={c.front} stroke={INK} strokeWidth={w} />
    </g>
  );
};
const circle = ([x, z]: XZ, r: number, n = 28): XZ[] => range(n).map((i) => [x + r * Math.cos((i / n) * TAU), z + r * Math.sin((i / n) * TAU)]);

/* ---------- the loop: the path of the chain, closed, a whole number of steps long ---------- */

const PITCH = 40, SLOPE = 30, BEND = 120, TURN = 40, COUNT = 33, FLAT = 110;
const ARC = BEND * SLOPE * RAD, RUN = (COUNT * PITCH - TAU * TURN - 4 * FLAT - 4 * ARC) / 2;
type Spot = { x: number; z: number; a: number };
/** Along the top, s from the bottom landing. */
const TOP_LEN = 2 * FLAT + 2 * ARC + RUN;
const top = (s: number): Spot => {
  const c = Math.cos(SLOPE * RAD), n = Math.sin(SLOPE * RAD);
  if (s <= FLAT) return { x: s, z: 0, a: 0 };
  s -= FLAT;
  if (s <= ARC) { const a = s / BEND; return { x: FLAT + BEND * Math.sin(a), z: BEND * (1 - Math.cos(a)), a: a / RAD }; }
  s -= ARC;
  const x1 = FLAT + BEND * n, z1 = BEND * (1 - c);
  if (s <= RUN) return { x: x1 + s * c, z: z1 + s * n, a: SLOPE };
  s -= RUN;
  const x2 = x1 + RUN * c, z2 = z1 + RUN * n;
  if (s <= ARC) { const a = SLOPE * RAD - s / BEND; return { x: x2 + BEND * (n - Math.sin(a)), z: z2 + BEND * (Math.cos(a) - c), a: a / RAD }; }
  s -= ARC;
  return { x: x2 + BEND * n + s, z: z2 + BEND * (1 - c), a: 0 };
};
const END = top(TOP_LEN), LOOP = COUNT * PITCH, HALF = Math.PI * TURN;
const spot = (raw: number): XZ => {
  let s = ((raw % LOOP) + LOOP) % LOOP;
  if (s <= TOP_LEN) { const q = top(s); return [q.x, q.z]; }
  s -= TOP_LEN;
  if (s <= HALF) { const a = s / TURN; return [END.x + TURN * Math.sin(a), END.z - TURN * (1 - Math.cos(a))]; }
  s -= HALF;
  if (s <= TOP_LEN) { const q = top(TOP_LEN - s); return [q.x, q.z - 2 * TURN]; }
  const a = (s - TOP_LEN) / TURN;
  return [-TURN * Math.sin(a), -TURN - TURN * Math.cos(a)];
};
/** Where a step is and how it is turned: level on the way up, then lined up with the step behind it. */
const place = (raw: number) => {
  const s = ((raw % LOOP) + LOOP) % LOOP, [x, z] = spot(s);
  if (s >= PITCH && s <= TOP_LEN) return { x, z, tilt: 0 };
  const [u, v] = spot(s - PITCH), a = Math.atan2(z - v, x - u) / RAD;
  return { x, z, tilt: a > 1e-6 ? a - 360 : a };
};
const swing = ([x, z]: XZ, s: { x: number; z: number; tilt: number }): XZ => { const c = Math.cos(s.tilt * RAD), n = Math.sin(s.tilt * RAD); return [s.x + x * c - z * n, s.z + x * n + z * c]; };

/* ---------- one step, measured from its chain axle ---------- */

const TREAD = 5, TRAIL: XZ = [-20, -23], WHEEL = 4;
/** The riser is an arc about the axle side of the tread, so the step below just clears it. */
const riser: XZ[] = range(9).map((i) => { const a = (i / 8) * 31 * RAD; return [-39.2 * Math.cos(a), TREAD - 39.2 * Math.sin(a)]; });
const BODY: XZ[] = [[0, TREAD], ...riser, [-30, -16.5], [-24, -26], [-16, -26], [-10, -14], [2, -4], [3, 1]];

const Wheel = ({ p, c, y0, y1, color }: { p: P; c: XZ; y0: number; y1: number; color: Paint }) => (
  <g><Prism p={p} poly={circle(c, WHEEL)} y0={y0} y1={y1} c={color} /><path d={line(p, circle(c, 1.4, 14).map(at(y1)), true)} fill={INK} /></g>
);
const Step = ({ p, s, lit, front = 24 }: { p: P; s: ReturnType<typeof place>; lit?: boolean; front?: number }) => {
  const up = Math.cos(s.tilt * RAD) > 0.35;
  return (
    <g>
      <Prism p={p} poly={BODY.map((q) => swing(q, s))} y0={-front} y1={front} c={lit ? LIT : STEP} />
      {up && range(9).map((i) => { const y = -front + 5 + i * 4.8; return <path key={i} d={line(p, [at(y)(swing([-37, TREAD], s)), at(y)(swing([-2, TREAD], s))])} stroke={INK} strokeWidth={1.6} opacity={0.4} />; })}
    </g>
  );
};
const Wheels = ({ p, s, two = true }: { p: P; s: ReturnType<typeof place>; two?: boolean }) => (
  <g>{two && <Wheel p={p} c={swing(TRAIL, s)} y0={24} y1={27} color={RAIL2} />}</g>
);

/** A rail that carries wheels whose centres follow `pts`. */
const rail = (pts: XZ[], drop = WHEEL, thick = 2.4): XZ[] => {
  const under = (d: number): XZ[] => pts.map(([x, z], i) => {
    const [a, b] = [pts[Math.max(0, i - 1)], pts[Math.min(pts.length - 1, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const sign = b[0] >= a[0] ? 1 : -1;
    return [x + (sign * d * (b[1] - a[1])) / l, z - (sign * d * (b[0] - a[0])) / l];
  });
  return [...under(drop), ...under(drop + thick).reverse()];
};
const samples = (from: number, to: number, n = 60) => range(n + 1).map((i) => place(mix(from, to, i / n)));
const upper = samples(0, TOP_LEN), lower = samples(TOP_LEN + HALF, 2 * TOP_LEN + HALF);
const upperFar = samples(PITCH, TOP_LEN), lowerFar = samples(TOP_LEN + HALF + PITCH, 2 * TOP_LEN + HALF);
const CHAIN_UP = rail(upper.map((s): XZ => [s.x, s.z])), CHAIN_DOWN = rail(lower.map((s): XZ => [s.x, s.z]));
const TRAIL_UP = rail(upperFar.map((s) => swing(TRAIL, s))), TRAIL_DOWN = rail(lowerFar.map((s) => swing(TRAIL, s)));

const Shoes = ({ p, s }: { p: P; s: XZ }) => (
  <g>{[-9, 6].map((y) => <Prism key={y} p={p} poly={([[-30, 0], [-8, 0], [-7, 3], [-13, 6], [-19, 8], [-20, 21], [-29, 21], [-30, 8]] as XZ[]).map(([x, z]) => [s[0] + x, s[1] + TREAD + 0.4 + z])} y0={y} y1={y + 9} c={SHOE} />)}</g>
);

const Escalator = ({ p, move, lit = -1, shoes, guard = true, wheels = true }: { p: P; move: number; lit?: number; shoes?: number; guard?: boolean; wheels?: boolean }) => {
  const steps = range(COUNT).map((i) => ({ i, s: place(i * PITCH + move) }));
  const byDepth = [...steps].sort((a, b) => b.s.x - a.s.x || a.s.z - b.s.z);
  const belt = [{ x: -46, z: 0 }, ...upper, { x: END.x + 46, z: END.z }];
  const chain = samples(0, LOOP, 240).map((s): k.Point3 => [s.x, 33, s.z]);
  const rider = shoes === undefined ? null : steps[shoes];
  return (
    <g>
      {guard && <>
        <path d={line(p, [...belt.map((s): k.Point3 => [s.x, -30, s.z + TREAD]), ...[...belt].reverse().map((s): k.Point3 => [s.x, -30, s.z + 66])], true)} fill="#BFE0E2" stroke="#86B3B7" strokeWidth={3} />
        <path d={line(p, belt.map((s): k.Point3 => [s.x, -30, s.z + 68]))} fill="none" stroke={INK} strokeWidth={p.scale * 6} strokeLinecap="round" strokeLinejoin="round" />
        <path d={line(p, belt.map((s): k.Point3 => [s.x, -30, s.z + 69]))} fill="none" stroke="#5E7477" strokeWidth={p.scale * 1.8} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${p.scale * 26} ${p.scale * 14}`} strokeDashoffset={-move * p.scale} />
      </>}
      {byDepth.map(({ i, s }) => <g key={i}><Step p={p} s={s} lit={i === lit} />{rider && rider.i === i && <Shoes p={p} s={[s.x, s.z]} />}</g>)}
      <Prism p={p} poly={[[-50, TREAD], [37, TREAD], [39, TREAD + 1], [34, TREAD + 4], [-50, TREAD + 4]]} y0={-26} y1={26} c={FLOOR} />
      <Prism p={p} poly={[[END.x - 37, TREAD + 1], [END.x - 35, TREAD], [END.x + 50, TREAD], [END.x + 50, TREAD + 4], [END.x - 30, TREAD + 4]].map(([x, z]): XZ => [x, z + END.z])} y0={-26} y1={26} c={FLOOR} />
      {wheels && <>
        <Prism p={p} poly={TRAIL_DOWN} y0={24} y1={27} c={RAIL2} /><Prism p={p} poly={TRAIL_UP} y0={24} y1={27} c={RAIL2} />
        {steps.map(({ i, s }) => <Wheels key={i} p={p} s={s} />)}
        <Prism p={p} poly={CHAIN_DOWN} y0={29} y1={32} c={RAIL1} /><Prism p={p} poly={CHAIN_UP} y0={29} y1={32} c={RAIL1} />
        {([[0, -TURN], [END.x, END.z - TURN]] as XZ[]).map((c, j) => <g key={j}>
          <Prism p={p} poly={circle(c, TURN - 5, 48)} y0={29} y1={31} c={FLOOR} />
          {range(6).map((i) => { const a = (i / 6) * TAU - move / TURN; return <path key={i} d={line(p, circle([c[0] + 21 * Math.cos(a), c[1] + 21 * Math.sin(a)], 6, 20).map(at(31)), true)} fill={BG} stroke={INK} strokeWidth={2.5} />; })}
          <path d={line(p, circle(c, 5).map(at(31)), true)} fill={INK} />
        </g>)}
        <path d={line(p, chain, true)} fill="none" stroke={INK} strokeWidth={p.scale * 1.9} />
        <path d={line(p, chain, true)} fill="none" stroke="#FFF" strokeWidth={p.scale * 0.7} strokeDasharray={`${p.scale * 2.6} ${p.scale * 2.4}`} strokeDashoffset={-move * p.scale} />
        {steps.map(({ i, s }) => <Wheel key={i} p={p} c={[s.x, s.z]} y0={30} y1={34} color={RAIL1} />)}
      </>}
    </g>
  );
};

/* ---------- page furniture ---------- */

const Frame = ({ children, over, fade = true }: { children: ReactNode; over?: ReactNode; fade?: boolean }) => (
  <div className="iso" data-theme="light" style={{ position: "absolute", inset: 0 }}>
    <Canvas>
      <defs>
        <linearGradient id="down" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={BG} stopOpacity="0" /><stop offset="1" stopColor={BG} /></linearGradient>
        <linearGradient id="up" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor={BG} stopOpacity="0" /><stop offset="1" stopColor={BG} /></linearGradient>
      </defs>
      {children}
      {fade && <><rect width="1080" height="390" fill={BG} /><rect y="389" width="1080" height="80" fill="url(#up)" /><rect y="1190" width="1080" height="91" fill="url(#down)" /><rect y="1280" width="1080" height="640" fill={BG} /></>}
      {over}
    </Canvas>
  </div>
);
const Txt = ({ x = 540, y, size, color = INK, o = 1, children }: { x?: number; y: number; size: number; color?: string; o?: number; children: ReactNode }) => (
  <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight={800} fill={color} opacity={o} stroke={BG} strokeWidth={18} strokeLinejoin="round" paintOrder="stroke" style={{ letterSpacing: size > 90 ? "-0.02em" : 0 }}>{children}</text>
);
const Tag = ({ to, x, y, o, color, children }: { to: k.Flat; x: number; y: number; o: number; color: string; children: string }) => {
  const d = `M${x} ${y + (to[1] > y ? 18 : -56)} L${to[0]} ${to[1]}`;
  return <g opacity={o}><path d={d} stroke={BG} strokeWidth={17} strokeLinecap="round" /><path d={d} stroke={color} strokeWidth={7} strokeLinecap="round" /><circle cx={to[0]} cy={to[1]} r={12} fill={color} stroke="#FFF" strokeWidth={4} /><Txt x={x} y={y} size={64} color={color}>{children}</Txt></g>;
};

const MIDX = END.x / 2, MIDZ = END.z / 2;
const WHOLE: Shot = { x: MIDX, z: MIDZ - 12, scale: 1.27 };
const SPEED = 0.62;

/* ---------- scenes ---------- */

const Beneath = () => {
  const frame = useCurrentFrame(), cue = useCue(), { frames } = useTiming(), q = useProgress();
  const move = 12 + frame * SPEED, i = 4, s = place(i * PITCH + move);
  const t = smooth(frame, cue("more") - 6, cue("hanging"));
  // Ride with the shoes, then drop to the steps below them.
  const p = camera(between({ x: s.x - 6, z: s.z + 22, scale: 5.6 }, { x: s.x + 10, z: s.z - 26, scale: 3.8 }, t));
  return (
    <Frame over={<Txt y={330} size={112} color={ONE_INK} o={q(cue("upside") - 3, 10)}>upside down</Txt>}>
      <Escalator p={p} move={move} shoes={i} />
    </Frame>
  );
};

const Loop = () => {
  const frame = useCurrentFrame(), cue = useCue(), { frames } = useTiming(), q = useProgress();
  const p = camera(between({ ...WHOLE, scale: 1.18 }, WHOLE, smooth(frame, 0, 40)));
  // The marked step is on the slope, then at the top, then underneath, as each is named.
  const from = 230, a = cue("up"), b = cue("around"), c = cue("underneath");
  const topAt = TOP_LEN - 20, backAt = TOP_LEN + HALF + 90;
  const m = frame < a ? mix(from, from + 50, frame / a) : frame < b + 10 ? mix(from + 50, topAt, (frame - a) / (b + 10 - a)) : frame < c + 8 ? mix(topAt, backAt, (frame - b - 10) / (c - b - 2)) : backAt + (frame - c - 8) * 2.2;
  return (
    <Frame fade={false} over={<Txt y={330} size={112} color={ONE_INK} o={q(cue("loop") - 3, 10)}>one long loop</Txt>}>
      <Escalator p={p} move={m} lit={0} />
    </Frame>
  );
};

const Flat = () => {
  const frame = useCurrentFrame(), cue = useCue(), { frames } = useTiming(), q = useProgress();
  const p = camera(between({ x: END.x - 165, z: END.z - 34, scale: 3.1, sy: 830 }, { x: END.x - 130, z: END.z - 22, scale: 3.3, sy: 830 }, frame / frames));
  const no = q(cue("dont") - 2, 8);
  return (
    <Frame over={<>
      <Txt y={330} size={112} color={INK} o={q(cue("flat") - 3, 10) * (1 - q(cue("looks") - 8, 8))}>stairs to floor</Txt>
      <Txt y={330} size={112} color={INK} o={q(cue("fold") - 8, 8) * (1 - no)}>folding?</Txt>
      <Txt y={330} size={112} color={ONE_INK} o={no}>not folding</Txt>
    </>}>
      <Escalator p={p} move={frame * SPEED} wheels={false} />
    </Frame>
  );
};

const slopeSpot = (s: number) => place(FLAT + ARC + s);
const Sets = () => {
  const frame = useCurrentFrame(), cue = useCue(), { frames } = useTiming(), q = useProgress();
  const i = 5, move = 20 + frame * 0.3, s = place(i * PITCH + move);
  const p = camera(between({ x: s.x - 14, z: s.z - 4, scale: 6.4 }, { x: s.x - 14, z: s.z - 8, scale: 10.5 }, smooth(frame, 0, cue("side") + 12)));
  const hub = k.iso([s.x, 34, s.z], p), trail = k.iso(at(27)(swing(TRAIL, s)), p), pulse = 0.5 + 0.5 * Math.sin(frame / 5);
  const o = q(cue("two") - 2, 8), own = q(cue("each") - 3, 10);
  return (
    <Frame over={<>
      <g opacity={o * (1 - own)}><circle cx={hub[0]} cy={hub[1]} r={62 + pulse * 10} fill="none" stroke={ONE_INK} strokeWidth={10} /><circle cx={trail[0]} cy={trail[1]} r={62 + pulse * 10} fill="none" stroke={TWO_INK} strokeWidth={10} /></g>
      <Txt y={330} size={108} o={o * (1 - own)}>two sets of wheels</Txt>
      <Txt y={330} size={108} o={own}>two tracks</Txt>
      <Tag to={k.iso(at(32)([s.x + 5, s.z + 5 * Math.tan(SLOPE * RAD) - 6]), p)} x={800} y={1080} o={own} color={ONE_INK}>track one</Tag>
      <Tag to={k.iso(at(27)([s.x + TRAIL[0] - 7, s.z + TRAIL[1] - 7 * Math.tan(SLOPE * RAD) - 6]), p)} x={300} y={1240} o={own} color={TWO_INK}>track two</Tag>
    </>}>
      <Escalator p={p} move={move} lit={i} guard={false} />
    </Frame>
  );
};

const Tip = () => {
  const frame = useCurrentFrame(), cue = useCue(), { frames } = useTiming(), q = useProgress();
  const tip = smooth(frame, cue("tip") - 6, cue("slope") + 4), second = q(cue("second") - 4, 16);
  const back = smooth(frame, cue("holds") - 2, cue("level"));
  const base = slopeSpot(70 + frame * 0.12), mid = slopeSpot(82);
  const s = { ...base, tilt: SLOPE * tip * (1 - back) };
  const p = camera({ x: mid.x - 14, z: mid.z - 6, scale: 8.2, sy: 900 });
  const span = range(2).map((i) => slopeSpot(i ? 150 : 0));
  const near = rail(span.map((v): XZ => [v.x, v.z])), far = rail(span.map((v): XZ => [v.x + TRAIL[0], v.z + TRAIL[1]]));
  const drop = (1 - second) * 60;
  const [cx, cy] = k.iso([s.x - 18, 0, s.z + 6], p);
  return (
    <Frame over={<>
      <Txt y={330} size={108} color={ONE_INK} o={1 - q(cue("second") - 10, 8)}>one track</Txt>
      <Txt y={330} size={108} color={TWO_INK} o={q(cue("second") - 1, 8)}>two tracks</Txt>
      <Txt y={1255} size={48} color="#3E5557">illustration</Txt>
      <g transform={`translate(${cx} ${cy - 122 - s.tilt * 1.5}) rotate(${-s.tilt})`}>
        <rect x={-150} y={-32} width={300} height={64} rx={32} fill="#FFF" stroke={INK} strokeWidth={7} />
        <rect x={-46} y={-28} width={92} height={56} fill="#D5F0D0" />
        <path d="M-46 -30 v60 M46 -30 v60" stroke={INK} strokeWidth={5} />
        <circle cx={118 * clamp01(s.tilt / 12)} cy={0} r={20} fill={s.tilt < 1 ? "#2E9E46" : ONE} stroke={INK} strokeWidth={5} />
      </g>
    </>}>
      <Step p={p} s={s} lit />
      <g opacity={second}><Prism p={p} poly={far.map(([x, z]): XZ => [x, z - drop])} y0={24} y1={27} c={RAIL2} /></g>
      <Wheels p={p} s={s} />
      <Prism p={p} poly={near} y0={29} y1={32} c={RAIL1} />
      <Wheel p={p} c={[s.x, s.z]} y0={30} y1={34} color={RAIL1} />
    </Frame>
  );
};

const Same = () => {
  const frame = useCurrentFrame(), cue = useCue(), { frames } = useTiming(), q = useProgress();
  // Three marked steps would crowd the picture: one is followed from the slope to the landing.
  const go = smooth(frame, cue("where") - 4, cue("floor") - 2);
  const i = 0, move = mix(TOP_LEN - 255, TOP_LEN - 52, 0.12 * clamp01(frame / cue("where")) + 0.88 * go) + Math.max(0, frame - cue("floor")) * 0.25;
  const s = place(move);
  const p = camera(between({ x: s.x - 10, z: s.z - 4, scale: 5.4 }, { x: END.x - 78, z: END.z - 6, scale: 5.4 }, go));
  const floor = q(cue("floor") - 3, 8);
  const heights = [-2, -1, 0, 1].map((n) => place(move + n * PITCH)).filter((v) => v.tilt === 0);
  return (
    <Frame over={<>
      <Txt y={330} size={124} color={INK} o={q(cue("stairs") - 3, 8) * (1 - q(cue("where") - 2, 8))}>stairs</Txt>
      <Txt y={330} size={124} color={ONE_INK} o={floor}>floor</Txt>
      <g opacity={q(cue("level") - 2, 8)}>{heights.map((v, n) => <path key={n} d={line(p, [[v.x - 38, 24.5, v.z + TREAD], [v.x - 1, 24.5, v.z + TREAD]])} stroke={ONE_INK} strokeWidth={13} strokeLinecap="round" />)}</g>
    </>}>
      <Escalator p={p} move={move} lit={i} guard={false} />
    </Frame>
  );
};

const Whole = () => {
  const frame = useCurrentFrame(), cue = useCue(), { frames } = useTiming(), q = useProgress();
  const sub = cue("Subscribe"), on = q(sub - 3, 12);
  const p = camera(between({ ...WHOLE, scale: 1.33 }, { ...WHOLE, sy: 830 }, smooth(frame, 0, sub)));
  return (
    <Frame fade={false} over={<>
      <Txt y={330} size={112} color={INK} o={q(cue("never") - 3, 10) * (1 - q(sub - 12, 9))}>same steps</Txt>
      <g transform={`translate(0 ${(1 - on) * 40})`}><Txt y={360} size={190} color={ONE_INK} o={on}>Subscribe</Txt></g>
    </>}>
      <Escalator p={p} move={frame * 0.8} shoes={3} lit={3} />
    </Frame>
  );
};

export const scenes = [Beneath, Loop, Flat, Sets, Tip, Same, Whole];
