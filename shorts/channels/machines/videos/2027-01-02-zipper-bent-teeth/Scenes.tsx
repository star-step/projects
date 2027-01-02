import type { ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import * as k from "../../../../skills/anatomy/kit/iso-kit";
import "../../../../skills/anatomy/kit/iso.css";
import { Canvas, useCue, useProgress } from "../../../../src/kit";

type P = k.Projection;
type XY = [number, number];
type Paint = { top: string; light: string; dark: string };
const RAD = Math.PI / 180;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const smooth = (f: number, a: number, b: number) => { const c = clamp01((f - a) / (b - a)); return c * c * (3 - 2 * c); };
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

const INK = "#1B2340", BG = "#FFE9D6", RED = "#B3261E", NAVY = "#2B4C86";
const BRASS: Paint = { top: "#F5C24A", light: "#D79B24", dark: "#A87412" };
const STEEL: Paint = { top: "#E3E8F0", light: "#AEB8C9", dark: "#7F8BA1" };
const BODY: Paint = { top: "#F0826A", light: "#CC5540", dark: "#9C3626" };
const PLATE: Paint = { top: "#F7C9B8", light: "#D99A86", dark: "#B87562" };
const WEDGE: Paint = { top: "#D9302A", light: "#A81E1A", dark: "#7E1210" };

/* ---------- world: one unit is the pitch of a row of teeth. x is across, s is along the zipper (away from the viewer), z is up ---------- */

const A = 1.6, HEAD = 0.34, BUMP = 0.13, HALF = 0.24, T = 0.47, H = 0.5, R = 3.2, TH = 24 * RAD;
const at3 = (p: P, [x, s]: XY, z: number) => k.iso([x, -s, z], p);
/** A camera `px` pixels to the unit, with the world point (x, s) at (sx, sy) on the canvas. */
const camera = (x: number, s: number, px: number, { az = 97, el = 52, sx = 540, sy = 790 } = {}): P => {
  const base: P = { origin: [0, 0], scale: px / Math.sqrt(1.6), azimuth: az, elevation: el };
  const [a, b] = at3(base, [x, s], 0);
  return { ...base, origin: [sx - a, sy - b] };
};
const area = (q: XY[]) => q.reduce((t, [x, y], i) => { const [u, v] = q[(i + 1) % q.length]; return t + x * v - u * y; }, 0);
const flat = (p: P, q: XY[], z: number, closed = true) => k.pathOf(q.map((c) => at3(p, c, z)), closed);

/** A plan outline raised from z0 to z1. */
const Prism = ({ p, poly, z0 = 0, z1 = H, c, w = 4, o = 1 }: { p: P; poly: XY[]; z0?: number; z1?: number; c: Paint; w?: number; o?: number }) => {
  const [vx, vy] = k.towardViewer(p), turn = Math.sign(area(poly));
  const sides = poly.flatMap(([x, s], i) => {
    const [u, v] = poly[(i + 1) % poly.length], l = Math.hypot(u - x, v - s) || 1;
    const nx = ((v - s) / l) * turn, ns = (-(u - x) / l) * turn;
    if (nx * vx - ns * vy <= 0.001) return [];
    const d = k.pathOf([at3(p, [x, s], z0), at3(p, [u, v], z0), at3(p, [u, v], z1), at3(p, [x, s], z1)], true);
    return [{ i, d, depth: k.depthOf([(x + u) / 2, -(s + v) / 2, 0], p), color: ns < -0.6 ? c.light : c.dark }];
  }).sort((a, b) => a.depth - b.depth);
  const top = flat(p, poly, z1);
  return (
    <g strokeLinejoin="round" opacity={o}>
      <path d={sides.map((q) => q.d).join("") + top} fill={INK} stroke={INK} strokeWidth={w * 2} />
      {sides.map((q) => <path key={q.i} d={q.d} fill={q.color} stroke={q.color} strokeWidth={1.2} />)}
      <path d={top} fill={c.top} stroke={INK} strokeWidth={w * 0.55} />
    </g>
  );
};

/** One tooth: u runs from its root on the tape to its head, v along the row. */
const TOOTH: XY[] = [[-0.2, -T / 2], [A - HALF, -T / 2], [A - HALF * 0.55, -T / 2 + BUMP + 0.01], [A + HALF * 0.55, -T / 2 + BUMP + 0.01], [A + HALF, -T / 2], [A + HEAD, -T / 2 + 0.05],
  [A + HEAD, T / 2 - 0.05], [A + HALF * 0.9, T / 2], [A + HALF * 0.45, T / 2 + BUMP * 0.9], [A - HALF * 0.45, T / 2 + BUMP * 0.9], [A - HALF * 0.9, T / 2], [-0.2, T / 2]];
const BUMP_TOP: XY[] = [TOOTH[7], TOOTH[8], TOOTH[9], TOOTH[10], [A - HALF * 0.9, T / 2 - 0.07], [A + HALF * 0.9, T / 2 - 0.07]];

type Map2 = (u: number, v: number) => XY;
/** Where a row lies: straight below S, a bend of radius R through TH, a slope of length SLOPE, then a gentle bend back to hang straight. side -1 is left. */
const SLOPE = 2.4, R2 = 6;
const row = (side: -1 | 1, s: number, S: number): Map2 => (u, v) => {
  const d = s - S;
  if (d < 0) return [side * (A - u), s + v];
  const d2 = d - R * TH - SLOPE;
  if (d2 > 0) {
    const g = Math.max(0, TH - d2 / R2), e2 = Math.max(0, d2 - R2 * TH) + v;
    const ex = -A - R + R * Math.cos(TH) - SLOPE * Math.sin(TH), es = S + R * Math.sin(TH) + SLOPE * Math.cos(TH);
    const cx = ex + R2 * Math.cos(TH) * -1, cs = es + R2 * Math.sin(TH);
    return [-side * (cx + R2 * (2 * Math.cos(TH) - Math.cos(g)) + u * Math.cos(g) - e2 * Math.sin(g)), cs - R2 * Math.sin(g) + u * Math.sin(g) + e2 * Math.cos(g)];
  }
  const a = Math.min(TH, d / R), e = Math.max(0, d - R * TH) + v;
  return [-side * (-A - R + (R + u) * Math.cos(a) - e * Math.sin(a)), S + (R + u) * Math.sin(a) + e * Math.cos(a)];
};
const Tooth = ({ p, map, c, mark = 0, w, o }: { p: P; map: Map2; c: Paint; mark?: number; w?: number; o?: number }) => (
  <g opacity={o}>
    <Prism p={p} poly={TOOTH.map(([u, v]) => map(u, v))} c={c} w={w} />
    {mark > 0 && <path d={flat(p, BUMP_TOP.map(([u, v]) => map(u, v)), H)} fill={WEDGE.top} opacity={mark} />}
  </g>
);

const TAPE = 1.9;
const Tape = ({ p, side, S, from, to, dx = 0 }: { p: P; side: -1 | 1; S: number; from: number; to: number; dx?: number }) => {
  const ss = range(41).map((i) => mix(from, to, i / 40));
  const at = (u: number, out: number): XY[] => ss.map((s) => { const [x, y] = row(side, s, S)(u, 0); return [x + side * (out + dx), y]; });
  return (
    <g strokeLinejoin="round">
      <Prism p={p} poly={[...at(0.15, 0), ...at(0.15, TAPE).reverse()]} z0={0.12} z1={0.24} c={{ top: "#5B82BF", light: "#3C5F99", dark: "#2F4C7D" }} />
      <path d={flat(p, at(0, 0.5), 0.24, false)} fill="none" stroke="#DCE7F7" strokeWidth={4} strokeDasharray="13 9" />
      <path d={flat(p, at(0, TAPE - 0.3), 0.24, false)} fill="none" stroke="#3C5F99" strokeWidth={4} />
    </g>
  );
};

/* the slider: two walls that follow the rows, and a wedge that fills the fork between them */
const LOW = -2.6, TOP = 3.3;
const wall = (side: -1 | 1, S: number, u: number): XY[] => range(25).map((i) => row(side, S + mix(LOW, TOP, i / 24), S)(u, 0));
const wallPoly = (side: -1 | 1, S: number): XY[] => [...wall(side, S, -0.3), ...wall(side, S, -0.62).reverse()];
const platePoly = (S: number): XY[] => [...wall(-1, S, -0.62), ...wall(1, S, -0.62).reverse()];
const wedgePoly = (S: number): XY[] => {
  const edge = (side: -1 | 1) => range(60).map((i) => row(side, S + (i / 59) * 3.6, S)(A + HEAD + 0.12, 0)).filter(([x, s]) => x * side > 0.06 && s < S + 3.95);
  return [...edge(-1), ...edge(1).reverse()];
};
const apexOf = (S: number) => Math.min(...wedgePoly(S).map(([, s]) => s));

type ZipProps = { p: P; S: number; from: number; to: number; slider: "none" | "open" | "full"; mark?: number; strain?: number; glow?: number; wedgeGlow?: number; w?: number; tab?: number };
const Zip = ({ p, S, from, to, slider, mark = 0, strain = 0, glow = 0, wedgeGlow = 0, w = 4, tab = 0 }: ZipProps) => {
  const teeth = range(to - from).flatMap((i) => ([-1, 1] as const).map((side) => {
    const s = from + i + (side < 0 ? 0 : 0.5), m = row(side, s, S), map: Map2 = (u, v) => { const [x, y] = m(u, v); return [x + side * strain, y]; };
    const [x, y] = map(A, 0);
    return { key: `${side}${i}`, side, map, y: map(A, 0)[1], depth: k.depthOf([x, -y, 0], p) };
  })).sort((a, b) => a.depth - b.depth);
  const on = slider !== "none", apex = on ? apexOf(S) : Infinity;
  const draw = (t: (typeof teeth)[number]) => <Tooth key={t.key} p={p} map={t.map} c={t.side < 0 ? BRASS : STEEL} mark={mark} w={w} />;
  const behind = (t: (typeof teeth)[number]) => t.y > apex && t.side > 0;
  return (
    <g>
      {on && <Prism p={p} poly={platePoly(S)} z0={-0.35} z1={-0.1} c={PLATE} />}
      <Tape p={p} side={-1} S={S} from={from - 0.5} to={to} dx={strain} />
      <Tape p={p} side={1} S={S} from={from - 0.5} to={to} dx={strain} />
      {on && <Prism p={p} poly={wallPoly(1, S)} z0={0.24} z1={H + 0.12} c={BODY} />}
      {teeth.filter(behind).map(draw)}
      {on && <Prism p={p} poly={wedgePoly(S)} z0={-0.1} z1={H + 0.12} c={WEDGE} />}
      {teeth.filter((t) => !behind(t)).map(draw)}
      {on && <Prism p={p} poly={wallPoly(-1, S)} z0={0.24} z1={H + 0.12} c={BODY} />}
      {glow > 0 && ([-1, 1] as const).map((side) => <path key={side} d={flat(p, wall(side, S, -0.46), H + 0.12, false)} fill="none" stroke="#FFF" strokeWidth={12} strokeLinecap="round" opacity={glow} />)}
      {wedgeGlow > 0 && <path d={flat(p, wedgePoly(S), H + 0.12)} fill="none" stroke="#FFF" strokeWidth={9} strokeLinejoin="round" opacity={wedgeGlow} />}
      {slider === "full" && <Cover p={p} S={S} swing={tab} />}
    </g>
  );
};
const arc = (cx: number, cy: number, r: number, a0: number, a1: number, n = 12): XY[] => range(n + 1).map((i) => { const a = mix(a0, a1, i / n) * RAD; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
/** The top plate and the pull tab, as seen on a jacket. */
const Cover = ({ p, S, swing }: { p: P; S: number; swing: number }) => {
  const y = S - 0.2, turn = ([x, s]: XY): XY => { const a = swing * RAD; return [x * Math.cos(a) - (s - y) * Math.sin(a), y + x * Math.sin(a) + (s - y) * Math.cos(a)]; };
  const tab = [...arc(0, y - 0.1, 0.62, 0, 180), ...arc(0, y - 4.4, 0.85, 180, 360)].map(turn), hole = arc(0, y - 4.3, 0.42, 0, 360, 24).map(turn);
  return (
    <g>
      <Prism p={p} poly={platePoly(S)} z0={H + 0.12} z1={H + 0.4} c={BODY} />
      <Prism p={p} poly={tab} z0={H + 0.55} z1={H + 0.75} c={STEEL} />
      <path d={flat(p, hole, H + 0.75)} fill="#7F8BA1" stroke={INK} strokeWidth={4} />
      <Prism p={p} poly={[[-0.3, y - 0.75], [0.3, y - 0.75], [0.3, y + 1.5], [-0.3, y + 1.5]]} z0={H + 0.75} z1={H + 1.05} c={BODY} />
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
/** A fat arrow, `len` long, starting at (x, y) and turned by `deg` (0 is right, 90 is down). */
const Arrow = ({ x, y, len, deg, color, o }: { x: number; y: number; len: number; deg: number; color: string; o: number }) => (
  <path opacity={o} transform={`translate(${x} ${y}) rotate(${deg})`} d={`M0 -24 V24 H${len - 62} V58 L${len} 0 L${len - 62} -58 V-24 Z`} fill={color} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
);

/* ---------- scenes ---------- */

const Hands = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const two = cue("two"), open = cue("open");
  const S = mix(9, 3.4, smooth(frame, open - 4, open + 42));
  const p = camera(0.35, 5.6, 70, { sy: 835 });
  const hold = smooth(frame, 2, two) * (1 - q(open - 12, 8)), tug = hold * 0.02 * (1 + Math.sin(frame / 1.6));
  const [, ya] = at3(p, [0, 4], 0), push = 14 * Math.sin(frame / 3);
  return (
    <Frame>
      <Zip p={p} S={S} from={-1} to={14} slider="full" strain={tug} tab={4 * Math.sin(frame / 9)} />
      <Arrow x={300 - push} y={ya} len={200} deg={180} color="#F5C24A" o={hold} />
      <Arrow x={780 + push} y={ya} len={200} deg={0} color="#F5C24A" o={hold} />
      <Txt y={300} size={124} o={q(two - 3, 8) * (1 - q(open - 10, 7))}>two hands</Txt>
      <Txt y={300} size={124} color={RED} o={q(open - 2, 8)}>one finger</Txt>
      <Arrow x={915} y={640} len={230} deg={90} color={BODY.top} o={q(open, 8)} />
    </Frame>
  );
};

const One = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const one = cue("tooth"), b = cue("bump"), h = cue("hollow");
  const t = smooth(frame, 2, one + 12), rock = smooth(frame, one, b) * Math.sin((frame - one) / 24);
  const p = camera(mix(-0.9, -0.78, t), 0, mix(190, 395, t), { az: 97 + 9 * rock, el: mix(52, 46, t), sy: 800 });
  const map = (n: number): Map2 => (u, v) => [u - A, n + v];
  const bump = at3(p, [0, T / 2 + BUMP], H), hollow = at3(p, [0, -T / 2], 0);
  const HOLLOW: XY[] = TOOTH.slice(1, 5);
  return (
    <Frame>
      {[2, 1, 0, -1, -2].map((n) => <Tooth key={n} p={p} map={map(n)} c={BRASS} w={6} o={n === 0 ? 1 : Math.max(0, 1 - 2.5 * t)} mark={n === 0 ? q(b - 3, 8) : 0} />)}
      <path d={flat(p, HOLLOW.map(([u, v]) => map(0)(u, v)), H, false)} fill="none" stroke={NAVY} strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" opacity={q(h - 3, 8)} />
      <Txt y={300} size={124} o={q(one - 3, 8) * (1 - q(b - 9, 7))}>one tooth</Txt>
      <Txt x={Math.min(bump[0], 800)} y={bump[1] - 90} size={124} color={RED} o={q(b - 3, 8)}>bump</Txt>
      <Txt x={Math.min(hollow[0], 790)} y={hollow[1] + 175} size={124} color={NAVY} o={q(h - 3, 8)}>hollow</Txt>
    </Frame>
  );
};

const Shut = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const b = cue("bump"), pull = cue("Pull"), hold = cue("hold");
  const on = q(pull - 3, 10), t = smooth(frame, 0, b);
  const p = camera(0, 0.2, mix(145, 165, t), { sy: 780 });
  const strain = on * 0.022 * (1 + Math.sin(frame / 1.7)), push = 12 * Math.sin(frame / 3);
  return (
    <Frame>
      <Zip p={p} S={99} from={-2} to={3} slider="none" mark={q(b - 4, 10)} strain={strain} w={5} />
      <Arrow x={265 - push} y={1180} len={190} deg={180} color="#F5C24A" o={on} />
      <Arrow x={815 + push} y={1180} len={190} deg={0} color="#F5C24A" o={on} />
      <Txt y={300} size={112} color={RED} o={q(b - 3, 8) * (1 - q(pull - 9, 7))}>bump in hollow</Txt>
      <Txt y={300} size={124} o={q(hold - 3, 8)}>they hold</Txt>
    </Frame>
  );
};

/** A row bent evenly around the gap between teeth 0 and 1. c is 0 straight, 1 fully bent. */
const bent = (n: number, c: number): Map2 => (u, v) => {
  const d = n - 0.5;
  if (c < 0.001) return [u - A, d + v];
  const r = R / c, a = d / r;
  return [-A - r + (r + u) * Math.cos(a) - v * Math.sin(a), (r + u) * Math.sin(a) + v * Math.cos(a)];
};
const Bend = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const bend = cue("bend"), gaps = cue("gaps"), now = cue("Now"), inn = cue("in"), out = cue("out");
  const back = smooth(frame, inn + 7, inn + 15) * (1 - smooth(frame, out - 14, out - 7));
  const c = smooth(frame, bend - 4, gaps + 8) * (1 - back);
  const x = mix(1.15, 0, smooth(frame, now, inn + 5) * (1 - smooth(frame, out - 6, out + 10)));
  const p = camera(-0.25, 0, 146, { sy: 820 });
  const mid: Map2 = (u, v) => [A - u + x, v];
  const arc2 = (u: number, off: number): XY[] => range(31).map((i) => { const [a, b] = bent(mix(-2, 3, i / 30), c)(u, 0); return [a - off, b]; });
  const teeth = [3, 2, 1, 0, -1, -2].map((n) => <Tooth key={n} p={p} map={bent(n, c)} c={BRASS} w={5} mark={1} />);
  const g = q(gaps - 3, 10) * (1 - q(inn, 8));
  const gap = (n: number): XY[] => [bent(n, c)(0.2, T / 2), bent(n, c)(A + HEAD, T / 2), bent(n + 1, c)(A + HEAD, -T / 2), bent(n + 1, c)(0.2, -T / 2)];
  return (
    <Frame>
      <Prism p={p} poly={[...arc2(0.15, 0), ...arc2(0.15, 1.5).reverse()]} z0={0.12} z1={0.24} c={{ top: "#5B82BF", light: "#3C5F99", dark: "#2F4C7D" }} />
      {g > 0 && [-2, -1, 0, 1, 2].map((n) => <path key={n} d={flat(p, gap(n), 0.26)} fill="#59C3C3" opacity={g * (0.8 + 0.2 * Math.sin(frame / 3))} />)}
      {teeth.slice(0, 3)}
      <Tooth p={p} map={mid} c={STEEL} w={5} mark={1} />
      {teeth.slice(3)}
      <Txt y={300} size={124} o={q(bend - 3, 8) * (1 - q(gaps - 9, 7))}>bend the row</Txt>
      <Txt y={300} size={124} color={NAVY} o={q(gaps - 3, 8) * (1 - q(inn - 9, 7))}>gaps open</Txt>
      <Txt y={300} size={124} color={RED} o={q(inn - 2, 7) * (1 - q(out - 9, 7))}>in</Txt>
      <Txt y={300} size={124} color={RED} o={q(out - 2, 7)}>out</Txt>
    </Frame>
  );
};

const SLIDE = { px: 70, from: -1, to: 14 };
const Up = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const inside = cue("Inside"), up = cue("up"), walls = cue("walls");
  const S = mix(3.4, 9, smooth(frame, up - 6, cue("together") + 34));
  const p = camera(0.35, 5.6, SLIDE.px, { sy: 835 }), lift = smooth(frame, inside - 6, inside + 16);
  const tip = at3(p, [0, apexOf(S)], H + 0.12), foot = at3(p, [0, S + LOW], H + 0.12), l = at3(p, row(-1, S + TOP, S)(0.9, 0), H + 0.12), r = at3(p, row(1, S + TOP, S)(0.9, 0), H + 0.12);
  const yo = q(cue("channel") - 2, 12) * (1 - q(up - 8, 8));
  return (
    <Frame>
      <Zip p={p} S={S} from={SLIDE.from} to={SLIDE.to} slider="open" glow={q(walls - 3, 8) * (0.7 + 0.3 * Math.sin(frame / 4))} />
      {lift < 1 && <g transform={`translate(0 ${-420 * lift})`} opacity={1 - lift}><Cover p={p} S={S} swing={0} /></g>}
      {yo > 0 && <g opacity={yo} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {[INK, "#FFF"].map((c, i) => <path key={c} d={`M${l[0]} ${l[1]} L${tip[0]} ${tip[1] + 20} L${r[0]} ${r[1]} M${tip[0]} ${tip[1] + 20} L${foot[0]} ${foot[1]}`} stroke={c} strokeWidth={i ? 30 : 46} />)}
      </g>}
      <Txt y={300} size={112} o={q(cue("slider") - 3, 8) * (1 - q(cue("channel") - 9, 7))}>the slider</Txt>
      <Txt y={300} size={124} o={yo}>a Y channel</Txt>
      <Txt y={300} size={124} color={RED} o={q(walls - 3, 8)}>walls press</Txt>
      <Arrow x={930} y={1130} len={230} deg={-90} color={BODY.top} o={q(up - 3, 8)} />
    </Frame>
  );
};

const Down = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const down = cue("down"), w = cue("wedge");
  const S = mix(9, 3.4, smooth(frame, down - 8, cue("again") + 14));
  const p = camera(0.35, 5.6, SLIDE.px, { sy: 835 });
  return (
    <Frame>
      <Zip p={p} S={S} from={SLIDE.from} to={SLIDE.to} slider="open" wedgeGlow={q(w - 3, 8) * (0.7 + 0.3 * Math.sin(frame / 4))} />
      <Arrow x={930} y={900} len={230} deg={90} color={BODY.top} o={q(down - 3, 8)} />
      <Txt y={300} size={124} color={RED} o={q(w - 3, 8)}>the wedge</Txt>
    </Frame>
  );
};

const End = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const key = cue("key"), teeth = cue("teeth"), s = cue("Subscribe"), on = q(s - 3, 12);
  const S = mix(3.4, 9, smooth(frame, s - 4, s + 60));
  const p = camera(0.35, 5.6, 70, { sy: 835 });
  return (
    <Frame>
      <Zip p={p} S={S} from={-1} to={14} slider="full" tab={7 * Math.sin(frame / 10)} mark={q(teeth - 3, 8)} />
      <Txt y={300} size={112} o={q(key - 8, 8) * (1 - q(teeth - 10, 7))}>slider: the key</Txt>
      <Txt y={300} size={112} color={RED} o={q(teeth - 2, 8) * (1 - q(s - 10, 7))}>teeth: the lock</Txt>
      <g transform={`translate(0 ${(1 - on) * 40})`}><Txt y={292} size={196} color={RED} o={on}>Subscribe</Txt></g>
    </Frame>
  );
};

export const scenes = [Hands, One, Shut, Bend, Up, Down, End];
