import { memo, useId, type ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { Canvas, useCue, useProgress } from "../../../../src/kit";
import { island, shore } from "./shore";
import { palette } from "./script.json"; // src/current imports this file, so its palette is not ready yet here

const { bg: PAPER, ink: INK, accent: SPOT } = palette;
const ROMAN = '"Liberation Serif", serif';
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* ---------- the burin: every tone is a family of lines that swell and taper ---------- */

type Box = [number, number, number, number];
type Tone = (x: number, y: number) => number;

/** One family of cut lines over a box, as filled slivers. `p` is how much of it has been cut. */
const hatch = ([x, y, w, h]: Box, tone: Tone, angle: number, gap: number, max: number, p: number) => {
  const a = (angle * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const cx = x + w / 2, cy = y + h / 2, reach = Math.hypot(w, h) / 2;
  const rows = Math.floor(reach / gap), step = Math.max(5, Math.min(22, reach / 16));
  let d = "";
  for (let k = -rows; k <= rows; k++) {
    const cut = clamp(p * 1.6 - ((k + rows) / (2 * rows + 1)) * 0.6);
    if (cut <= 0) continue;
    const up: string[] = [], down: string[] = [];
    const flush = () => {
      if (up.length > 1) d += `M${up.join("L")}L${down.reverse().join("L")}Z`;
      up.length = 0; down.length = 0;
    };
    for (let t = -reach; t <= mix(-reach, reach, cut); t += step) {
      const px = cx + c * t - s * k * gap, py = cy + s * t + c * k * gap;
      const inside = px > x - step && px < x + w + step && py > y - step && py < y + h + step;
      const v = inside ? clamp(tone(px, py)) : 0;
      const half = v < 0.04 ? 0 : (max * (0.12 + 0.88 * v)) / 2;
      if (half === 0) { flush(); continue; }
      up.push(`${(px - s * half).toFixed(1)} ${(py + c * half).toFixed(1)}`);
      down.push(`${(px + s * half).toFixed(1)} ${(py - c * half).toFixed(1)}`);
    }
    flush();
  }
  return d;
};

const flat = (v: number): Tone => () => v;
/** Lit from the upper left. */
const ball = (cx: number, cy: number, r: number): Tone => (x, y) => 0.38 + 0.36 * ((x - cx) / r) + 0.42 * ((y - cy) / r);
const pipe = (y: number, h: number): Tone => (_, py) => { const u = (py - y) / h; return 0.15 + 1.2 * Math.abs(u - 0.3) ** 1.3; };
const column = (x: number, w: number): Tone => (px) => { const u = (px - x) / w; return 0.1 + 1.25 * Math.abs(u - 0.28) ** 1.3; };

/** A closed shape: paper, hatching inside it, and an outline that is heavier away from the light. */
const Cut = ({ d, box, tone = flat(0.4), angle = -45, gap = 9, w = 4.5, cross = 0, p = 1, line = 3, ink = INK, fill = PAPER }: {
  d: string; box: Box; tone?: Tone; angle?: number; gap?: number; w?: number; cross?: number; p?: number; line?: number; ink?: string; fill?: string;
}) => {
  const id = useId().replace(/\W/g, "");
  if (p <= 0) return null;
  return (
    <g>
      <clipPath id={id}><path d={d} /></clipPath>
      {p > 0.55 && <path d={d} transform={`translate(${line * 0.7} ${line * 0.9})`} fill={ink} stroke={ink} strokeWidth={line * 0.6} opacity={clamp((p - 0.55) * 4)} />}
      <path d={d} fill={fill} opacity={clamp(p * 5)} />
      <g clipPath={`url(#${id})`} fill={ink}>
        <path d={hatch(box, tone, angle, gap, w, p)} />
        {cross > 0 && <path d={hatch(box, (x, y) => tone(x, y) - 1 + cross, angle + 72, gap * 1.1, w * 0.85, p)} />}
      </g>
      <path d={d} fill="none" stroke={ink} strokeWidth={line} strokeLinejoin="round" pathLength={1} strokeDasharray={p < 1 ? `${clamp(p * 1.5)} 2` : undefined} />
    </g>
  );
};

const rect = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}Z`;
const disc = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const Block = ({ at: [x, y, w, h], ...rest }: { at: Box } & Omit<Parameters<typeof Cut>[0], "d" | "box">) => <Cut d={rect(x, y, w, h)} box={[x, y, w, h]} {...rest} />;
const Ball = ({ x, y, r, ...rest }: { x: number; y: number; r: number } & Omit<Parameters<typeof Cut>[0], "d" | "box">) =>
  <Cut d={disc(x, y, r)} box={[x - r, y - r, 2 * r, 2 * r]} tone={ball(x, y, r)} {...rest} />;

/** A watercolour laid over the finished print. */
const Wash = ({ d, p, color = SPOT, strength = 0.42 }: { d: string; p: number; color?: string; strength?: number }) => p <= 0 ? null :
  <path d={d} fill={color} opacity={strength * p} stroke={color} strokeWidth={5} strokeOpacity={0.5} strokeLinejoin="round" style={{ mixBlendMode: "multiply" }} />;

const Letters = ({ x = 540, y, size, p = 1, color = INK, anchor = "middle", children }: {
  x?: number; y: number; size: number; p?: number; color?: string; anchor?: "middle" | "start"; children: string;
}) => {
  const shown = Math.round(p * children.length);
  return (
    <text x={x} y={y} textAnchor={anchor} fontFamily={ROMAN} fontWeight={700} fontSize={size} letterSpacing={size * 0.07} fill={color}>
      {children.slice(0, shown)}<tspan opacity={0}>{children.slice(shown)}</tspan>
    </text>
  );
};

/** Laid paper with a pressed plate edge. */
const Sheet = ({ children }: { children: ReactNode }) => {
  const id = useId().replace(/\W/g, "");
  return (
    <Canvas>
      <pattern id={id} width={90} height={7} patternUnits="userSpaceOnUse"><path d="M0 1H90" stroke={INK} strokeWidth={1} opacity={0.055} /><path d="M1 0V7" stroke={INK} opacity={0.06} /></pattern>
      <rect width={1080} height={1920} fill={`url(#${id})`} />
      {children}
    </Canvas>
  );
};
const Clip = ({ d, children }: { d: string; children: ReactNode }) => {
  const id = useId().replace(/\W/g, "");
  return <><clipPath id={id}><path d={d} /></clipPath><g clipPath={`url(#${id})`}>{children}</g></>;
};

const Tag = ({ x, y, w, size, p = 1, wash = false, children }: { x: number; y: number; w: number; size: number; p?: number; wash?: boolean; children: string }) => {
  const h = size * 1.62, d = `M${-w / 2} ${-h / 2}H${w / 2}L${w / 2 - h * 0.22} 0L${w / 2} ${h / 2}H${-w / 2}L${-w / 2 + h * 0.22} 0Z`;
  return p <= 0 ? null : (
    <g transform={`translate(${x} ${y}) scale(${clamp(p * 1.15)} 1)`}>
      <path d={d} transform="translate(5 7)" fill={INK} /><path d={d} fill={wash ? SPOT : PAPER} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <Letters x={size * 0.035} y={size * 0.34} size={size} color={wash ? PAPER : INK}>{children}</Letters>
    </g>
  );
};

const rnd = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };


/* ---------- the hedge ---------- */

const scallop = (r: number, n: number, seed: number) => {
  const at = (i: number) => { const a = (i / n) * Math.PI * 2, q = r * (0.86 + 0.14 * rnd(i % n + seed)); return [Math.cos(a) * q, Math.sin(a) * q]; };
  let d = `M${at(0).map((v) => v.toFixed(1)).join(" ")}`;
  for (let i = 1; i <= n; i++) { const [x, y] = at(i), q = r * 0.3; d += `A${q.toFixed(1)} ${q.toFixed(1)} 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}`; }
  return d + "Z";
};
/** One clump of thorn bush, radius 100, at the origin. */
const Bush = memo(({ seed }: { seed: number }) => {
  const d = scallop(98, 12, seed), id = useId().replace(/\W/g, "");
  let leaves = "", thorns = "";
  for (let i = 0; i < 46; i++) {
    const a = rnd(i + seed * 3) * Math.PI * 2, q = 88 * Math.sqrt(rnd(i + 70 + seed)), x = Math.cos(a) * q, y = Math.sin(a) * q, t = rnd(i + 140 + seed) * Math.PI * 2, c = Math.cos(t) * 13, s = Math.sin(t) * 13;
    leaves += `M${x} ${y}Q${x + c / 2 - s * 0.6} ${y + s / 2 + c * 0.6} ${x + c} ${y + s}Q${x + c / 2 + s * 0.6} ${y + s / 2 - c * 0.6} ${x} ${y}Z`;
  }
  for (let i = 0; i < 12; i++) { const a = ((i + rnd(i + seed)) / 12) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); thorns += `M${c * 88 - s * 4} ${s * 88 + c * 4}L${c * 122} ${s * 122}L${c * 88 + s * 4} ${s * 88 - c * 4}Z`; }
  return (
    <g>
      <path d={thorns} fill={INK} />
      <path d={d} fill={PAPER} stroke={INK} strokeWidth={7} />
      <path d={d} fill={SPOT} opacity={0.55} />
      <clipPath id={id}><path d={d} /></clipPath>
      <g clipPath={`url(#${id})`}><path d={hatch([-100, -100, 200, 200], ball(0, 0, 100), -45, 13, 9, 1)} fill={INK} /></g>
      <path d={leaves} fill={PAPER} stroke={INK} strokeWidth={2.5} />
    </g>
  );
});
const Bushes = memo(() => <defs>{[0, 1, 2].map((i) => <g key={i} id={`bush${i}`}><Bush seed={i * 17 + 4} /></g>)}</defs>);
const Clump = ({ x, y, s, k, turn = 0 }: { x: number; y: number; s: number; k: number; turn?: number }) => s <= 0.005 ? null :
  <use href={`#bush${k % 3}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn}) scale(${s.toFixed(3)})`} />;

/** The hedge from the side, standing on `base`. `grown(x)` is 0 to 1 along it. */
const Wall = ({ x0, x1, base, h, grown, sway = 0 }: { x0: number; x1: number; base: number; h: number; grown: (x: number) => number; sway?: number }) => {
  const r = h / 4.4, gap = r * 1.15, n = Math.ceil((x1 - x0) / gap);
  return (
    <g>{[3, 2, 1, 0].map((row) => Array.from({ length: n + 1 }, (_, i) => {
      const x = x0 + i * gap + (row % 2) * gap * 0.5, g = clamp(grown(x) * 1.9 - row * 0.3);
      return <Clump key={`${row}-${i}`} x={x + sway * Math.sin(i + row) * (row + 1)} y={base - (r * 0.85 + row * r * 0.85) * g} s={(r / 100) * g} k={i + row * 2} turn={(i * 47 + row * 80) % 360} />;
    }))}</g>
  );
};

const PLATE: Box = [70, 200, 940, 1070];
const Frame = ({ children, box: [x, y, w, h] = PLATE }: { children: ReactNode; box?: Box }) => (
  <g><Clip d={rect(x, y, w, h)}>{children}</Clip><path d={rect(x, y, w, h)} fill="none" stroke={INK} strokeWidth={9} /><path d={rect(x + 13, y + 13, w - 26, h - 26)} fill="none" stroke={INK} strokeWidth={2.5} /></g>
);
const Sky = memo(({ box }: { box: Box }) => <path d={hatch(box, (x, y) => 0.5 - 0.5 * ((y - box[1]) / box[3]) + 0.12 * Math.sin(x / 120 + y / 60), 0, 15, 7, 1)} fill={INK} opacity={0.75} />);

/* ---------- people, seen from afar ---------- */

/** A walking figure with its feet at the origin, `h` tall, facing right. */
const Man = ({ x, y, h, step = 0, sack = false, staff = false, flip = false, bend = 0, sash = false }: {
  x: number; y: number; h: number; step?: number; sack?: boolean; staff?: boolean; flip?: boolean; bend?: number; sash?: boolean;
}) => {
  const s = h / 200, a = Math.sin(step) * 20;
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} stroke={INK} strokeLinejoin="round" strokeLinecap="round">
      <path d={`M-4 -74L${a} -4h14M4 -74L${-a} -4h14`} fill="none" strokeWidth={13} />
      <g transform={`rotate(${bend} 0 -80)`}>
        <path d="M-22 -154Q0 -166 20 -154L28 -54Q0 -42 -28 -54Z" fill={PAPER} strokeWidth={6} />
        <path d="M6 -150L14 -52M14 -146L22 -54M-4 -90L-8 -52" fill="none" strokeWidth={4} />
        {sash && <path d="M-20 -148L-8 -156L25 -84L24 -66Z" fill={SPOT} strokeWidth={4} />}
        <circle cx={2} cy={-174} r={15} fill={INK} strokeWidth={2} />
        <path d="M-19 -180Q-18 -202 4 -201Q24 -199 21 -180Q0 -188 -19 -180Z" fill={PAPER} strokeWidth={5} />
        {sack && <g><path d="M-14 -150Q-66 -166 -72 -116Q-74 -84 -40 -84Q-10 -86 -14 -150Z" fill={PAPER} strokeWidth={6} /><path d="M-60 -104Q-44 -94 -24 -100M-62 -120Q-44 -110 -22 -116" fill="none" strokeWidth={3} /><path d="M10 -140L30 -122L-10 -148" fill="none" strokeWidth={9} /></g>}
        {staff && <path d="M12 -138L40 -112" fill="none" strokeWidth={10} />}
        {!sack && !staff && <path d={`M10 -140L${26 + bend * 0.1} ${-104 + bend * 0.1}L${34 + bend * 0.1} -84`} fill="none" strokeWidth={10} />}
      </g>
      {staff && <path d="M42 -182V0" strokeWidth={7} />}
    </g>
  );
};
const Ground = memo(({ y, h = 90 }: { y: number; h?: number }) => <g><path d={hatch([70, y, 940, h], (_, b) => 0.7 - 0.6 * ((b - y) / h), 0, 13, 6, 1)} fill={INK} /><path d={`M70 ${y}H1010`} stroke={INK} strokeWidth={8} /></g>);

/* ---------- scenes ---------- */

const hedgeX = (z: number) => 560 + 210 * Math.sin(z * 4.4) * (1 - z) ** 0.8 + 130 * z;
const DEPTHS = Array.from({ length: 64 }, (_, i) => 1 - i / 63);

/** The hedge runs from the horizon to our feet; a salt carrier walks up to it and can go no further. */
const Split = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const front = 0.45 + 0.6 * p(4, Math.max(20, cue("hedge"))), halt = cue("salt") - 2, walk = Math.min(frame, halt);
  const mark = p(halt, 10), near = (z: number) => (1 - z) ** 2.1;
  return (
    <Sheet>
      <Bushes />
      <Frame>
        <Sky box={[70, 200, 940, 400]} />
        <circle cx={250} cy={440} r={62} fill={PAPER} stroke={INK} strokeWidth={6} />
        <path d="M70 610L190 540L300 590L420 520L560 596L760 530L880 580L1010 546V640H70Z" fill={PAPER} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <path d="M70 620H1010V1280H70Z" fill={PAPER} /><path d="M70 620H1010" stroke={INK} strokeWidth={6} />
        {Array.from({ length: 46 }, (_, i) => { const u = rnd(i + 5) ** 1.5, y = 636 + u * 630, l = 20 + 90 * u; return <path key={i} d={`M${80 + rnd(i + 60) * 900} ${y}q${l / 2} ${-5 - 6 * u} ${l} 0q${-l / 2} 5 ${-l} 0Z`} fill={INK} />; })}
        {DEPTHS.map((z, i) => {
          const u = near(z), s = mix(0.07, 1.25, u), y = mix(622, 1330, u), x = hedgeX(z), g = clamp((front - (1 - z)) * 7 + 0.001), sway = Math.sin(frame / 12 + i) * 2 * u;
          return g <= 0 ? null : <g key={i}><Clump x={x + 40 * s + sway} y={y - 205 * s * g} s={s * 0.85 * g} k={i} turn={i * 50} /><Clump x={x - 20 * s} y={y - 85 * s * g} s={s * g} k={i + 1} turn={i * 77} /></g>;
        })}
        <Man x={130 + walk * 1.5} y={1225} h={235} step={walk / 4} sack />
        <Man x={905} y={1190} h={215} staff sash flip step={0.3} />
      </Frame>
      <Tag x={540} y={290} w={620} size={66}>INDIA, 1870s</Tag>
      {mark > 0 && <g transform={`translate(330 ${915 - 12 * Math.sin(frame / 7)})`}><Tag x={0} y={0} w={270} size={60} p={mark} wash>SALT</Tag></g>}
    </Sheet>
  );
};

/** Two duties drawn to one scale from zero, and the traffic they caused. */
const Duties = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const unit = 11.5, base = 1020, hN = 48 * unit * mix(0.35, 1, p(0, 24)), hB = 29 * unit * mix(0.02, 1, p(cue("Bombay") - 10, 18)), go = cue("smugglers") - 8, t = Math.max(0, frame - go);
  const num = p(cue("higher") - 6, 10), numB = p(cue("Bombay") - 2, 10);
  return (
    <Sheet>
      <Letters x={540} y={262} size={66}>TAX ON SALT</Letters>
      <Letters x={540} y={322} size={38}>annas per maund, before 1878</Letters>
      <Ground y={base} h={26} />
      <Block at={[165, base - hB, 250, hB]} tone={column(165, 250)} angle={90} gap={12} w={7} line={8} />
      <Block at={[665, base - hN, 250, hN]} tone={column(665, 250)} angle={90} gap={12} w={7} line={8} /><Wash d={rect(665, base - hN, 250, hN)} p={1} />
      {numB > 0 && <g opacity={numB}><Letters x={290} y={base - 29 * unit - 26} size={110}>29</Letters></g>}
      {num > 0 && <g opacity={num}><Letters x={790} y={base - 48 * unit - 20} size={110} color={SPOT}>48</Letters></g>}
      <Letters x={290} y={1100} size={56}>BOMBAY</Letters><Letters x={790} y={1100} size={56}>NORTH</Letters>
      <path d="M70 1268H1010" stroke={INK} strokeWidth={7} />
      <Clip d={rect(70, 1110, 940, 165)}>
        {[0, 1, 2, 3, 4].map((i) => <Man key={i} x={(i === 0 ? 130 : -60 - (i - 1) * 190) + frame * 0.5 + t * 8.5} y={1266} h={135} step={(frame * 0.5 + t * 8.5) / 20 + i} sack />)}
      </Clip>
    </Sheet>
  );
};

const LINE: [number, number][] = [[72.2, 33.8], [71.2, 32.6], [70.9, 31], [71.6, 30.1], [74, 30.4], [75.7, 29.1], [76.6, 28.8], [77.6, 27.4], [78.1, 27.1], [79.3, 26.1], [78.5, 25.4], [78.7, 23.8], [77.7, 22.7], [76.3, 21.8], [76.2, 21.3]];
const geo = ([lon, lat]: number[]): [number, number] => [540 + (lon - 79.3) * 33.5, 745 - (lat - 21.6) * 36.5];
const routeAt = (u: number): [number, number] => {
  const q = LINE.map(geo), seg = q.slice(1).map((b, i) => Math.hypot(b[0] - q[i]![0], b[1] - q[i]![1])); let left = clamp(u) * seg.reduce((a, b) => a + b, 0);
  for (let i = 0; i < seg.length; i++) { if (left <= seg[i]!) { const k = left / seg[i]!; return [mix(q[i]![0], q[i + 1]![0], k), mix(q[i]![1], q[i + 1]![1], k)]; } left -= seg[i]!; }
  return q[q.length - 1]!;
};
const SEA = memo(() => <path d={hatch([70, 200, 940, 1070], (x, y) => 0.45 + 0.12 * Math.sin(x / 90 + y / 50), 0, 15, 6, 1)} fill={INK} opacity={0.75} />);
const STOPS = Array.from({ length: 48 }, (_, i) => routeAt(i / 47));

/** A chart of the subcontinent, and the barrier planted across it from north to south. */
const Chart = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const grow = 0.12 + 0.88 * clamp((frame + 2) / (cue("long") + 2)), coast = "M" + shore.map((q) => geo(q).map((v) => v.toFixed(1)).join(" ")).join("L") + "L1100 180L0 180Z";
  const miles = p(cue("thousand") - 8, 14), bombay = geo([72.85, 19]), delhi = geo([77.2, 28.6]), kind = p(cue("thorny") - 6, 14);
  return (
    <Sheet>
      <Bushes />
      <Frame>
        <SEA />
        <path d={coast} transform="translate(5 8)" fill={INK} /><path d={coast} fill={PAPER} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <path d={"M" + island.map((q) => geo(q).join(" ")).join("L") + "Z"} fill={PAPER} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        {Array.from({ length: 17 }, (_, i) => { const [x, y] = geo([74.6 + i * 1.15, 34.6 - i * 0.62 + 0.0235 * i * i]); return <path key={i} d={`M${x - 26} ${y + 14}L${x} ${y - 24}L${x + 26} ${y + 14}M${x} ${y - 24}L${x + 5} ${y + 12}M${x + 4} ${y - 16}L${x + 13} ${y + 12}`} fill="none" stroke={INK} strokeWidth={4} strokeLinejoin="round" />; })}
        {STOPS.map(([x, y], i) => { const g = clamp((grow - i / 47) * 9); return <Clump key={i} x={x} y={y} s={0.16 * g * (1 + 0.05 * Math.sin(frame / 7 + i))} k={i} turn={i * 61} />; })}
        <circle cx={bombay[0]} cy={bombay[1]} r={11} fill={INK} stroke={PAPER} strokeWidth={4} /><Letters x={bombay[0] + 26} y={bombay[1] + 14} size={40} anchor="start">Bombay</Letters>
        <circle cx={delhi[0] + 8} cy={delhi[1]} r={11} fill={INK} stroke={PAPER} strokeWidth={4} /><Letters x={delhi[0] + 30} y={delhi[1] + 14} size={40} anchor="start">Delhi</Letters>
      </Frame>
      <Tag x={540} y={1105} w={880} size={60} p={miles} wash>OVER 1,000 MILES</Tag>
      <Tag x={540} y={1215} w={600} size={38} p={kind}>ROUTE SIMPLIFIED</Tag>
    </Sheet>
  );
};

/** The hedge beside a man, both to one scale, then the men who guarded it. */
const Guards = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const ft = 46, base = 1130, tall = p(cue("14") - 8, 20), pass = p(cue("In") - 6, 18), count = Math.round(8000 * clamp((frame - cue("In")) / Math.max(1, cue("guarded") - cue("In")))), march = frame - cue("In");
  const grow = 0.6 + 0.4 * p(0, cue("hedge") + 8);
  return (
    <Sheet>
      <Bushes />
      <Ground y={base} h={120} />
      <Clip d={rect(330, 430, 680, 720)}><Wall x0={505} x1={1100} base={base} h={14 * ft} grown={() => grow} sway={1.2 * Math.sin(frame / 14)} /></Clip>
      {/* the rule */}
      <path d={`M150 ${base}V${base - 14 * ft}`} stroke={INK} strokeWidth={8} />
      {Array.from({ length: 15 }, (_, i) => <path key={i} d={`M150 ${base - i * ft}h${i % 2 ? 18 : 34}`} stroke={INK} strokeWidth={5} />)}
      <path d={`M150 ${base - 10 * ft}H350`} stroke={INK} strokeWidth={6} strokeDasharray="12 10" opacity={p(cue("10") - 4, 10)} />
      <path d={`M150 ${base - 14 * ft}H${mix(190, 1010, tall)}`} stroke={SPOT} strokeWidth={9} opacity={clamp(tall * 4)} />
      <g opacity={p(cue("10") - 4, 10)}><Letters x={262} y={base - 10 * ft - 18} size={54}>10 FT</Letters></g>
      <g opacity={tall}><Letters x={262} y={base - 14 * ft - 20} size={60} color={SPOT}>14 FT</Letters></g>
      <Man x={245} y={base} h={5.5 * ft} staff sash step={pass > 0 ? march / 5 : 0.3} />
      {pass > 0 && <g>{[0, 1, 2, 3, 4, 5].map((i) => <Man key={i} x={mix(1100, 430, pass) + i * 105} y={base + 84} h={5.5 * ft * 0.9} staff sash flip step={frame / 5 + i} />)}</g>}
      {pass > 0 && <g><Tag x={540} y={275} w={900} size={74} p={pass} wash>{`${count.toLocaleString("en-US")} GUARDS`}</Tag><Tag x={540} y={378} w={760} size={38} p={pass}>AS PARLIAMENT HEARD, 1878</Tag></g>}
    </Sheet>
  );
};

/** A balance: the two duties settle at one level, and the hedge below is given up. */
const Level = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const even = 0.5 * p(cue("Lower") - 4, 22) + 0.5 * p(cue("higher") - 4, 22), a = Math.round(mix(48, 40, p(cue("Lower") - 4, 22))), b = Math.round(mix(29, 40, p(cue("higher") - 4, 22)));
  const tilt = ((a - b) / 19) * 15 + (even > 0.99 ? 0 : 0.5 * Math.sin(frame / 9)), r = (tilt * Math.PI) / 180, L = 290, top = 380, gone = cue("abandoned") - 8;
  const pan = (side: number, n: number, name: string, wash: boolean) => {
    const x = 540 + side * L * Math.cos(r), y = top + side * L * Math.sin(r);
    return (
      <g transform={`translate(${x} ${y})`}>
        <path d="M0 0L-120 250M0 0L120 250" stroke={INK} strokeWidth={5} /><circle r={11} fill={INK} />
        <path d="M-52 246Q-96 140 -34 116L-44 92H44L34 116Q96 140 52 246Z" fill={PAPER} stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        <Clip d="M-52 246Q-96 140 -34 116H34Q96 140 52 246Z"><path d={hatch([40, 120, 50, 130], flat(0.5), -45, 11, 5, 1)} fill={INK} /></Clip><path d="M-38 116H38" stroke={INK} strokeWidth={6} />
        <text x={-6} y={212} textAnchor="middle" fontFamily={ROMAN} fontWeight={700} fontSize={76} fill={wash ? SPOT : INK}>{n}</text>
        <path d="M-140 250H140Q110 306 0 306T-140 250Z" fill={PAPER} stroke={INK} strokeWidth={7} strokeLinejoin="round" /><path d={hatch([-110, 258, 220, 40], flat(0.5), 0, 9, 5, 1)} fill={INK} />
        <Letters x={2} y={364} size={46}>{name}</Letters>
      </g>
    );
  };
  return (
    <Sheet>
      <Bushes />
      <Letters x={540} y={262} size={44} p={clamp(0.5 + frame / 20)}>annas per maund</Letters>
      <Block at={[524, top, 32, 780]} tone={column(524, 32)} angle={90} gap={7} w={5} line={6} />
      {pan(-1, b, "BOMBAY", false)}{pan(1, a, "NORTH", true)}
      <g transform={`translate(540 ${top}) rotate(${tilt})`}><path d="M-300 -7Q0 -34 300 -7V7Q0 26 -300 7Z" fill={PAPER} stroke={INK} strokeWidth={7} strokeLinejoin="round" /><path d={hatch([-250, -4, 500, 18], flat(0.5), 0, 7, 4, 1)} fill={INK} /></g>
      <Ball x={540} y={top} r={28} gap={7} w={5} line={5} />
      <path d="M430 1152H650V1180H430Z" fill={PAPER} stroke={INK} strokeWidth={7} />
      <Ground y={1180} h={80} />
      <Clip d={rect(70, 960, 940, 225)}><Wall x0={70} x1={1010} base={1182} h={190} grown={(x) => 1 - clamp((frame - gone) / 12 - 1.6 * rnd(Math.round(x)), 0, 1)} sway={Math.sin(frame / 10)} /></Clip>
      <Tag x={540} y={1060} w={330} size={80} p={p(cue("1879") - 4, 12)} wash>1879</Tag>
    </Sheet>
  );
};

/** A beach at morning: the sea breathes, a far figure stoops, and a hand of salt is lifted from the shore. */
const Beach = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const stoop = p(cue("picking") - 10, 16), rise = p(cue("salt", ) - 0, 1) * p(cue("from") - 4, 18), walk = Math.min(frame, cue("picking") - 12), x = 300 + walk * 1.7;
  const wave = (y: number, k: number, amp: number) => `M50 ${y}` + Array.from({ length: 25 }, (_, i) => `L${70 + i * 40} ${(y + amp * Math.sin(i * 0.8 + frame / 16 + k)).toFixed(1)}`).join("");
  return (
    <Sheet>
      <Frame>
        <Sky box={[70, 200, 940, 420]} />
        <circle cx={790} cy={600} r={120} fill={PAPER} stroke={INK} strokeWidth={6} />
        {Array.from({ length: 15 }, (_, i) => { const a = Math.PI + (i / 14) * Math.PI, c = Math.cos(a), s = Math.sin(a), q = 190 + 14 * Math.sin(frame / 8 + i * 2); return <path key={i} d={`M${790 + c * 142} ${600 + s * 142}L${790 + c * q} ${600 + s * q}`} stroke={INK} strokeWidth={6} strokeLinecap="round" />; })}
        <path d="M70 620H1010V1280H70Z" fill={PAPER} /><path d="M70 620H1010" stroke={INK} strokeWidth={6} />
        {Array.from({ length: 8 }, (_, i) => <path key={i} d={wave(648 + i * 27, i * 1.7, 3 + i)} fill="none" stroke={INK} strokeWidth={3 + i * 0.7} strokeDasharray={`${120 + i * 20} ${46 - i * 3}`} strokeDashoffset={i * 70 + frame * 0.6} />)}
        <path d={wave(880, 2, 12) + "L1010 1280L70 1280Z"} fill={PAPER} stroke={INK} strokeWidth={6} />
        {/* salt crust */}
        {Array.from({ length: 70 }, (_, i) => { const u = rnd(i + 11), y = 925 + u * 330, q = 5 + 9 * u; return <path key={i} d={`M${90 + rnd(i + 90) * 900} ${y}l${q} ${-q}l${q} ${q}l${-q} ${q * 0.6}Z`} fill={PAPER} stroke={INK} strokeWidth={2.5} />; })}
        {Array.from({ length: Math.max(0, Math.floor((x - 130) / 46)) }, (_, i) => <ellipse key={i} cx={120 + i * 46} cy={1128 + (i % 2) * 14} rx={13} ry={5} fill={INK} />)}
        {[0, 1, 2].map((i) => <Man key={i} x={x - 150 - i * 85} y={1095 - i * 8} h={170 - i * 8} step={walk / 5 + i} />)}
        <ellipse cx={x + 92} cy={1136} rx={50} ry={11} fill={PAPER} stroke={INK} strokeWidth={4} /><path d={`M${x + 52} 1134L${x + 78} ${1106 + 8 * rise}L${x + 96} ${1114 + 6 * rise}L${x + 132} 1134Z`} fill={PAPER} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        <Man x={x} y={1136} h={240} step={walk / 5} bend={62 * stoop * (1 - rise)} />
        {rise > 0 && <g transform={`translate(${x + 44} ${1136 - 94})`}><path d="M-18 0L-6 -18L8 -12L22 0L2 9Z" fill={PAPER} stroke={SPOT} strokeWidth={6} strokeLinejoin="round" />{[0, 1, 2, 3, 4].map((i) => { const a = -Math.PI * (0.15 + i * 0.175); return <path key={i} d={`M${Math.cos(a) * 38} ${Math.sin(a) * 38 - 4}L${Math.cos(a) * (38 + 30 * rise)} ${Math.sin(a) * (38 + 30 * rise) - 4}`} stroke={SPOT} strokeWidth={7} strokeLinecap="round" />; })}</g>}
      </Frame>
      {(() => { const q = p(cue("1930") - 6, 12); return <><g opacity={1 - q}><Tag x={540} y={290} w={800} size={60}>THE TAX STAYED</Tag></g><Tag x={540} y={290} w={800} size={60} p={q} wash>APRIL 6, 1930</Tag></>; })()}
    </Sheet>
  );
};

/** A bare bank where the hedge was; then a hedge between two fuel pumps; then the invitation, clipped into the hedge. */
const Gas = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const two = p(cue("But") - 4, 18), sprout = p(cue("why") - 8, 24), sub = p(cue("Subscribe") - 8, 16), low = p(cue("cheaper") - 8, 14);
  const pump = (x: number, name: string, wash: boolean) => (
    <g transform={`translate(${x} 1130)`}>
      <path d="M92 -300Q150 -290 146 -190Q142 -90 112 -96" fill="none" stroke={INK} strokeWidth={13} />
      <Block at={[-92, -400, 184, 400]} tone={column(-92, 184)} angle={90} gap={11} w={7} line={8} />
      <path d={rect(-66, -370, 132, 110)} fill={PAPER} stroke={INK} strokeWidth={6} /><Letters x={3} y={-298} size={50}>GAS</Letters>
      <Block at={[-112, -22, 224, 22]} tone={flat(0.8)} gap={7} w={6} line={6} />
      <Tag x={0} y={-480} w={286} size={42} wash={wash}>{name}</Tag>
    </g>
  );
  return (
    <Sheet>
      <Bushes />
      {two < 1 && <g transform={`translate(${-1100 * two} 0)`}>
        <Frame box={[70, 300, 940, 860]}>
          <Sky box={[70, 300, 940, 420]} />
          {[0, 1, 2].map((i) => { const x = 300 + i * 120 + frame * 2.4, y = 470 + i * 46, f = 14 * Math.sin(frame / 4 + i); return <path key={i} d={`M${x - 36} ${y - f}Q${x - 14} ${y - 16} ${x} ${y}Q${x + 14} ${y - 16} ${x + 36} ${y - f}`} fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" />; })}
          <path d="M70 800H1010V1160H70Z" fill={PAPER} />
          <Cut d="M50 860Q180 850 260 790Q540 750 820 792Q900 850 1030 860V930H50Z" box={[50, 750, 980, 180]} tone={(x, y) => 0.15 + 0.6 * clamp((y - 770) / 130) + 0.1 * Math.sin(x / 60)} gap={12} w={7} line={8} />
          {Array.from({ length: 34 }, (_, i) => <path key={i} d={`M${90 + rnd(i) * 890} ${950 + rnd(i + 40) * 190}l${9 + 3 * Math.sin(frame / 9 + i)} -28l7 28l13 -22l2 22Z`} fill={INK} />)}
          <Clump x={690} y={756} s={0.34} k={1} turn={3 * Math.sin(frame / 12)} />
        </Frame>
        <Tag x={540} y={1230} w={640} size={50}>A BANK OF EARTH</Tag>
      </g>}
      {two > 0 && sub < 1 && <g transform={`translate(${1100 * (1 - two) - 1100 * sub} 0)`}>
        <Ground y={1130} h={110} />
        <path d="M540 300V1230" stroke={SPOT} strokeWidth={12} strokeDasharray="34 24" strokeDashoffset={-frame * 1.5} />
        {pump(250, "HIGH TAX", false)}{pump(830, "LOW TAX", low > 0)}
        {sprout < 0.3 && <Tag x={540} y={270} w={420} size={54}>BORDER</Tag>}
        {sprout > 0 && <g>{[3, 2, 1, 0].map((row) => [-1, 1].map((side) => { const g = clamp(sprout * 2 - row * 0.3); return <Clump key={`${row}${side}`} x={548 + side * 38 + (row % 2 ? 5 : -5)} y={1130 - (52 + row * 108) * g} s={0.6 * g} k={row + side + 1} turn={row * 70 + side * 40 + 2 * Math.sin(frame / 9 + row)} />; }))}</g>}
      </g>}
      {sub > 0 && <g transform={`translate(${1100 * (1 - sub)} 0)`}>
        <Ground y={1150} h={100} />
        <Wall x0={325} x1={705} base={1150} h={740} grown={() => 1} sway={1.6 * Math.sin(frame / 12)} />
        <path d="M118 610H962V860H118Z" transform="translate(9 12)" fill={INK} /><path d="M118 610H962V860H118Z" fill={PAPER} stroke={INK} strokeWidth={9} /><path d="M138 630H942V840H138Z" fill="none" stroke={SPOT} strokeWidth={6} />
        <Letters x={543} y={782} size={142} color={SPOT}>Subscribe</Letters>
        <Man x={-60 + Math.max(0, frame - cue("Subscribe")) * 5} y={1210} h={200} step={frame / 5} sack />
      </g>}
    </Sheet>
  );
};

export const scenes = [Split, Duties, Chart, Guards, Level, Beach, Gas];
