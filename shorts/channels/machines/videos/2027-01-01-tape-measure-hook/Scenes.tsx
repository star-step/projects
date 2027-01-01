import type { ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import * as k from "../../../../skills/anatomy/kit/iso-kit";
import "../../../../skills/anatomy/kit/iso.css";
import { Canvas, useCue, useProgress } from "../../../../src/kit";

type P = k.Projection;
type XZ = [number, number];
type Paint = { front: string; light: string; dark: string };
const RAD = Math.PI / 180;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const smooth = (f: number, a: number, b: number) => { const c = clamp01((f - a) / (b - a)); return c * c * (3 - 2 * c); };
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

const INK = "#14282C", BG = "#E4F1EC", RUST = "#B93A0B", TEAL = "#0B6E75";
const HOOK: Paint = { front: "#F26A2E", light: "#FFA877", dark: "#B5430F" };
const BLADE: Paint = { front: "#D9A915", light: "#FFE07A", dark: "#B98B0A" };
const RIVET: Paint = { front: "#A9B8BC", light: "#F4F8F8", dark: "#6F8287" };
const CASE: Paint = { front: "#B7C8C8", light: "#E2ECEA", dark: "#839899" };
const WOOD: Paint = { front: "#D3BFA6", light: "#EFE2CF", dark: "#A58F75" };
const WALL: Paint = { front: "#9FB6B8", light: "#D3E0E0", dark: "#728B8E" };

/* ---------- world: x along the tape, 0 is the tape's true zero; y toward the viewer; z up, 0 is the blade's top ---------- */

/** INCH is one inch; T is the hook's metal, drawn about twice as thick as in life. */
const INCH = 130, T = 17, HALF = 50, HY = 42, LIP = -74, PLATE = 72, SHANK = 7;
const RIVETS: [number, number][] = [[32, -22], [32, 22], [54, 0]];

type Cam = { x: number; y?: number; z: number; scale: number; az?: number; el?: number; sx?: number; sy?: number };
const camera = ({ x, y = 0, z, scale, az = 106, el = 24, sx = 540, sy = 780 }: Cam): P => {
  const base: P = { origin: [0, 0], scale, azimuth: az, elevation: el };
  const [a, b] = k.iso([x, y, z], base);
  return { ...base, origin: [sx - a, sy - b] };
};
const box = (x0: number, x1: number, z0: number, z1: number): XZ[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const area = (q: XZ[]) => q.reduce((s, [x, z], i) => { const [u, w] = q[(i + 1) % q.length]; return s + x * w - u * z; }, 0);
const face = (p: P, pts: XZ[], y: number) => k.pathOf(pts.map(([x, z]) => k.iso([x, y, z], p)), true);

/** An outline in the x-z plane with thickness from y0 (back) to y1 (front). */
const Solid = ({ p, poly, y0, y1, c, w = 5 }: { p: P; poly: XZ[]; y0: number; y1: number; c: Paint; w?: number }) => {
  const [vx] = k.towardViewer(p), e = p.elevation! * RAD, turn = Math.sign(area(poly));
  const sides = poly.flatMap(([x, z], i) => {
    const [u, v] = poly[(i + 1) % poly.length], l = Math.hypot(u - x, v - z) || 1;
    const nx = ((v - z) / l) * turn, nz = (-(u - x) / l) * turn;
    if (nx * vx * Math.cos(e) + nz * Math.sin(e) <= 0.001) return [];
    const d = k.pathOf([[x, y0, z], [u, y0, v], [u, y1, v], [x, y1, z]].map((q) => k.iso(q as k.Point3, p)), true);
    return [{ i, d, depth: k.depthOf([(x + u) / 2, y0, (z + v) / 2], p), color: nz > 0.5 ? c.light : c.dark }];
  }).sort((a, b) => a.depth - b.depth);
  const front = face(p, poly, y1);
  return (
    <g strokeLinejoin="round">
      <path d={sides.map((s) => s.d).join("") + front} fill={INK} stroke={INK} strokeWidth={w * 2} />
      {sides.map((s) => <path key={s.i} d={s.d} fill={s.color} stroke={s.color} strokeWidth={1.5} />)}
      <path d={front} fill={c.front} stroke={INK} strokeWidth={w * 0.6} />
    </g>
  );
};
/** Draw flat on a level surface at height z, in world x and y. */
const OnTop = ({ p, z, children }: { p: P; z: number; children: ReactNode }) => {
  const o = k.iso([0, 0, z], p), a = k.iso([1000, 0, z], p), b = k.iso([0, 1000, z], p);
  return <g transform={`matrix(${(a[0] - o[0]) / 1000} ${(a[1] - o[1]) / 1000} ${(b[0] - o[0]) / 1000} ${(b[1] - o[1]) / 1000} ${o[0]} ${o[1]})`}>{children}</g>;
};

/** The blade, moved by `at`. Its end is cut T short of zero, as on a real tape. */
const Blade = ({ p, at = 0, to = 800, w = 5 }: { p: P; at?: number; to?: number; w?: number }) => (
  <g>
    <Solid p={p} poly={box(at + T, at + to, -5, 0)} y0={-HALF} y1={HALF} c={BLADE} w={w} />
    <OnTop p={p} z={0}>
      {range(Math.floor((to / INCH) * 8) + 1).slice(2).map((i) => {
        const x = at + (i * INCH) / 8, l = i % 8 === 0 ? 30 : i % 4 === 0 ? 20 : i % 2 === 0 ? 14 : 9;
        return x < at + to - 1 && <path key={i} d={`M${x} ${HALF} v${-l} M${x} ${-HALF} v${l}`} stroke={INK} strokeWidth={i % 8 ? 1.8 : 3} />;
      })}
      {range(Math.floor(to / INCH)).map((i) => <text key={i} x={at + (i + 1) * INCH - 5} y={17} textAnchor="end" fontSize={48} fontWeight={800} fill={INK}>{i + 1}</text>)}
    </OnTop>
  </g>
);
/** The hook. `slide` is 0 when pulled out, 1 when pushed in. Rivets stay with the blade. */
const Hook = ({ p, at = 0, slide, heads = 1, w = 5, ghost }: { p: P; at?: number; slide: number; heads?: number; w?: number; ghost?: boolean }) => {
  const h = at + slide * T;
  const poly: XZ[] = [[h - T, LIP], [h, LIP], [h, 0], [h + PLATE, 0], [h + PLATE, T], [h - T, T]];
  if (ghost) return <path d={face(p, poly, HY)} fill="none" stroke={RUST} strokeWidth={5} strokeDasharray="14 12" />;
  return (
    <g>
      <Solid p={p} poly={poly} y0={-HY} y1={HY} c={HOOK} w={w} />
      <OnTop p={p} z={T}>
        {RIVETS.map(([x, y], i) => <g key={i}>
          <rect x={h + x - T - SHANK} y={y - SHANK} width={T + 2 * SHANK} height={2 * SHANK} rx={SHANK} fill="#4A2413" stroke={INK} strokeWidth={1.6} />
          <circle cx={at + x} cy={y} r={SHANK - 0.6} fill={RIVET.front} stroke={INK} strokeWidth={1.2} />
        </g>)}
      </OnTop>
      {heads > 0 && <g opacity={heads}>{RIVETS.map(([x, y], i) => <g key={i}>
        {range(5).map((n) => <OnTop key={n} p={p} z={T + n * 1.2 + (1 - heads) * 40}><circle cx={at + x} cy={y} r={n === 4 ? 9.4 : 10} fill={n === 4 ? RIVET.light : RIVET.dark} stroke={INK} strokeWidth={n === 0 || n === 4 ? 1.5 : 0} /></OnTop>)}
      </g>)}</g>}
    </g>
  );
};
const CX = 270, CW = 220;
const casePoly = (x: number): XZ[] => {
  const r = 60, z0 = -34, z1 = 180, arc = (cx: number, cz: number, rr: number, a: number): XZ[] => range(9).map((i) => [cx + rr * Math.cos((a + i * 11.25) * RAD), cz + rr * Math.sin((a + i * 11.25) * RAD)]);
  return [...arc(x + CW - 30, z0 + 30, 30, -90), ...arc(x + CW - r, z1 - r, r, 0), ...arc(x + r + 20, z1 - r - 20, r + 20, 90), [x, z0]];
};
const Tape = ({ p, slide, out = CX, w = 5 }: { p: P; slide: number; out?: number; w?: number }) => {
  const x = CX - out, [cx, cy] = k.iso([CX + 112, 62, 76], p), e = k.iso([CX + 195, 62, 76], p), r = Math.hypot(e[0] - cx, e[1] - cy);
  return (
    <g>
      <Blade p={p} at={x} to={out + 20} w={w} />
      <Hook p={p} at={x} slide={slide} w={w} />
      <Solid p={p} poly={casePoly(CX)} y0={-62} y1={62} c={CASE} w={w} />
      <circle cx={cx} cy={cy} r={r * 0.86} fill="#E2ECEA" stroke={INK} strokeWidth={w * 0.8} />
      <circle cx={cx} cy={cy} r={r * 0.6} fill={CASE.front} stroke={INK} strokeWidth={w * 0.6} />
    </g>
  );
};

/* ---------- page furniture ---------- */

const Frame = ({ children }: { children: ReactNode }) => (
  <div className="iso" data-theme="light" style={{ position: "absolute", inset: 0 }}><Canvas>{children}</Canvas></div>
);
const Txt = ({ x = 540, y, size, color = INK, o = 1, anchor = "middle", children }: { x?: number; y: number; size: number; color?: string; o?: number; anchor?: "middle" | "start" | "end"; children: ReactNode }) => (
  <text x={x} y={y} textAnchor={anchor} fontSize={size} fontWeight={800} fill={color} opacity={o} stroke={BG} strokeWidth={16} strokeLinejoin="round" paintOrder="stroke" style={{ letterSpacing: size > 90 ? "-0.02em" : 0 }}>{children}</text>
);
/** A fat arrow from (x, y), `dx` long, turned to follow the tape. */
const Arrow = ({ x, y, dx, tilt = 0, color, o }: { x: number; y: number; dx: number; tilt?: number; color: string; o: number }) => {
  const s = Math.sign(dx);
  return <path opacity={o} transform={`rotate(${tilt} ${x} ${y})`} d={`M${x} ${y - 24} v48 h${dx - s * 60} v34 L${x + dx} ${y} L${x + dx - s * 60} ${y - 58} v34 Z`} fill={color} stroke={INK} strokeWidth={6} strokeLinejoin="round" />;
};
const tiltOf = (p: P) => { const a = k.iso([0, 0, 0], p), b = k.iso([100, 0, 0], p); return Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD; };
/** A dashed upright line at world x, on the plane y. */
const Mark = ({ p, x, y, z0, z1, color, o }: { p: P; x: number; y: number; z0: number; z1: number; color: string; o: number }) => {
  const a = k.iso([x, y, z0], p), b = k.iso([x, y, mix(z0, z1, o)], p);
  return o > 0 ? <g><path d={k.pathOf([a, b])} stroke={BG} strokeWidth={15} strokeLinecap="round" /><path d={k.pathOf([a, b])} stroke={color} strokeWidth={8} strokeDasharray="20 14" strokeLinecap="round" /></g> : null;
};

/* ---------- scenes ---------- */

const Loose = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const fix = cue("Fix"), wrong = cue("wrong"), still = smooth(frame, fix - 6, fix + 4);
  const slide = mix(0.5 + 0.5 * Math.cos(frame / 3.4), 0, still);
  const t = smooth(frame, 4, cue("loose"));
  const p = camera({ x: mix(240, 228, t), z: 40, scale: mix(1.25, 1.42, t), el: 27, az: 112, sy: 800 });
  const at = k.iso([-T, HY, LIP], p);
  return (
    <Frame>
      <Tape p={p} slide={slide} />
      <Arrow x={at[0] + 20} y={at[1] + 90} dx={-120} tilt={tiltOf(p)} color={HOOK.front} o={q(6, 8) * (1 - still)} />
      <Arrow x={at[0] + 60} y={at[1] + 90} dx={120} tilt={tiltOf(p)} color={HOOK.front} o={q(6, 8) * (1 - still)} />
      <Txt y={340} size={112} color={RUST} o={q(cue("loose") - 3, 8) * (1 - still)}>loose on purpose</Txt>
      <Txt y={340} size={112} o={q(fix, 8) * (1 - q(wrong - 12, 7))}>fixed in place?</Txt>
      <Txt y={340} size={112} color={RUST} o={q(wrong - 4, 8)}>wrong answers</Txt>
    </Frame>
  );
};

const Holes = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const r = cue("rivets"), h = cue("stretched"), s = cue("So");
  const t = smooth(frame, 0, h);
  const p = camera({ x: 46, z: -10, scale: mix(3.9, 4.6, t), az: 104, el: mix(44, 58, t), sx: 500, sy: 760 });
  const slide = frame < s ? 0 : 0.5 - 0.5 * Math.cos((frame - s) / 6.5);
  const heads = 1 - smooth(frame, h - 22, h - 4), glow = q(r - 3, 8) * (1 - q(h - 22, 8));
  return (
    <Frame>
      <Blade p={p} to={420} w={6} />
      <Hook p={p} slide={slide} heads={heads} w={6} />
      <OnTop p={p} z={T + 6}>{RIVETS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={14 + Math.sin(frame / 4)} fill="none" stroke={TEAL} strokeWidth={3} opacity={glow} />)}</OnTop>
      <OnTop p={p} z={T}>{RIVETS.map(([x, y], i) => <rect key={i} x={slide * T + x - T - SHANK - 2} y={y - SHANK - 2} width={T + 2 * SHANK + 4} height={2 * SHANK + 4} rx={SHANK + 2} fill="none" stroke="#FFF" strokeWidth={2.2} opacity={q(h, 8)} />)}</OnTop>
      <Txt y={340} size={120} color={TEAL} o={q(r - 3, 8) * (1 - q(h - 12, 8))}>rivets</Txt>
      <Txt y={340} size={120} color={RUST} o={q(h - 3, 8)}>stretched holes</Txt>
      <Txt x={720} y={1060} size={50} o={q(h + 2, 8)}>rivet heads removed</Txt><Txt x={720} y={1122} size={50} o={q(h + 2, 8)}>to show the holes</Txt>
    </Frame>
  );
};

const Thickness = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const d = cue("distance"), th = cue("thickness"), m = cue("metal");
  const p = camera({ x: 24 + 4 * Math.sin(frame / 40), z: -42, scale: 5.6, az: 101, el: 15, sx: 500, sy: 750 });
  const slide = smooth(frame, cue("slide") - 4, d + 4);
  const bar = (x: number, z: number, o: number, color: string) => <path d={face(p, box(x, x + T * o, z, z + 9), HY)} fill={color} stroke={INK} strokeWidth={6} strokeLinejoin="round" />;
  const a = q(cue("particular") - 3, 12), b = q(th - 3, 12);
  const s1 = k.iso([T + 5, HY, LIP - 12], p), s2 = k.iso([T + 5, HY, LIP - 27], p);
  return (
    <Frame>
      <Blade p={p} to={300} w={6} />
      <Hook p={p} slide={slide} w={6} />
      <g opacity={q(cue("slide"), 8)}><Hook p={p} slide={0} ghost /></g>
      {a > 0 && bar(-T, LIP - 14, a, TEAL)}
      {b > 0 && bar(0, LIP - 29, b, HOOK.front)}
      {b > 0 && <path d={face(p, box(slide * T - T, slide * T, LIP, LIP + 74 * b), HY)} fill="#FFD0B3" stroke={INK} strokeWidth={6} strokeLinejoin="round" />}
      <Txt x={s1[0]} y={s1[1] + 20} size={74} color={TEAL} anchor="start" o={a}>the slide</Txt>
      <Txt x={s2[0]} y={s2[1] + 20} size={74} color={RUST} anchor="start" o={b}>its thickness</Txt>
      <Txt x={805} y={790} size={100} color={RUST} o={q(m - 4, 8)}>the same</Txt>
      <Txt x={805} y={865} size={46} o={q(m - 4, 8)}>drawn thicker</Txt><Txt x={805} y={920} size={46} o={q(m - 4, 8)}>than in life</Txt>
    </Frame>
  );
};

const measure = (sy: number, scale = 1.5): Cam => ({ x: 3.05 * INCH / 2, z: -20, scale, az: 104, el: 27, sx: 565, sy });
/** A three-inch board under the tape. The hook bears on its end; the tape moves. */
const Over = ({ p, pull }: { p: P; pull: number }) => (
  <g>
    <Solid p={p} poly={box(0, 3 * INCH, -130, -6)} y0={-HALF} y1={HALF} c={WOOD} />
    <Blade p={p} at={(pull - 1) * T} to={700} />
    <Hook p={p} at={(pull - 1) * T} slide={1 - pull} />
  </g>
);
/** The same board behind the tape, both of them against a wall. */
const Against = ({ p, push, gap = 0 }: { p: P; push: number; gap?: number }) => (
  <g>
    <Solid p={p} poly={box(0, 3 * INCH, -76, 48)} y0={-HALF - 64} y1={-HALF - 4} c={WOOD} />
    <Blade p={p} at={gap + (1 - push) * T} to={700} />
    <Hook p={p} at={gap + (1 - push) * T} slide={push} />
    <Solid p={p} poly={box(-64, 0, -130, 90)} y0={-HALF - 84} y1={HY} c={WALL} />
    {range(6).map((i) => { const z = -93 + i * 36.6, x = i % 2 ? -22 : -44; return <path key={i} d={(i < 5 ? k.segment([-64, HY, z], [0, HY, z], p) : "") + k.segment([x, HY, z - 36.6], [x, HY, z], p)} stroke="#E4F1EC" strokeWidth={4} />; })}
  </g>
);

const Pull = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const s = cue("slides"), o = cue("out"), i = cue("inside"), drop = 1 - smooth(frame, 0, cue("board"));
  const cam = measure(790), p = camera(cam), pull = smooth(frame, s - 2, o + 3);
  const a = k.iso([240, HALF, 0], p), e = k.iso([3 * INCH, HALF, -130], p), zero = k.iso([0, HY, -170], p);
  return (
    <Frame>
      <Solid p={p} poly={box(0, 3 * INCH, -130, -6)} y0={-HALF} y1={HALF} c={WOOD} />
      <g transform={`translate(${-60 * drop} ${-150 * drop})`}><Blade p={p} at={(pull - 1) * T} to={700} /><Hook p={p} at={(pull - 1) * T} slide={1 - pull} /></g>
      <Arrow x={a[0] - 40} y={a[1] - 270} dx={230} tilt={tiltOf(p)} color={HOOK.front} o={q(cue("pull") - 3, 8) * (1 - q(i, 10))} />
      <Mark p={p} x={0} y={HY} z0={-165} z1={80} color={RUST} o={q(i - 3, 14)} />
      <Txt x={zero[0]} y={zero[1] + 50} size={84} color={RUST} o={q(i - 3, 8)}>0</Txt>
      <Mark p={p} x={3 * INCH} y={HALF} z0={-165} z1={70} color={TEAL} o={q(i + 8, 14)} />
      <Txt x={e[0]} y={e[1] + 135} size={84} color={TEAL} o={q(i + 8, 8)}>3</Txt>
      <Txt y={340} size={120} o={q(cue("pull") - 3, 8) * (1 - q(i - 9, 7))}>pull</Txt>
      <Txt y={340} size={112} color={RUST} o={q(i - 2, 8)}>inside face = 0</Txt>
    </Frame>
  );
};

const Push = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const s = cue("slides"), n = cue("in"), o = cue("outside");
  const p = camera(measure(800)), push = smooth(frame, s - 2, n + 3), gap = 50 * (1 - smooth(frame, cue("push") - 2, cue("wall")));
  const a = k.iso([240, HALF, 0], p), zero = k.iso([0, HY, -165], p), e = k.iso([3 * INCH, -HALF - 4, 48], p);
  return (
    <Frame>
      <Against p={p} push={push} gap={gap} />
      <Arrow x={a[0] + 200} y={a[1] + 130} dx={-230} tilt={tiltOf(p)} color={HOOK.front} o={q(cue("push") - 3, 8) * (1 - q(o, 10))} />
      <Mark p={p} x={0} y={HY} z0={-165} z1={150} color={RUST} o={q(o - 3, 14)} />
      <Txt x={zero[0]} y={zero[1] + 75} size={84} color={RUST} o={q(o - 3, 8)}>0</Txt>
      <Mark p={p} x={3 * INCH} y={-HALF - 2} z0={0} z1={100} color={TEAL} o={q(o + 8, 14)} />
      <Txt x={e[0]} y={e[1] - 110} size={84} color={TEAL} o={q(o + 8, 8)}>3</Txt>
      <Txt y={340} size={120} o={q(cue("push") - 3, 8) * (1 - q(o - 9, 7))}>push</Txt>
      <Txt y={340} size={112} color={RUST} o={q(o - 2, 8)}>outside face = 0</Txt>
    </Frame>
  );
};

const Both = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const sl = cue("slide"), z = cue("zero"), b = cue("both");
  const go = smooth(frame, sl - 3, cue("cancels") + 6);
  const p1 = camera(measure(560, 1.45)), p2 = camera(measure(1030, 1.45));
  const top = k.iso([0, HY, 105], p1), low = k.iso([0, HY, -150], p2), on = q(z - 4, 14);
  const faces = q(cue("faces") - 4, 8) * (1 - q(sl - 6, 8));
  const pulse = 5 + 3 * Math.sin(frame / 4);
  return (
    <Frame>
      <Over p={p1} pull={go} />
      <Against p={p2} push={go} />
      <path d={k.pathOf([k.iso([0, HY, LIP], p1), k.iso([0, HY, -2], p1)])} stroke="#FFF" strokeWidth={8 + pulse} strokeLinecap="round" opacity={faces} />
      <path d={k.pathOf([k.iso([0, HY, LIP], p2), k.iso([0, HY, T], p2)])} stroke="#FFF" strokeWidth={8 + pulse} strokeLinecap="round" opacity={faces} />
      {on > 0 && <g><path d={`M${top[0]} ${top[1]} V${mix(top[1], low[1], on)}`} stroke={BG} strokeWidth={16} strokeLinecap="round" /><path d={`M${top[0]} ${top[1]} V${mix(top[1], low[1], on)}`} stroke={RUST} strokeWidth={9} strokeDasharray="22 15" strokeLinecap="round" /></g>}
      <Txt x={top[0]} y={top[1] - 24} size={100} color={RUST} o={on}>0</Txt>
      <Txt x={830} y={350} size={84} color={TEAL} o={q(b - 3, 8)}>pull: 3</Txt>
      <Txt x={830} y={1215} size={84} color={TEAL} o={q(b + 3, 8)}>push: 3</Txt>
    </Frame>
  );
};

const End = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const s = cue("Subscribe"), c = cue("correction"), out = mix(190, 385, smooth(frame, s - 4, s + 22));
  const p = camera({ x: 190, z: 40, scale: 1.3, el: 27, az: 110, sy: 860 });
  const on = q(s - 3, 12);
  return (
    <Frame>
      <Tape p={p} out={out} slide={0.5 + 0.5 * Math.cos(frame / 4)} />
      <Txt y={340} size={120} o={q(2, 8) * (1 - q(c - 12, 7))}>a fault?</Txt>
      <Txt y={340} size={120} color={RUST} o={q(c - 4, 8) * (1 - q(s - 10, 7))}>a correction</Txt>
      <g transform={`translate(0 ${(1 - on) * 40})`}><Txt y={370} size={200} color={RUST} o={on}>Subscribe</Txt></g>
    </Frame>
  );
};

export const scenes = [Loose, Holes, Thickness, Pull, Push, Both, End];
