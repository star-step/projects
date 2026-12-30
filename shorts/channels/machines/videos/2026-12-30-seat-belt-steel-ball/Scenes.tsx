import { Children, isValidElement, type ReactNode } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import * as k from "../../../../skills/anatomy/kit/iso-kit";
import "../../../../skills/anatomy/kit/iso.css";
import { Canvas, useCue, useProgress } from "../../../../src/kit";

type P = k.Projection;
type XZ = [number, number];
type Paint = { front: string; light: string; dark: string };
const TAU = Math.PI * 2, RAD = Math.PI / 180;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const smooth = (frame: number, from: number, to: number) => interpolate(frame, [from, to], [0, 1], { ...clamp, easing: (t) => t * t * (3 - 2 * t) });

const INK = "#152033", BG = "#E8EFF8", MUTED = "#5D6B82", BALL = "#CF4A0A", LEVER_INK = "#0B6E78", FLY_INK = "#7A2FA0";
const STEEL: Paint = { front: "#CBD4E0", light: "#F4F7FB", dark: "#9AA7B9" };
const HOUSING: Paint = { front: "#DCE4EE", light: "#FBFCFE", dark: "#B3BFCE" };
const BACK: Paint = { front: "#C3CEDC", light: "#EDF2F8", dark: "#9DABBD" };
const WEB: Paint = { front: "#34425A", light: "#5A6B88", dark: "#26324A" };
const LEVER: Paint = { front: "#19A3AF", light: "#7FDCE2", dark: "#0B6E78" };
const FLY: Paint = { front: "#A85BD0", light: "#D9B2EE", dark: "#7A2FA0" };
const SEAT: Paint = { front: "#B4C0D1", light: "#E3EAF3", dark: "#8E9CB1" };
const PILLAR: Paint = { front: "#D3DCE8", light: "#F5F8FC", dark: "#AFBBCB" };
const CAR: Paint = { front: "#7F90AA", light: "#C6D1E0", dark: "#66768F" };

/* ---------- camera and solids: x runs right, z is up, y runs toward the viewer ---------- */

type Shot = { x: number; z: number; scale: number; sy: number; sx?: number };
const camera = ({ x, z, scale, sy, sx = 540 }: Shot, azimuth = 62, elevation = 22): P => {
  const base: P = { origin: [0, 0], scale, azimuth, elevation };
  const [a, b] = k.iso([x, 15, z], base);
  return { ...base, origin: [sx - a, sy - b] };
};
const between = (a: Shot, b: Shot, t: number): Shot =>
  ({ x: mix(a.x, b.x, t), z: mix(a.z, b.z, t), scale: a.scale * (b.scale / a.scale) ** t, sy: mix(a.sy, b.sy, t) });
const line = (p: P, pts: k.Point3[], closed = false) => k.pathOf(pts.map((q) => k.iso(q, p)), closed);
const hex = (c: string, i: number) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
const blend = (a: string, b: string, t: number) => `rgb(${[0, 1, 2].map((i) => Math.round(mix(hex(a, i), hex(b, i), t))).join(",")})`;
const area = (poly: XZ[]) => poly.reduce((s, [x, z], i) => { const [u, w] = poly[(i + 1) % poly.length]; return s + x * w - u * z; }, 0);

/** An outline in the x-z plane, given thickness from y0 (back) to y1 (front). */
const Prism = ({ p, poly, y0, y1, c, w = 3 }: { p: P; poly: XZ[]; y0: number; y1: number; c: Paint; w?: number }) => {
  const [vx] = k.towardViewer(p), e = (p.elevation ?? 30) * RAD, turn = Math.sign(area(poly)), n = poly.length;
  const normals = poly.map(([x, z], i) => { const [u, v] = poly[(i + 1) % n], l = Math.hypot(u - x, v - z) || 1; return [((v - z) / l) * turn, (-(u - x) / l) * turn]; });
  const sides = poly.flatMap(([x, z], i) => {
    const [nx, nz] = normals[i], [u, v] = poly[(i + 1) % n];
    if (nx * vx * Math.cos(e) + nz * Math.sin(e) <= 0.001) return [];
    return [{ i, depth: k.depthOf([(x + u) / 2, y0, (z + v) / 2], p), d: line(p, [[x, y0, z], [u, y0, v], [u, y1, v], [x, y1, z]], true), color: blend(c.dark, c.light, Math.max(0, Math.min(1, 0.15 + 0.85 * nz))) }];
  }).sort((a, b) => a.depth - b.depth);
  const front = line(p, poly.map(([x, z]) => [x, y1, z]), true);
  const creases = poly.flatMap(([x, z], i) => {
    const a = normals[(i + n - 1) % n], b = normals[i];
    const seen = [a, b].some(([nx, nz]) => nx * vx * Math.cos(e) + nz * Math.sin(e) > 0.001);
    return seen && a[0] * b[0] + a[1] * b[1] < 0.8 ? [line(p, [[x, y0, z], [x, y1, z]])] : [];
  });
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d={sides.map((s) => s.d).join("") + front} fill={INK} stroke={INK} strokeWidth={w * 2} />
      {sides.map((s) => <path key={s.i} d={s.d} fill={s.color} stroke={s.color} strokeWidth={2.2} />)}
      <path d={creases.join("")} stroke={INK} strokeWidth={w * 0.6} fill="none" opacity={0.7} />
      <path d={front} fill={c.front} stroke={INK} strokeWidth={w} />
    </g>
  );
};
const circle = (cx: number, cz: number, r: number, n = 56): XZ[] => range(n).map((i) => [cx + r * Math.cos((i / n) * TAU), cz + r * Math.sin((i / n) * TAU)]);
const box = (x: number, z: number, w: number, h: number, r = 0): XZ[] => r === 0 ? [[x, z], [x + w, z], [x + w, z + h], [x, z + h]]
  : ([[x + w - r, z + r, -90], [x + w - r, z + h - r, 0], [x + r, z + h - r, 90], [x + r, z + r, 180]] as const).flatMap(([a, b, from]) => range(7).map((i): XZ => { const t = (from + i * 15) * RAD; return [a + r * Math.cos(t), b + r * Math.sin(t)]; }));
const outlineOf = (p: P, poly: XZ[], y: number) => line(p, poly.map(([x, z]) => [x, y, z]), true);

/* ---------- the reel ---------- */

const HUB: XZ = [0, 62], TEETH = 16, STEP = 360 / TEETH, ROLL = 26;
const PIVOT: XZ = [46, 0], BOWL: XZ = [2, 3], TRACK = 17, R = 9;

/** Ratchet wheel. The steep side of each tooth leads as the belt pulls out (counterclockwise). */
const wheel = (turn: number): XZ[] => range(TEETH).flatMap((i) => ([[33, 0], [40, 0.93], [33, 1]] as const).map(([r, f]): XZ => {
  const a = (turn + (i + f) * STEP) * RAD;
  return [HUB[0] + r * Math.cos(a), HUB[1] + r * Math.sin(a)];
}));
/** Turn at which a steep tooth side meets the catch. */
const CAUGHT = 277.4 - 0.93 * STEP - 180;
/** Turn at which the weight on the wheel meets a tooth of the fixed ring. */
const HELD = 138;
const RING: XZ[] = (() => {
  const inner = range(6).flatMap((i) => { const a = 171.5 + (i - 3) * STEP; return ([[44, 0], [49.5, STEP]] as const).map(([r, d]): XZ => [HUB[0] + r * Math.cos((a + d) * RAD), HUB[1] + r * Math.sin((a + d) * RAD)]); });
  const from = 171.5 - 3 * STEP, to = 171.5 + 3 * STEP;
  const outer = range(25).map((i): XZ => { const a = mix(to, from, i / 24) * RAD; return [HUB[0] + 57 * Math.cos(a), HUB[1] + 57 * Math.sin(a)]; });
  return [...inner, ...outer];
})();

/** Ball centre when it has rolled `phi` degrees up its cup; positive is toward the front of the car, on the left. */
const ballAt = (phi: number): XZ => [BOWL[0] - TRACK * Math.sin(phi * RAD), BOWL[1] - TRACK * Math.cos(phi * RAD)];
/** Lever tilt, in radians, with its straight underside resting on the ball. */
const tilt = (phi: number) => {
  const [x, z] = ballAt(phi), u = PIVOT[0] - x, v = z - PIVOT[1];
  return Math.atan2(v, u) + Math.asin(R / Math.hypot(u, v));
};
const lever = (phi: number): XZ[] => {
  const a = tilt(phi), c = Math.cos(a), s = Math.sin(a);
  return ([[-5, 0], [66, 0], [66, 4], [44.5, 5], [42.5, 25], [40.5, 25], [32, 5], [-5, 6]] as XZ[]).map(([u, v]) => [PIVOT[0] - (u * c - v * s), PIVOT[1] + u * s + v * c]);
};
const CUP: XZ[] = [
  [-33, -33], [54, -33], [54, -1], [50, 5], [42, 5], [38, -1], [38, -20], [30, -20], [30, -8],
  ...range(25).map((i): XZ => { const a = mix(65, -65, i / 24) * RAD; return [BOWL[0] + 26 * Math.sin(a), BOWL[1] - 26 * Math.cos(a)]; }), [-33, -8],
];
const flyweight = (turn: number, out: number): XZ[] => {
  const at = (x: number, z: number): XZ => { const c = Math.cos(turn * RAD), s = Math.sin(turn * RAD); return [HUB[0] + x * c - z * s, HUB[1] + x * s + z * c]; };
  const a = mix(100, 57, out) * RAD, c = Math.cos(a), s = Math.sin(a);
  return ([[-7, -5], [2, -6], [18, -5], [30, -1], [30, 1.5], [16, 5], [0, 5.5], [-7, 4]] as XZ[]).map(([l, w]) => at(24 + l * c - w * s, l * s + w * c));
};

const Ball = ({ p, phi, glow = 0 }: { p: P; phi: number; glow?: number }) => {
  const [x, z] = ballAt(phi), [cx, cy] = k.iso([x, 15, z], p), r = R * p.scale * Math.sqrt(1.6);
  return (
    <g>
      {glow > 0 && <circle cx={cx} cy={cy} r={r * (1 + 0.35 * glow)} fill="none" stroke={BALL} strokeWidth={8} opacity={1 - glow} />}
      <radialGradient id="ball" cx="36%" cy="30%" r="75%"><stop offset="0" stopColor="#FFE3CF" /><stop offset="0.25" stopColor="#F98A45" /><stop offset="0.7" stopColor="#DE5510" /><stop offset="1" stopColor="#9C3303" /></radialGradient>
      <circle cx={cx} cy={cy} r={r} fill="url(#ball)" stroke={INK} strokeWidth={4} />
    </g>
  );
};

/** The belt leaves the roll at its right side and runs straight up. `out` is its travel, in the drawing's units. */
const Belt = ({ p, out }: { p: P; out: number }) => {
  const u = p.scale * Math.sqrt(1.6) * Math.cos(22 * RAD), x = ROLL + 0.8;
  return (
    <g>
      <Prism p={p} poly={circle(HUB[0], HUB[1], ROLL)} y0={-10} y1={10} c={WEB} />
      <Prism p={p} poly={box(ROLL - 1.6, HUB[1], 2.4, 160)} y0={-10} y1={10} c={{ front: "#26324A", light: "#5A6B88", dark: "#40506C" }} />
      {[-7, 7].map((y) => <path key={y} d={line(p, [[x, y, HUB[1] + 160], [x, y, HUB[1]]])} stroke="#B9C6DA" strokeWidth={3} strokeDasharray={`${2.6 * u} ${2.6 * u}`} strokeDashoffset={out * u} />)}
      <path d={line(p, [[x, 0, HUB[1] + 160], [x, 0, HUB[1]]])} stroke="#F3F7FC" strokeWidth={5 * p.scale / 3} strokeDasharray={`${3 * u} ${17 * u}`} strokeDashoffset={out * u} />
    </g>
  );
};

type Works = { turn?: number; phi?: number; fly?: number; glow?: number; showFly?: boolean };
const Reel = ({ p, turn = CAUGHT + 9, phi = 0, fly = 0, glow = 0, showFly = false }: Works & { p: P }) => (
  <g>
    <Prism p={p} poly={box(-60, -36, 118, 154, 8)} y0={-20} y1={-15} c={BACK} />
    <Belt p={p} out={turn * RAD * ROLL} />
    <Prism p={p} poly={RING} y0={-15} y1={22} c={HOUSING} />
    <Prism p={p} poly={wheel(turn)} y0={12} y1={18} c={STEEL} />
    <path d={outlineOf(p, circle(...HUB, 28), 18)} fill="none" stroke="#93A1B5" strokeWidth={3} />
    {range(4).map((i) => { const a = (turn + 45 + i * 90) * RAD; return <path key={i} d={outlineOf(p, circle(HUB[0] + 18 * Math.cos(a), HUB[1] + 18 * Math.sin(a), 4.2, 24), 18)} fill="#8796AB" stroke={INK} strokeWidth={2.5} />; })}
    <Prism p={p} poly={circle(...HUB, 7, 32)} y0={18} y1={25} c={HOUSING} />
    <Prism p={p} poly={flyweight(turn, fly)} y0={18} y1={22} c={showFly ? FLY : STEEL} />
    <path d={outlineOf(p, circle(HUB[0] + 24 * Math.cos(turn * RAD), HUB[1] + 24 * Math.sin(turn * RAD), 2.2, 20), 22)} fill="#FFF" stroke={INK} strokeWidth={2.5} />
    <Prism p={p} poly={CUP} y0={-15} y1={15} c={HOUSING} />
    <Ball p={p} phi={phi} glow={glow} />
    <Prism p={p} poly={lever(phi)} y0={12} y1={18} c={LEVER} />
    <Prism p={p} poly={circle(PIVOT[0], PIVOT[1] + 2.5, 2.6, 20)} y0={18} y1={20} c={STEEL} w={2} />
  </g>
);

/* ---------- page furniture ---------- */

const Frame = ({ children, over, top = true }: { children: ReactNode; over?: ReactNode; top?: boolean }) => (
  <div className="iso" data-theme="light" style={{ position: "absolute", inset: 0 }}>
    <Canvas>{/* labels go over the fades at the edges, the drawing under them */}
      <defs>
        <linearGradient id="down" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={BG} stopOpacity="0" /><stop offset="1" stopColor={BG} /></linearGradient>
        <linearGradient id="up" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor={BG} stopOpacity="0" /><stop offset="1" stopColor={BG} /></linearGradient>
      </defs>
      {Children.toArray(children).filter((c) => !isLabel(c))}
      {top && <><rect x="0" y="0" width="1080" height="200" fill={BG} /><rect x="0" y="199" width="1080" height="120" fill="url(#up)" /></>}
      <rect x="0" y="1200" width="1080" height="101" fill="url(#down)" /><rect x="0" y="1300" width="1080" height="620" fill={BG} />
      {Children.toArray(children).filter(isLabel)}
      {over}
    </Canvas>
  </div>
);
const Txt = ({ x = 540, y, size, color = INK, o = 1, anchor = "middle", children }: { x?: number; y: number; size: number; color?: string; o?: number; anchor?: "start" | "middle" | "end"; children: ReactNode }) => (
  <text x={x} y={y} textAnchor={anchor} fontSize={size} fontWeight={800} fill={color} opacity={o} stroke={BG} strokeWidth={18} strokeLinejoin="round" paintOrder="stroke" style={{ letterSpacing: size > 90 ? "-0.02em" : 0 }}>{children}</text>
);
const Label = ({ p, to, x, y, at, until = 1e6, color = INK, children }: { p: P; to: k.Point3; x: number; y: number; at: number; until?: number; color?: string; children: string }) => {
  const q = useProgress(), o = q(at, 10) * (1 - q(until, 8));
  const [tx, ty] = k.iso(to, p), d = `M${x} ${y + (ty > y ? 18 : -54)} L${tx} ${ty}`;
  return <g opacity={o}><path d={d} stroke={BG} strokeWidth={17} strokeLinecap="round" /><path d={d} stroke={color} strokeWidth={7} strokeLinecap="round" /><circle cx={tx} cy={ty} r={12} fill={color} stroke="#FFF" strokeWidth={4} /><Txt x={x} y={y} size={66} color={color}>{children}</Txt></g>;
};
const isLabel = (c: ReactNode) => isValidElement(c) && c.type === Label;
/** The ball leaves its rest as the car slows, overshoots a little, and stays while the car keeps slowing. */
const climb = (frame: number, at: number, length = 22) => 57 * smooth(frame, at, at + length);

const WHOLE: Shot = { x: 0, z: 42, scale: 5.5, sy: 760 };
const CUP_SHOT: Shot = { x: 6, z: -6, scale: 8.8, sy: 960 };
const CATCH: Shot = { x: 6, z: 14, scale: 10.5, sy: 800 };

/* ---------- a seat, facing left, and a car ---------- */

const Strap = ({ p, pts, w }: { p: P; pts: k.Point3[]; w: number }) => (
  <g fill="none" strokeLinejoin="round" strokeLinecap="round">
    <path d={line(p, pts)} stroke={INK} strokeWidth={w + 7} /><path d={line(p, pts)} stroke="#40506C" strokeWidth={w} />
    <path d={line(p, pts)} stroke="#B9C6DA" strokeWidth={2.5} strokeDasharray="12 12" />
  </g>
);
const Seat = ({ p }: { p: P }) => (
  <g>
    <Prism p={p} poly={box(-42, -4, 74, 12, 3)} y0={-26} y1={26} c={PILLAR} />
    <Prism p={p} poly={[[14, 22], [34, 16], [54, 112], [50, 120], [40, 120], [34, 114]]} y0={-27} y1={27} c={SEAT} />
    <Prism p={p} poly={[[41, 124], [55, 124], [58, 146], [53, 150], [46, 150], [42, 146]]} y0={-15} y1={15} c={SEAT} />
    <Prism p={p} poly={box(-46, 8, 80, 22, 7)} y0={-29} y1={29} c={SEAT} />
    <Strap p={p} w={27} pts={[[62, 44, 146], [36, 17, 119], [14, -14, 33]]} />
    <Prism p={p} poly={box(8, 28, 10, 12, 2)} y0={-20} y1={-10} c={{ front: "#8593A8", light: "#C6D1E0", dark: "#66768F" }} />
    <Prism p={p} poly={box(66, -4, 22, 176, 3)} y0={36} y1={50} c={PILLAR} />
    <Strap p={p} w={24} pts={[[68, 51, 146], [77, 51, 26]]} />
    <Prism p={p} poly={circle(68, 146, 7, 28)} y0={50} y1={54} c={STEEL} />
    <Prism p={p} poly={box(64, 0, 26, 30, 3)} y0={50} y1={62} c={HOUSING} />
  </g>
);

const WHEELS = [-52, 50];
const Car = ({ p, roll, dip }: { p: P; roll: number; dip: number }) => {
  const lean = (poly: XZ[]): XZ[] => poly.map(([x, z]) => [x, z - dip * (0.5 - x / 170)]);
  const body = lean([[-88, 14], [88, 14], [90, 40], [84, 48], [60, 50], [36, 74], [-14, 76], [-42, 50], [-82, 42], [-90, 32]]);
  return (
    <g>
      {WHEELS.map((x) => <Prism key={x} p={p} poly={circle(x, 14, 14, 36)} y0={-30} y1={-18} c={WEB} />)}
      <Prism p={p} poly={body} y0={-28} y1={28} c={CAR} />
      <path d={outlineOf(p, lean([[-34, 51], [-10, 71], [6, 71], [6, 51]]), 28)} fill="#E8F1FA" stroke={INK} strokeWidth={3} />
      <path d={outlineOf(p, lean([[12, 51], [12, 71], [34, 70], [52, 51]]), 28)} fill="#E8F1FA" stroke={INK} strokeWidth={3} />
      {WHEELS.map((x) => (
        <g key={x}>
          <Prism p={p} poly={circle(x, 14, 14, 36)} y0={20} y1={31} c={WEB} />
          <path d={outlineOf(p, circle(x, 14, 7, 28), 31)} fill="#E3EAF3" stroke={INK} strokeWidth={2} />
          {range(3).map((i) => { const a = roll + (i * Math.PI) / 3; return <path key={i} d={line(p, [[x - 7 * Math.cos(a), 31, 14 - 7 * Math.sin(a)], [x + 7 * Math.cos(a), 31, 14 + 7 * Math.sin(a)]])} stroke={INK} strokeWidth={3} />; })}
        </g>
      ))}
    </g>
  );
};

/* ---------- scenes ---------- */

const Hidden = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const push = smooth(frame, 0, 130);
  const p = camera({ x: 18, z: 74, scale: mix(3.6, 3.8, push), sy: 790, sx: 470 }, 118, 20);
  const grow = q(4, 22), [bx, by] = k.iso([77, 62, 14], p);
  const cx = mix(bx, 735, grow), cy = mix(by, 985, grow), r = mix(20, 262, grow);
  const inner = camera({ x: 2, z: -9, scale: 13.5 * mix(0.1, 1, grow), sy: cy, sx: cx });
  return (
    <Frame top={false} over={<Txt y={300} size={118} color={BALL} o={q(cue("loose") - 3, 10)}>loose steel ball</Txt>}>
      <Seat p={p} />
      <clipPath id="lens"><circle cx={cx} cy={cy} r={r} /></clipPath>
      <circle cx={cx} cy={cy} r={r + 12} fill={INK} />
      <g clipPath="url(#lens)"><rect width="1080" height="1920" fill={BG} /><Reel p={inner} phi={13 * Math.sin(frame / 9)} glow={frame > cue("ball") ? ((frame - cue("ball")) / 30) % 1 : 0} /></g>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#FFF" strokeWidth={9} />
    </Frame>
  );
};

const Free = () => {
  const frame = useCurrentFrame(), cue = useCue();
  const p = camera(between({ ...CUP_SHOT, sy: 860 }, WHOLE, smooth(frame, cue("cup") + 6, cue("reel") + 4)));
  const go = Math.max(0, frame - cue("belt"));
  return (
    <Frame>
      <Reel p={p} phi={5 * Math.sin(frame / 8)} turn={CAUGHT + 9 + 62 * (1 - Math.cos(go / 17)) + frame * 0.05} />
      <Label p={p} to={[-26, 15, -24]} x={250} y={1250} at={cue("small")} until={cue("reel") - 8}>cup</Label>
      <Label p={p} to={[-14, 18, 84]} x={250} y={300} at={cue("reel")}>reel</Label>
      <Label p={p} to={[ROLL, 4, 112]} x={890} y={560} at={cue("belt")}>belt</Label>
    </Frame>
  );
};

const Brake = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const stop = cue("brakes"), long = cue("rolls") - stop + 24;
  const speed = 7, t = Math.min(1, Math.max(0, (frame - stop) / long));
  const way = speed * (Math.min(frame, stop) + long * (t - (t * t) / 2));
  const dip = 9 * smooth(frame, stop, stop + 10);
  const pc = camera({ x: 0, z: 38, scale: 2.75, sy: 390 }, 118, 20);
  const p = camera(CUP_SHOT);
  const phi = climb(frame, cue("keeps"), cue("rolls") + 12 - cue("keeps"));
  return (
    <Frame top={false}>
      <Reel p={p} phi={phi + 2 * Math.sin(frame / 7) * (1 - q(stop, 10))} />
      <rect width="1080" height="560" fill={BG} /><rect y="559" width="1080" height="90" fill="url(#up)" />
      <clipPath id="road"><rect width="1080" height="575" /></clipPath>
      <g clipPath="url(#road)">{range(9).map((i) => { const x = ((i * 60 + way) % 540) - 270; return <path key={i} d={line(pc, [[x, 46, 0], [x + 30, 46, 0]])} stroke="#93A1B5" strokeWidth={8} strokeLinecap="round" />; })}</g>
      <Car p={pc} roll={way / 14} dip={dip} />
      <Txt x={200} y={285} size={62} color={BALL} o={q(stop, 8)}>braking</Txt>
      <Label p={p} to={[ballAt(phi)[0] - 6, 15, ballAt(phi)[1] - 3]} x={215} y={1250} at={cue("ball")} color={BALL}>ball</Label>
    </Frame>
  );
};

const Lock = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const hit = cue("Locked"), up = smooth(frame, cue("lifts") - 4, cue("catch") + 4);
  const phi = mix(16, 57, up);
  const turn = CAUGHT - 1.1 * Math.max(0, hit - frame);
  const settle = frame >= hit ? 0.8 * Math.exp(-(frame - hit) / 4) * Math.sin((frame - hit) * 1.7) : 0;
  // Teeth slide past the catch until a steep side meets it, so the catch only closes for the last tooth.
  const close = smooth(frame, hit - 13, hit - 3);
  const p = camera(between(CATCH, WHOLE, smooth(frame, hit + 4, hit + 30)));
  const [hx, hy] = k.iso([5, 18, 26], p);
  return (
    <Frame over={<><Txt y={330} size={76} o={q(cue("toothed") - 2, 8) * (1 - q(hit - 9, 7))}>toothed wheel</Txt><Txt y={310} size={136} color={LEVER_INK} o={q(hit, 6)}>locked</Txt><Txt x={760} y={850} size={66} color={LEVER_INK} o={q(cue("catch"), 8) * (1 - q(hit - 4, 6))}>catch</Txt></>}>
      <Reel p={p} phi={mix(Math.min(phi, 30), 57, close)} turn={turn + settle} />
      {frame >= hit && frame < hit + 20 && <circle cx={hx} cy={hy} r={40 + (frame - hit) * 7} fill="none" stroke={LEVER_INK} strokeWidth={10} opacity={1 - (frame - hit) / 20} />}
      <Label p={p} to={[26, 18, 1]} x={830} y={1250} at={cue("lever")} until={cue("jamming")} color={LEVER_INK}>lever</Label>
    </Frame>
  );
};

/** Millimetres, to scale: a 47 mm belt beside a 25 mm limit. */
const Inch = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const p = camera({ x: 2, z: 6, scale: 9.7, sy: 915 }, 66, 18);
  const limit = q(cue("25") - 4, 14);
  const slip = 17 * interpolate(frame, [cue("lock"), cue("slip")], [0, 1], { ...clamp, easing: (t) => 1 - (1 - t) ** 3 });
  const u = p.scale * Math.sqrt(1.6) * Math.cos(18 * RAD);
  return (
    <Frame over={<>
      <Txt y={320} size={76} color={MUTED} o={q(cue("US") - 6, 10) * (1 - q(cue("25") - 14, 9))}>US safety test: 0.7 g</Txt>
      <Txt y={340} size={190} color={BALL} o={limit}>25 mm</Txt>
      <Txt y={425} size={64} o={q(cue("inch") - 6, 10)}>about an inch</Txt>
    </>}>
      <Prism p={p} poly={box(-40, -14, 72, 13.5, 3)} y0={2} y1={24} c={HOUSING} />
      <path d={line(p, [[-22, 13, -0.5], [25, 13, -0.5]])} stroke={INK} strokeWidth={12} strokeLinecap="round" />
      <Prism p={p} poly={box(-22, -0.5, 47, 56.5)} y0={12} y1={14} c={{ front: "#40506C", light: "#5A6B88", dark: "#26324A" }} />
      {[-18.5, 21.5].map((x) => <path key={x} d={line(p, [[x, 14, 56], [x, 14, 0]])} stroke="#B9C6DA" strokeWidth={4} strokeDasharray={`${2 * u} ${2 * u}`} strokeDashoffset={slip * u} />)}
      <path d={outlineOf(p, box(-22, 0, 47, 25 * limit), 14)} fill={BALL} opacity={0.5} />
      <path d={line(p, [[-22, 14, slip], [25, 14, slip]])} stroke="#FFF" strokeWidth={14} />
      <path d={line(p, [[-25, 15, 25], [25, 15, 25]])} stroke={BALL} strokeWidth={9} strokeLinecap="round" opacity={limit} />
      <Prism p={p} poly={box(-36, 0, 11, 34)} y0={11} y1={14} c={{ front: "#FFFFFF", light: "#FFFFFF", dark: "#B3BFCE" }} />
      {range(35).map((i) => <path key={i} d={line(p, [[-25, 14, i], [-25 - (i % 5 ? 3 : 5.5), 14, i]])} stroke={INK} strokeWidth={i % 5 ? 2.5 : 5} />)}
      {[0, 25].map((n) => { const [x, y] = k.iso([-33, 14, n], p); return <text key={n} x={x} y={y - 8} textAnchor="middle" fontSize={36} fontWeight={800} fill={n ? BALL : INK}>{n}</text>; })}
      <rect width="1080" height="440" fill={BG} /><rect y="439" width="1080" height="70" fill="url(#up)" />
    </Frame>
  );
};

const Yank = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const first = cue("locks"), again = cue("sudden") + 3, back = cue("That") - 14;
  const pull = (hit: number, length: number) => { const t = Math.min(1, Math.max(0, (frame - hit + length) / length)); return t * t; };
  const slow = 16, rewind = smooth(frame, back, back + 34);
  const turn = frame < back ? HELD - 150 * (1 - pull(first, 11)) : HELD - 150 * rewind + 150 * pull(again, slow);
  const fly = frame < back ? smooth(frame, first - 6, first) : 1 - smooth(frame, back, back + 10) + smooth(frame, again - 10, again);
  const p = camera(between(WHOLE, { x: -12, z: 62, scale: 7.9, sy: 740 }, smooth(frame, cue("second") - 6, cue("reel") + 6)));
  const shape = flyweight(turn, fly), arm = [0, 1].map((i) => shape.reduce((sum, v) => sum + v[i], 0) / shape.length);
  const hitAt = frame >= again ? again : first, since = frame - hitAt, [hx, hy] = k.iso([-46, 22, 70], p);
  const arrow = Math.max(q(cue("Yank") - 2, 6) * (1 - q(first + 10, 8)), q(again - slow, 6));
  const [ax, ay] = k.iso([ROLL, 0, 100], p), lift = 30 * Math.sin(frame / 3) * (since >= 0 && since < 60 ? 0 : 1);
  return (
    <Frame>
      <Reel p={p} turn={turn} fly={fly} showFly={frame >= cue("second") - 4} />
      <path d={`M${ax} ${ay + 130 - lift} V${ay - 60 - lift} m-42 48 l42 -52 l42 52`} fill="none" stroke={BALL} strokeWidth={20} strokeLinecap="round" strokeLinejoin="round" opacity={arrow} />
      {since >= 0 && since < 20 && <circle cx={hx} cy={hy} r={35 + since * 7} fill="none" stroke={FLY_INK} strokeWidth={10} opacity={1 - since / 20} />}
      <Label p={p} to={[2, 23, -12]} x={250} y={1255} at={cue("car") - 3} until={cue("second") - 10} color={BALL}>still</Label>
      <Label p={p} to={[arm[0], 22, arm[1]]} x={330} y={290} at={cue("sensor") - 4} color={FLY_INK}>second sensor</Label>
    </Frame>
  );
};

const Job = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const sub = cue("Subscribe"), go = cue("keep");
  const t = Math.max(0, frame - sub);
  const phi = frame < sub ? climb(frame, go, 26) + 3 * Math.sin(frame / 7) * (1 - q(go, 8)) : 57 * Math.cos(t / 11) * Math.exp(-t / 60) * (Math.cos(t / 11) < 0 ? 0.65 : 1);
  const p = camera(between(CUP_SHOT, { x: 4, z: 8, scale: 8.6, sy: 850 }, smooth(frame, sub - 6, sub + 20)));
  const on = q(sub - 3, 12);
  return (
    <Frame top={false} over={<>
      <Txt y={345} size={92} color={BALL} o={q(go - 4, 10) * (1 - q(sub - 13, 9))}>keep going</Txt>
      <g transform={`translate(0 ${(1 - on) * 40})`}><Txt y={350} size={186} color={BALL} o={on}>Subscribe</Txt></g>
      <Txt y={440} size={56} o={q(cue("small") - 4, 12)}>for the small parts</Txt>
    </>}>
      <Reel p={p} phi={phi} turn={CAUGHT} />
      <rect width="1080" height="470" fill={BG} /><rect y="469" width="1080" height="110" fill="url(#up)" />
    </Frame>
  );
};

export const scenes = [Hidden, Free, Brake, Lock, Inch, Yank, Job];
