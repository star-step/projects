import type { ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import * as k from "../../../../skills/anatomy/kit/iso-kit";
import "../../../../skills/anatomy/kit/iso.css";
import { Canvas, useCue, useProgress, useTiming } from "../../../../src/kit";

type P = k.Projection;
type UZ = [number, number]; // degrees round the pen, height
const RAD = Math.PI / 180;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const smooth = (f: number, from: number, to: number) => { const c = clamp01((f - from) / (to - from)); return c * c * (3 - 2 * c); };
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const hex = (c: string, i: number) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
const blend = (a: string, b: string, t: number) => `rgb(${[0, 1, 2].map((i) => Math.round(mix(hex(a, i), hex(b, i), clamp01(t)))).join(",")})`;

const INK = "#2B1622", BG = "#FBE9EE", BLUE = "#1F4FD8", ORANGE = "#FF8A1F", ORANGE_INK = "#B44A00";
type Paint = { dark: string; light: string };
const CAM: Paint = { dark: "#16379A", light: "#6F98FF" };
const FIN: Paint = { dark: "#1A44BD", light: "#8CAEFF" };
const MARK: Paint = { dark: "#D4640A", light: "#FFB25E" };
const BUTTON: Paint = { dark: "#8E7C86", light: "#FFFFFF" };
const RIB: Paint = { dark: "#BFA3B0", light: "#FFF7FA" };
const RIB_LIT: Paint = { dark: "#3E8F6D", light: "#A5E6C8" };
const INKTUBE: Paint = { dark: "#5A4652", light: "#CDBBC5" };

/* ---------- geometry: a pen standing up, the button on top. Angles run to the right on screen. ---------- */

const R = 50, INNER = 39, K = 2 / 3, HIGH = 80, TOP = 135;
/** One click: pressed down in place, nudged by the button's teeth, slid up the slope, then up the slot if there is one. */
type Click = { n: number; press?: number; nudge?: number; slide?: number; rise?: number };
const camAt = ({ n, press = 0, nudge = 0, slide = 0, rise = 0 }: Click) => {
  const local = 19 + 19 * nudge + 26 * slide, slope = K * (local - 20), out = n % 2 === 1;
  const rest = out ? K * 44 : HIGH;
  let z = mix(rest, K * -1, press);
  if (nudge > 0) z = slope;
  if (out && rise > 0) z = mix(slope, HIGH, rise);
  // The crowns of the button and the cam always touch; this is where that puts the button.
  const away = Math.abs(((local - 38 + 22.5) % 45 + 45) % 45 - 22.5);
  return { lead: local + 45 * n, z, button: z - K * (22.5 - away) };
};
type Cam = ReturnType<typeof camAt>;
/** A whole click as one number, 0 to 1. */
const clickAt = (n: number, t: number): Cam => camAt({ n, press: smooth(t, 0, 0.3), nudge: smooth(t, 0.3, 0.45), slide: smooth(t, 0.55, 0.78), rise: smooth(t, 0.78, 1) });

const EL = 20;
type Shot = { z: number; scale: number; focus: number; sx?: number; sy?: number };
type View = { p: P; focus: number };
const view = ({ z, scale, focus, sx = 540, sy = 790 }: Shot): View => {
  const base: P = { origin: [0, 0], scale, azimuth: 90, elevation: EL };
  return { p: { ...base, origin: [sx, sy - k.iso([0, 0, z], base)[1]] }, focus };
};
const between = (a: Shot, b: Shot, t: number): Shot => ({ z: mix(a.z, b.z, t), scale: a.scale * (b.scale / a.scale) ** t, focus: mix(a.focus, b.focus, t), sx: mix(a.sx ?? 540, b.sx ?? 540, t), sy: mix(a.sy ?? 790, b.sy ?? 790, t) });
const on = (v: View, r: number, u: number, z: number): k.Flat => { const a = (u - v.focus) * RAD; return k.iso([r * Math.sin(a), r * Math.cos(a), z], v.p); };
const facing = (v: View, u: number) => Math.cos((u - v.focus) * RAD);
const light = (v: View, u: number) => 0.5 + 0.5 * Math.cos((u - v.focus + 38) * RAD);
const winding = (q: k.Flat[]) => q.reduce((s, [x, y], i) => { const [a, b] = q[(i + 1) % q.length]; return s + x * b - a * y; }, 0);

/** A round wall whose edges may be any shape: front or back half. */
const Wall = ({ v, r, lo, hi, c, back, w = 3, edge = true }: { v: View; r: number | ((z: number) => number); lo: (u: number) => number; hi: (u: number) => number; c: Paint; back?: boolean; w?: number; edge?: boolean }) => {
  const step = 2.5, from = v.focus + (back ? 90 : -90), us = range(73).map((i) => from + i * step);
  const rad = typeof r === "number" ? () => r : r;
  const a = us.map((u) => on(v, rad(lo(u)), u, lo(u))), b = us.map((u) => on(v, rad(hi(u)), u, hi(u)));
  return (
    <g strokeLinejoin="round">
      {us.slice(1).map((u, i) => { const f = blend(c.dark, c.light, back ? 0.12 : light(v, u) ** 1.3); return <path key={i} d={k.pathOf([a[i], a[i + 1], b[i + 1], b[i]], true)} fill={f} stroke={f} strokeWidth={1} />; })}
      {edge && <path d={k.pathOf([...a, ...[...b].reverse()], true)} fill="none" stroke={INK} strokeWidth={w} />}
    </g>
  );
};
const flat = (z: number) => () => z;
const Disc = ({ v, r, z, color, w = 3 }: { v: View; r: number; z: number; color: string; w?: number }) => <path d={k.pathOf(range(48).map((i) => on(v, r, i * 7.5, z)), true)} fill={color} stroke={INK} strokeWidth={w} />;

/** A block standing on the round wall between two radii. `low` and `high` are its edges over the angles `from` to `to`. */
const Block = ({ v, from, to, low, high, r0 = INNER, r1 = R, c, w = 3 }: { v: View; from: number; to: number; low: UZ[]; high: UZ[]; r0?: number; r1?: number; c: Paint; w?: number }) => {
  const fine = (pts: UZ[]): UZ[] => pts.flatMap((q, i) => { if (!i) return [q]; const [u, z] = pts[i - 1], n = Math.max(1, Math.ceil(Math.abs(q[0] - u) / 2.5)); return range(n).map((j): UZ => [mix(u, q[0], (j + 1) / n), mix(z, q[1], (j + 1) / n)]); });
  const loop = fine([...low, ...[...high].reverse(), low[0]]).slice(0, -1);
  const height = (pts: UZ[], u: number) => { for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]]; if (b[0] > a[0] && u >= a[0] && u <= b[0]) return mix(a[1], b[1], (u - a[0]) / (b[0] - a[0])); } return pts[pts.length - 1][1]; };
  const n = Math.ceil((to - from) / 2.5), strips = range(n).map((i) => [mix(from, to, i / n), mix(from, to, (i + 1) / n)]).filter(([a, b]) => facing(v, (a + b) / 2) > 0);
  const sides = loop.map((a, i) => { const b = loop[(i + 1) % loop.length]; return { a, b, q: [on(v, r1, ...a), on(v, r1, ...b), on(v, r0, ...b), on(v, r0, ...a)] }; }).filter(({ q }) => winding(q) > 0);
  const seen = loop.map((q, i) => ({ q, next: loop[(i + 1) % loop.length] })).filter(({ q, next }) => facing(v, (q[0] + next[0]) / 2) > 0);
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {sides.map(({ q }, i) => <path key={"o" + i} d={k.pathOf(q, true)} fill={INK} stroke={INK} strokeWidth={w * 2} />)}
      {sides.map(({ a, b, q }, i) => { const f = blend(c.dark, c.light, Math.abs(b[0] - a[0]) > 0.01 ? 1 : 0.1); return <path key={i} d={k.pathOf(q, true)} fill={f} stroke={f} strokeWidth={1} />; })}
      {strips.map(([a, b], i) => { const e = 0.001, f = blend(c.dark, c.light, 0.1 + 0.75 * light(v, (a + b) / 2)); return <path key={"s" + i} d={k.pathOf([on(v, r1, a, height(low, a + e)), on(v, r1, b, height(low, b - e)), on(v, r1, b, height(high, b - e)), on(v, r1, a, height(high, a + e))], true)} fill={f} stroke={f} strokeWidth={1} />; })}
      {seen.map(({ q, next }, i) => <path key={"e" + i} d={k.pathOf([on(v, r1, ...q), on(v, r1, ...next)])} stroke={INK} strokeWidth={w} fill="none" />)}
    </g>
  );
};
const nearFirst = (v: View, u: number) => facing(v, u) > 0;

const Rib = ({ v, j, c, w }: { v: View; j: number; c: Paint; w: number }) => {
  const o = 90 * j;
  return <Block v={v} w={w} c={c} from={20 + o} to={90 + o} r0={INNER + 1} low={[[20 + o, 0], [65 + o, 45 * K], [65 + o, 0], [90 + o, 25 * K]]} high={[[20 + o, TOP], [90 + o, TOP]]} />;
};
const Fin = ({ v, cam, j, w }: { v: View; cam: Cam; j: number; w: number }) => {
  const L = cam.lead + 90 * j, z = cam.z;
  return <Block v={v} w={w} c={j ? FIN : MARK} from={L - 16} to={L} low={[[L - 16, z - 46], [L - 8, z - 52], [L, z - 46]]} high={[[L - 16, z - 16 * K], [L, z]]} />;
};

const BOTTOM = -330, NOSE = -440, TIP = -452;
/** The pen, seen through its barrel. `ribs` is how solid the barrel's ribs look. */
const Pen = ({ v, cam, ribs = 0.62, lit = 0, whole, glow }: { v: View; cam: Cam; ribs?: number; lit?: number; whole?: boolean; glow?: "button" | "ink" | "spring" }) => {
  const s = v.p.scale, w = whole ? 2.6 : 4;
  const crown = (u: number) => cam.z - K * Math.abs((((u - cam.lead + 22.5) % 45) + 45) % 45 - 22.5);
  const teeth = (u: number) => cam.button + K * (22.5 - Math.abs((((u - 38 + 22.5) % 45) + 45) % 45 - 22.5));
  const fins = [0, 1, 2, 3], drop = cam.z - HIGH;
  const ribPaint: Paint = lit > 0 ? { dark: blendHex(RIB.dark, RIB_LIT.dark, lit), light: blendHex(RIB.light, RIB_LIT.light, lit) } : RIB;
  const back = (u: number) => !nearFirst(v, u);
  const glass = [on(v, R + 3, v.focus - 90, TOP + 45), on(v, R + 3, v.focus - 90, BOTTOM), on(v, R + 3, v.focus + 90, BOTTOM), on(v, R + 3, v.focus + 90, TOP + 45)];
  const cone = (z: number) => z > BOTTOM ? R + 3 : mix(11, R + 3, (z - NOSE) / (BOTTOM - NOSE));
  const coil = (half: 0 | 1) => range(8).map((i) => {
    const lo = BOTTOM - 62, hi = -208 + drop, h = (hi - lo) / 8, z = lo + i * h;
    const pts = range(13).map((m) => { const a = (half ? -90 : 90) + m * 15; return on(v, 27, v.focus + a, z + h * ((half ? 0.5 : 0) + m / 24)); });
    return <g key={i}><path d={k.pathOf(pts)} stroke={INK} strokeWidth={s * 9} fill="none" strokeLinecap="round" /><path d={k.pathOf(pts)} stroke={glow === "spring" ? ORANGE : half ? "#F3EAEE" : "#B9A5AF"} strokeWidth={s * 5} fill="none" strokeLinecap="round" /></g>;
  });
  return (
    <g>
      <path d={k.pathOf(glass, true)} fill="#F4D3DD" stroke="none" />
      {fins.filter((j) => back(55 + 90 * j)).map((j) => <g key={j} opacity={0.5}><Wall2 v={v} j={j} /></g>)}
      {fins.filter((j) => back(cam.lead - 8 + 90 * j)).map((j) => <Fin key={j} v={v} cam={cam} j={j} w={w} />)}
      <Wall v={v} r={INNER} back lo={(u) => crown(u) - 12} hi={crown} c={CAM} w={w} />
      <Wall v={v} r={INNER} back lo={teeth} hi={(u) => teeth(u) + 12} c={BUTTON} w={w} />
      {whole && coil(0)}
      <Wall v={v} r={15} lo={flat(whole ? NOSE + 30 + drop : -420)} hi={flat(cam.z - 60)} c={glow === "ink" ? MARK : INKTUBE} w={w} />
      {whole && coil(1)}
      {whole && <Wall v={v} r={27} lo={flat(-208 + drop)} hi={flat(-196 + drop)} c={INKTUBE} w={w} />}
      <Wall v={v} r={INNER - 6} lo={flat(cam.z - 72)} hi={flat(cam.z - 50)} c={CAM} w={w} />
      <Wall v={v} r={INNER} lo={flat(cam.z - 56)} hi={crown} c={CAM} w={w} />
      <Wall v={v} r={INNER} lo={teeth} hi={flat(Math.min(cam.button + 150, TOP + 30))} c={glow === "button" ? MARK : BUTTON} w={w} />
      {fins.filter((j) => !back(cam.lead - 8 + 90 * j)).sort((a, b) => facing(v, cam.lead - 8 + 90 * a) - facing(v, cam.lead - 8 + 90 * b)).map((j) => <Fin key={j} v={v} cam={cam} j={j} w={w} />)}
      {fins.filter((j) => facing(v, 100 + 90 * j) > 0).map((j) => <Block key={j} v={v} w={w} c={glow === "button" ? MARK : BUTTON} from={93 + 90 * j} to={107 + 90 * j} low={[[93 + 90 * j, cam.button + 21], [107 + 90 * j, cam.button + 21]]} high={[[93 + 90 * j, cam.button + 62], [107 + 90 * j, cam.button + 62]]} />)}
      <g opacity={ribs}>{fins.filter((j) => facing(v, 55 + 90 * j) > -0.5).sort((a, b) => facing(v, 55 + 90 * a) - facing(v, 55 + 90 * b)).map((j) => <Rib key={j} v={v} j={j} c={ribPaint} w={w} />)}</g>
      {/* barrel: glass, with its ends */}
      <path d={k.pathOf(glass, true)} fill="#FFFFFF" opacity={0.14} />
      {[[0, 1], [3, 2]].map(([a, b]) => <path key={a} d={k.pathOf([glass[a], glass[b]])} stroke={INK} strokeWidth={w * 1.6} />)}
      {whole && <>
        <Wall v={v} r={R + 3} lo={flat(TOP + 12)} hi={flat(TOP + 46)} c={INKTUBE} w={w} />
        <Disc v={v} r={R + 3} z={TOP + 46} color="#CDBBC5" w={w} />
        <Wall v={v} r={30} lo={flat(TOP + 46)} hi={flat(cam.button + 208)} c={glow === "button" ? MARK : BUTTON} w={w} />
        <Disc v={v} r={30} z={cam.button + 208} color={glow === "button" ? "#FFD3A1" : "#FFF"} w={w} />
        <Wall v={v} r={(z) => z > -430 + drop ? 7 : 3} lo={flat(TIP - 12 + HIGH - K * 44 + drop)} hi={flat(NOSE + 14)} c={INKTUBE} w={w} />
        <Wall v={v} r={cone} lo={flat(NOSE)} hi={flat(BOTTOM)} c={INKTUBE} w={w} />
      </>}
    </g>
  );
};
const blendHex = (a: string, b: string, t: number) => `#${[0, 1, 2].map((i) => Math.round(mix(hex(a, i), hex(b, i), clamp01(t))).toString(16).padStart(2, "0")).join("")}`;
/** Ribs on the far side: only their inner face shows. */
const Wall2 = ({ v, j }: { v: View; j: number }) => {
  const o = 90 * j, us = range(15).map((i) => 20 + o + i * 5);
  const low = (u: number) => K * ((u - 20 - o) % 45);
  return <path d={k.pathOf([...us.map((u) => on(v, INNER, u, low(u))), ...[...us].reverse().map((u) => on(v, INNER, u, TOP))], true)} fill="#D9B7C4" stroke={INK} strokeWidth={2} />;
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
      {fade && <><rect width="1080" height="400" fill={BG} /><rect y="399" width="1080" height="70" fill="url(#up)" /><rect y="1200" width="1080" height="81" fill="url(#down)" /><rect y="1280" width="1080" height="640" fill={BG} /></>}
      {over}
    </Canvas>
  </div>
);
const Txt = ({ x = 540, y, size, color = INK, o = 1, anchor = "middle", children }: { x?: number; y: number; size: number; color?: string; o?: number; anchor?: "middle" | "start"; children: ReactNode }) => (
  <text x={x} y={y} textAnchor={anchor} fontSize={size} fontWeight={800} fill={color} opacity={o} stroke={BG} strokeWidth={16} strokeLinejoin="round" paintOrder="stroke" style={{ letterSpacing: size > 90 ? "-0.02em" : 0 }}>{children}</text>
);
const Arrow = ({ x, y, dy, color, o }: { x: number; y: number; dy: number; color: string; o: number }) => {
  const s = Math.sign(dy);
  return <path opacity={o} d={`M${x - 24} ${y} h48 v${dy - s * 60} h34 L${x} ${y + dy} L${x - 58} ${y + dy - s * 60} h34 Z`} fill={color} stroke={INK} strokeWidth={6} strokeLinejoin="round" />;
};
/** The business end of the same pen: how far the tip is out. */
const Nose = ({ cam, o = 1 }: { cam: Cam; o?: number }) => {
  const out = clamp01((HIGH - cam.z) / (HIGH - K * 44)), x = 905, y = 960;
  return (
    <g opacity={o}>
      <rect x={x - 112} y={y - 130} width={224} height={390} rx={36} fill="#FFF" stroke={INK} strokeWidth={6} />
      <g transform={`translate(${x} ${y})`} stroke={INK} strokeWidth={6} strokeLinejoin="round">
        <path d={`M-13 0 V${52 + out * 56} L-5 ${80 + out * 56} H5 L13 ${52 + out * 56} V0 Z`} fill="#CDBBC5" />
        <path d="M-58 -95 H58 V-40 L22 88 H-22 L-58 -40 Z" fill="#8E7C86" />
      </g>
      <text x={x} y={y + 228} textAnchor="middle" fontSize={50} fontWeight={800} fill={out > 0.5 ? ORANGE_INK : INK}>{out > 0.5 ? "tip out" : "tip in"}</text>
    </g>
  );
};

const CLOSE: Shot = { z: 42, scale: 4.5, focus: 38, sx: 430, sy: 810 };

/* ---------- scenes ---------- */

const Eighth = () => {
  const frame = useCurrentFrame(), cue = useCue(), { frames } = useTiming(), q = useProgress();
  const c = cue("click"), e = cue("eighth"), zoom = smooth(frame, c + 22, cue("inside") + 8);
  const cam = frame < e - 8 ? clickAt(0, (frame - c + 8) / 26) : clickAt(1, (frame - e + 8) / 46);
  const v = view(between({ z: -100, scale: 1.12, focus: 50, sy: 780 }, { z: 20, scale: 3.9, focus: 70, sy: 830 }, zoom));
  const turn = clamp01((cam.lead - 64) / 45), ang = turn * 45 * RAD, show = q(cue("takes") - 2, 10);
  return (
    <Frame fade={zoom > 0.15} over={<g opacity={show}>
      <g transform="translate(290 292)"><circle r={88} fill="#FFF" stroke={INK} strokeWidth={6} />{range(8).map((i) => <path key={i} d={`M0 0 L${-88 * Math.sin(i * 45 * RAD)} ${-88 * Math.cos(i * 45 * RAD)}`} stroke={INK} strokeWidth={2.5} opacity={0.35} />)}
        <path d={`M0 0 V-88 A88 88 0 0 0 ${-88 * Math.sin(ang)} ${-88 * Math.cos(ang)} Z`} fill={ORANGE} stroke={INK} strokeWidth={6} strokeLinejoin="round" /></g>
      <Txt x={655} y={328} size={104} color={ORANGE_INK}>1/8 turn</Txt>
    </g>}>
      <g transform={`rotate(${mix(24, 0, zoom)} 540 780)`}><Pen v={v} cam={cam} whole /></g>
    </Frame>
  );
};

const Parts = () => {
  const frame = useCurrentFrame(), cue = useCue(), { frames } = useTiming(), q = useProgress();
  const b = cue("button"), i = cue("ink"), s = cue("spring"), up = cue("pushing");
  const press = smooth(frame, s + 2, up) - smooth(frame, up + 4, up + 18);
  const cam = camAt({ n: 0, press: press * 0.8 });
  const v = view({ z: -92, scale: 1.14, focus: 38 + 4 * Math.sin(frame / 20), sx: 340, sy: 760 });
  const y = (z: number) => on(v, 0, 0, z)[1];
  const label = (at: number, z: number, text: string, color: string, r: number) => <g opacity={q(at - 3, 10)}><path d={`M${340 + r} ${y(z)} H560`} stroke={BG} strokeWidth={16} /><path d={`M${340 + r} ${y(z)} H560`} stroke={color} strokeWidth={7} strokeLinecap="round" /><Txt x={585} y={y(z) + 30} size={88} color={color} anchor="start">{text}</Txt></g>;
  return (
    <Frame fade={false} over={<>
      {label(cue("cam"), cam.z - 26, "cam", BLUE, 76)}{label(b, 255 + cam.z - HIGH, "button", INK, 48)}{label(i, -130, "ink", INK, 26)}{label(s, -270, "spring", ORANGE_INK, 44)}
      <Arrow x={205} y={1060} dy={-190} color={ORANGE} o={q(up - 2, 8)} />
    </>}>
      <Pen v={v} cam={cam} whole glow={frame >= s - 2 ? "spring" : frame >= i - 2 ? "ink" : frame >= b - 2 ? "button" : undefined} />
    </Frame>
  );
};

const Ribs = () => {
  const frame = useCurrentFrame(), cue = useCue(), { frames } = useTiming(), q = useProgress();
  const r = cue("ribs"), s = cue("slots"), f = cue("fins");
  const v = view(between({ ...CLOSE, scale: 3.4, focus: 62 }, { ...CLOSE, focus: 32 }, smooth(frame, 0, f)));
  const cam = camAt({ n: 0 }), lit = q(cue("barrel") - 3, 10) * (1 - q(f - 6, 10));
  const slot = (j: number) => { const u = [90 * j + 1, 90 * j + 19]; return k.pathOf([on(v, R, u[0], 2), on(v, R, u[1], 2), on(v, R, u[1], TOP - 30), on(v, R, u[0], TOP - 30)], true); };
  const head = (from: number, to: number) => q(from - 3, 8) * (1 - q(to - 9, 7));
  return (
    <Frame over={<>
      <g opacity={q(s - 3, 8) * (1 - q(f - 4, 8))}>{[0, 1].map((j) => <path key={j} d={slot(j)} fill={ORANGE} fillOpacity={0.35} stroke={ORANGE_INK} strokeWidth={8} strokeLinejoin="round" />)}</g>
      <Txt x={350} y={345} size={120} color="#1C6B4B" o={head(r, f)}>ribs</Txt><Txt x={720} y={345} size={120} color={ORANGE_INK} o={head(s, f)}>slots</Txt>
      <Txt y={345} size={120} color={ORANGE_INK} o={q(f - 2, 8)}>fins in slots</Txt>
      <Nose cam={cam} o={q(cue("tip") - 6, 10)} />
    </>}>
      <Pen v={v} cam={cam} lit={lit} />
    </Frame>
  );
};

const Press = () => {
  const frame = useCurrentFrame(), cue = useCue(), { frames } = useTiming(), q = useProgress();
  const a = cue("Press"), b = cue("clear"), t = cue("teeth"), n = cue("nudge");
  const cam = camAt({ n: 0, press: smooth(frame, a + 6, b + 6), nudge: smooth(frame, n - 3, n + 12) });
  const v = view(between({ ...CLOSE, focus: 32 }, { ...CLOSE, z: 4, scale: 5, focus: 34 }, smooth(frame, a + 6, b + 10)));
  const near = [-7, 38, 83].map((u) => on(v, INNER, u, 0));
  const zig = range(41).map((i) => { const u = -22 + i * 2.75; return on(v, INNER, u, cam.button + K * (22.5 - Math.abs((((u - 38 + 22.5) % 45) + 45) % 45 - 22.5))); });
  return (
    <Frame over={<>
      <Txt y={345} size={120} o={q(a, 8) * (1 - q(t - 12, 8))}>press</Txt>
      <Txt y={345} size={120} color={ORANGE_INK} o={q(t - 3, 8)}>slanted teeth</Txt>
      <path d={k.pathOf(zig)} fill="none" stroke={ORANGE} strokeWidth={14} strokeLinejoin="round" strokeLinecap="round" opacity={q(cue("slanted") - 3, 8) * (near.length ? 1 : 0)} />
      <Arrow x={430} y={430} dy={150} color="#FFF" o={q(a, 6) * (1 - q(b + 4, 10))} />
      <Nose cam={cam} />
    </>}>
      <Pen v={v} cam={cam} />
    </Frame>
  );
};

const Notch = () => {
  const frame = useCurrentFrame(), cue = useCue(), { frames } = useTiming(), q = useProgress();
  const g = cue("slides"), nn = cue("notch"), st = cue("stays");
  const cam = camAt({ n: 0, press: 1, nudge: 1, slide: smooth(frame, g - 4, nn + 2) });
  const v = view(between({ ...CLOSE, z: 4, scale: 5, focus: 34 }, { ...CLOSE, z: 12, scale: 5, focus: 48 }, smooth(frame, 0, nn)));
  const o = q(cue("slope") - 8, 8), pulse = 0.5 + 0.5 * Math.sin(frame / 4);
  return (
    <Frame over={<>
      <path d={k.pathOf(range(19).map((i) => on(v, R, 20 + i * 2.5, K * i * 2.5)))} stroke={ORANGE} strokeWidth={15} strokeLinecap="round" fill="none" opacity={o} />
      <path d={k.pathOf([on(v, R, 65, 45 * K), on(v, R, 65, 0)])} stroke={ORANGE_INK} strokeWidth={15 + 5 * pulse} strokeLinecap="round" opacity={q(nn - 2, 8)} />
      <Txt y={345} size={120} o={1 - q(nn - 10, 7)}>let go</Txt>
      <Txt y={345} size={120} color={ORANGE_INK} o={q(nn - 2, 8)}>notch</Txt>
      <Arrow x={430} y={1215} dy={-125} color={ORANGE} o={q(cue("spring") - 3, 8) * (1 - q(st, 10))} />
      <Nose cam={cam} />
    </>}>
      <Pen v={v} cam={cam} />
    </Frame>
  );
};

const Next = () => {
  const frame = useCurrentFrame(), cue = useCue(), { frames } = useTiming(), q = useProgress();
  const a = cue("Click"), t = cue("twist"), n = cue("next"), u = cue("Up");
  const cam = camAt({ n: 1, press: smooth(frame, a + 2, cue("fins") + 2), nudge: smooth(frame, t - 4, t + 8), slide: smooth(frame, cue("on") + 2, n + 6), rise: smooth(frame, u - 3, u + 12) });
  const v = view(between({ ...CLOSE, z: 12, scale: 5, focus: 48 }, { ...CLOSE, z: 34, scale: 4.5, focus: 88 }, smooth(frame, a, n)));
  return (
    <Frame over={<>
      <Txt y={345} size={120} o={1 - q(n - 9, 7)}>click again</Txt>
      <Txt y={345} size={120} color={ORANGE_INK} o={q(n - 2, 8)}>next slot</Txt>
      <Arrow x={430} y={430} dy={150} color="#FFF" o={q(a, 5) * (1 - q(t - 4, 8))} />
      <Nose cam={cam} />
    </>}>
      <Pen v={v} cam={cam} />
    </Frame>
  );
};

const Circle = () => {
  const frame = useCurrentFrame(), cue = useCue(), { words, frames } = useTiming(), q = useProgress();
  // Four named steps, then the other four run quickly.
  const said = words.slice(0, 4).map((w) => w.frame), e = cue("clicks"), end = cue("circle") + 6, pace = (end - e) / 4;
  const starts = [...said, ...range(4).map((i) => e + i * pace)];
  const n = Math.max(0, starts.filter((s) => frame >= s).length - 1);
  const len = n < 4 ? Math.min(14, (starts[n + 1] ?? end) - starts[n]) : pace;
  const cam = clickAt(n + 1, clamp01((frame - starts[n]) / len));
  const sub = cue("Subscribe"), onn = q(sub - 3, 12), turned = cam.lead - 64;
  const v = view(between({ z: -95, scale: 1.14, focus: 50, sx: 250, sy: 780 }, { z: -95, scale: 1.02, focus: 50, sx: 250, sy: 850 }, onn));
  const C: k.Flat = [700, mix(760, 850, onn)], r = 235;
  const pt = (deg: number, d: number): k.Flat => [C[0] + d * Math.sin(deg * RAD), C[1] + d * Math.cos(deg * RAD)];
  const arc = range(Math.max(2, Math.ceil(turned / 4))).map((i, _, all) => pt((i / (all.length - 1)) * turned, r));
  const idle = frame > end + 4 ? 6 * Math.sin((frame - end) / 9) : 0;
  return (
    <Frame fade={false} over={<>
      <circle cx={C[0]} cy={C[1]} r={r} fill="#FFF" stroke={INK} strokeWidth={7} />
      <path d={k.pathOf(arc)} fill="none" stroke={ORANGE} strokeWidth={30} strokeLinecap="round" />
      {range(8).map((i) => { const [x, y] = pt((i + 1) * 45, r), hit = turned >= (i + 1) * 45 - 2; return <g key={i}><circle cx={x} cy={y} r={34} fill={hit ? ORANGE : "#FFF"} stroke={INK} strokeWidth={6} /><text x={x} y={y + 15} textAnchor="middle" fontSize={42} fontWeight={800} fill={INK}>{i + 1}</text></g>; })}
      <g transform={`rotate(${180 - turned} ${C[0]} ${C[1]})`}>
        {range(4).map((j) => <rect key={j} x={C[0] - 24} y={C[1] - 158 - (j ? 0 : idle)} width={48} height={92} rx={8} fill={j ? "#6F98FF" : ORANGE} stroke={INK} strokeWidth={6} transform={`rotate(${j * 90} ${C[0]} ${C[1]})`} />)}
        <circle cx={C[0]} cy={C[1]} r={92} fill={BLUE} stroke={INK} strokeWidth={6} />
      </g>
      <text x={C[0]} y={C[1] + 17} textAnchor="middle" fontSize={50} fontWeight={800} fill="#FFF">cam</text>
      <Txt x={C[0]} y={C[1] + 355} size={60} color={INK}>seen from above</Txt>
      <g transform={`translate(0 ${(1 - onn) * 40})`}><Txt y={345} size={190} color={BLUE} o={onn}>Subscribe</Txt></g>
    </>}>
      <Pen v={v} cam={cam} whole />
    </Frame>
  );
};

export const scenes = [Eighth, Parts, Ribs, Press, Notch, Next, Circle];
