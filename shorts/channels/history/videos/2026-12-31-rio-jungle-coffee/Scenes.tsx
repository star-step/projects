import { memo, useId, type ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { Canvas, useCue, useProgress } from "../../../../src/kit";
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


const loopy = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

/** A nurseryman's label: a strip of paper with one pointed end and a hole. */
const Tag = ({ x, y, w, size, p = 1, wash = 0, children }: { x: number; y: number; w: number; size: number; p?: number; wash?: number; children: string }) => {
  const h = size * 1.75, d = `M${-w / 2} 0L${-w / 2 + h * 0.4} ${-h / 2}H${w / 2}V${h / 2}H${-w / 2 + h * 0.4}Z`;
  return p <= 0 ? null : (
    <g transform={`translate(${x} ${y}) rotate(${(1 - p) * -14}) scale(${mix(0.7, 1, p)})`} opacity={clamp(p * 3)}>
      <path d={d} transform="translate(5 7)" fill={INK} /><path d={d} fill={PAPER} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      {wash > 0 && <path d={d} fill={SPOT} opacity={0.4 * wash} />}
      <circle cx={-w / 2 + h * 0.36} r={h * 0.08} fill={INK} />
      <Letters x={h * 0.17} y={size * 0.34} size={size}>{children}</Letters>
    </g>
  );
};

/* ---------- plants, about 100 units tall, standing on (0, 0) ---------- */

const LEAF = "#C0C687";
const Lump = ({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) => <g>
  <path d={disc(x, y, r)} fill={fill} stroke={INK} strokeWidth={2.4} />
  <path d={hatch([x - r, y - r, 2 * r, 2 * r], (a, b) => Math.hypot(a - x, b - y) > r - 1 ? 0 : 0.15 + 0.5 * ((a - x) / r) + 0.6 * ((b - y) / r), -45, 4.6, 3.2, 1)} fill={INK} />
</g>;
const Broad = ({ fill }: { fill: string }) => <g>
  <path d="M-5 0Q-3 -30 -4 -50H4Q3 -26 7 0Z" fill={INK} />
  <Lump x={-20} y={-54} r={19} fill={fill} /><Lump x={21} y={-52} r={18} fill={fill} /><Lump x={0} y={-76} r={24} fill={fill} /><Lump x={2} y={-48} r={15} fill={fill} />
</g>;
const Tall = ({ fill }: { fill: string }) => <g>
  <path d="M-4 0L-2 -70H3L5 0Z" fill={INK} />
  <Lump x={-15} y={-84} r={15} fill={fill} /><Lump x={16} y={-88} r={16} fill={fill} /><Lump x={1} y={-104} r={17} fill={fill} />
</g>;
const Palm = ({ fill }: { fill: string }) => <g>
  <path d="M-4 0Q4 -50 0 -96L5 -96Q10 -48 5 0Z" fill={INK} />
  {[-165, -140, -105, -70, -40, -12].map((a) => <path key={a} transform={`translate(2 -96) rotate(${a})`} d="M0 0Q22 -13 48 6Q24 4 0 0Z" fill={fill} stroke={INK} strokeWidth={2.4} />)}
</g>;
const PLANTS = [Broad, Tall, Broad, Palm, Broad];
const Seedling = ({ s = 1, x = 0, y = 0, green = true }: { s?: number; x?: number; y?: number; green?: boolean }) => s <= 0 ? null : (
  <g transform={`translate(${x} ${y}) scale(${s})`} stroke={INK} strokeWidth={3} strokeLinejoin="round">
    <path d="M0 0Q3 -22 0 -46" fill="none" strokeWidth={4} />
    <path d="M0 -22Q-28 -24 -32 -46Q-8 -46 0 -22ZM0 -30Q26 -32 30 -54Q6 -52 0 -30ZM0 -44Q-13 -58 0 -76Q13 -58 0 -44Z" fill={green ? LEAF : PAPER} />
  </g>
);
const Defs = memo(() => <defs>
  {PLANTS.map((P, i) => <g key={i} id={`rio${i}`}><P fill={PAPER} /></g>)}
  {PLANTS.map((P, i) => <g key={i} id={`rioG${i}`}><P fill={LEAF} /></g>)}
  <g id="rioBush">
    <path d="M-20 0Q-30 -14 -20 -26Q-14 -42 0 -42Q15 -42 20 -26Q30 -12 20 0Z" fill={PAPER} stroke={INK} strokeWidth={3} />
    <path d={hatch([-24, -42, 48, 42], (a, b) => Math.hypot(a, (b + 20) * 1.1) > 21 ? 0 : 0.4 + a / 40 + (b + 20) / 50, -45, 5, 3.6, 1)} fill={INK} />
    {[[-10, -26], [2, -32], [-3, -15], [10, -20], [-14, -10]].map(([a, b]) => <circle key={a} cx={a} cy={b} r={3.6} fill={INK} />)}
  </g>
</defs>);

/* ---------- one hillside, cut again and again as it changes ---------- */

const bell = (x: number, m: number, s: number) => Math.exp(-(((x - m) / s) ** 2));
const ridge = (x: number) => 820 - 350 * bell(x, 730, 170) - 200 * bell(x, 260, 210);
const RIDGE = `M0 ${ridge(0)}${Array.from({ length: 73 }, (_, i) => `L${i * 15} ${ridge(i * 15).toFixed(1)}`).join("")}`;
const Ground = memo(() => <Cut d={`${RIDGE}V1275H0Z`} box={[0, 460, 1080, 815]} tone={(x, y) => 0.14 + 0.22 * clamp((ridge(x + 60) - ridge(x - 60)) / 120) + 0.1 * Math.sin(y / 34 + x / 120)} angle={24} gap={15} w={6} line={6} />);

type Spot = { x: number; y: number; s: number; k: number; r: number };
const SPOTS: Spot[] = [];
for (let row = 0; row < 12; row++) for (let c = 0; c < 17; c++) {
  const n = row * 17 + c, x = (c + (row % 2) * 0.5) * 68 - 20 + 26 * (loopy(n) - 0.5), top = ridge(x) + 26, y = mix(top, 1262, (row / 11) ** 1.05) + 14 * (loopy(n + 300) - 0.5);
  SPOTS.push({ x, y, s: mix(0.72, 1.5, clamp((y - 480) / 780)), k: Math.floor(loopy(n + 77) * 5), r: loopy(n + 900) });
}
SPOTS.sort((a, b) => a.y - b.y);
const BUSHES: Spot[] = [];
for (let row = 0; row < 12; row++) for (let c = 0; c < 19; c++) {
  const x = c * 58 + 18, y = mix(ridge(x) + 34, 1262, row / 11);
  BUSHES.push({ x, y, s: mix(0.66, 1.25, clamp((y - 480) / 780)), k: 0, r: loopy(row * 19 + c) });
}
BUSHES.sort((a, b) => a.y - b.y);

const Forest = memo(({ size, fall, green = () => 1 }: { size: (t: Spot) => number; fall?: (t: Spot) => number; green?: (t: Spot) => number }) => <>{SPOTS.map((t, i) => {
  const z = size(t), f = fall?.(t) ?? 0, g = green(t);
  if (z <= 0.01 || f >= 1) return null;
  const at = `translate(${t.x.toFixed(1)} ${t.y.toFixed(1)}) rotate(${(f * f * 86).toFixed(1)}) scale(${(t.s * z).toFixed(3)})`;
  return <g key={i} transform={at} opacity={clamp((1 - f) * 4)}>{g < 1 && <use href={`#rio${t.k}`} />}{g > 0 && <use href={`#rioG${t.k}`} opacity={g} />}</g>;
})}</>);
const Coffee = memo(({ size }: { size: (t: Spot) => number }) => <>{BUSHES.map((t, i) => {
  const z = size(t);
  return z <= 0.01 ? null : <use key={i} href="#rioBush" transform={`translate(${t.x} ${t.y.toFixed(1)}) scale(${(t.s * z).toFixed(3)})`} />;
})}</>);
const Sun = ({ x, y, r, frame }: { x: number; y: number; r: number; frame: number }) => <g transform={`translate(${x} ${y})`} stroke={INK} strokeWidth={4}>
  <circle r={r} fill={PAPER} /><g transform={`rotate(${frame * 0.25})`}>{Array.from({ length: 24 }, (_, i) => <path key={i} transform={`rotate(${i * 15})`} d={`M0 ${-r - 14}V${-r - (i % 2 ? 34 : 56)}`} />)}</g>
</g>;
const Base = () => <path d="M0 1275H1080" stroke={INK} strokeWidth={8} />;
const back = (u: number) => { const v = clamp(u); return v <= 0 ? 0 : 1 + 2.2 * (v - 1) ** 3 + 1.2 * (v - 1) ** 2; };

/** A bent figure seen from afar, setting a plant in the ground. */
const Planter = ({ x, y, h, bend }: { x: number; y: number; h: number; bend: number }) => (
  <g transform={`translate(${x} ${y}) scale(${h / 100})`} fill={INK} stroke={INK} strokeLinecap="round" strokeLinejoin="round">
    <path d="M-10 0L-7 -24L-2 -46L6 -22L10 0" fill="none" strokeWidth={9} />
    <g transform={`translate(-2 -46) rotate(${mix(8, 72, bend)})`}>
      <path d="M-8 2L-9 -34Q0 -40 9 -34L8 2Z" strokeWidth={2} /><circle cy={-48} r={8.5} strokeWidth={0} /><path d="M-19 -51Q0 -56 19 -51L9 -55Q7 -64 0 -64T-9 -55Z" strokeWidth={2} />
      <g transform={`translate(4 -30) rotate(${mix(20, -50, bend)})`}><path d="M0 0L6 34" fill="none" strokeWidth={6} /></g>
    </g>
  </g>
);

/* ---------- scenes ---------- */

/** The jungle shrinks away in a wave, and coffee stands in rows beneath it. */
const Undo = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const start = cue("grew") - 4, end = cue("coffee") + 4;
  const gone = (t: Spot) => clamp((frame - mix(start, end - 14, t.x / 1080) - t.r * 6) / 14);
  return (
    <Sheet><Defs />
      <Sun x={175} y={462} r={56} frame={frame} />
      <Ground />
      <Coffee size={(t) => back(gone(t) * 1.4 - 0.4)} />
      <Forest size={(t) => (1 - gone(t)) * (1 + 0.025 * Math.sin(frame / 8 + t.x / 60))} />
      <Base />
      <Tag x={540} y={250} w={mix(780, 820, p(cue("coffee") - 4, 8))} size={70} wash={1 - p(cue("coffee") - 4, 8)}>{frame < cue("coffee") - 2 ? "RIO'S JUNGLE" : "COFFEE FARMS"}</Tag>
    </Sheet>
  );
};

/** Trees topple, coffee goes in, and the stream that fed the city's fountain thins to drops. */
const Thirst = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const a = cue("planters") - 4, b = cue("coffee") - 6, well = p(cue("But") - 6, 22), dry = clamp((frame - cue("hills") + 6) / (cue("short") - cue("hills") + 8));
  const cutAt = (t: Spot) => mix(a, b, 1 - t.x / 1080) + t.r * 8;
  const flow = mix(34, 0, dry), level = mix(0, 74, dry), drop = (frame % 24) / 24;
  return (
    <Sheet><Defs />
      <Ground />
      <Coffee size={(t) => back((frame - cutAt({ ...t, r: 0.5 }) - 16) / 14)} />
      <Forest size={() => 1} fall={(t) => clamp((frame - cutAt(t)) / 18)} />
      {/* smoke from the clearings */}
      {frame > a + 10 && [150, 470, 860].map((x, i) => { const q = clamp((frame - a - 10 - i * 5) / 20) * (1 - clamp((frame - b - 12) / 26)); return q <= 0 ? null : <path key={x} d={Array.from({ length: 5 }, (_, k) => `M${x + k * 9} ${ridge(x) + 60}q${30 + 12 * Math.sin(frame / 9 + k)} -60 0 -120t${20 + k * 6} -${110 + k * 8}`).join("")} fill="none" stroke={INK} strokeWidth={5} opacity={q} strokeLinecap="round" />; })}
      <Base />
      <Tag x={540} y={250} w={640} size={62} p={p(0, 1) * (1 - well)}>EARLY 1800s</Tag>
      {well > 0 && <g transform={`translate(0 ${mix(760, 0, well)})`}>
        <path d="M270 1275V800Q270 700 540 660Q810 700 810 800V1275Z" transform="translate(9 0)" fill={INK} />
        <Cut d="M270 1275V800Q270 700 540 660Q810 700 810 800V1275Z" box={[270, 660, 540, 615]} tone={(x, y) => 0.2 + (x - 270) / 1200 + 0.12 * Math.sin(y / 22)} angle={0} gap={11} w={5} line={7} />
        <Block at={[240, 780, 600, 34]} tone={flat(0.5)} angle={90} gap={8} w={4} line={5} />
        <path d={disc(540, 890, 48)} fill={PAPER} stroke={INK} strokeWidth={7} /><path d={disc(540, 890, 24)} fill={INK} />
        <path d="M518 890H562V930H518Z" fill={INK} />
        {flow > 1 && <><path d={`M${540 - flow / 2} 925V${1120 + level}H${540 + flow / 2}V925Z`} fill={PAPER} stroke={INK} strokeWidth={4} />
          <path d={`M540 930V${1120 + level}`} stroke={INK} strokeWidth={flow / 7} strokeDasharray="34 18" strokeDashoffset={-frame * 9} /></>}
        {flow <= 6 && <path transform={`translate(540 ${mix(945, 1170, drop * drop)})`} d="M0 -20Q15 4 0 11Q-15 4 0 -20Z" fill={PAPER} stroke={INK} strokeWidth={4} />}
        <Clip d="M190 1100H890L850 1275H230Z"><rect x={180} y={1090} width={720} height={190} fill={PAPER} /><path d={hatch([190, 1100, 700, 175], flat(1), -45, 11, 7, 1)} fill={INK} />
          <rect x={180} y={1118 + level} width={720} height={200} fill={PAPER} /><path d={hatch([190, 1126 + level, 700, 150], (x, y) => 0.45 + 0.45 * Math.sin(x / 50 + frame / 7 + y / 9), 0, 15, 5, 1)} fill={INK} /><path d={`M180 ${1118 + level}H900`} stroke={INK} strokeWidth={5} /></Clip>
        <path d="M190 1100H890L850 1275H230Z" fill="none" stroke={INK} strokeWidth={9} strokeLinejoin="round" />
        <Block at={[170, 1078, 740, 30]} tone={flat(0.35)} angle={90} gap={9} w={4} line={6} />
      </g>}
      {well > 0 && <Tag x={540} y={250} w={dry > 0.4 ? 800 : 620} size={62} p={well}>{dry > 0.4 ? "RUNNING SHORT" : "RIO'S WATER"}</Tag>}
    </Sheet>
  );
};

/** The date on an unrolling sheet; then the first tree goes back on a bare hill. */
const Order = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const open = mix(0.35, 1, p(0, 24)), seal = p(cue("order") - 5, 8), grow = back((frame - cue("trees") + 8) / 20), h = 520 * open;
  return (
    <Sheet><Defs />
      <Ground />
      <Coffee size={(t) => 1 - p(4 + t.r * 30, 20)} />
      <Base />
      {frame > cue("Put") - 6 && SPOTS.map((t, i) => i % 3 === 0 && t.y > 860 ? <Seedling key={i} x={t.x} y={t.y} s={0.9 * t.s * back((frame - cue("Put") + 4 - t.r * 26) / 14)} /> : null)}
      <g transform="translate(0 -20)">
        <rect x={160} y={240} width={780} height={h} transform="translate(12 14)" fill={INK} opacity={0.85} />
        <Block at={[150, 240, 780, h]} tone={(x) => (x > 860 ? (x - 860) / 160 : 0)} angle={0} gap={9} w={4} line={6} />
        <Clip d={rect(150, 240, 780, h)}>
          <Letters x={545} y={390} size={92} p={clamp((frame + 8) / (cue("December") + 8))}>DECEMBER</Letters>
          <Letters x={553} y={590} size={210} p={clamp((frame - cue("1861") + 10) / 12)}>1861</Letters>
          <path d="M260 655H820M260 685H820" stroke={INK} strokeWidth={4} />
          {seal > 0 && <g transform={`translate(790 690) scale(${mix(2.2, 1, seal)})`} opacity={seal}><circle r={54} fill={SPOT} stroke={INK} strokeWidth={6} /><circle r={40} fill="none" stroke={PAPER} strokeWidth={4} /><Seedling y={30} s={0.72} /></g>}
        </Clip>
        <Cut d={`M120 ${230 + h}H960V${274 + h}H120Z`} box={[120, 230 + h, 840, 44]} tone={pipe(230 + h, 44)} angle={0} gap={6} w={5} line={6} />
        <Cut d="M120 212H960V256H120Z" box={[120, 212, 840, 44]} tone={pipe(212, 44)} angle={0} gap={6} w={5} line={6} />
      </g>
      {grow > 0 && <Seedling x={540} y={1262} s={4.6 * grow} />}
    </Sheet>
  );
};

const NAMES = ["Eleuthério", "Constantino", "Manoel", "Matheus", "Leopoldo", "Maria", "Sabino", "Macário", "Clemente", "Antônio", "Francisco"];
const slopeY = (x: number, row: number) => 520 + row * 150 + 46 * Math.sin(x / 260 + row * 0.7) - x * 0.07;

/** Rank after rank of seedlings goes in; then the plaque with eleven names. */
const Hands = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const plate = p(cue("plaque") - 6, 22), start = 0, end = cue("hand") + 6, first = cue("now") - 6;
  return (
    <Sheet><Defs />
      {Array.from({ length: 6 }, (_, r) => {
        const d = `M0 ${slopeY(0, r)}${Array.from({ length: 37 }, (_, i) => `L${i * 30} ${slopeY(i * 30, r).toFixed(1)}`).join("")}`;
        const dir = r % 2 ? -1 : 1, u = clamp((frame - start) / (end - start)) * 0.86 + 0.1, px = dir > 0 ? mix(60, 960, u) : mix(1020, 120, u), size = 0.75 + r * 0.13;
        return <g key={r}><Cut d={`${d}V1275H0Z`} box={[0, slopeY(1080, r) - 60, 1080, 260]} tone={(x, y) => 0.5 - (y - slopeY(x, r)) / 240} angle={-8} gap={13} w={5} line={5} />
          {Array.from({ length: 13 }, (_, i) => { const x = 45 + i * 83, done = dir > 0 ? px - x - 40 : x - px - 40; return <Seedling key={i} x={x} y={slopeY(x, r) + 8} s={size * back((done + 20) / 50)} />; })}
          <g transform={dir < 0 ? `translate(${2 * px} 0) scale(-1 1)` : undefined}><Planter x={px} y={slopeY(px, r) + 6} h={118 + r * 14} bend={0.5 + 0.5 * Math.sin(frame / 7 + r * 2)} /></g>
        </g>;
      })}
      <Base />
      <Tag x={540} y={245} w={880} size={52} p={p(cue("tens") - 4, 12) * (1 - plate)} wash={1}>TENS OF THOUSANDS</Tag>
      {plate > 0 && <g transform={`translate(0 ${mix(1500, 0, plate)})`}>
        <rect x={152} y={234} width={800} height={1010} rx={18} fill={INK} />
        <rect x={140} y={220} width={800} height={1010} rx={18} fill={PAPER} stroke={INK} strokeWidth={8} /><rect x={162} y={242} width={756} height={966} rx={8} fill="none" stroke={INK} strokeWidth={3} />
        {[[186, 266], [894, 266], [186, 1184], [894, 1184]].map(([x, y]) => <circle key={x * y} cx={x} cy={y} r={11} fill={INK} />)}
        {NAMES.map((n, i) => <Letters key={n} x={540} y={334 + i * 83} size={60} p={clamp((frame - first + 22 - i * 4) / 8)}>{n}</Letters>)}
      </g>}
    </Sheet>
  );
};

/** A hundred trees for the whole park: five for the planted part, to scale; the others come up by themselves. */
const Share = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const mark = p(cue("less") - 4, 16), rest = cue("Nature") - 4;
  return (
    <Sheet><Defs />
      {Array.from({ length: 100 }, (_, i) => {
        const c = i % 10, r = Math.floor(i / 10), x = 130 + c * 91, y = 505 + r * 82, planted = r === 9 && c < 5;
        const g = planted ? back((frame + 6 - c * 3) / 14) : back((frame - rest - (9 - r) * 2.4 - loopy(i) * 12) / 14);
        return <g key={i}>
          <path d={`M${x - 26} ${y}H${x + 26}`} stroke={INK} strokeWidth={4} opacity={0.65} />
          {g < 1 && !planted && <circle cx={x} cy={y - 24} r={5 + 1.5 * Math.sin(frame / 6 + i)} fill={INK} opacity={0.5} />}
          {g > 0 && <use href={`#${planted ? "rioG" : "rio"}${planted ? 0 : [0, 1, 2, 4][i % 4]}`} transform={`translate(${x} ${y}) scale(${0.7 * g})`} />}
        </g>;
      })}
      {mark > 0 && <rect x={82} y={1166} width={460 * mark} height={88} fill="none" stroke={SPOT} strokeWidth={9} />}
      <Tag x={540} y={262} w={860} size={58} p={p(cue("less") - 4, 12)} wash={1}>LESS THAN A TENTH</Tag>
      <text x={540} y={368} textAnchor="middle" fontFamily={ROMAN} fontStyle="italic" fontWeight={700} fontSize={40} fill={INK} opacity={p(cue("tenth") - 4, 12)}>planted by hand: 5.2% in a 2018 study</text>
      {mark === 0 && <Tag x={540} y={262} w={700} size={58}>THE WHOLE PARK</Tag>}
    </Sheet>
  );
};

/** Squares drawn to scale: 215 million hectares of possible regrowth, 196 million of Mexico. */
const Regrow = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const A = 860, B = A * Math.sqrt(196.4 / 215), x0 = 110, y1 = 1255, m = p(cue("bigger") - 4, 24);
  const from = 2, to = cue("across") + 6;
  return (
    <Sheet><Defs />
      <rect x={x0 + 12} y={y1 - A + 12} width={A} height={A} fill={INK} />
      <Block at={[x0, y1 - A, A, A]} tone={(x, y) => 0.2 + 0.12 * Math.sin(x / 60 + y / 40)} angle={20} gap={16} w={5} line={7} />
      <Clip d={rect(x0, y1 - A, A, A)}>
        {Array.from({ length: 110 }, (_, i) => { const r = Math.floor(i / 10), x = x0 + 40 + (i % 10) * 86 + (r % 2) * 22, y = y1 - A + 74 + r * 79, d = Math.hypot(x - 540, y - 830) / 640; const g = back((frame - mix(from, to - 16, d) - loopy(i) * 10) / 18); return <g key={i}>
          <path d={`M${x - 9} ${y}V${y - 13}H${x + 9}V${y}Z`} fill={PAPER} stroke={INK} strokeWidth={3.5} />
          {g > 0 && <use href={`#rioG${[0, 1, 2, 3, 4][Math.floor(loopy(i + 40) * 5)]}`} transform={`translate(${x} ${y}) scale(${0.95 * g})`} />}</g>; })}
      </Clip>
      <rect x={x0} y={y1 - A} width={A} height={A} fill="none" stroke={INK} strokeWidth={7} />
      <Tag x={540} y={270} w={800} size={56} wash={1}>COULD GROW BACK</Tag>
      {m > 0 && <g>
        <path d={rect(x0, y1 - B, B, B)} fill="none" stroke={PAPER} strokeWidth={24} pathLength={1} strokeDasharray={`${m} 2`} />
        <path d={rect(x0, y1 - B, B, B)} fill="none" stroke={INK} strokeWidth={11} pathLength={1} strokeDasharray={`${m} 2`} />
        <Tag x={x0 + B / 2} y={840} w={500} size={78} p={p(cue("Mexico") - 6, 12)}>MEXICO</Tag>
        <text x={540} y={362} textAnchor="middle" fontFamily={ROMAN} fontStyle="italic" fontWeight={700} fontSize={36} fill={INK} opacity={m}>areas to scale</text>
      </g>}
    </Sheet>
  );
};

const City = memo(() => <g>{Array.from({ length: 24 }, (_, i) => { const w = 36 + 18 * loopy(i + 5), h = 60 + 120 * loopy(i + 31), x = i * 46 - 12; return <g key={i}>
  <Block at={[x, 1275 - h, w, h]} tone={flat(0)} line={4} /><path d={`M${x + w * 0.62} ${1275 - h}V1275H${x + w}V${1275 - h}Z`} fill={INK} opacity={0.8} />
  {Array.from({ length: Math.floor(h / 24) - 1 }, (_, k) => <path key={k} d={`M${x + 8} ${1275 - h + 16 + k * 22}h${w * 0.42}`} stroke={INK} strokeWidth={6} strokeDasharray="6 5" />)}</g>; })}</g>);

/** Rio in a phone; the green comes up; then a word with a forest growing round it. */
const Photo = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const snap = p(cue("photo") - 6, 16), wash = cue("green") - 8, sub = cue("Subscribe") - 10, s = p(sub, 16);
  const flash = frame >= cue("photo") ? 1 - clamp((frame - cue("photo")) / 7) : 0, z = mix(1, 0.8, snap), push = 1 + 0.0005 * Math.max(0, frame - wash);
  return (
    <Sheet><Defs />
      {s < 1 && <g transform={`translate(0 ${-1500 * s})`}>
        <rect x={mix(-40, 220, snap)} y={mix(-60, 224, snap)} width={mix(1160, 640, snap)} height={mix(1343, 1040, snap)} rx={66} fill={INK} />
        <Clip d={rect(mix(-10, 244, snap), mix(0, 300, snap), mix(1100, 592, snap), mix(1283, 890, snap))}>
          <rect width={1080} height={1920} fill={PAPER} />
          <g transform={`translate(540 ${mix(860, 852, snap)}) scale(${z * push * 1.0}) translate(-540 -860)`}>
            <Sun x={mix(210, 330, snap)} y={420} r={58} frame={frame} />
            <Ground /><Forest size={(t) => 1 + 0.02 * Math.sin(frame / 9 + t.x / 50)} green={(t) => clamp((frame - wash - Math.hypot(t.x - 540, t.y - 900) / 24) / 10)} /><City /><Base />
          </g>
          <rect width={1080} height={1920} fill={PAPER} opacity={flash} />
        </Clip>
        <circle cx={540} cy={262} r={11} fill={PAPER} opacity={snap} /><path d="M450 1228H630" stroke={PAPER} strokeWidth={9} strokeLinecap="round" opacity={snap} />
      </g>}
      {s > 0 && <g>
        {SPOTS.map((t, i) => { const up = t.y < 800, x = t.x, y = up ? mix(590, 785, (t.y - 480) / 320) : mix(1060, 1262, (t.y - 800) / 462); const g = back((frame - sub - 6 - Math.abs(x - 540) / 40 - t.r * 26) / 20); return g <= 0 ? null : <use key={i} href={`#rioG${t.k}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(1.35 * g * (1 + 0.03 * Math.sin(frame / 9 + i))).toFixed(3)})`} />; })}
        <g transform={`translate(0 ${mix(700, 0, s)})`}>
          <rect x={40} y={742} width={1000} height={236} fill={INK} transform="translate(8 12)" /><rect x={40} y={742} width={1000} height={236} fill={PAPER} stroke={INK} strokeWidth={8} /><rect x={56} y={758} width={968} height={204} fill="none" stroke={INK} strokeWidth={3} />
          <text x={540} y={922} textAnchor="middle" textLength={920} lengthAdjust="spacingAndGlyphs" fontFamily={ROMAN} fontWeight={700} fontSize={206} fill={INK}>Subscribe</text>
        </g>
      </g>}
    </Sheet>
  );
};

export const scenes = [Undo, Thirst, Order, Hands, Share, Regrow, Photo];
