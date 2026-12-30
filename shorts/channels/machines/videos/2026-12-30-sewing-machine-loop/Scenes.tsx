import type { ReactNode } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import * as k from "../../../../skills/anatomy/kit/iso-kit";
import "../../../../skills/anatomy/kit/iso.css";
import { Canvas, useCue, useProgress, useTiming } from "../../../../src/kit";

type P = k.Projection;
type XZ = [number, number];
type Paint = { front: string; light: string; dark: string };
const TAU = Math.PI * 2, RAD = Math.PI / 180;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const ease = (t: number) => { const c = clamp01(t); return c * c * (3 - 2 * c); };
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const smooth = (f: number, from: number, to: number) => ease((f - from) / (to - from));

const INK = "#2B1A24", BG = "#FBF3DC", TOP = "#D6246B", TOP_INK = "#BE1558", LOW = "#1F6FD0", LOW_INK = "#1757A8", FINGER_INK = "#8A4B00";
const HOOK: Paint = { front: "#CFC9C6", light: "#F6F2EE", dark: "#9C9391" };
const DISC: Paint = { front: "#B5ACA9", light: "#DDD6D2", dark: "#8A807E" };
const CASE: Paint = { front: "#EFE9E2", light: "#FFFDF8", dark: "#BDB2AA" };
const PLATE: Paint = { front: "#A79E9C", light: "#DCD6D2", dark: "#857B7A" };
const CLOTH_A: Paint = { front: "#F0D9A8", light: "#F9EBCB", dark: "#CDB079" };
const CLOTH_B: Paint = { front: "#E2C48A", light: "#F0D9A8", dark: "#BD9C60" };
const NEEDLE: Paint = { front: "#DAD5D3", light: "#FFFFFF", dark: "#8E8583" };
const FINGER: Paint = { front: "#F2A53A", light: "#FFD28A", dark: "#B87412" };
const THREAD: Paint = { front: "#3B86E0", light: "#8FBEF5", dark: "#1757A8" };

/* ---------- camera and solids: x runs right, z is up, y runs toward the viewer ---------- */

type Shot = { x: number; z: number; scale: number; sy: number; sx?: number; az?: number; el?: number };
const camera = ({ x, z, scale, sy, sx = 540, az = 64, el = 20 }: Shot): P => {
  const base: P = { origin: [0, 0], scale, azimuth: az, elevation: el };
  const [a, b] = k.iso([x, 0, z], base);
  return { ...base, origin: [sx - a, sy - b] };
};
const between = (a: Shot, b: Shot, t: number): Shot => ({
  x: mix(a.x, b.x, t), z: mix(a.z, b.z, t), scale: a.scale * (b.scale / a.scale) ** t, sy: mix(a.sy, b.sy, t), sx: mix(a.sx ?? 540, b.sx ?? 540, t),
  az: mix(a.az ?? 64, b.az ?? 64, t), el: mix(a.el ?? 20, b.el ?? 20, t),
});
const line = (p: P, pts: k.Point3[], closed = false) => k.pathOf(pts.map((q) => k.iso(q, p)), closed);
const hex = (c: string, i: number) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
const blend = (a: string, b: string, t: number) => `rgb(${[0, 1, 2].map((i) => Math.round(mix(hex(a, i), hex(b, i), t))).join(",")})`;
const area = (poly: XZ[]) => poly.reduce((s, [x, z], i) => { const [u, w] = poly[(i + 1) % poly.length]; return s + x * w - u * z; }, 0);

/** An outline in the x-z plane, given thickness from y0 (back) to y1 (front). */
const Prism = ({ p, poly, y0, y1, c, w = 3 }: { p: P; poly: XZ[]; y0: number; y1: number; c: Paint; w?: number }) => {
  const [vx] = k.towardViewer(p), e = (p.elevation ?? 30) * RAD, turn = Math.sign(area(poly)), n = poly.length;
  const sides = poly.flatMap(([x, z], i) => {
    const [u, v] = poly[(i + 1) % n], l = Math.hypot(u - x, v - z) || 1;
    const nx = ((v - z) / l) * turn, nz = (-(u - x) / l) * turn;
    if (nx * vx * Math.cos(e) + nz * Math.sin(e) <= 0.001) return [];
    return [{ i, depth: k.depthOf([(x + u) / 2, y0, (z + v) / 2], p), d: line(p, [[x, y0, z], [u, y0, v], [u, y1, v], [x, y1, z]], true), color: blend(c.dark, c.light, clamp01(0.15 + 0.85 * nz)) }];
  }).sort((a, b) => a.depth - b.depth);
  const front = line(p, poly.map(([x, z]) => [x, y1, z]), true);
  return (
    <g strokeLinejoin="round">
      <path d={sides.map((s) => s.d).join("") + front} fill={INK} stroke={INK} strokeWidth={w * 2} />
      {sides.map((s) => <path key={s.i} d={s.d} fill={s.color} stroke={s.color} strokeWidth={2} />)}
      <path d={front} fill={c.front} stroke={INK} strokeWidth={w} />
    </g>
  );
};
const circle = (r: number, n = 64): XZ[] => range(n).map((i) => [r * Math.cos((i / n) * TAU), r * Math.sin((i / n) * TAU)]);
const box = (x: number, z: number, w: number, h: number): XZ[] => [[x, z], [x + w, z], [x + w, z + h], [x, z + h]];
/** Clockwise from the top, as the hook turns. */
const polar = (r: number, deg: number): XZ => [r * Math.sin(deg * RAD), r * Math.cos(deg * RAD)];
const face = (p: P, poly: XZ[], y: number) => line(p, poly.map(([x, z]) => [x, y, z]), true);

/* ---------- the mechanism. One stitch is u = 0 to 1; the needle is lowest at 0.5 ---------- */

const CASE_R = 18, TIP_R = 27, HOLE = 33, MID = 39, CLOTH_TOP = 42, PITCH = 9, STROKE = 34;
const CATCH = 0.575, LETGO = CATCH + 225 / 720, NOTCH = -52 + 360;
const eyeAt = (u: number) => 23 + (STROKE / 2) * (1 + Math.cos(u * TAU));
/** The hook turns twice for each needle stroke, and its point is at the top as it catches the loop. */
const hookAt = (u: number) => (u - CATCH) * 720;
const feed = (u: number) => { const f = u - Math.floor(u); return PITCH * ease(f / 0.2); };

const caseOutline: XZ[] = range(360).map((i) => { const a = i, d = Math.abs(a - NOTCH); return polar(d < 11 ? 13.2 : CASE_R, a); });
const hookOutline: XZ[] = [
  ...range(43).map((i) => polar(mix(TIP_R, 28.5, ease(i / 6)), -i * 5)),
  ...range(43).map((i) => polar(mix(22, TIP_R - 0.4, ease((i - 34) / 8)), -(42 - i) * 5)),
];
const spin = (poly: XZ[], deg: number): XZ[] => { const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD); return poly.map(([x, z]) => [x * c + z * s, -x * s + z * c]); };

/** A bar fixed to the machine, its tip resting in the notch without filling it. */
const along = (r: number, side: number): XZ => { const [x, z] = polar(r, NOTCH), [a, b] = polar(side, NOTCH + 90); return [x + a, z + b]; };
const FINGER_SHAPE: XZ[] = [along(16, -1.2), along(16, 1.2), along(26, 1.8), along(33, 2.4), [-52, 23.5], [-52, 18], along(31, -2.4), along(26, -1.8)];

/** Where the far end of the loop is: on the hook, then slipping around the case, then up the hole. */
const loopEnd = (u: number): XZ => {
  const f = u - Math.floor(u);
  if (f <= LETGO) return polar(TIP_R - 0.6, hookAt(f) - 7 * ease((f - CATCH) / 0.02));
  const t = (f - LETGO) / (1 - LETGO), a = 218 + 122 * clamp01(t / 0.72);
  const near = Math.abs(a - NOTCH), rim = mix(14.4, CASE_R + 0.8, ease((near - 7.6) / 2.2));
  const [x, z] = polar(mix(TIP_R - 0.6, rim, ease(t / 0.3)), a), up = ease((t - 0.72) / 0.28);
  return [mix(x, 0, up), mix(z, MID, up)];
};
/** One side of the loop, bent over the face (or the back) of the case where it crosses it. */
const limb = (from: k.Point3, to: XZ, y: number): k.Point3[] => range(41).map((i) => {
  const t = i / 40, x = mix(from[0], to[0], t), z = mix(from[2], to[1], t);
  return [x, mix(mix(from[1], 0, Math.min(1, t * 3)), y, ease((23.5 - Math.hypot(x, z)) / 5)), z];
});

const Thread = ({ p, pts, color, w = 11, o = 1 }: { p: P; pts: k.Point3[]; color: string; w?: number; o?: number }) => {
  const d = line(p, pts);
  return <g fill="none" strokeLinejoin="round" strokeLinecap="round" opacity={o}><path d={d} stroke={INK} strokeWidth={w + 5} /><path d={d} stroke={color} strokeWidth={w} /><path d={d} stroke="#FFF" strokeWidth={w * 0.3} strokeDasharray={`${w * 0.5} ${w * 1.3}`} opacity={0.55} /></g>;
};

const Bobbin = ({ p, turn, y = 6 }: { p: P; turn: number; y?: number }) => (
  <g>
    <path d={face(p, circle(12.6), y)} fill="#6E6260" stroke={INK} strokeWidth={3} />
    <path d={face(p, circle(11.4), y)} fill={LOW} stroke={INK} strokeWidth={2.5} />
    {[10, 8.3, 6.6].map((r) => <path key={r} d={face(p, circle(r), y)} fill="none" stroke="#8FBEF5" strokeWidth={3} strokeDasharray="26 12" strokeDashoffset={turn * r} />)}
    <path d={face(p, circle(5), y)} fill="#F6F2EE" stroke={INK} strokeWidth={3} />
    {range(3).map((i) => { const [x, z] = polar(3, turn * 20 + i * 120); return <path key={i} d={face(p, circle(0.8, 14).map(([a, b]) => [a + x, b + z]), y)} fill={INK} />; })}
  </g>
);

type Lit = { finger?: number; ghost?: number; w?: number };
const Works = ({ p, u, finger = 0, ghost = 0, w = 11 }: Lit & { p: P; u: number }) => {
  const f = u - Math.floor(u), eye = eyeAt(u), shift = feed(u), hook = hookAt(u);
  const caught = f >= CATCH, below = eye < HOLE;
  const end = loopEnd(u);
  const start: k.Point3 = [0, 0.8, Math.min(eye, MID)];
  const back: k.Point3 = [0, -0.8, MID];
  const tight = ease((f - 0.93) / 0.07);
  // Slack behind the rising needle, before the hook arrives.
  const slack = 8 * ease((f - 0.5) / 0.035);
  const last = -shift;
  const stitches = range(9).map((i) => last - i * PITCH);
  const red: k.Point3[] = stitches.flatMap((x, i): k.Point3[] => i === 0 ? [[x, 0.4, MID], [x, 0.4, CLOTH_TOP + 0.5]] : [[x + 0.9, 0.4, CLOTH_TOP + 0.5], [x + 0.4, 0.4, MID], [x - 0.4, 0.4, MID], [x - 0.9, 0.4, CLOTH_TOP + 0.5]]);
  const blue: k.Point3[] = stitches.flatMap((x): k.Point3[] => [[x + 1.2, 0.4, 35.8], [x + 0.4, 0.4, MID - 0.6], [x - 0.4, 0.4, MID - 0.6], [x - 1.2, 0.4, 35.8]]);
  const lead: k.Point3[] = [[4, 6.5, 9], [0.5, 6.5, 17], [-1.2, 1, 24], [-1.2, 0.6, HOLE], [mix(-1.2, 0, tight), 0.4, mix(35.8, MID - 0.6, tight)]];
  const taut: k.Point3[] = [[last, 0.4, CLOTH_TOP + 0.5]];
  return (
    <g>
      <Prism p={p} poly={circle(6, 32)} y0={-34} y1={-12} c={DISC} />
      <Prism p={p} poly={spin([...circle(21)], hook)} y0={-12} y1={-9} c={DISC} />
      {caught && <Thread p={p} pts={limb(back, end, -7.5)} color={TOP} w={w} />}
      {!caught && below && <Thread p={p} pts={[[0, 0, eye], [0, -slack * 0.7, eye + 1.5], [0, -slack, eye + 4], [0, -slack * 0.4, eye + 8], [0, 0, MID]]} color={TOP} w={w} />}
      <Prism p={p} poly={spin(hookOutline, hook)} y0={-6} y1={-1.8} c={HOOK} />
      <Prism p={p} poly={caseOutline} y0={-6} y1={6} c={CASE} />
      <Bobbin p={p} turn={u * 1.2} />
      {ghost > 0 && <path d={line(p, limb(back, end, -7.5))} fill="none" stroke={TOP} strokeWidth={w * 0.8} strokeDasharray="4 22" strokeLinecap="round" opacity={ghost} />}
      <Prism p={p} poly={FINGER_SHAPE} y0={-1} y1={4} c={finger > 0.5 ? FINGER : PLATE} />
      <Prism p={p} poly={box(-100, HOLE, 98, 2.5)} y0={-22} y1={0} c={PLATE} />
      <Prism p={p} poly={box(2, HOLE, 78, 2.5)} y0={-22} y1={0} c={PLATE} />
      <Prism p={p} poly={box(-100, 36, 180, 3)} y0={-22} y1={0} c={CLOTH_B} />
      <Prism p={p} poly={box(-100, 39, 180, 3)} y0={-22} y1={0} c={CLOTH_A} />
      <Thread p={p} pts={blue} color={LOW} w={w} />
      <Thread p={p} pts={lead} color={LOW} w={w} />
      <Thread p={p} pts={red} color={TOP} w={w} />
      <Thread p={p} pts={[...taut, [0, 0.4, below || caught ? CLOTH_TOP + 0.5 : eye], ...(below || caught ? [[0, 0.4, MID] as k.Point3] : [])]} color={TOP} w={w} />
      <Prism p={p} poly={[[0, eye - 4], [1.1, eye - 1.5], [1.1, eye + 34], [2.4, eye + 37], [2.4, 150], [-2.4, 150], [-2.4, eye + 37], [-1.1, eye + 34], [-1.1, eye - 1.5]]} y0={-0.6} y1={0.6} c={NEEDLE} />
      <path d={line(p, [[0, 0.7, eye - 0.7], [0, 0.7, eye + 0.7]])} stroke={INK} strokeWidth={p.scale * 1.1} strokeLinecap="round" />
      <Thread p={p} pts={[[0, 0.8, eye], [0, 0.9, 150]]} color={TOP} w={w * 0.75} />
      {caught && <Thread p={p} pts={[...(eye > MID ? [[0, 0.8, eye] as k.Point3] : []), ...limb(start, end, 7.5)]} color={TOP} w={w} />}
      {caught && f < LETGO && <circle cx={k.iso([end[0], -1.8, end[1]], p)[0]} cy={k.iso([end[0], -1.8, end[1]], p)[1]} r={w * 0.8} fill={TOP} stroke={INK} strokeWidth={3} />}
    </g>
  );
};

/* ---------- page furniture ---------- */

const Frame = ({ children, over, top = true }: { children: ReactNode; over?: ReactNode; top?: boolean }) => (
  <div className="iso" data-theme="light" style={{ position: "absolute", inset: 0 }}>
    <Canvas>
      <defs>
        <linearGradient id="down" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={BG} stopOpacity="0" /><stop offset="1" stopColor={BG} /></linearGradient>
        <linearGradient id="up" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor={BG} stopOpacity="0" /><stop offset="1" stopColor={BG} /></linearGradient>
      </defs>
      {children}
      <rect width="1080" height={top ? 380 : 160} fill={BG} /><rect y={top ? 379 : 159} width="1080" height="80" fill="url(#up)" />
      <rect y="1200" width="1080" height="91" fill="url(#down)" /><rect y="1290" width="1080" height="630" fill={BG} />
      {over}
    </Canvas>
  </div>
);
const Txt = ({ x = 540, y, size, color = INK, o = 1, children }: { x?: number; y: number; size: number; color?: string; o?: number; children: ReactNode }) => (
  <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight={800} fill={color} opacity={o} stroke={BG} strokeWidth={18} strokeLinejoin="round" paintOrder="stroke" style={{ letterSpacing: size > 90 ? "-0.02em" : 0 }}>{children}</text>
);
const Label = ({ p, to, x, y, at, until = 1e6, color = INK, children }: { p: P; to: k.Point3; x: number; y: number; at: number; until?: number; color?: string; children: string }) => {
  const q = useProgress(), o = q(at, 10) * (1 - q(until, 8));
  const [tx, ty] = k.iso(to, p), d = `M${x} ${y + (ty > y ? 18 : -54)} L${tx} ${ty}`;
  return <g opacity={o}><path d={d} stroke={BG} strokeWidth={17} strokeLinecap="round" /><path d={d} stroke={color} strokeWidth={7} strokeLinecap="round" /><circle cx={tx} cy={ty} r={12} fill={color} stroke="#FFF" strokeWidth={4} /><Txt x={x} y={y} size={64} color={color}>{children}</Txt></g>;
};

const WHOLE: Shot = { x: 0, z: 13, scale: 8.6, sy: 830 };
const BEAK: Shot = { x: 0, z: 27, scale: 17, sy: 800 };
const GAP: Shot = { x: -12, z: 11, scale: 25, sy: 830, az: 80, el: 10 };
const SEAM: Shot = { x: -8, z: 34, scale: 14, sy: 830 };
/** Follows key points [frame, value], straight between them. */
const keys = (frame: number, pts: XZ[]) => interpolate(frame, pts.map((q) => q[0]), pts.map((q) => q[1]), { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

/* ---------- scenes ---------- */

const Around = () => {
  const frame = useCurrentFrame(), cue = useCue(), { frames } = useTiming(), q = useProgress();
  const u = keys(frame, [[0, 0.5], [cue("thread"), 0.62], [cue("entire") + 8, LETGO], [frames, 1]]);
  return (
    <Frame over={<Txt y={320} size={104} color={TOP_INK} o={q(cue("around") - 4, 10)}>around the spool</Txt>}>
      <Works p={camera(between(WHOLE, { ...WHOLE, scale: 9.1 }, frame / frames))} u={u} />
    </Frame>
  );
};

const Two = () => {
  const frame = useCurrentFrame(), cue = useCue(), { frames } = useTiming();
  const t = smooth(frame, cue("other") - 4, cue("below") + 14);
  const p = camera(between({ x: 0, z: 46, scale: 10.5, sy: 800 }, { x: 0, z: 6, scale: 13, sy: 800 }, t));
  const u = keys(frame, [[0, 0.02], [cue("One"), 0.12], [cue("needle") + 8, 0.42], [frames, 0.5]]);
  const low = cue("other") - 10;
  return (
    <Frame top={false} over={<>
      <Label p={p} to={[0, 1, 62]} x={800} y={420} at={cue("One")} until={low} color={TOP_INK}>top thread</Label>
      <Label p={p} to={[-8, 6, -7]} x={270} y={1255} at={cue("spool") - 3} color={LOW_INK}>bobbin</Label>
    </>}>
      <Works p={p} u={u} w={13} />
    </Frame>
  );
};

const Catch = () => {
  const frame = useCurrentFrame(), cue = useCue(), { frames } = useTiming();
  const grab = cue("grabs") + 4;
  const u = keys(frame, [[0, 0.3], [cue("dips") + 10, 0.5], [cue("rise") + 6, 0.525], [cue("loop"), 0.535], [cue("hook"), 0.545], [grab, CATCH + 0.004], [frames, CATCH + 0.05]]);
  const p = camera(BEAK), eye = eyeAt(u), hit = frame - grab;
  const [hx, hy] = k.iso([0, -2, TIP_R], p);
  const tip = polar(TIP_R - 0.8, hookAt(u) - 9);
  return (
    <Frame top={false} over={<>
      <Label p={p} to={[0, -7.8, eye + 4]} x={860} y={330} at={cue("loop") - 3} until={grab - 4} color={TOP_INK}>loop</Label>
      <Label p={p} to={[tip[0], -1.8, tip[1]]} x={300} y={1240} at={cue("hook") - 3}>hook</Label>
      {hit >= 0 && hit < 20 && <circle cx={hx} cy={hy} r={40 + hit * 7} fill="none" stroke={TOP_INK} strokeWidth={10} opacity={1 - hit / 20} />}
    </>}>
      <Works p={p} u={u} w={17} />
    </Frame>
  );
};

const Wide = () => {
  const frame = useCurrentFrame(), cue = useCue(), { frames } = useTiming(), q = useProgress();
  const u = keys(frame, [[0, CATCH + 0.03], [cue("wide"), CATCH + 0.15], [cue("front") + 8, CATCH + 0.25], [frames, LETGO - 0.005]]);
  // Turning the view shows that the loop's two sides straddle the case.
  const turn = smooth(frame, cue("One") - 6, cue("other"));
  const p = camera(between({ ...WHOLE, z: 9, scale: 9.6 }, { x: 0, z: 9, scale: 10.4, sy: 800, az: 30, el: 16 }, turn));
  const end = loopEnd(u), half: XZ = [end[0] * 0.62, mix(MID, end[1], 0.62)], back: XZ = [end[0] * 0.8, mix(MID, end[1], 0.8)];
  return (
    <Frame top={false} over={<>
      <Label p={p} to={[half[0], 7.5, half[1]]} x={210} y={1130} at={cue("front") - 4} color={TOP_INK}>in front</Label>
      <Label p={p} to={[back[0], -7.5, back[1]]} x={850} y={1230} at={cue("behind") - 6} color={TOP_INK}>behind</Label>
    </>}>
      <Works p={p} u={u} w={13} ghost={q(cue("other") - 4, 10)} />
    </Frame>
  );
};

const Finger = () => {
  const frame = useCurrentFrame(), cue = useCue(), { frames } = useTiming(), q = useProgress();
  // The loop reaches the notch as the narrator names the thread.
  const inGap = LETGO + (1 - LETGO) * 0.72 * ((NOTCH - 218) / 122);
  const u = keys(frame, [[0, LETGO - 0.02], [cue("gap"), LETGO + 0.03], [cue("thread"), inGap - 0.004], [cue("through") + 6, inGap + 0.006], [frames, 0.955]]);
  const p = camera(between(WHOLE, GAP, smooth(frame, cue("holds"), cue("finger") + 4)));
  return (
    <Frame over={<>
      <Txt y={320} size={104} color={FINGER_INK} o={q(cue("finger") - 3, 10) * (1 - q(cue("gap") - 8, 8))}>one finger</Txt>
      <Txt y={320} size={92} color={TOP_INK} o={q(cue("gap") + 1, 10)}>a thread-wide gap</Txt>
    </>}>
      <Works p={p} u={u} finger={frame >= cue("finger") - 3 ? 1 : 0} w={Math.min(26, p.scale * 1.05)} />
    </Frame>
  );
};

const Tight = () => {
  const frame = useCurrentFrame(), cue = useCue(), { frames } = useTiming(), q = useProgress();
  const lock = cue("lock"), hit = frame - lock;
  const u = keys(frame, [[0, 0.93], [lock - 3, 1.0001], [lock + 8, 1.0001], [frames, 1.2]]);
  const p = camera(between({ ...SEAM, scale: 11, z: 28 }, SEAM, smooth(frame, 0, lock)));
  const [hx, hy] = k.iso([-feed(u), 0.4, MID], p);
  const pull = q(cue("slack") - 2, 8) * (1 - q(lock - 6, 8)), lift = (frame * 3) % 40;
  return (
    <Frame over={<>
      <Txt y={320} size={120} color={TOP_INK} o={q(lock - 2, 8)}>locked</Txt>
      <path d={`M700 ${640 - lift} v-130 m-40 46 l40 -50 l40 50`} fill="none" stroke={TOP_INK} strokeWidth={20} strokeLinecap="round" strokeLinejoin="round" opacity={pull} />
      {hit >= 0 && <circle cx={hx} cy={hy} r={52 + 8 * Math.sin(frame / 5)} fill="none" stroke={TOP_INK} strokeWidth={9} opacity={q(lock, 8)} />}
    </>}>
      <Works p={p} u={u} w={15} />
    </Frame>
  );
};

const Whole = () => {
  const frame = useCurrentFrame(), cue = useCue(), { frames } = useTiming(), q = useProgress();
  const sub = cue("Subscribe");
  const u = keys(frame, [[0, 0.52], [cue("whole"), 0.68], [cue("does") + 6, LETGO], [sub, 1], [frames, 1 + (frames - sub) / 62]]);
  const p = camera(between({ ...WHOLE, sy: 850 }, { ...WHOLE, scale: 7.6, sy: 860 }, smooth(frame, sub - 6, sub + 20)));
  const on = q(sub - 3, 12);
  return (
    <Frame over={<>
      <Txt y={325} size={104} color={LOW_INK} o={q(cue("whole") - 3, 10) * (1 - q(sub - 13, 9))}>the whole spool</Txt>
      <g transform={`translate(0 ${(1 - on) * 40})`}><Txt y={345} size={186} color={TOP_INK} o={on}>Subscribe</Txt></g>
    </>}>
      <Works p={p} u={u} />
    </Frame>
  );
};

export const scenes = [Around, Two, Catch, Wide, Finger, Tight, Whole];
