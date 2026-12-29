import type { CSSProperties, ReactNode } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import * as k from "../../../../skills/anatomy/kit/iso-kit";
import "../../../../skills/anatomy/kit/iso.css";
import { palette } from "../../../../src/current";
import { Canvas, useCue, useProgress } from "../../../../src/kit";

type P = k.Projection;
type V2 = k.Plane;
type Shades = [string, string, string, string, string]; // darkest side to top
const TAU = Math.PI * 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

const INK = "#221A33", BG = "#F3EDF7", VIOLET = "#6B2FB3", GOLD = "#E2A21B";
const NORTH = "#D8412F", SOUTH = "#2F66C8";
const STEEL: Shades = ["#A9A6B4", "#BCB9C6", "#CFCCD7", "#DEDCE5", "#EFEDF4"];
const PLATE: Shades = ["#BDB4CB", "#CBC3D7", "#D8D1E2", "#E2DCEA", "#FBF9FD"];
const DARK: Shades = ["#1B1529", "#251D37", "#2F2644", "#3A3052", "#4A3E66"];
const BRASS: Shades = ["#B4A98F", "#C3B99F", "#D1C8B0", "#DDD5C0", "#EFE9DA"];
const CRYSTAL: Shades = ["#6B2FB3", "#7F45C6", "#9560D6", "#A979E2", "#CDAEF5"];
const RED: Shades = ["#8F2316", "#A92C1D", "#BF3626", NORTH, "#EC7060"];
const BLUE: Shades = ["#173E85", "#1F4C9C", "#2759B2", SOUTH, "#6D98E6"];

/* ---------- camera: x runs right, y runs toward the viewer, z is up ---------- */

type Shot = { x: number; y: number; scale: number; sy?: number };
const camera = ({ x, y, scale, sy = 760 }: Shot, z = 8): P => {
  const base: P = { origin: [0, 0], scale, azimuth: 74, elevation: 44 };
  const [a, b] = k.iso([x, y, z], base);
  return { ...base, origin: [540 - a, sy - b] };
};
const between = (a: Shot, b: Shot, t: number): Shot =>
  ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), scale: a.scale * (b.scale / a.scale) ** t, sy: mix(a.sy ?? 760, b.sy ?? 760, t) });
const smooth = (frame: number, from: number, to: number) => interpolate(frame, [from, to], [0, 1], { ...clamp, easing: (t) => t * t * (3 - 2 * t) });

const Solid = ({ s, c, w = 3 }: { s: k.SolidPaths; c: Shades; w?: number }) => (
  <g strokeLinejoin="round" style={{
    "--anatomy-weight": `${w}px`, "--anatomy-shade-0": c[0], "--anatomy-shade-1": c[1], "--anatomy-shade-2": c[2], "--anatomy-shade-3": c[3],
    "--anatomy-top": c[4], "--anatomy-paper": c[2], "--anatomy-hi": INK, "--anatomy-faint": INK,
  } as CSSProperties} dangerouslySetInnerHTML={{ __html: k.solidSvg(s) }} />
);
const line = (p: P, points: k.Point3[], closed = false) => k.pathOf(points.map((q) => k.iso(q, p)), closed);

const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
const blend = (a: string, b: string, t: number) => `rgb(${[0, 1, 2].map((i) => Math.round(mix(channel(a, i), channel(b, i), t))).join(",")})`;

/** A round bar lying along x. */
const Tube = ({ p, x0, x1, y, z, r, dark, light, bands = 0 }: { p: P; x0: number; x1: number; y: number; z: number; r: number; dark: string; light: string; bands?: number }) => {
  const at = (x: number, a: number): k.Point3 => [x, y + r * Math.cos(a), z + r * Math.sin(a)];
  const E = (44 * Math.PI) / 180, A = (74 * Math.PI) / 180;
  const seen = (a: number) => Math.cos(a) * Math.sin(A) * Math.cos(E) + Math.sin(a) * Math.sin(E) > 0;
  const n = 48, visible = range(n).filter((i) => seen(((i + 0.5) / n) * TAU));
  const order = visible.map((i) => (i > n / 2 ? i - n : i)).sort((a, b) => a - b);
  const first = (order[0] / n) * TAU, last = ((order[order.length - 1] + 1) / n) * TAU;
  const arc = (x: number, from = first, to = last) => range(25).map((i) => at(x, mix(from, to, i / 24)));
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {order.map((i) => {
        const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, lit = Math.max(0, Math.cos((a + b) / 2 - 1.1)) ** 2;
        const color = blend(dark, light, lit);
        return <path key={i} d={line(p, [at(x0, a), at(x1, a), at(x1, b), at(x0, b)], true)} fill={color} stroke={color} strokeWidth={1.5} />;
      })}
      {range(bands).map((i) => <path key={i} d={line(p, arc(mix(x0, x1, (i + 0.5) / bands)))} fill="none" stroke={INK} strokeWidth={2} opacity={0.45} />)}
      <path d={line(p, range(n).map((i) => at(x1, (i / n) * TAU)), true)} fill={blend(dark, light, 0.45)} stroke={INK} strokeWidth={3} />
      <path d={line(p, [at(x1, first), ...arc(x0), at(x1, last)])} fill="none" stroke={INK} strokeWidth={3} />
    </g>
  );
};

/* ---------- the fork: base at the right, two prongs pointing left ---------- */

const FX = -47, FY = 36, FZ = 10, BASE = 9, REACH = 33;
/** `bend` moves the prong tips apart (+) or together (-). */
const prong = (side: 1 | -1, bend: number): { inner: V2[]; outer: V2[] } => {
  const shape = (y: number) => range(13).map((i): V2 => {
    const t = i / 12;
    return [FX - mix(BASE, REACH, t), FY + side * (y + bend * t * t)];
  });
  return { inner: shape(1.1), outer: shape(4.6) };
};
const Fork = ({ p, bend = 0, volts = 0 }: { p: P; bend?: number; volts?: number }) => {
  const near = prong(1, bend), far = prong(-1, bend);
  const outline: V2[] = [[FX, FY + 4.6], ...near.outer, ...[...near.inner].reverse(), ...far.inner, ...[...far.outer].reverse(), [FX, FY - 4.6]];
  const top = FZ + 1.4;
  const strip = (side: 1 | -1) => {
    const { inner, outer } = side === 1 ? near : far;
    const mid = (i: number, t: number): V2 => [mix(inner[i][0], outer[i][0], t), mix(inner[i][1], outer[i][1], t)];
    const pts = [...range(11).map((i) => mid(i, 0.28)), ...range(11).map((i) => mid(10 - i, 0.72))];
    const lead: V2[] = [[FX - 1, FY + side * 2.2], [FX - 1, FY + side * 3.5]];
    return k.onTop([...pts, ...(side === 1 ? [...lead].reverse() : [...lead].reverse())], top, p, true);
  };
  const glow = Math.abs(volts);
  return (
    <g strokeLinejoin="round">
      {([-1, 1] as const).map((s) => <path key={s} d={line(p, [[FX - 2, FY + s * 2.8, FZ], [FX + 13, FY + s * 2.8, FZ]])} stroke={INK} strokeWidth={1.5 * p.scale} strokeLinecap="round" />)}
      {([-1, 1] as const).map((s) => <path key={s} d={line(p, [[FX - 2, FY + s * 2.8, FZ], [FX + 13, FY + s * 2.8, FZ]])} stroke={GOLD} strokeWidth={0.8 * p.scale} strokeLinecap="round" />)}
      <Solid s={k.extrude(outline, FZ - 1.4, 2.8, p, { convex: false })} c={CRYSTAL} />
      {([-1, 1] as const).map((s) => (
        <path key={s} d={strip(s)} fill={GOLD} stroke={INK} strokeWidth={2} />
      ))}
      {glow > 0 && ([-1, 1] as const).map((s) => <path key={s} d={strip(s)} fill={s * volts > 0 ? NORTH : SOUTH} opacity={0.75 * glow} />)}
    </g>
  );
};

/* ---------- the works ---------- */

const ROTOR: V2 = [36, 26], WHEEL: V2 = [24.0, 0.7], SECONDS: V2 = [0, 0];
const gear = (at: V2, r: number, teeth: number, angle: number, tooth = 1.1): V2[] => range(teeth).flatMap((i) =>
  ([[-0.3, -1], [-0.16, 1], [0.16, 1], [0.3, -1]] as const).map(([f, s]): V2 => {
    const a = angle + ((i + f) / teeth) * TAU;
    return [at[0] + (r + s * tooth * 0.6) * Math.cos(a), at[1] + (r + s * tooth * 0.6) * Math.sin(a)];
  }));
/** Angle of wheel b, driven by wheel a, so that the teeth interlock. */
const mesh = (a: V2, b: V2, turn: number, na: number, nb: number) => {
  const dir = Math.atan2(b[1] - a[1], b[0] - a[0]);
  return dir + Math.PI + Math.PI / nb - ((turn - dir) * na) / nb;
};
const Wheel = ({ p, at, r, teeth, angle, z, h, c, holes = 0 }: { p: P; at: V2; r: number; teeth: number; angle: number; z: number; h: number; c: Shades; holes?: number }) => (
  <g>
    <Solid s={k.extrude(gear(at, r, teeth, angle), z, h, p, { convex: false })} c={c} w={2} />
    {range(holes).map((i) => {
      const a = angle + ((i + 0.5) / holes) * TAU;
      return <path key={i} d={k.ring(at[0] + r * 0.56 * Math.cos(a), at[1] + r * 0.56 * Math.sin(a), r * 0.2, z + h, p)} fill="#A79C83" stroke={INK} strokeWidth={2} />;
    })}
  </g>
);

/** Rotor angle after `steps` half turns, at rest a little off the line between the poles. */
const rotorAngle = (steps: number) => -0.5 + steps * Math.PI;
const halfDisc = (r: number, from: number): V2[] => range(25).map((i) => [ROTOR[0] + r * Math.cos(from + (i / 24) * Math.PI), ROTOR[1] + r * Math.sin(from + (i / 24) * Math.PI)]);
const pole = (s: 1 | -1): V2[] => [
  [s * 32, 38], [s * 32, -13], [s * 1.2, -13],
  ...range(17).map((i): V2 => { const a = mix(-Math.PI / 2 + 0.1, Math.PI / 2 - 0.1, i / 16); return [s * 12.4 * Math.cos(a), 12.4 * Math.sin(a)]; }),
  [s * 1.2, 15], [s * 18, 15], [s * 18, 38],
].map(([x, y]) => [ROTOR[0] + x, ROTOR[1] + y]);

type Works = {
  steps?: number; /** coil current: + or - */ fire?: number; bend?: number; volts?: number;
  /** 0 closed, 1 slid off */ open?: number; pulse?: number; feed?: number; hand?: boolean; /** hides what the close-up does not need */ dim?: number;
};
const CHIP: k.Plan = { x: -32, y: 26, w: 24, d: 20, r: 1.5 };
const PULSE_PATH: k.Point3[] = [[-8, 44, 3], [-2, 44, 3], [-2, 72, 3], [24, 72, 3], [24, 66, 3]];
const along = (points: k.Point3[], t: number): k.Point3 => {
  const lengths = points.slice(1).map((q, i) => Math.hypot(q[0] - points[i][0], q[1] - points[i][1]));
  let left = t * lengths.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i]) { const f = left / lengths[i]; return [0, 1, 2].map((j) => mix(points[i][j], points[i + 1][j], f)) as k.Point3; }
    left -= lengths[i];
  }
  return points[points.length - 1];
};
const Trace = ({ p, d }: { p: P; d: k.Point3[] }) => (
  <g fill="none" strokeLinejoin="round" strokeLinecap="round">
    <path d={line(p, d)} stroke={INK} strokeWidth={2.2 * p.scale} /><path d={line(p, d)} stroke={GOLD} strokeWidth={1.3 * p.scale} />
  </g>
);

const Movement = ({ p, steps = 0, fire = 0, bend = 0, volts = 0, open = 1, pulse = -1, feed = 0, hand = true, dim = 0 }: Works & { p: P }) => {
  const a0 = rotorAngle(steps);
  const a1 = mesh(ROTOR, WHEEL, a0, 6, 36), a2 = mesh(WHEEL, SECONDS, a1, 6, 30);
  const handAngle = -Math.PI / 2 + (steps * TAU) / 60;
  const lit = Math.abs(fire);
  const left = fire > 0 ? NORTH : SOUTH, right = fire > 0 ? SOUTH : NORTH;
  const frame = useCurrentFrame();
  const supply: k.Point3[] = [[-24, 2, 3], [-24, 26, 3]], supply2: k.Point3[] = [[-16, 0, 3], [-16, 26, 3]];
  const slide = -46 * open;
  return (
    <g>
      <Solid s={k.cylinder(0, 0, 100, -8, 10, p, 96)} c={PLATE} w={4} />
      <path d={k.ring(0, 0, 95, 2, p, 96)} fill="none" stroke="#CFC6DC" strokeWidth={3} />
      {([[-86, -14], [84, -30], [-8, 88], [62, -62]] as V2[]).map(([x, y]) => (
        <g key={x} opacity={1 - dim}><path d={k.ring(x, y, 5, 2, p)} fill="#D9D5E2" stroke={INK} strokeWidth={2.5} /><path d={k.lineOnTop([x - 3.4, y - 2], [x + 3.4, y + 2], 2, p)} stroke={INK} strokeWidth={5} /></g>
      ))}
      <Trace p={p} d={supply} /><Trace p={p} d={supply2} /><Trace p={p} d={PULSE_PATH} />
      <Trace p={p} d={[[-8, 38, 3], [2, 38, 3], [2, 67, 3], [20, 67, 3], [20, 64, 3]]} />
      {feed > 0 && range(4).map((i) => {
        const t = ((frame / 26 + i / 4) % 1);
        const [x, y] = k.iso(along([[-24, 0, 3], [-24, 26, 3]], t), p);
        return <circle key={i} cx={x} cy={y} r={1.6 * p.scale} fill={VIOLET} opacity={feed} />;
      })}

      {/* battery */}
      <g opacity={1 - dim}>
      <Solid s={k.cylinder(-42, -40, 40, 2, 13, p, 72)} c={STEEL} />
      <path d={k.ring(-42, -40, 34, 15, p, 72)} fill="none" stroke={INK} strokeWidth={2.5} opacity={0.5} />
      <path d={k.lineOnTop([-52, -40], [-32, -40], 15, p) + k.lineOnTop([-42, -50], [-42, -30], 15, p)} stroke={INK} strokeWidth={3.4 * p.scale} strokeLinecap="round" opacity={0.75} /></g>

      {/* motor */}
      {([-1, 1] as const).map((s) => (
        <g key={s}>
          <Solid s={k.extrude(pole(s), 3, 5, p, { convex: false })} c={STEEL} />
          {lit > 0 && <path d={k.onTop(pole(s), 8, p, true)} fill={s < 0 ? left : right} opacity={0.62 * lit} />}
        </g>
      ))}
      {[...[0, Math.PI]].map((o) => ({ o, y: Math.sin(a0 + o) })).sort((a, b) => a.y - b.y).map(({ o }) => (
        <Solid key={o} s={k.extrude(halfDisc(10, a0 + o - Math.PI / 2), 3, 8, p)} c={o === 0 ? RED : BLUE} />
      ))}
      <Tube p={p} x0={ROTOR[0] - 17} x1={ROTOR[0] + 17} y={58} z={9} r={9} dark="#8C4A1C" light="#F0B27A" bands={17} />
      {lit > 0 && <path d={line(p, [[19, 49, 14], [53, 49, 14], [53, 64, 14], [19, 64, 14]], true)} fill="none" stroke={VIOLET} strokeWidth={9} strokeLinejoin="round" opacity={lit} />}

      {/* chip, crystal */}
      <Solid s={k.slabOf(CHIP, 3, 6, p, 4)} c={DARK} />
      <path d={k.ring(CHIP.x + 4, CHIP.y + 4, 1.4, 9, p)} fill="#8A7BAA" />
      {open > 0 && <Fork p={p} bend={bend} volts={volts} />}
      <Tube p={p} x0={FX - 1} x1={FX + 1.5} y={FY} z={FZ} r={open > 0 ? 5.6 : 7} dark="#8E8A9C" light="#F7F5FA" />
      {open < 1 && <g opacity={1 - Math.max(0, open - 0.6) / 0.4}>
        {open === 0 && <Trace p={p} d={[[FX, FY, 5], [-32, FY, 5]]} />}
        <Tube p={p} x0={FX - 38 + slide} x1={FX + slide} y={FY} z={FZ} r={7.6} dark="#8E8A9C" light="#FFFFFF" />
      </g>}

      {/* gears and hand */}
      <Wheel p={p} at={ROTOR} r={4} teeth={6} angle={a0} z={11} h={7} c={BRASS} />
      <Wheel p={p} at={WHEEL} r={24} teeth={36} angle={a1} z={13} h={3} c={BRASS} holes={4} />
      <Wheel p={p} at={WHEEL} r={4} teeth={6} angle={a1} z={16} h={7} c={BRASS} />
      <Wheel p={p} at={SECONDS} r={20} teeth={30} angle={a2} z={19} h={3} c={BRASS} holes={3} />
      <Solid s={k.cylinder(0, 0, 3, 22, 8, p, 24)} c={STEEL} />
      {hand && <SecondHand p={p} angle={handAngle} z={30} />}
      {pulse >= 0 && pulse <= 1 && (() => { const [x, y] = k.iso(along(PULSE_PATH, pulse), p); return <circle cx={x} cy={y} r={3 * p.scale} fill={VIOLET} stroke="#FFF" strokeWidth={5} />; })()}
    </g>
  );
};

const SecondHand = ({ p, angle, z }: { p: P; angle: number; z: number }) => {
  const c = Math.cos(angle), s = Math.sin(angle);
  const at = (l: number, w: number): V2 => [l * c - w * s, l * s + w * c];
  return (
    <g>
      <Solid s={k.extrude([at(-20, -2.4), at(80, -0.9), at(80, 0.9), at(-20, 2.4)], z, 1.5, p)} c={["#4A1C82", "#54228F", "#5E299F", VIOLET, "#8A4FD0"]} w={2} />
      <Solid s={k.cylinder(0, 0, 5, z, 2.6, p, 28)} c={["#4A1C82", "#54228F", "#5E299F", VIOLET, "#8A4FD0"]} w={2} />
    </g>
  );
};

/** The closed watch. `lift` raises the dial, hands and glass rim off the works. */
const Watch = ({ p, steps }: { p: P; steps: number }) => {
  const hand = (turn: number, length: number, w: number, z: number) => {
    const a = -Math.PI / 2 + turn * TAU, c = Math.cos(a), s = Math.sin(a);
    const at = (l: number, o: number): V2 => [l * c - o * s, l * s + o * c];
    return <Solid s={k.extrude([at(-12, -w), at(length, -w * 0.7), at(length, w * 0.7), at(-12, w)], z, 1.5, p)} c={DARK} w={2} />;
  };
  return (
    <g>
      <Solid s={k.slabOf({ x: -48, y: -330, w: 96, d: 250, r: 6 }, -10, 12, p, 6)} c={DARK} />
      <Solid s={k.cylinder(118, 0, 9, 4, 14, p, 24)} c={STEEL} />
      {[-62, 38].map((x) => <Solid key={x} s={k.slabOf({ x, y: -128, w: 24, d: 60, r: 6 }, -6, 18, p, 5)} c={STEEL} />)}
      {[-62, 38].map((x) => <Solid key={x} s={k.slabOf({ x, y: 68, w: 24, d: 60, r: 6 }, -6, 18, p, 5)} c={STEEL} />)}
      <Solid s={k.slabOf({ x: -48, y: 80, w: 96, d: 250, r: 6 }, -10, 12, p, 6)} c={DARK} />
      <Solid s={k.cylinder(0, 0, 114, -10, 36, p, 120)} c={STEEL} w={4} />
      <path d={k.ring(0, 0, 102, 26, p, 120)} fill="#FFFFFF" stroke={INK} strokeWidth={4} />
      {range(60).map((i) => {
        const a = (i / 60) * TAU, big = i % 5 === 0;
        return <path key={i} d={k.lineOnTop([Math.cos(a) * (big ? 80 : 92), Math.sin(a) * (big ? 80 : 92)], [Math.cos(a) * 96, Math.sin(a) * 96], 26, p)} stroke={INK} strokeWidth={big ? 13 : 4} />;
      })}
      {hand(10.15 / 12, 48, 4, 27)}{hand(9 / 60, 74, 3, 29)}
      <SecondHand p={p} angle={-Math.PI / 2 + ((steps + 30) * TAU) / 60} z={32} />
    </g>
  );
};

/* ---------- framing ---------- */

const Frame = ({ children, over }: { children: ReactNode; over?: ReactNode }) => (
  <div className="iso" data-theme="light">
    <Canvas>
      <defs><linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={BG} stopOpacity="0" /><stop offset="1" stopColor={BG} /></linearGradient></defs>
      {children}
      <rect x="0" y="1200" width="1080" height="105" fill="url(#fade)" /><rect x="0" y="1304" width="1080" height="616" fill={BG} />
      {over}
    </Canvas>
  </div>
);
const Txt = ({ x = 540, y, size, color = INK, o = 1, anchor = "middle", weight = 800, children }: { x?: number; y: number; size: number; color?: string; o?: number; anchor?: "start" | "middle" | "end"; weight?: number; children: ReactNode }) => (
  <text x={x} y={y} textAnchor={anchor} fontSize={size} fontWeight={weight} fill={color} opacity={o} stroke={BG} strokeWidth={18} strokeLinejoin="round" paintOrder="stroke" style={{ fontVariantNumeric: "tabular-nums", letterSpacing: size > 90 ? "-0.02em" : 0 }}>{children}</text>
);
const Label = ({ p, to, x, y, at, until = 1e6, color = INK, children }: { p: P; to: k.Point3; x: number; y: number; at: number; until?: number; color?: string; children: string }) => {
  const q = useProgress(), o = q(at, 10) * (1 - q(until, 8));
  const [tx, ty] = k.iso(to, p), d = `M${x} ${y + (ty > y ? 18 : -54)} L${tx} ${ty}`;
  return <g opacity={o}><path d={d} stroke={BG} strokeWidth={17} strokeLinecap="round" /><path d={d} stroke={color} strokeWidth={7} strokeLinecap="round" /><circle cx={tx} cy={ty} r={12} fill={color} stroke="#FFF" strokeWidth={4} /><Txt x={x} y={y} size={66} color={color}>{children}</Txt></g>;
};
const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
/** A step of the hand that starts at frame `at`, with a small overshoot. */
const tick = (frame: number, at: number, length = 5) => {
  const t = Math.min(1, Math.max(0, (frame - at) / length));
  return t === 1 ? 1 + 0.12 * Math.exp(-(frame - at - length) / 2.5) * Math.sin((frame - at - length) * 1.4) : t * t * (3 - 2 * t);
};

const WATCH: Shot = { x: 0, y: 0, scale: 3.15, sy: 835 };
const WHOLE: Shot = { x: 0, y: 0, scale: 3.7, sy: 830 };
const CAN: Shot = { x: -60, y: 36, scale: 12, sy: 760 };
const FORK: Shot = { x: -60, y: 36, scale: 17.5, sy: 800 };
const FEED: Shot = { x: -44, y: 10, scale: 7.6, sy: 930 };
const MOTOR: Shot = { x: 32, y: 38, scale: 9.5, sy: 740 };

/* ---------- scenes ---------- */

const Count = () => {
  const frame = useCurrentFrame(), at = useCue()("ticks"), start = 12;
  const n = interpolate(frame, [start, at], [0, 32768], clamp);
  return (
    <Frame over={<><Txt y={330} size={190} color={VIOLET}>{fmt(n)}</Txt><Txt y={410} size={50} color={palette.muted}>one second, slowed down</Txt></>}>
      <Watch p={camera(WATCH, 26)} steps={tick(frame, start - 5) + tick(frame, at)} />
      <rect x="0" y="0" width="1080" height="425" fill={BG} /><rect x="0" y="-560" width="1080" height="135" fill="url(#fade)" transform="scale(1 -1)" />
    </Frame>
  );
};

const Can = () => {
  const frame = useCurrentFrame(), cue = useCue();
  const off = smooth(frame, 2, 30), open = smooth(frame, cue("a") - 4, cue("tuning"));
  const cam = between(between(WATCH, WHOLE, off), CAN, smooth(frame, 22, cue("metal")));
  const p = camera(between(cam, FORK, smooth(frame, cue("tuning"), 170)), mix(26, 8, off));
  return (
    <Frame>
      <Movement p={p} open={open} hand={false} dim={smooth(frame, cue("tuning"), 170)} />
      {off < 1 && <g transform={`translate(0 ${-900 * off * off})`} opacity={1 - Math.max(0, off - 0.6) / 0.4}><Watch p={p} steps={1} /></g>}
      <Label p={p} to={[-66, 36, 17]} x={540} y={420} at={cue("this")} until={cue("a") - 8}>metal can</Label>
      <Label p={p} to={[FX - 26, FY - 3, 12]} x={540} y={400} at={cue("tuning")} color={VIOLET}>quartz tuning fork</Label>
    </Frame>
  );
};

const Ring = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const on = cue("across"), run = cue("vibrating");
  // One push out, one push in, then let go; later the steady vibration.
  const push = smooth(frame, on, on + 16) - 2 * smooth(frame, cue("changes"), cue("changes") + 16) + smooth(frame, cue("So"), cue("So") + 14);
  const swing = Math.sin(((frame - run) / 9) * TAU) * smooth(frame, run - 4, run + 14);
  const v = frame < run - 4 ? push : swing;
  const back = smooth(frame, cue("So"), cue("can") + 6), again = smooth(frame, cue("keep"), run + 8);
  const p = camera(between(between(FORK, FEED, back), { ...FORK, scale: 15, sy: 860 }, again));
  const sign = (s: 1 | -1) => {
    const [x, y] = k.iso([FX + 7, FY + s * 2.8, FZ], p), plus = s * v > 0;
    const o = Math.min(1, Math.abs(v) * 1.6) * (1 - back);
    return <g key={s} opacity={o} transform={`translate(${x + 30} ${y + s * 100})`}><circle r={48} fill={plus ? NORTH : SOUTH} stroke="#FFF" strokeWidth={6} /><path d={plus ? "M-22 0H22M0 -22V22" : "M-22 0H22"} stroke="#FFF" strokeWidth={12} strokeLinecap="round" /></g>;
  };
  return (
    <Frame over={<>
      <Txt y={330} size={104} color={VIOLET} o={q(on, 8) * (1 - q(cue("So"), 8))}>voltage bends it</Txt>
      <Txt y={330} size={190} color={VIOLET} o={q(cue("32,768"), 8)}>32,768</Txt>
      <Txt y={410} size={62} o={q(cue("times"), 8)}>times a second</Txt>
      <Txt y={1225} size={46} color={palette.muted} o={q(on, 8) * (1 - q(cue("So"), 6)) + q(run, 8)}>{frame < run ? "bending exaggerated" : "slowed down, bending exaggerated"}</Txt>
    </>}>
      <Movement p={p} bend={2.6 * v} volts={v} feed={back} hand={false} dim={1 - back + again} />
      {sign(-1)}{sign(1)}
      <Label p={p} to={[-54, -30, 15]} x={190} y={330} at={cue("battery") + 6} until={cue("fork")}>battery</Label>
    </Frame>
  );
};

const Halve = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const first = cue("halve"), second = first + 22, from = cue("again") + 8, end = cue("one");
  const when = (i: number) => (i === 0 ? -20 : i === 1 ? first : i === 2 ? second : mix(from, end, (i - 3) / 12));
  const settle = smooth(frame, cue("Because"), first);
  const count = range(16).filter((i) => i > 0 && frame >= when(i)).length;
  return (
    <Frame over={<>
      {range(16).map((i) => {
        const o = q(when(i), 6);
        if (o === 0) return null;
        const y = i === 0 ? mix(720, 262, settle) : 262 + i * 62, s = i === 0 ? mix(2.6, 1, settle) : 1;
        const w = (650 * 32768) / 2 ** i / 32768, h = 34, dx = 12, dy = -12;
        const grown = i === 0 ? w * mix(0.12, 1, smooth(frame, 0, cue("number"))) : w * (2 - o), last = i === 15, x0 = 330;
        const face = last ? VIOLET : "#9560D6";
        const barY = i === 0 ? mix(860, y, settle) : y, bx = i === 0 ? mix(215, x0, settle) : x0;
        return (
          <g key={i} opacity={o}>
            <Txt x={i === 0 ? mix(765, 290, settle) : 290} y={y + 18 * s} size={(last ? 72 : 54) * s} anchor="end" color={last || i === 0 ? VIOLET : INK}>{fmt(32768 / 2 ** i)}</Txt>
            <g strokeLinejoin="round">
              <path d={`M${bx} ${barY - h / 2} l${dx} ${dy} h${grown} l${-dx} ${-dy}z`} fill="#CDAEF5" stroke={INK} strokeWidth={2} />
              <path d={`M${bx + grown} ${barY - h / 2} l${dx} ${dy} v${h} l${-dx} ${-dy}z`} fill="#5A2499" stroke={INK} strokeWidth={2} />
              <rect x={bx} y={barY - h / 2} width={grown} height={h} fill={face} stroke={grown > 4 ? INK : face} strokeWidth={grown > 4 ? 2 : 0} />
            </g>
          </g>
        );
      })}
      <g opacity={q(first, 8)}>
        <Txt x={760} y={860} size={240} color={VIOLET}>{count}</Txt>
        <Txt x={760} y={940} size={66}>{count === 1 ? "halving" : "halvings"}</Txt>
      </g>
    </>}>{null}</Frame>
  );
};

/* the chip: fifteen switches in a row that folds back and forth */
const cell = (i: number): V2 => { const row = Math.floor(i / 3), c = i % 3; return [(row % 2 ? 2 - c : c) * 60 - 60, row * 46 - 92]; };
const Chip = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const slow = 14, step = 10, gate = cue("beat"), done = cue("pulse");
  const n = frame <= gate ? Math.max(0, (frame - slow) / step) : ((gate - slow) / step) * (32768 / ((gate - slow) / step)) ** Math.min(1, (frame - gate) / (done - gate));
  const rate = frame <= gate ? 1 / step : (n * Math.log(32768 / ((gate - slow) / step))) / (done - gate);
  const over = frame >= done;
  const p = camera(between({ x: 0, y: -88, scale: 5, sy: 720 }, { x: 0, y: 4, scale: 3, sy: 825 }, smooth(frame, cue("stages") + 60, gate + 20)), 14);
  const out: k.Point3[] = [[60, 92, 13], [104, 92, 13], [140, 92, 13]];
  return (
    <Frame over={<>
      <Txt y={320} size={170} color={VIOLET}>{over ? "32,768" : fmt(Math.floor(n))}</Txt>
      <Txt y={385} size={54}>{Math.floor(n) === 1 ? "beat in" : "beats in"}</Txt>
      <Txt x={760} y={1288} size={74} color={VIOLET} o={q(done, 6)}>1 pulse out</Txt>
    </>}>
      <Solid s={k.slabOf({ x: -104, y: -124, w: 208, d: 248, r: 8 }, -8, 20, p, 6)} c={DARK} w={4} />
      {range(8).flatMap((i) => [-1, 1].map((s) => <Solid key={`${i}${s}`} s={k.slabOf({ x: s < 0 ? -122 : 104, y: i * 28 - 106 - 0, w: 18, d: 12, r: 1 }, -8, 6, p, 2)} c={BRASS} />))}
      <path d={line(p, [[-128, -92, 13], ...range(15).map((i): k.Point3 => [...cell(i), 13]), ...out])} fill="none" stroke={GOLD} strokeWidth={4 * p.scale} strokeLinejoin="round" />
      {range(15).map((i) => {
        const [x, y] = cell(i), period = 2 ** i, blur = rate / period > 0.34 && !over;
        const on = over ? 0 : blur ? 0.5 : Math.floor(n / period) % 2;
        const [cx, cy] = k.iso([x, y, 12 + 5 + 6 * on], p);
        return (
          <g key={i}>
            <Solid s={k.slabOf({ x: x - 16, y: y - 12, w: 32, d: 24, r: 4 }, 12, 4, p, 4)} c={STEEL} />
            <Solid s={k.cylinder(x, y, 9, 16, 1.5 + 7 * on, p, 32)} c={on ? CRYSTAL : STEEL} />
            {on > 0 && <circle cx={cx} cy={cy - 3 * p.scale} r={3.4 * p.scale} fill="#FFFFFF" opacity={0.8 * on} />}
          </g>
        );
      })}
      {/* what each stage passes on: a beat leaves whenever its switch drops */}
      {!over && range(15).map((i) => {
        const age = (n % 2 ** i) / rate;
        if (n < 1 || (i > 0 && n < 2 ** i) || rate / 2 ** i > 0.12 || age > 7) return null;
        const a: V2 = i === 0 ? [-128, -92] : cell(i - 1), b = cell(i), t = age / 7;
        const [x, y] = k.iso([mix(a[0], b[0], t), mix(a[1], b[1], t), 26], p);
        return <circle key={i} cx={x} cy={y} r={4 * p.scale} fill={GOLD} stroke={INK} strokeWidth={4} />;
      })}
      {over && (() => { const [x, y] = k.iso([mix(60, 128, q(done, 16)), 92, 22], p); return <circle cx={x} cy={y} r={mix(4, 9, q(done, 16)) * p.scale} fill={VIOLET} stroke="#FFF" strokeWidth={7} />; })()}
    </Frame>
  );
};

const Motor = () => {
  const frame = useCurrentFrame(), cue = useCue();
  const flip = cue("flips"), again = cue("one") + 1;
  const steps = smooth(frame, flip, flip + 16) + smooth(frame, again, again + 16);
  const pulseOf = (from: number, to: number) => interpolate(frame, [from, to], [0, 1]);
  const pulse = frame < 40 ? pulseOf(cue("pulse") - 6, cue("fires") + 4) : pulseOf(again - 18, again - 3);
  const fire = smooth(frame, cue("fires") + 4, cue("fires") + 10) * (1 - smooth(frame, flip + 16, flip + 24)) - smooth(frame, again - 3, again) * (1 - smooth(frame, again + 16, again + 24));
  const p = camera(between(MOTOR, WHOLE, smooth(frame, cue("turn"), cue("make"))));
  return (
    <Frame>
      <Movement p={p} steps={steps} fire={-fire} pulse={pulse} />
      <Label p={p} to={[40, 62, 17]} x={560} y={1190} at={cue("coil")} until={cue("turn")}>coil</Label>
      <Label p={p} to={[42, 30, 11]} x={885} y={1100} at={cue("magnet") - 4} until={cue("turn")} color={NORTH}>magnet</Label>
      <Label p={p} to={[38, -10, 16]} x={870} y={520} at={cue("gears") + 6}>gears</Label>
    </Frame>
  );
};

const Beat = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const last = cue("beat"), ticks = range(8).map((i) => last - 30 * (6 - i));
  const steps = ticks.reduce((sum, at) => sum + (frame >= at ? tick(frame, at) : 0), 2);
  const p = camera(between(WHOLE, { ...WHOLE, scale: 3.85, sy: 850 }, smooth(frame, 0, 200)));
  const [fx, fy] = k.iso([FX - 18, FY, 10], p);
  const on = q(cue("every"), 10);
  return (
    <Frame over={<>
      <Txt y={320} size={150} color={VIOLET} o={q(cue("32,768th"), 8)}>32,768 beats</Txt>
      <Txt y={410} size={84} o={q(last, 5)}>= 1 tick</Txt>
    </>}>
      <Movement p={p} steps={steps} bend={1.7 * Math.sin((frame / 5) * TAU)} />
      <g opacity={on}>{range(2).map((i) => { const t = ((frame / 24 + i / 2) % 1); return <circle key={i} cx={fx} cy={fy} r={95 + 60 * t} fill="none" stroke={VIOLET} strokeWidth={8} opacity={1 - t} />; })}</g>
    </Frame>
  );
};

export const scenes = [Count, Can, Ring, Halve, Chip, Motor, Beat];
