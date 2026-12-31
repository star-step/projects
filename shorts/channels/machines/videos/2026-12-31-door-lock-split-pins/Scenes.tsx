import type { ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import * as k from "../../../../skills/anatomy/kit/iso-kit";
import "../../../../skills/anatomy/kit/iso.css";
import { Canvas, useCue, useProgress } from "../../../../src/kit";

type P = k.Projection;
type XZ = [number, number];
type Paint = { front: string; light: string; dark: string };
const RAD = Math.PI / 180, TAU = Math.PI * 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const smooth = (f: number, a: number, b: number) => { const c = clamp01((f - a) / (b - a)); return c * c * (3 - 2 * c); };
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

const INK = "#2A1B1F", BG = "#FBEDE6", TEAL = "#0B7278", RED = "#B8213D", HOLE = "#4B3A40";
const HOUSING: Paint = { front: "#D9CFD0", light: "#F6F0EF", dark: "#A8999C" };
const PLUG: Paint = { front: "#B9C3D6", light: "#E1E7F1", dark: "#8492AD" };
const LOWER: Paint = { front: "#16A3A8", light: "#7ADADB", dark: "#0B6B70" };
const UPPER: Paint = { front: "#E0405C", light: "#FF9DAD", dark: "#99203A" };
const PLAIN: Paint = { front: "#B4AAB0", light: "#ECE6E9", dark: "#7F737A" };
const BRASS: Paint = { front: "#F2BC3D", light: "#FFE29A", dark: "#B98413" };

/* ---------- camera and solids: x runs along the key, z is up, y runs toward the viewer ---------- */

const camera = (x: number, z: number, scale: number, sx = 540, sy = 790): P => {
  const base: P = { origin: [0, 0], scale, azimuth: 108, elevation: 19 };
  const [a, b] = k.iso([x, 0, z], base);
  return { ...base, origin: [sx - a, sy - b] };
};
const unit = (p: P) => (k.iso([0, 0, 0], p)[1] - k.iso([0, 0, 1], p)[1]) / Math.cos(p.elevation! * RAD);
const face = (p: P, pts: XZ[], y: number) => k.pathOf(pts.map(([x, z]) => k.iso([x, y, z], p)), true);
const box = (x0: number, x1: number, z0: number, z1: number): XZ[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const area = (q: XZ[]) => q.reduce((s, [x, z], i) => { const [u, w] = q[(i + 1) % q.length]; return s + x * w - u * z; }, 0);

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

/** An upright round pin; `tip` gives it a blunt cone at the bottom. */
const Rod = ({ p, x, z0, z1, c, tip }: { p: P; x: number; z0: number; z1: number; c: Paint; tip?: boolean }) => {
  const u = unit(p), sin = Math.sin(p.elevation! * RAD), rx = R * u, ry = rx * sin;
  const [cx, top] = k.iso([x, 0, z1], p), foot = k.iso([x, 0, z0 + (tip ? CONE : 0)], p)[1], end = k.iso([x, 0, z0], p)[1];
  const tx = 2 * u, id = `rod${Math.round(cx * 10)}-${Math.round(top * 10)}-${c.front.slice(1)}`;
  const base = tip ? `L${cx - rx} ${foot} L${cx - tx} ${end} A${tx} ${tx * sin} 0 0 0 ${cx + tx} ${end} L${cx + rx} ${foot}` : `L${cx - rx} ${foot} A${rx} ${ry} 0 0 0 ${cx + rx} ${foot}`;
  return (
    <g strokeLinejoin="round" stroke={INK} strokeWidth={4}>
      <defs><linearGradient id={id}><stop offset="0" stopColor={c.dark} /><stop offset="0.35" stopColor={c.light} /><stop offset="0.6" stopColor={c.front} /><stop offset="1" stopColor={c.dark} /></linearGradient></defs>
      <path d={`M${cx - rx} ${top} ${base} L${cx + rx} ${top} Z`} fill={`url(#${id})`} />
      <ellipse cx={cx} cy={top} rx={rx} ry={ry} fill={c.light} />
    </g>
  );
};
const Spring = ({ p, x, z0, z1 }: { p: P; x: number; z0: number; z1: number }) => {
  const d = k.pathOf(range(85).map((i) => { const a = (i / 84) * 6 * TAU; return k.iso([x + 3.6 * Math.cos(a), 3.6 * Math.sin(a), mix(z0, z1, i / 84)], p); }));
  return <g fill="none" strokeLinejoin="round" strokeLinecap="round"><path d={d} stroke={INK} strokeWidth={unit(p) * 1.9} /><path d={d} stroke="#FFF" strokeWidth={unit(p) * 0.9} /></g>;
};

/* ---------- the lock: five pin pairs, cut open along the key ---------- */

const EDGE = 26, R = 5, CONE = 2.5, REST = -14, DRIVER = 18, ROOF = 78, GAP = 16, FACE = -51;
const X = range(5).map((i) => (i - 2) * GAP);
const RIGHT = [0, -6.4, -3.2, -9.6, -1.6];
/** For this lock, the second cut is too shallow and the fourth too deep. */
const WRONG = [0, 0.8, -3.2, -13.2, -1.6];
const LENGTH = RIGHT.map((h) => EDGE - h);

const profile = (cuts: number[]) => (x: number) => {
  if (x > 46 || x < FACE - 1) return -99;
  return Math.min(6, 6 - (x - 38) * 1.9, ...cuts.map((h, i) => h + Math.max(0, Math.abs(x - X[i]) - 2.2) * 0.84));
};
/** Height of a pin's tip when the key is `shift` short of home. */
const lift = (cuts: number[], shift: number, i: number) =>
  Math.max(REST, ...range(21).map((n) => { const u = (n - 10) / 2; return profile(cuts)(X[i] + u + shift) - Math.max(0, Math.abs(u) - 2) * 0.84; }));

const Key = ({ p, cuts = RIGHT, shift = 0, y = 0 }: { p: P; cuts?: number[]; shift?: number; y?: number }) => {
  const f = profile(cuts), xs = range(195).map((i) => FACE - 1 + i / 2).filter((x) => x <= 46);
  const blade: XZ[] = [...xs.map((x): XZ => [x - shift, Math.max(-16, f(x))]), [44 - shift, -19], [FACE - 1 - shift, -19]];
  const cx = FACE - 25 - shift, ring = (r: number, ox = 0, n = 48): XZ[] => range(n).map((i) => [cx + ox + r * Math.cos((i / n) * TAU), -6 + r * Math.sin((i / n) * TAU)]);
  return (
    <g>
      <Solid p={p} poly={ring(26)} y0={y - 3} y1={y + 3} c={BRASS} />
      <path d={face(p, ring(20), y + 3)} fill="none" stroke={BRASS.dark} strokeWidth={4} />
      <path d={face(p, ring(7, -10), y + 3)} fill={BG} stroke={INK} strokeWidth={5} />
      <Solid p={p} poly={blade} y0={y - 2} y1={y + 2} c={BRASS} />
      <path d={k.pathOf([k.iso([FACE + 1 - shift, y + 2, -13], p), k.iso([40 - shift, y + 2, -13], p)])} stroke={BRASS.dark} strokeWidth={6} strokeLinecap="round" />
    </g>
  );
};

const Section = ({ p, cuts, shift = 999, drop = 0, lit = 0, marks }: { p: P; cuts?: number[]; shift?: number; drop?: number; lit?: number; marks?: number[] }) => {
  const half = (x: number) => k.pathOf(range(25).map((i) => { const a = (i / 24 - 0.5) * Math.PI; return k.iso([x, -EDGE * Math.cos(a), EDGE * Math.sin(a)], p); }), true);
  return (
    <g strokeLinejoin="round">
      <Solid p={p} poly={box(-46, 48, -37, ROOF + 5)} y0={-30} y1={0} c={HOUSING} />
      {range(11).map((i) => <path key={i} d={half(-46 - i / 2)} fill={i === 10 ? PLUG.light : PLUG.dark} stroke={i === 0 || i === 10 ? INK : PLUG.dark} strokeWidth={4} />)}
      <path d={face(p, box(FACE, 48, -EDGE, EDGE), 0)} fill={PLUG.front} stroke={INK} strokeWidth={4} />
      {lit > 0 && <path d={face(p, box(FACE, 48, -EDGE, EDGE), 0)} fill="#8FB4FF" opacity={lit * 0.75} stroke={INK} strokeWidth={8} />}
      <path d={face(p, box(FACE, 46, -20, 8), 0)} fill={HOLE} />
      {X.map((x) => <path key={x} d={face(p, box(x - 6, x + 6, REST - 1, ROOF), 0)} fill={HOLE} />)}
      {cuts && <Key p={p} cuts={cuts} shift={shift} />}
      {X.map((x, i) => {
        const z = (cuts ? lift(cuts, shift, i) : REST) + drop, split = z + LENGTH[i];
        return <g key={x}><Rod p={p} x={x} z0={z} z1={split} c={LOWER} tip /><Spring p={p} x={x} z0={split + DRIVER} z1={ROOF} /><Rod p={p} x={x} z0={split} z1={split + DRIVER} c={UPPER} /></g>;
      })}
      {marks?.map((i) => { const [cx, cy] = k.iso([X[i], 5, EDGE], p); return <ellipse key={i} cx={cx} cy={cy} rx={58} ry={86} fill="none" stroke={INK} strokeWidth={13} />; })}
    </g>
  );
};
const EdgeLine = ({ p, o }: { p: P; o: number }) => {
  const d = k.pathOf([k.iso([-54, 6, EDGE], p), k.iso([46, 6, EDGE], p)]);
  return <g opacity={o} fill="none" strokeLinecap="round"><path d={d} stroke="#FFF" strokeWidth={15} /><path d={d} stroke={INK} strokeWidth={8} strokeDasharray="22 17" /></g>;
};

/** The same lock sliced across, at the third pin: the cylinder is the disc. */
const Slice = ({ p, angle, keyed }: { p: P; angle: number; keyed: boolean }) => {
  const c = Math.cos(angle * RAD), s = Math.sin(angle * RAD), spin = (q: XZ[]): XZ[] => q.map(([x, z]) => [x * c + z * s, -x * s + z * c]);
  const disc = range(72).map((i): XZ => [EDGE * Math.cos((i / 72) * TAU), EDGE * Math.sin((i / 72) * TAU)]);
  const t = Math.asin(17 / 38), shell: XZ[] = [...range(61).map((i): XZ => { const a = mix(Math.PI / 2 + t, TAU + Math.PI / 2 - t, i / 60); return [38 * Math.cos(a), 38 * Math.sin(a)]; }), [17, ROOF + 5], [-17, ROOF + 5]];
  const z = keyed ? RIGHT[2] : REST, split = z + LENGTH[2];
  return (
    <g strokeLinejoin="round">
      <Solid p={p} poly={shell} y0={-22} y1={0} c={HOUSING} />
      <path d={face(p, disc.map(([x, y]) => [x * 1.03, y * 1.03]), 0)} fill={INK} />
      <path d={face(p, disc, 0)} fill={PLUG.front} />
      <path d={face(p, box(-6, 6, EDGE - 1, ROOF), 0)} fill={HOLE} />
      <path d={face(p, spin([[-6, REST - 1], [6, REST - 1], [6, 25.4], [0, 26], [-6, 25.4]]), 0)} fill={HOLE} />
      <path d={face(p, spin(box(-3.4, 3.4, -20, 8)), 0)} fill={HOLE} />
      {keyed && <Solid p={p} poly={spin(box(-2.4, 2.4, -19, z))} y0={0} y1={2} c={BRASS} w={3} />}
      <Solid p={p} poly={spin([[-2, z], [2, z], [R, z + CONE], [R, split - 0.6], [-R, split - 0.6], [-R, z + CONE]])} y0={0} y1={2} c={LOWER} w={3} />
      <Spring p={p} x={0} z0={split + DRIVER} z1={ROOF} />
      <Solid p={p} poly={box(-R, R, split + 0.4, split + DRIVER)} y0={0} y1={2} c={UPPER} w={3} />
    </g>
  );
};

/* ---------- page furniture ---------- */

const Page = ({ children }: { children: ReactNode }) => <div className="iso" data-theme="light" style={{ position: "absolute", inset: 0 }}><Canvas>{children}</Canvas></div>;
/** A luggage-label heading, hung from the left margin. */
const Label = ({ o, color = TEAL, children, y = 262, w }: { o: number; color?: string; children: string; y?: number; w: number }) => (
  <g opacity={o} transform={`translate(${(1 - o) * -60} 0)`}>
    <path d={`M80 ${y - 58} h${w} l40 58 l-40 58 h${-w} z`} fill={color} />
    <circle cx={80 + w + 6} cy={y} r={11} fill={BG} />
    <text x={112} y={y + 28} fontSize={82} fontWeight={800} fill="#FFF">{children}</text>
  </g>
);

/* ---------- scenes ---------- */

const Split = () => {
  const f = useCurrentFrame(), cue = useCue(), q = useProgress();
  const at = cue("cut"), open = q(at, 9), p = camera(0, 21, mix(8.6, 9.6, smooth(f, 0, at)), 540, 770);
  return (
    <Page>
      <Label o={q(cue("two") - 3, 10)} w={505}>two pieces</Label>
      {X.map((x, i) => {
        const z = REST + 1.6 * Math.sin(f / 11 + i * 0.9), cut = z + LENGTH[i];
        const pair = (a: Paint, b: Paint, o: number) => <g opacity={o}><Rod p={p} x={x} z0={z - open * 5} z1={cut - open * 5} c={a} tip /><Rod p={p} x={x} z0={cut + open * 9} z1={cut + open * 9 + DRIVER} c={b} /></g>;
        return <g key={x}>{open < 1 && <g>{pair(PLAIN, PLAIN, 1)}</g>}{open > 0 && pair(LOWER, UPPER, open)}</g>;
      })}
    </Page>
  );
};

const Row = () => {
  const f = useCurrentFrame(), cue = useCue(), q = useProgress();
  const back = smooth(f, cue("cylinder") - 8, cue("key") + 4), p = camera(mix(0, -28, back), 20, mix(5.8, 5.4, back), 540, 855);
  const push = smooth(f, cue("push") - 8, cue("down") + 4);
  return (
    <Page>
      <Label o={q(cue("five") - 3, 10) * (1 - q(cue("cylinder") - 12, 8))} w={430}>five pins</Label>
      <Label o={q(cue("cylinder") - 2, 10)} w={565} color="#34528F">the cylinder</Label>
      <Section p={p} cuts={RIGHT} shift={mix(150, 104, smooth(f, cue("cylinder"), cue("goes")))} drop={(1 - push) * 7 + 0.8 * Math.sin(f / 6) * (1 - push)} lit={q(cue("cylinder") - 2, 10) * (0.7 + 0.3 * Math.sin(f / 6))} />
    </Page>
  );
};

const Blocked = () => {
  const f = useCurrentFrame(), cue = useCue(), q = useProgress();
  const cut = q(cue("Half") - 8, 12), p = camera(0, 20, mix(5.5, 5.8, smooth(f, 0, cue("Half"))), 540, 860);
  const e = camera(0, 21, 5.8, 540, 850), try_ = f > cue("cannot") - 6 ? 1.5 * Math.sin((f - cue("cannot")) * 0.75) : 0;
  return (
    <Page>
      <g opacity={1 - cut}><Section p={p} /><EdgeLine p={p} o={q(cue("across") - 2, 10)} /></g>
      <g opacity={cut}><Slice p={e} angle={try_} keyed={false} /></g>
      <Label o={q(cue("upper") - 3, 10) * (1 - q(cue("Half") - 12, 8))} w={515} color={RED}>in the way</Label>
      <Label o={cut * (1 - q(cue("cannot") - 12, 8))} w={570}>seen end-on</Label>
      <Label o={q(cue("cannot") - 3, 10)} w={395} color={RED}>blocked</Label>
    </Page>
  );
};

const Fits = () => {
  const f = useCurrentFrame(), cue = useCue(), q = useProgress();
  const go = smooth(f, cue("slide") - 6, cue("lands") - 2), p = camera(-28, 20, 5.4, 540, 855);
  return (
    <Page>
      <Section p={p} cuts={RIGHT} shift={mix(106, 0, go)} />
      <EdgeLine p={p} o={mix(0.35, 1, q(cue("lands") - 2, 8))} />
      <Label o={q(cue("right") - 3, 10) * (1 - q(cue("lands") - 12, 8))} w={580} color="#8A5C00">the right key</Label>
      <Label o={q(cue("lands") - 2, 10)} w={510}>all lined up</Label>
    </Page>
  );
};

const Turns = () => {
  const f = useCurrentFrame(), cue = useCue(), q = useProgress();
  const angle = 96 * smooth(f, cue("turns") - 3, cue("halves") + 6), p = camera(0, 21, mix(5.8, 6, smooth(f, 0, 150)), 540, 850);
  return (
    <Page>
      <Slice p={p} angle={angle} keyed />
      <Label o={q(cue("Nothing") + 2, 10) * (1 - q(cue("turns") - 10, 8))} w={475}>way clear</Label>
      <Label o={q(cue("turns") - 1, 10)} w={380}>it turns</Label>
    </Page>
  );
};

const Wrong = () => {
  const f = useCurrentFrame(), cue = useCue(), q = useProgress();
  const swap = q(cue("One") - 6, 12), p = camera(-28, 20, 5.4, 540, 855), z = camera(-8, -6, mix(17, 19, smooth(f, cue("One"), cue("millimeters"))), 540, 800);
  const marks = [...(f > cue("high") - 3 ? [1] : []), ...(f > cue("low") - 3 ? [3] : [])];
  const step = 1.1 * smooth(f, cue("steps") - 14, cue("steps") + 8), cuts = RIGHT.map((h, i) => (i === 2 ? h - step * 2.6 : h));
  const [, hi] = k.iso([0, 2, RIGHT[2]], z), [mx, lo] = k.iso([0, 2, RIGHT[2] - 2.86], z), on = q(cue("steps") + 2, 10);
  return (
    <Page>
      <g opacity={1 - swap}><Section p={p} cuts={WRONG} shift={mix(40, 0, smooth(f, 0, cue("leaves") + 4))} marks={marks} /><EdgeLine p={p} o={0.9} /></g>
      {swap > 0 && <g opacity={swap}>
        <Key p={z} cuts={cuts} />
        <g opacity={on} stroke={RED} strokeWidth={9} strokeLinecap="round"><path d={`M${mx - 130} ${hi} H${mx + 295} M${mx - 40} ${lo} H${mx + 295}`} strokeDasharray="20 16" /><path d={`M${mx + 262} ${hi - 90} V${hi - 14} m-20 -22 l20 22 l20 -22 M${mx + 262} ${lo + 90} V${lo + 14} m-20 22 l20 -22 l20 22`} fill="none" /></g>
        <text x={540} y={1240} textAnchor="middle" fontSize={50} fontWeight={800} fill={INK}>one step, magnified</text>
      </g>}
      <Label o={q(cue("wrong") - 3, 10) * (1 - swap)} w={500} color={RED}>wrong key</Label>
      <Label o={q(cue("038") - 3, 10)} w={425} color={RED}>0.38 mm</Label>
    </Page>
  );
};

const Heights = () => {
  const f = useCurrentFrame(), cue = useCue(), q = useProgress();
  const p = camera(-28, -6, 5.9, 540, 760 + 10 * Math.sin(f / 18)), sub = q(cue("Subscribe") - 3, 12), from = cue("list");
  return (
    <Page>
      <Label o={q(from - 3, 10) * (1 - q(cue("Subscribe") - 12, 8))} w={690}>a list of heights</Label>
      <text x={540} y={390 + (1 - sub) * 40} opacity={sub} textAnchor="middle" fontSize={186} fontWeight={800} fill={TEAL} letterSpacing="-0.03em">Subscribe</text>
      <Key p={p} />
      {X.map((x, i) => {
        const o = q(from + i * 5, 12), [cx, foot] = k.iso([x, 3, -19], p), top = k.iso([x, 3, RIGHT[i]], p)[1];
        // The bar under each cut is as long as the metal left there, at two and a half times the size.
        const size = (foot - top) * 2.5 * o;
        return <g key={x}><path d={`M${cx} ${foot - 4} V${top + 6}`} stroke={LOWER.dark} strokeWidth={14} opacity={o} /><rect x={cx - 34} y={1235 - size} width={68} height={size} rx={8} fill={LOWER.front} stroke={INK} strokeWidth={o > 0 ? 5 : 0} /></g>;
      })}
    </Page>
  );
};

export const scenes = [Split, Row, Blocked, Fits, Turns, Wrong, Heights];
