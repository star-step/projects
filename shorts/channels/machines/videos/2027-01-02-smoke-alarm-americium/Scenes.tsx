import type { CSSProperties, ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import * as k from "../../../../skills/anatomy/kit/iso-kit";
import "../../../../skills/anatomy/kit/iso.css";
import { Canvas, useCue, useProgress } from "../../../../src/kit";

type P = k.Projection;
type Shades = [string, string, string, string, string]; // darkest side to top
const TAU = Math.PI * 2;
const INK = "#16303A", BG = "#E4F0F1", HOT = "#B03A06", AMBER = "#F59A0B", PLUS = "#D8342B", MINUS = "#1F5FC4";
const WHITE: Shades = ["#AFC0C6", "#C3D1D6", "#D6E1E4", "#E4ECEE", "#FFFFFF"];
const STEEL: Shades = ["#7C929C", "#93A7B0", "#AABBC3", "#BFCDD3", "#D5E0E4"];
const BOARD: Shades = ["#8DA3A9", "#9CB0B6", "#ABBDC2", "#B9C9CD", "#C6D5D8"];
const DARK: Shades = ["#2C444E", "#37525D", "#43606C", "#506F7B", "#6A8894"];
const SOURCE: Shades = ["#B35A00", "#CC6D00", "#E28208", AMBER, "#FFC04A"];

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const smooth = (f: number, a: number, b: number) => { const c = clamp01((f - a) / (b - a)); return c * c * (3 - 2 * c); };
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
/** A repeatable random number from 0 to 1. */
const rnd = (a: number, b: number, c: number) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };

/** `px` pixels to the unit, with the world point `at` at (540, sy). */
const camera = (px: number, el: number, at: k.Point3, sy = 700): P => {
  const base: P = { origin: [0, 0], scale: px / Math.sqrt(1.6), azimuth: 62, elevation: el };
  const [a, b] = k.iso(at, base);
  return { ...base, origin: [540 - a, sy - b] };
};
const Solid = ({ s, c, w = 4, o = 1 }: { s: k.SolidPaths; c: Shades; w?: number; o?: number }) => (
  <g strokeLinejoin="round" opacity={o} style={{
    "--anatomy-weight": `${w}px`, "--anatomy-shade-0": c[0], "--anatomy-shade-1": c[1], "--anatomy-shade-2": c[2], "--anatomy-shade-3": c[3],
    "--anatomy-top": c[4], "--anatomy-paper": c[2], "--anatomy-hi": INK, "--anatomy-faint": "transparent",
  } as CSSProperties} dangerouslySetInnerHTML={{ __html: k.solidSvg(s) }} />
);
const Cyl = ({ p, x = 0, y = 0, r, z, h, c, o, w }: { p: P; x?: number; y?: number; r: number; z: number; h: number; c: Shades; o?: number; w?: number }) => (
  <Solid s={k.cylinder(x, y, r, z, h, p, 64)} c={c} o={o} w={w} />
);

/* ---------- the chamber: two plates, with the source on the lower one ---------- */

const R = 27, GAP = 28, Z0 = 2;
const Lower = ({ p }: { p: P }) => (
  <g>
    <Cyl p={p} r={R} z={0} h={Z0} c={STEEL} />
    <Cyl p={p} r={4.2} z={Z0} h={1} c={WHITE} w={3} />
    <Cyl p={p} r={2.6} z={Z0 + 1} h={0.8} c={SOURCE} w={3} />
  </g>
);
const Upper = ({ p, z = 0, o = 1 }: { p: P; z?: number; o?: number }) => <Cyl p={p} r={R} z={Z0 + GAP + z} h={2} c={STEEL} o={o} />;

/** Alpha particles: straight streaks out of the source. `reach` is how far they get, in units. */
const Rays = ({ p, o, reach = 25, every = 3.5, hit, steep = 0.8 }: { p: P; o: number; reach?: number; every?: number; hit?: boolean; steep?: number }) => {
  const frame = useCurrentFrame(), life = 22, now = Math.floor(frame / every);
  return (
    <g strokeLinecap="round" opacity={o}>
      {range(8).map((j) => {
        const n = now - j, age = frame - n * every;
        if (age >= life) return null;
        const a = rnd(n, 1, 7) * TAU, up = mix(0.12, steep, rnd(n, 2, 7)), flat = Math.sqrt(1 - up * up);
        const len = Math.min(reach / flat, (GAP - 3) / up);
        const at = (d: number): k.Point3 => [Math.cos(a) * flat * d, Math.sin(a) * flat * d, Z0 + 1.8 + up * d];
        const head = len * clamp01(age / 9), tail = len * clamp01((age - 7) / 12);
        const [hx, hy] = k.iso(at(head), p), fade = 1 - clamp01((age - 9) / 13);
        return (
          <g key={n}>
            <path d={k.segment(at(tail), at(head), p)} stroke={AMBER} strokeWidth={9} opacity={fade} />
            <circle cx={hx} cy={hy} r={age < 9 ? 13 : hit ? 13 + 1.2 * (age - 9) : 13} fill={age < 9 || !hit ? AMBER : "none"} stroke={HOT} strokeWidth={4} opacity={fade} />
          </g>
        );
      })}
    </g>
  );
};

type Charge = { key: string; sx: number; sy: number; sign: 1 | -1; o: number; gray: number };
const Ion = ({ sx, sy, sign, o, gray }: Charge) => (
  <g transform={`translate(${sx} ${sy})`} opacity={o}>
    <circle r={21} fill={sign > 0 ? PLUS : MINUS} stroke={INK} strokeWidth={4} />
    {gray > 0 && <circle r={21} fill="#9AA8AD" stroke={INK} strokeWidth={4} opacity={gray} />}
    <path d={sign > 0 ? "M-10 0 H10 M0 -10 V10" : "M-10 0 H10"} stroke="#FFF" strokeWidth={6} strokeLinecap="round" opacity={1 - gray} />
  </g>
);
/** The smoke specks that have drifted into the chamber: entering from the left, then hovering. */
const SPECKS: k.Point3[] = [[-15, 6, 9], [-3, 14, 20], [10, -8, 23], [15, 8, 10], [1, 17, 8], [-12, -6, 22], [18, -4, 17]];
const speckAt = (i: number, t: number, frame: number, p: P): [number, number] => {
  const [x, y] = k.iso(SPECKS[i], p), c = smooth(t, i * 0.06, 0.64 + i * 0.06);
  return [x - 900 * (1 - c) + 8 * Math.sin(frame / 13 + i * 2), y - 60 * (1 - c) + 8 * Math.cos(frame / 16 + i)];
};
/** Pairs of charges, made along the tracks. They drift to the plate of the other sign, unless smoke catches them. */
const Ions = ({ p, start = -999, drift = 1, smoke = 0 }: { p: P; start?: number; drift?: number; smoke?: number }) => {
  const frame = useCurrentFrame(), life = 84, n = 13;
  const list = range(n).flatMap((i): Charge[] => {
    const shifted = frame + (i * life) / n, round = Math.floor(shifted / life), age = shifted - round * life;
    if (frame - age < start) return [];
    const a = rnd(i, round, 1) * TAU, r = mix(8, 22, rnd(i, round, 2)), z = mix(9, 22, rnd(i, round, 3));
    const caught = smoke > 0.35 && rnd(i, round, 4) < smoke;
    return ([1, -1] as const).map((sign) => {
      const t = clamp01((age - 8) / (life - 16)), end = sign > 0 ? Z0 + 1.5 : Z0 + GAP - 1.5;
      const apart = sign * 2.2 * clamp01(age / 8);
      let [sx, sy] = k.iso([r * Math.cos(a) + apart, r * Math.sin(a), mix(z, end, t * drift)], p), gray = 0;
      if (caught) {
        const spots = SPECKS.map((_, s) => speckAt(s, 1, frame, p)).sort((u, v) => Math.hypot(u[0] - sx, u[1] - sy) - Math.hypot(v[0] - sx, v[1] - sy));
        const g = smooth(age, 8, 34);
        sx = mix(sx, spots[0][0] + sign * 24, g); sy = mix(sy, spots[0][1] + sign * 12, g); gray = smooth(age, 28, 38);
      }
      return { key: `${i}${sign}`, sx, sy, sign, gray, o: clamp01(age / 5) * clamp01((life - age) / 8) };
    });
  });
  return <g>{list.map(({ key, ...c }) => <Ion key={key} {...c} />)}</g>;
};
const Specks = ({ p, t }: { p: P; t: number }) => {
  const frame = useCurrentFrame();
  return <g>{SPECKS.map((_, i) => {
    const [x, y] = speckAt(i, t, frame, p);
    return <g key={i} transform={`translate(${x} ${y}) rotate(${frame + i * 50})`} opacity={clamp01(t * 8)}>
      {[INK, "#56656B"].map((c, j) => <g key={c} fill={c}><circle r={j ? 30 : 34} /><circle cx={25} cy={14} r={j ? 21 : 25} /><circle cx={-22} cy={17} r={j ? 23 : 27} /><circle cx={4} cy={-25} r={j ? 20 : 24} /></g>)}
    </g>;
  })}</g>;
};

/* ---------- the circuit ---------- */

const Circuit = ({ p, level, o = 1, dot }: { p: P; level: number; o?: number; dot: number }) => {
  const [cx, ty] = k.iso([0, 0, Z0 + GAP + 1], p), [, by] = k.iso([0, 0, 1], p);
  const w = R * p.scale * Math.sqrt(1.6), left = cx - w, right = cx + w, M = 1190;
  const wire: [number, number][] = [[left, by], [110, by], [110, M], [970, M], [970, ty], [right, ty]];
  const d = k.pathOf(wire), a = mix(-62, 42, level) + level * 2 * Math.sin(dot / 9);
  return (
    <g opacity={o} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d={d} stroke={INK} strokeWidth={18} />
      <path d={d} stroke="#F2F8F8" strokeWidth={8} />
      {/* electrons leave the upper plate, go round through the battery, and come back to the lower one */}
      <path d={d} stroke={MINUS} strokeWidth={17} strokeDasharray="0.1 58" strokeDashoffset={dot * 3} opacity={clamp01(level * 2.2)} />
      <g transform="translate(970 850)">
        <rect x={-42} y={-95} width={84} height={190} rx={12} fill="#F2F8F8" stroke={INK} strokeWidth={6} />
        <rect x={-18} y={-112} width={36} height={18} rx={4} fill={INK} />
        <path d="M-17 -52 H17 M0 -69 V-35" stroke={PLUS} strokeWidth={9} /><path d="M-17 52 H17" stroke={MINUS} strokeWidth={9} />
      </g>
      <g transform={`translate(540 ${M + 18})`}>
        <path d="M-165 66 V-20 A165 165 0 0 1 165 -20 V66 Z" fill="#FFF" stroke={INK} strokeWidth={8} />
        {range(7).map((i) => <path key={i} d="M0 -130 V-148" transform={`translate(0 -2) rotate(${-62 + i * 20.7})`} stroke={INK} strokeWidth={6} />)}
        <path d="M0 0 V-124" transform={`translate(0 -2) rotate(${a})`} stroke={HOT} strokeWidth={12} />
        <circle r={15} cy={-2} fill={INK} />
        <text y={50} textAnchor="middle" fontSize={40} fontWeight={800} fill={INK}>current</text>
      </g>
    </g>
  );
};

/* ---------- the whole alarm ---------- */

const BR = 62;
const LED: k.Plane = [30, 30];
const Cover = ({ p, z = 0, o = 1, red = 0, still }: { p: P; z?: number; o?: number; red?: number; still?: boolean }) => {
  const frame = useCurrentFrame(), on = red > 0 ? red : still ? 0 : Number(frame % 40 < 8);
  const [lx, ly] = k.iso([LED[0], LED[1], 40 + z], p);
  return (
    <g opacity={o}>
      <Cyl p={p} r={BR} z={6 + z} h={20} c={WHITE} />
      {range(40).map((i) => {
        const a = (i / 40) * TAU, [vx, vy] = k.towardViewer(p);
        if (Math.cos(a) * vx + Math.sin(a) * vy < 0.12 * Math.hypot(vx, vy)) return null;
        return <path key={i} d={k.segment([BR * Math.cos(a), BR * Math.sin(a), 11 + z], [BR * Math.cos(a), BR * Math.sin(a), 21 + z], p)} stroke={INK} strokeWidth={11} strokeLinecap="round" />;
      })}
      <Cyl p={p} r={BR - 6} z={26 + z} h={8} c={WHITE} />
      <path d={k.ring(0, 0, 22, 34 + z, p, 64)} fill="#E4ECEE" stroke={INK} strokeWidth={4} />
      <circle cx={lx} cy={ly + 26} r={11 + 5 * on} fill={on ? "#FF3B2E" : "#8A2A22"} stroke={INK} strokeWidth={4} />
    </g>
  );
};
const Base = ({ p, can }: { p: P; can: number }) => (
  <g>
    <Cyl p={p} r={BR} z={-8} h={4} c={WHITE} />
    <Cyl p={p} r={BR - 5} z={-4} h={3} c={BOARD} />
    <Cyl p={p} x={-36} y={-20} r={12} z={-1} h={9} c={DARK} />
    <Solid s={k.slabOf({ x: -18, y: -51, w: 34, d: 17, r: 2 }, -1, 15, p)} c={DARK} />
    {can > 0 && <Cyl p={p} r={R + 2} z={-1} h={34} c={STEEL} o={can} />}
    {[[40, -22], [46, -8], [-44, 14], [-34, 34]].map(([x, y]) => <Solid key={x} s={k.slabOf({ x, y, w: 7, d: 4, r: 1 }, -1, 4, p)} c={DARK} w={3} />)}
  </g>
);

const Puffs = ({ o, x = 0 }: { o: number; x?: number }) => {
  const frame = useCurrentFrame();
  return <g opacity={o}>{range(16).map((i) => {
    const t = ((frame * 0.0075 + i / 16) % 1), px = 540 + x + 330 * Math.sin(i * 2.4) + 50 * Math.sin(t * 6 + i);
    return <circle key={i} cx={px} cy={1260 - t * 560} r={45 + 65 * t} fill="#6F8087" opacity={0.42 * Math.sin(Math.PI * t)} />;
  })}</g>;
};
/** The radiation warning sign: a plain trefoil. */
const Trefoil = ({ x, y, s, spin }: { x: number; y: number; s: number; spin: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle r={120} fill={AMBER} stroke={INK} strokeWidth={9} />
    <g transform={`rotate(${spin})`} fill={INK}>
      {[0, 120, 240].map((a) => <path key={a} transform={`rotate(${a})`} d="M-15 -26 L-48 -83 A96 96 0 0 1 48 -83 L15 -26 A30 30 0 0 0 -15 -26 Z" />)}
      <circle r={19} />
    </g>
  </g>
);

/* ---------- page furniture ---------- */

const Frame = ({ children }: { children: ReactNode }) => (
  <div className="iso" data-theme="light" style={{ position: "absolute", inset: 0 }}><Canvas>{children}</Canvas></div>
);
const Txt = ({ x = 540, y = 300, size = 112, color = INK, o = 1, children }: { x?: number; y?: number; size?: number; color?: string; o?: number; children: ReactNode }) => (
  o <= 0 ? null : <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight={800} fill={color} opacity={o} stroke={BG} strokeWidth={16} strokeLinejoin="round" paintOrder="stroke" style={{ letterSpacing: size > 90 ? "-0.02em" : 0 }}>{children}</text>
);
const Sign = ({ x, y, sign, o }: { x: number; y: number; sign: 1 | -1; o: number }) => (
  <g transform={`translate(${x} ${y}) scale(${o})`}>
    <circle r={44} fill={sign > 0 ? PLUS : MINUS} stroke={INK} strokeWidth={6} />
    <path d={sign > 0 ? "M-21 0 H21 M0 -21 V21" : "M-21 0 H21"} stroke="#FFF" strokeWidth={12} strokeLinecap="round" />
  </g>
);
const CHAMBER = camera(12.6, 21, [0, 0, 16], 700);
const upperY = k.iso([0, 0, Z0 + GAP + 2], CHAMBER)[1], lowerY = k.iso([0, 0, 1], CHAMBER)[1];

/* ---------- scenes ---------- */

const Hook = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const rad = cue("radioactive");
  const second = cue("notices"), on = q(rad - 4, 12);
  const p = camera(6.9, 40 + 2 * Math.sin(frame / 30), [0, 0, 14], 800);
  const [cx, cy] = k.iso([0, 0, 34], p);
  return (
    <Frame>
      <Cover p={p} />
      {range(3).map((i) => { const t = ((frame - rad) / 45 + i / 3) % 1; return frame > rad && <ellipse key={i} cx={cx} cy={cy} rx={140 + 330 * t} ry={(140 + 330 * t) * 0.66} fill="none" stroke={AMBER} strokeWidth={12} opacity={on * (1 - t)} />; })}
      {on > 0 && <Trefoil x={cx} y={cy} s={on * 1.15} spin={(1 - on) * -120} />}
      <Puffs o={q(second, 20) * 1.2} />
      <Txt size={140} color={HOT} o={q(rad - 3, 8)}>radioactive</Txt>
    </Frame>
  );
};

const Inside = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const am = cue("americium"), chamber = cue("between"), plates = cue("plates"), two = cue("two");
  const lift = smooth(frame, 6, 40), zoom = smooth(frame, am - 26, am + 6), down = smooth(frame, chamber - 8, two + 6);
  const px = 6.9 * (12.6 / 6.9) ** zoom, p = camera(px, mix(40, 21, zoom), [0, 0, mix(8, 16, zoom)], mix(800, 700, zoom));
  const [sx, sy] = k.iso([0, 0, Z0 + 2], p), lab = q(am - 2, 10);
  const pulse = 1 + 0.12 * Math.sin(frame / 5);
  return (
    <Frame>
      {zoom < 0.35 && <g opacity={1 - zoom / 0.35}><Base p={p} can={1} /></g>}
      {zoom > 0 && <g opacity={clamp01(zoom / 0.35)}><Lower p={p} /></g>}
      {lab > 0 && <ellipse cx={sx} cy={sy - 8} rx={78 * pulse} ry={44 * pulse} fill="none" stroke={HOT} strokeWidth={9} opacity={lab * (1 - q(chamber, 10))} />}
      {down > 0 && <Upper p={p} z={34 * (1 - down)} o={clamp01(down * 2)} />}
      {lift < 1 && <Cover p={p} z={75 * lift} o={1 - smooth(lift, 0.35, 1)} still />}
      <Txt size={128} color={HOT} o={lab * (1 - q(chamber - 8, 7))}>americium</Txt>
      <Txt size={128} o={q(two - 2, 8)}>two plates</Txt>
      <Sign x={900} y={upperY - 30} sign={1} o={q(plates - 8, 10)} />
      <Sign x={900} y={lowerY + 60} sign={-1} o={q(plates - 8, 10)} />
    </Frame>
  );
};

const Fire = () => {
  const cue = useCue(), q = useProgress();
  const fires = cue("fires"), knock = cue("knock"), electrons = cue("electrons");
  return (
    <Frame>
      <Lower p={CHAMBER} />
      <Rays p={CHAMBER} o={q(fires - 6, 6)} />
      <Ions p={CHAMBER} start={knock - 6} drift={0.12} />
      <Upper p={CHAMBER} />
      <Txt o={q(cue("particles") - 3, 8) * (1 - q(knock - 9, 7))} color={HOT}>tiny particles</Txt>
      <Txt o={q(electrons - 3, 8)} size={104} color={MINUS}>electrons loose</Txt>
      <g transform="translate(0 1160)" opacity={q(electrons - 3, 10)}>
        <Ion key="a" sx={140} sy={0} sign={1} o={1} gray={0} /><Txt x={315} y={17} size={50}>charged air</Txt>
        <Ion key="b" sx={640} sy={0} sign={-1} o={1} gray={0} /><Txt x={785} y={17} size={50}>electron</Txt>
      </g>
      <Txt y={1255} size={40} o={q(electrons - 3, 10)}>illustration, not to scale</Txt>
    </Frame>
  );
};

const Flow = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const plates = cue("plates"), current = cue("current"), makes = cue("makes");
  const level = smooth(frame, makes - 4, current);
  return (
    <Frame>
      <Circuit p={CHAMBER} level={level} o={q(plates - 10, 14)} dot={frame} />
      <Lower p={CHAMBER} />
      <Rays p={CHAMBER} o={0.55} every={6} />
      <Ions p={CHAMBER} drift={1} />
      <Upper p={CHAMBER} />
      <Txt o={q(cue("charged") - 3, 8) * (1 - q(cue("weak") - 9, 7))} size={104}>they drift apart</Txt>
      <Txt o={q(cue("weak") - 3, 8)} size={104} color={HOT}>a weak current</Txt>
    </Frame>
  );
};

const Smoke = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const inn = cue("drifts"), sticks = cue("sticks"), cancels = cue("cancels"), drops = cue("drops"), off = cue("alarm");
  const t = clamp01((frame - inn + 10) / (sticks - inn + 16));
  const level = mix(1, 0.1, smooth(frame, cancels, drops + 10)), ring = frame >= off - 2;
  const flash = ring ? 0.5 + 0.5 * Math.cos((frame - off) / 2.4) : 0;
  return (
    <Frame>
      <Circuit p={CHAMBER} level={level} dot={frame} />
      <Lower p={CHAMBER} />
      <Rays p={CHAMBER} o={0.45} every={6} />
      <Specks p={CHAMBER} t={t} />
      <Ions p={CHAMBER} drift={1} smoke={0.92 * smooth(frame, sticks - 34, cancels)} />
      <Upper p={CHAMBER} />
      <Txt o={q(0, 8) * (1 - q(cancels - 9, 7))} size={128}>smoke</Txt>
      <Txt o={q(cancels - 2, 8) * (1 - q(drops - 9, 7))} size={104}>charge cancelled</Txt>
      <Txt o={q(drops - 2, 8) * (1 - q(off - 8, 6))} size={112} color={HOT}>current drops</Txt>
      {ring && <g>
        <rect x={250} y={195} width={580} height={150} rx={75} fill={PLUS} stroke={INK} strokeWidth={8} opacity={0.65 + 0.35 * flash} />
        <text x={540} y={307} textAnchor="middle" fontSize={112} fontWeight={800} fill="#FFF">ALARM</text>
        {[1, 2].map((i) => [-1, 1].map((s) => <path key={`${i}${s}`} d="M0 -50 A70 70 0 0 1 0 50" transform={`translate(${540 + s * (305 + 42 * i)} 270) scale(${s * (0.8 + i * 0.25)} ${0.8 + i * 0.25})`} fill="none" stroke={PLUS} strokeWidth={13} strokeLinecap="round" opacity={i === 1 ? 1 : 0.35 + 0.65 * flash} />))}
      </g>}
    </Frame>
  );
};

const Shield = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const foil = cue("Foil"), threat = cue("threat"), stop = cue("keep"), und = cue("damaged");
  const p = camera(10.6, 27, [0, 0, 14], 820), RR = 38, H = 34;
  const on = q(foil - 4, 16), top = -2 + H * on, [vx, vy] = k.towardViewer(p), facing = Math.atan2(vy, vx);
  const half = (from: number): k.Point3[] => range(41).map((i) => { const a = from + (i / 40) * Math.PI; return [RR * Math.cos(a), RR * Math.sin(a), 0]; });
  const wall = (from: number) => { const h = half(from); return k.pathOf([...h.map(([x, y]) => k.iso([x, y, -2], p)), ...h.reverse().map(([x, y]) => k.iso([x, y, top], p))], true); };
  const back = facing + Math.PI / 2, front = facing - Math.PI / 2;
  return (
    <Frame>
      <path d={wall(back)} fill="#C3A98F" stroke={INK} strokeWidth={6} strokeLinejoin="round" opacity={on} />
      <Lower p={p} />
      <Rays p={p} o={1} reach={RR - 4} steep={0.5} every={3} hit={frame > stop - 8} />
      <path d={wall(front)} fill="#E8CDB2" fillOpacity={0.5} stroke={INK} strokeWidth={6} strokeLinejoin="round" opacity={on} />
      <Txt o={q(cue("radiation") - 4, 8) * (1 - q(foil - 9, 7))} size={128}>the radiation?</Txt>
      <Txt o={q(foil - 2, 8) * (1 - q(threat - 20, 7))} size={104} color={HOT}>foil and ceramic</Txt>
      <Txt o={q(threat - 10, 8)} size={104}>no health threat</Txt>
      <Txt y={395} o={q(und - 6, 8)} size={38}>if undamaged and used as directed, says the EPA</Txt>
      <Txt y={1240} size={40} o={q(foil, 10)}>illustration, not to scale</Txt>
    </Frame>
  );
};

const End = () => {
  const frame = useCurrentFrame(), cue = useCue(), q = useProgress();
  const feels = cue("feels"), fade = cue("fade"), s = cue("Subscribe"), on = q(s - 3, 12);
  const p = camera(6.9, 40 + 2 * Math.sin(frame / 30), [0, 0, 14], 800);
  const [cx, cy] = k.iso([0, 0, 34], p), amp = mix(1, 0.08, smooth(frame, feels + 6, fade + 14));
  const pts = range(61).map((i): [number, number] => [cx - 128 + i * 4.27, cy + 48 * amp * Math.sin(i / 4 - frame / 3) * Math.sin((Math.PI * i) / 60)]);
  return (
    <Frame>
      <Cover p={p} red={frame > fade + 8 ? 0.5 + 0.5 * Math.cos(frame / 3) : 0} />
      <path d={k.pathOf(pts)} fill="none" stroke={HOT} strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" />
      <Puffs o={1 - 0.5 * on} />
      <Txt size={112} o={q(2, 8) * (1 - q(feels - 9, 7))}>never smells it</Txt>
      <Txt size={112} color={HOT} o={q(feels - 2, 8) * (1 - q(s - 10, 7))}>feels it fade</Txt>
      <g transform={`translate(0 ${(1 - on) * 40})`}><Txt y={330} size={196} color={HOT} o={on}>Subscribe</Txt></g>
    </Frame>
  );
};

export const scenes = [Hook, Inside, Fire, Flow, Smoke, Shield, End];
