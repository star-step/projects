import { useId, type ReactNode } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Canvas, useCue, useProgress, useTiming } from "../../../../src/kit";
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
const Frame = ({ at: [x, y, w, h] }: { at: Box }) => (
  <g fill="none" stroke={INK}><rect x={x} y={y} width={w} height={h} strokeWidth={6} /><rect x={x + 11} y={y + 11} width={w - 22} height={h - 22} strokeWidth={1.8} /></g>
);

/* ---------- people, always from afar ---------- */

/** A seated viewer from behind. `lean` is in degrees. */
const Viewer = ({ x, y, s = 1, hat = 0, lean = 0, p = 1 }: { x: number; y: number; s?: number; hat?: number; lean?: number; p?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s}) rotate(${lean})`}>
    <Cut d="M-66 100C-66 30 -52 8 -20 0L20 0C52 8 66 30 66 100Z" box={[-66, 0, 132, 100]} tone={(px) => 0.62 + px / 200} gap={7} w={5.5} cross={0.6} p={p} />
    <Cut d={disc(0, -34, 30)} box={[-30, -64, 60, 60]} tone={ball(0, -34, 30)} gap={6} w={4} p={p} />
    {hat === 0 && <Cut d="M-46 -44C-30 -38 30 -38 46 -44C44 -52 34 -52 30 -54C30 -96 -30 -96 -30 -54C-34 -52 -44 -52 -46 -44Z" box={[-46, -96, 92, 60]} tone={(px) => 0.75 + px / 120} gap={6} w={5.5} cross={0.7} p={p} />}
    {hat === 1 && <Cut d="M-44 -48L-28 -52L-30 -122L30 -122L28 -52L44 -48C30 -40 -30 -40 -44 -48Z" box={[-46, -124, 92, 86]} tone={(px) => 0.75 + px / 120} gap={6} w={5.5} cross={0.7} p={p} />}
    {hat === 2 && <><Cut d={disc(0, -72, 19)} box={[-20, -92, 40, 40]} tone={flat(0.7)} gap={6} w={5} p={p} /><Cut d="M-32 -30C-36 -74 36 -74 32 -30C20 -20 -20 -20 -32 -30Z" box={[-36, -74, 72, 56]} tone={(px) => 0.65 + px / 120} gap={6} w={5} angle={70} p={p} /></>}
  </g>
);

/** A whole figure in side view, feet at (x, y), about 150 units tall. `stride` swings the legs. */
const Walker = ({ x, y, s = 1, stride = 0, woman = false, run = false, flip = false, bather = false }: { bather?: boolean; x: number; y: number; s?: number; stride?: number; woman?: boolean; run?: boolean; flip?: boolean }) => {
  const swing = Math.sin(stride) * (run ? 34 : 20);
  const bob = -Math.abs(Math.cos(stride)) * (run ? 8 : 3);
  const limb = (x1: number, y1: number, a: number, l: number, w: number) => {
    const r = (a * Math.PI) / 180;
    return <path d={`M${x1} ${y1}l${Math.sin(r) * l} ${Math.cos(r) * l}`} stroke={INK} strokeWidth={w} strokeLinecap="round" />;
  };
  return (
    <g transform={`translate(${x} ${y + bob * s}) scale(${flip ? -s : s} ${s}) rotate(${run ? 12 : 0} 0 -60)`}>
      {limb(0, -62, swing, 60, 10)}{limb(0, -62, -swing, 60, 10)}
      {run && limb(4, -104, 95 + swing * 0.5, 40, 8)}
      {woman
        ? <Cut d="M-9 -112L9 -112L10 -78L30 -16L-30 -16L-10 -78Z" box={[-30, -112, 60, 98]} tone={column(-30, 60)} angle={80} gap={6} w={4} line={2.5} />
        : <Cut d="M-13 -112L13 -112L17 -46L-17 -46Z" box={[-18, -112, 36, 66]} tone={(px) => 0.8 + px / 60} gap={5} w={4.5} line={2.5} />}
      {limb(0, -104, run ? -80 - swing * 0.5 : -swing, run ? 36 : 42, 8)}
      <circle cx={1} cy={-126} r={11} fill={PAPER} stroke={INK} strokeWidth={3} />
      {bather ? <path d="M-11 -128A12 12 0 0 1 13 -128Z" fill={INK} /> : woman ? <ellipse cx={0} cy={-137} rx={19} ry={6} fill={INK} /> : <path d="M-17 -132H19V-136H12V-148H-11V-136H-17Z" fill={INK} />}
    </g>
  );
};

/* ---------- locomotives ---------- */

/** Head-on, centred on the boiler, about 440 units wide. */
const EngineFront = ({ x, y, s, p }: { x: number; y: number; s: number; p: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <Cut d="M-46 -150L-34 -262L-58 -290L58 -290L34 -262L46 -150Z" box={[-58, -290, 116, 140]} tone={column(-50, 100)} angle={0} gap={8} w={6} cross={0.5} p={p} />
    <Block at={[-196, -96, 392, 236]} tone={(px) => 0.55 + px / 700} angle={90} gap={11} w={6} p={p} />
    <Ball x={0} y={0} r={164} gap={9} w={6.5} cross={0.55} line={5} p={p} />
    <Ball x={0} y={0} r={122} gap={9} w={5} line={4} angle={-30} p={p} />
    <path d="M-92 -70L92 -70M-92 70L92 70" stroke={INK} strokeWidth={9 * p} />
    <Ball x={0} y={0} r={20} gap={6} w={4} p={p} />
    <path d="M0 0L52 30" stroke={INK} strokeWidth={9 * p} strokeLinecap="round" />
    <Block at={[-226, 140, 452, 74]} tone={(_, py) => 0.3 + (py - 140) / 130} angle={0} gap={9} w={6} line={5} p={p} />
    {[-150, 150].map((bx) => <g key={bx}>
      <Block at={[bx - 32, 214, 64, 76]} tone={column(bx - 32, 64)} angle={90} gap={8} w={6} cross={0.6} p={p} />
      <Ball x={bx} y={176} r={46} gap={8} w={5} line={5} p={p} />
      <Ball x={bx * 1.05} y={82} r={30} gap={7} w={3} line={5} p={p} />
    </g>)}
  </g>
);

/** Side view, travelling left; buffer at x = 0, rails at y = 0. */
const EngineSide = ({ x, y, s, roll }: { x: number; y: number; s: number; roll: number }) => {
  const wheel = (cx: number, r: number) => (
    <g key={cx}>
      <circle cx={cx} cy={-r} r={r - 6} fill={PAPER} stroke={INK} strokeWidth={11} />
      {[0, 1, 2, 3, 4].map((i) => { const a = roll / r * -1 + (i * Math.PI) / 5; return <path key={i} d={`M${cx - Math.cos(a) * (r - 8)} ${-r - Math.sin(a) * (r - 8)}L${cx + Math.cos(a) * (r - 8)} ${-r + Math.sin(a) * (r - 8)}`} stroke={INK} strokeWidth={3.5} />; })}
      <circle cx={cx} cy={-r} r={9} fill={INK} />
    </g>
  );
  const crank = -roll / 58, rx = Math.cos(crank) * 30, ry = Math.sin(crank) * 30;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <Cut d="M62 -236L56 -330L42 -348L118 -348L104 -330L98 -236Z" box={[42, -348, 76, 112]} tone={column(48, 64)} angle={0} gap={8} w={6} cross={0.5} />
      <Cut d="M196 -236C196 -300 256 -300 256 -236Z" box={[196, -290, 60, 56]} tone={column(196, 60)} angle={0} gap={7} w={5} />
      <Block at={[26, -240, 330, 116]} tone={pipe(-240, 116)} angle={0} gap={8} w={7} line={5} />
      <path d="M118 -240V-124M236 -240V-124" stroke={INK} strokeWidth={5} />
      <Cut d="M340 -320H476V-104H340Z" box={[340, -320, 136, 216]} tone={flat(0.5)} gap={9} w={5} line={5} />
      <Block at={[366, -292, 72, 70]} tone={flat(0.85)} gap={7} w={6} cross={0.9} />
      <path d="M326 -324C380 -344 440 -344 492 -324" fill="none" stroke={INK} strokeWidth={13} strokeLinecap="round" />
      <Block at={[8, -124, 474, 26]} tone={flat(0.7)} angle={90} gap={8} w={5} />
      <path d="M8 -112H-10M-10 -130V-94" stroke={INK} strokeWidth={10} />
      {wheel(80, 38)}{wheel(210, 58)}{wheel(350, 58)}{wheel(446, 38)}
      <path d={`M${210 + rx} ${-58 + ry}H${350 + rx}`} stroke={INK} strokeWidth={13} strokeLinecap="round" />
      {[0, 1].map((i) => <g key={i} transform={`translate(${510 + i * 430} 0)`}>
        <path d="M-36 -92H20" stroke={INK} strokeWidth={8} />
        <Block at={[0, -290, 400, 200]} tone={(_, py) => 0.2 + (py + 290) / 330} angle={0} gap={11} w={5} line={5} />
        <path d="M-10 -296C100 -318 300 -318 410 -296" fill="none" stroke={INK} strokeWidth={12} />
        {[24, 118, 212, 306].map((wx) => <Block key={wx} at={[wx, -262, 68, 72]} tone={flat(0.8)} gap={8} w={6} cross={0.7} />)}
        {wheel(80, 38)}{wheel(320, 38)}
      </g>)}
    </g>
  );
};

const Smoke = ({ x, y, s, t, drift = 1 }: { x: number; y: number; s: number; t: number; drift?: number }) => <g>
  {[4, 3, 2, 1, 0].map((i) => {
    const u = ((t / 70 + i / 5) % 1), r = s * (22 + 58 * u);
    return <g key={i} opacity={u > 0.75 ? (1 - u) * 4 : 1}><Ball x={x + drift * s * 190 * u} y={y - s * 130 * u ** 0.8} r={r} gap={9} w={3.5} line={2.5} /></g>;
  })}
</g>;

/* ---------- the films ---------- */

type Film = { t: number };
/** Each film is drawn in a 760 x 560 picture. */
const Factory = ({ t }: Film) => <g>
  <Block at={[-10, -10, 780, 450]} tone={flat(0.22)} angle={0} gap={18} w={4} line={2} />
  {[60, 620].map((x) => <Block key={x} at={[x, 90, 90, 130]} tone={flat(0.75)} gap={9} w={6} cross={0.8} />)}
  <Cut d="M210 440V120C210 40 550 40 550 120V440Z" box={[210, 50, 340, 390]} tone={flat(0.9)} gap={10} w={8} cross={1} line={6} />
  <Block at={[130, 110, 80, 330]} tone={flat(0.35)} angle={90} gap={13} w={4} line={5} />
  <Block at={[550, 110, 80, 330]} tone={flat(0.35)} angle={90} gap={13} w={4} line={5} />
  <rect x={-10} y={440} width={780} height={130} fill={PAPER} /><path d="M0 440H760" stroke={INK} strokeWidth={5} />
  <path d={hatch([0, 445, 760, 115], (_, y) => (y - 430) / 260, 0, 13, 4, 1)} fill={INK} />
  {[0, 1, 2, 3, 4, 5].map((i) => {
    const u = ((t / 170 + i / 6) % 1), side = i % 2 ? 1 : -1;
    return { u, el: <Walker key={i} x={380 + side * (30 + 400 * u)} y={450 + 85 * u} s={1.15 + 0.55 * u} stride={t / 4 + i} woman={i % 3 !== 1} flip={side < 0} /> };
  }).sort((a, b) => a.u - b.u).map((w) => w.el)}
</g>;

/** A baby in a high chair at a garden table, and a spoon that comes and goes. */
const Meal = ({ t }: Film) => {
  const reach = 0.5 - 0.5 * Math.cos(t / 9);
  const hx = mix(250, 334, reach), hy = mix(350, 268, reach);
  return <g>
    <path d={hatch([0, 0, 760, 330], (x, y) => 0.3 + 0.2 * Math.sin(x / 47) * Math.cos(y / 39), 62, 17, 5, 1)} fill={INK} />
    <g transform="translate(150 280) scale(1.75)">
      <Cut d="M-62 100C-62 30 -50 8 -18 0L18 0C52 8 62 40 62 100Z" box={[-66, 0, 132, 100]} tone={(x) => 0.7 + x / 200} gap={7} w={5.5} cross={0.6} />
      <Ball x={0} y={-34} r={32} gap={7} w={3} />
      <path d="M-46 -48C-20 -42 20 -42 48 -48C44 -56 34 -56 30 -58C30 -98 -30 -98 -30 -58C-34 -56 -44 -56 -46 -48Z" fill={INK} />
    </g>
    <path d={`M220 330Q${(220 + hx) / 2} ${hy + 90} ${hx} ${hy}`} fill="none" stroke={INK} strokeWidth={34} strokeLinecap="round" />
    <path d={`M${hx} ${hy}l52 -14`} stroke={INK} strokeWidth={8} strokeLinecap="round" /><ellipse cx={hx + 60} cy={hy - 16} rx={17} ry={10} fill={PAPER} stroke={INK} strokeWidth={5} />
    <Cut d="M396 190H560V440H396Z" box={[396, 190, 164, 250]} tone={flat(0.45)} angle={90} gap={14} w={5} line={5} />
    <Cut d="M412 440C408 340 430 312 478 312C526 312 548 340 544 440Z" box={[408, 312, 140, 130]} tone={ball(478, 390, 90)} gap={9} w={4} line={4} />
    <Ball x={474} y={248} r={64} gap={11} w={2.5} line={4.5} />
    <path d="M414 226C420 168 530 166 538 230C516 200 446 196 414 226Z" fill={INK} />
    <circle cx={440} cy={246} r={5} fill={INK} /><circle cx={480} cy={246} r={5} fill={INK} />
    <ellipse cx={456} cy={278} rx={11} ry={3 + 9 * reach} fill={INK} />
    <Cut d="M-10 430H770V570H-10Z" box={[-10, 430, 780, 140]} tone={flat(0.2)} angle={88} gap={24} w={5} line={6} />
    <Cut d="M300 400H392C390 446 302 446 300 400Z" box={[300, 400, 92, 40]} tone={flat(0.5)} gap={8} w={4} line={5} />
    <Cut d="M624 270H664V318C692 332 690 350 690 436H598C598 350 596 332 624 318Z" box={[596, 270, 96, 166]} tone={column(596, 96)} angle={0} gap={9} w={6} line={5} />
  </g>;
};

/** Bathers run along a jetty and jump in. */
const Sea = ({ t }: Film) => {
  const wave = (y: number, a: number, k: number) => `M-20 ${y}` + Array.from({ length: 41 }, (_, i) => `L${i * 20} ${y + a * Math.sin(i * 0.62 + t / 11 + k)}`).join("") + "V600H-20Z";
  return <g>
    <path d={hatch([0, 0, 760, 270], (_, y) => 0.45 - y / 640, 0, 15, 4, 1)} fill={INK} />
    <Cut d={wave(290, 4, 0)} box={[0, 280, 760, 290]} tone={(x, y) => 0.45 + 0.28 * Math.sin(x / 60 + y / 19 + t / 11)} angle={0} gap={12} w={6} />
    {[0, 1, 2].map((i) => {
      const u = ((t / 84 + i / 3) % 1);
      if (u < 0.55) return <Walker key={i} x={mix(-60, 400, u / 0.55)} y={296} s={1.05} stride={t / 2.6 + i} run bather />;
      const j = (u - 0.55) / 0.3;
      if (j < 1) return <g key={i} transform={`translate(${400 + 170 * j} ${236 - 150 * j + 330 * j * j}) rotate(${20 + 115 * j})`}><Walker x={0} y={70} s={1.05} stride={0.4} run bather /></g>;
      const k = (u - 0.85) / 0.15;
      return <g key={i} fill="none" stroke={INK} strokeWidth={6 * (1 - k)} strokeLinecap="round">{[-60, -30, 0, 30, 60].map((a) => <path key={a} d={`M${574 + a * 0.5} 440Q${574 + a * (1 + k)} ${390 - 60 * k} ${574 + a * (1.2 + k * 1.2)} ${410 - 30 * k}`} />)}</g>;
    })}
    <Block at={[-10, 296, 430, 26]} tone={flat(0.4)} angle={90} gap={18} w={6} line={5} />
    {[40, 180, 320].map((x) => <Block key={x} at={[x, 322, 22, 170]} tone={column(x, 22)} angle={0} gap={9} w={6} line={4} />)}
    <Cut d={wave(462, 13, 2)} box={[0, 440, 760, 130]} tone={(x, y) => 0.5 + 0.3 * Math.sin(x / 50 - y / 17 + t / 9)} angle={0} gap={12} w={7} line={5} />
  </g>;
};

/** Places a 760 x 560 film in a box of any width. */
const Picture = ({ x, y, w, children }: { x: number; y: number; w: number; children: ReactNode }) => (
  <g transform={`translate(${x} ${y}) scale(${w / 760})`}><rect width={760} height={560} fill={PAPER} /><Clip d={rect(0, 0, 760, 560)}>{children}</Clip></g>
);

/* ---------- scenes ---------- */

const CROWD: [number, number, number, number][] = [
  [205, 1010, 0.95, 0], [375, 1000, 0.95, 2], [540, 1010, 0.95, 1], [705, 1000, 0.95, 0], [875, 1010, 0.95, 2],
  [135, 1150, 1.25, 2], [345, 1160, 1.25, 1], [545, 1150, 1.25, 0], [750, 1160, 1.25, 2], [925, 1150, 1.25, 0],
];

/** The legend bursts from the screen, then is burnished off the plate. The room was calm. */
const Legend = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const gone = p(cue("There"), 20);
  const s = mix(0.72, 1.16, clamp(frame / cue("There")));
  const screen: Box = [130, 240, 820, 610];
  return (
    <Sheet>
      <Block at={[70, 200, 940, 1080]} tone={(x, y) => 0.55 + Math.abs(x - 540) / 1500 + (y - 200) / 3500} angle={0} gap={13} w={7} line={5} />
      <Block at={screen} tone={flat(0)} line={6} />
      <Clip d={rect(134, 244, 812, 602)}>
        {gone < 1 && <g>
          <path d={hatch([130, 240, 820, 380], (_, y) => 0.4 - (y - 240) / 1100, 0, 15, 4.5, 1 - gone)} fill={INK} />
          <g opacity={1 - gone}><Smoke x={540} y={540 - 290 * s} s={s * 1.1} t={frame} /></g>
          <g stroke={INK} strokeWidth={9 * (1 - gone)}><path d="M500 560L330 850M580 560L750 850" />{[620, 670, 730, 800].map((y) => <path key={y} d={`M${540 - (y - 440) * 0.62} ${y}H${540 + (y - 440) * 0.62}`} />)}</g>
          <EngineFront x={540} y={mix(560, 590, s)} s={s} p={1 - gone} />
        </g>}
      </Clip>
      <rect x={145} y={255} width={790} height={580} fill="none" stroke={INK} strokeWidth={1.8} />
      <Block at={[74, 1050, 932, 226]} tone={flat(0.35)} angle={0} gap={14} w={5} line={3} />
      <Clip d={rect(74, 860, 932, 416)}>
        {gone < 1 && <g opacity={1 - gone}>
          {[-1, 1].flatMap((side) => [0, 1, 2, 3].map((i) => (
            <Walker key={`${side}${i}`} x={540 + side * (60 + i * 95 + frame * (2.1 + i * 0.25))} y={1110 + (i % 2) * 125} s={1.3 + (i % 2) * 0.4} stride={frame / 2.4 + i * 1.7} run woman={(i + (side > 0 ? 1 : 0)) % 2 === 0} flip={side < 0} />
          )))}
        </g>}
        {CROWD.map(([x, y, k, hat], i) => <Viewer key={i} x={x} y={y + (1 - p(cue("There") + 4 + i, 14)) * 480} s={k} hat={hat} lean={Math.sin(frame / 20 + i * 2) * 1.5} />)}
      </Clip>
    </Sheet>
  );
};

/** Down from the boulevard to the room under it. */
const Basement = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const down = interpolate(p(cue("show") - 6, 46), [0, 1], [0, -560]) - frame * 0.12;
  const lit = p(cue("basement"), 24);
  const cart = -330 + frame * 5;
  const flick = 0.92 + 0.08 * Math.sin(frame * 1.9);
  return (
    <Sheet>
      <Clip d={rect(70, 200, 940, 1080)}>
        <g transform={`translate(0 ${down})`}>
          <path d={hatch([70, 200, 940, 300], (_, y) => 0.5 - (y - 200) / 700, 0, 15, 4, 1)} fill={INK} />
          <Cut d="M130 560L190 420H890L950 560Z" box={[130, 420, 820, 140]} tone={flat(0.65)} angle={80} gap={12} w={6} line={5} />
          {[290, 540, 790].map((x) => <g key={x}><Cut d={`M${x - 42} 550V480C${x - 42} 430 ${x + 42} 430 ${x + 42} 480V550Z`} box={[x - 42, 440, 84, 110]} tone={flat(0.85)} gap={8} w={6} cross={0.8} line={5} /></g>)}
          {[300, 780].map((x) => <Block key={x} at={[x - 95, 350, 50, 80]} tone={column(x - 95, 50)} angle={0} gap={9} w={6} />)}
          <Block at={[130, 560, 820, 560]} tone={flat(0.16)} angle={0} gap={24} w={5} line={5} />
          <Block at={[112, 548, 856, 24]} tone={flat(0.4)} angle={90} gap={12} w={4} line={4} />
          {[215, 378, 540, 702, 865].map((x) => <g key={x}><Block at={[x - 46, 620, 92, 170]} tone={(px, py) => 0.5 + (py - 620) / 500 + (px - x) / 300} gap={9} w={6} cross={0.6} line={5} /><path d={`M${x} 620V790M${x - 58} 800H${x + 58}`} stroke={INK} strokeWidth={6} /></g>)}
          <Block at={[160, 838, 760, 74]} tone={flat(0)} line={5} />
          <Letters y={894} size={54}>GRAND CAFÉ</Letters>
          {[250, 540, 830].map((x) => <Block key={x} at={[x - 82, 960, 164, 160]} tone={flat(0.7)} gap={10} w={6} cross={0.55} line={5} />)}
          <Cut d="M150 912H930L966 980H114Z" box={[114, 912, 852, 68]} tone={(x) => (Math.floor((x - 114) / 53) % 2 ? 0.9 : 0)} angle={90} gap={9} w={9} line={5} />
          <path d="M70 1120H1010" stroke={INK} strokeWidth={8} />
          {/* a cab on the boulevard */}
          <g transform={`translate(${cart} 1120)`}>
            <Cut d="M20 -54V-150C20 -186 170 -186 170 -150V-54Z" box={[20, -180, 150, 126]} tone={column(20, 150)} gap={8} w={6} cross={0.6} line={5} />
            <Block at={[70, -146, 54, 44]} tone={flat(0)} />
            {[48, 146].map((x) => <g key={x}><circle cx={x} cy={-36} r={32} fill={PAPER} stroke={INK} strokeWidth={8} />{[0, 1, 2].map((i) => { const a = cart / 36 + (i * Math.PI) / 3; return <path key={i} d={`M${x - 30 * Math.cos(a)} ${-36 - 30 * Math.sin(a)}L${x + 30 * Math.cos(a)} ${-36 + 30 * Math.sin(a)}`} stroke={INK} strokeWidth={4} />; })}</g>)}
            <path d="M170 -70H330" stroke={INK} strokeWidth={6} />
            {[0, 1, 2, 3].map((i) => { const a = Math.sin(frame / 3.2 + (i * Math.PI) / 2) * 15; const x = 236 + (i > 1 ? 74 : 0) + (i % 2) * 12; return <path key={i} d={`M${x} -66L${x + a} -4`} stroke={INK} strokeWidth={9} strokeLinecap="round" />; })}
            <Cut d="M222 -112C250 -122 290 -118 312 -122L340 -172L352 -186L356 -170L384 -146L374 -132L350 -140L334 -84C320 -60 240 -58 226 -76Z" box={[222, -186, 162, 128]} tone={(_, y) => 0.95 + (y + 60) / 200} gap={8} w={6} cross={0.6} line={4} />
            <path d="M224 -108C200 -104 206 -76 200 -58" stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round" />
          </g>
          {/* below ground */}
          <Block at={[60, 1124, 960, 860]} tone={(x, y) => 0.62 + 0.12 * Math.sin(x / 40 + y / 60)} gap={13} w={7} cross={0.75} line={2} />
          <Cut d="M130 1760V1290C130 1180 950 1180 950 1290V1760Z" box={[130, 1200, 820, 560]} tone={(_, y) => 0.42 - (y - 1200) / 1500} angle={0} gap={16} w={4.5} line={8} />
          <Block at={[176, 1330, 26, 300]} tone={flat(0.2)} angle={0} line={5} />
          <Wash d="M202 1336L842 1470L202 1624Z" p={lit * flick} strength={0.34} />
          <g fill="none" stroke={INK} strokeWidth={2} opacity={lit}><path d="M202 1336L842 1470L202 1624" /></g>
          <Block at={[836, 1440, 66, 66]} tone={flat(0.6)} gap={8} w={6} line={5} />
          <path d="M869 1506L842 1760M869 1506V1760M869 1506L900 1760" stroke={INK} strokeWidth={7} />
          {[300, 400, 500, 600, 700].map((x, i) => <g key={x} transform={`translate(${x} 1760)`}>
            <path d="M34 -96V0M34 -50H-20V0" stroke={INK} strokeWidth={7} fill="none" />
            <Cut d="M-8 -48L0 -124H30L32 -48Z" box={[-8, -124, 40, 76]} tone={flat(0.75)} gap={6} w={5} cross={0.5} />
            <path d="M0 -50H-34V-2" stroke={INK} strokeWidth={13} fill="none" strokeLinejoin="round" />
            <circle cx={13} cy={-140 + Math.sin(frame / 14 + i) * 2} r={15} fill={PAPER} stroke={INK} strokeWidth={4} />
            <path d={i % 2 ? "M-8 -146H34V-151H27V-170H0V-151H-8Z" : "M-8 -147H34C30 -152 28 -152 27 -153C25 -174 1 -174 0 -153C-2 -152 -4 -152 -8 -147Z"} fill={INK} />
          </g>)}
          <path d="M130 1760H950" stroke={INK} strokeWidth={8} />
        </g>
        <rect x={70} y={200} width={940} height={118} fill={PAPER} /><path d="M70 318H1010" stroke={INK} strokeWidth={4} />
        <Letters y={280} size={60} color={SPOT} p={clamp(0.25 + frame / 40)}>28 DECEMBER 1895</Letters>
      </Clip>
      <Frame at={[70, 200, 940, 1080]} />
    </Sheet>
  );
};

/** Thirty-odd people, and the coin each one paid. */
const Franc = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const rows = [9, 9, 9, 8];
  // Spins from the first frame and lands face on as the price is said.
  const toss = clamp(frame / cue("franc"));
  const spin = Math.cos((1 - toss) * Math.PI * 5);
  const cy = 480 - 70 * Math.sin(toss * Math.PI);
  const r = 190;
  return (
    <Sheet>
      <g transform={`translate(540 ${cy}) scale(${Math.max(0.05, Math.abs(spin))} 1)`}>
        <Ball x={0} y={0} r={r} gap={11} w={5} line={7} />
        <circle r={r - 24} fill={PAPER} stroke={INK} strokeWidth={4} />
        {Array.from({ length: 60 }, (_, i) => { const a = (i * Math.PI) / 30; return <circle key={i} cx={Math.cos(a) * (r - 12)} cy={Math.sin(a) * (r - 12)} r={3.5} fill={INK} />; })}
        <Wash d={disc(0, 0, r - 26)} p={p(cue("franc"), 16)} strength={0.3} />
        <Letters x={4} y={34} size={170}>1</Letters>
        <Letters x={4} y={104} size={58}>FRANC</Letters>
      </g>
      <path d="M70 1262H1010" stroke={INK} strokeWidth={5} />
      <path d={hatch([70, 780, 940, 480], (_, y) => 0.1 + (y - 780) / 1500, 0, 14, 4, 1)} fill={INK} />
      {rows.flatMap((n, row) => Array.from({ length: n }, (_, i) => {
        const order = row * 9 + i, inn = p(order * 0.9 - 14, 20);
        const x = 540 + (i - (n - 1) / 2) * 104;
        return <Walker key={order} x={x - (1 - inn) * 260} y={880 + row * 122} s={0.72} stride={inn < 1 ? frame / 3 + order : 1.57 + 1.4 + Math.sin(frame / 16 + order) * 0.12} woman={(i * 2 + row) % 5 === 1} />;
      }))}
    </Sheet>
  );
};

/** Ten films on the bill, three of them shown, and one that is not there. */
const Programme = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const a = cue("Workers"), b = cue("baby") - 4, c = cue("Bathers"), none = cue("No");
  const on = frame < a ? -1 : frame < b ? 0 : frame < c ? 6 : frame < none ? 9 : -1;
  const start = [a, b, c].filter((s) => s <= frame).pop() ?? 0;
  const pull = p(start, 12);
  return (
    <Sheet>
      <Letters y={258} size={54}>PROGRAMME</Letters>
      {["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"].map((n, i) => {
        const x = 82 + (i % 5) * 187, y = 292 + Math.floor(i / 5) * 128, q = p(i * 2.6 - 8, 14);
        return <g key={n} opacity={clamp(q * 3)}>
          <Block at={[x, y, 168, 108]} tone={flat(0)} line={on === i ? 8 : 4} p={q} />
          {on === i && <Wash d={rect(x, y, 168, 108)} p={pull} strength={0.6} />}
          <Letters x={x + 86} y={y + 74} size={56}>{n}</Letters>
        </g>;
      })}
      <Block at={[82, 566, 916, 706]} tone={flat(0.8)} angle={0} gap={11} w={8} line={5} />
      {Array.from({ length: 9 }, (_, i) => { const y = 566 + ((i * 88 + frame * 2) % 792) - 60; return y > 572 && y < 1218 ? <g key={i}>{[92, 954].map((x) => <rect key={x} x={x} y={y} width={34} height={46} rx={7} fill={PAPER} stroke={INK} strokeWidth={3} />)}</g> : null; })}
      <Block at={[138, 612, 804, 614]} tone={flat(0)} line={5} />
      <Clip d={rect(141, 615, 798, 608)}>
        <g transform={`translate(0 ${(1 - pull) * 620})`}>
          {frame >= a && frame < none && <Picture x={140} y={620} w={800}>{frame < b ? <Factory t={frame + 40} /> : frame < c ? <Meal t={frame} /> : <Sea t={frame + 12} />}</Picture>}
        </g>
        {frame < a && <><circle cx={540} cy={920} r={210} fill="none" stroke={INK} strokeWidth={5} /><circle cx={540} cy={920} r={180} fill="none" stroke={INK} strokeWidth={2} />
          <path d={`M540 920L${540 + 205 * Math.sin(frame / 8)} ${920 - 205 * Math.cos(frame / 8)}`} stroke={INK} strokeWidth={6} />
          <Letters x={550} y={985} size={190}>10</Letters></>}
        {frame >= none && <>
          <EngineFront x={540} y={940} s={0.92} p={clamp(1 - p(none, 30) * 0.72)} />
          <g stroke={SPOT} strokeWidth={26} strokeLinecap="round" fill="none">
            <path d="M250 690L830 1160" pathLength={1} strokeDasharray={`${p(cue("train"), 9)} 2`} opacity={frame >= cue("train") ? 1 : 0} />
            <path d="M830 690L250 1160" pathLength={1} strokeDasharray={`${p(cue("train") + 5, 9)} 2`} opacity={frame >= cue("train") + 5 ? 1 : 0} />
          </g>
        </>}
      </Clip>
    </Sheet>
  );
};

/** The train arrives, a month later, to people who stay in their seats. */
const January = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const { frames } = useTiming();
  const p = useProgress();
  const roll = interpolate(frame, [0, frames], [0, 1], { easing: (t) => 1 - (1 - t) ** 2 }) * 640;
  const x = 660 - roll;
  const jolt = p(cue("flinched"), 7) - 0.45 * p(cue("flinched") + 12, 20);
  return (
    <Sheet>
      <Letters y={272} size={66} color={SPOT} p={clamp(0.2 + frame / Math.max(1, cue("January")))}>JANUARY 1896</Letters>
      <Block at={[70, 310, 940, 970]} tone={(_, y) => 0.5 + (y - 310) / 3000} angle={0} gap={13} w={7} line={5} />
      <Block at={[110, 350, 860, 560]} tone={flat(0)} line={6} />
      <Clip d={rect(114, 354, 852, 552)}>
        <path d={hatch([110, 350, 860, 270], (_, y) => 0.42 - (y - 350) / 800, 0, 15, 4, 1)} fill={INK} />
        <Cut d="M100 660L250 560L420 620L600 530L800 610L980 560V800H100Z" box={[100, 530, 880, 270]} tone={flat(0.3)} angle={-60} gap={13} w={4} />
        <Smoke x={x + 80} y={816 - 348} s={0.9} t={frame} drift={1.5} />
        <path d="M100 816H980M100 830H980" stroke={INK} strokeWidth={6} />
        <EngineSide x={x} y={816} s={1} roll={roll} />
        <Block at={[100, 838, 880, 80]} tone={flat(0.3)} angle={0} gap={11} w={5} line={5} />
      </Clip>
      <Block at={[74, 1070, 932, 206]} tone={flat(0.3)} angle={0} gap={14} w={5} line={3} />
      <Clip d={rect(74, 880, 932, 396)}>
        {CROWD.map(([vx, y, k, hat], i) => {
          const startled = [1, 3, 5, 8].includes(i) ? jolt : 0;
          return <Viewer key={i} x={vx} y={y + 45 + startled * 26} s={k * (1 + startled * 0.09)} hat={hat} lean={Math.sin(frame / 22 + i * 2) * 1.5 + startled * (i % 2 ? 17 : -17)} />;
        })}
      </Clip>
    </Sheet>
  );
};

/** One box, three jobs. */
const Machine = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const jobs = [["SHOOTS", cue("shot")], ["PRINTS", cue("printed")], ["PROJECTS", cue("projected")]] as const;
  const turn = Math.max(0, frame - cue("hand") + 6) * 0.17 + frame * 0.02;
  const beam = p(jobs[2][1], 14) * (0.9 + 0.1 * Math.sin(frame * 1.7));
  const hx = 800 + Math.cos(turn) * 92, hy = 640 + Math.sin(turn) * 92;
  const build = clamp(0.45 + p(0, 34) * 0.55);
  const film = (frame * 3) % 40;
  return (
    <Sheet>
      <Wash d="M322 640L70 440V840Z" p={beam} strength={0.42} />
      {[[-1, 380], [1, 700], [0, 540]].map(([k, x]) => <Cut key={k} d={`M${540 + k * 110 - 15} 850L${x + k * 100 - 13} 1120H${x + k * 100 + 13}L${540 + k * 110 + 15} 850Z`} box={[250, 850, 580, 270]} tone={flat(0.6)} angle={0} gap={11} w={6} line={4} p={build} />)}
      <Block at={[390, 830, 300, 34]} tone={pipe(830, 34)} angle={0} gap={8} w={5} line={5} p={build} />
      <Block at={[442, 262, 196, 180]} tone={column(442, 196)} angle={90} gap={11} w={6} line={6} p={build} />
      <circle cx={540} cy={352} r={58} fill={PAPER} stroke={INK} strokeWidth={6} />
      {[0, 1, 2].map((i) => { const a = turn * 0.8 + (i * Math.PI) / 3; return <path key={i} d={`M${540 - 56 * Math.cos(a)} ${352 - 56 * Math.sin(a)}L${540 + 56 * Math.cos(a)} ${352 + 56 * Math.sin(a)}`} stroke={INK} strokeWidth={5} />; })}
      <Block at={[360, 442, 360, 390]} tone={(x, y) => 0.32 + 0.1 * Math.sin(y / 13 + 2.4 * Math.sin(x / 90)) + (x - 360) / 1100} angle={0} gap={11} w={7} line={7} p={build} />
      <Block at={[384, 466, 312, 342]} tone={(x, y) => 0.25 + 0.14 * Math.sin(y / 15 + 2 * Math.sin(x / 70))} angle={0} gap={12} w={6} line={4} p={build} />
      {/* the film path, seen through the open side */}
      <Block at={[478, 490, 64, 296]} tone={flat(0)} line={5} p={build} />
      <Clip d={rect(478, 490, 64, 296)}>{Array.from({ length: 9 }, (_, i) => <g key={i}><rect x={492} y={452 + i * 40 + film} width={36} height={28} fill="none" stroke={INK} strokeWidth={4} />{[484, 536].map((x) => <circle key={x} cx={x} cy={466 + i * 40 + film} r={3.5} fill={INK} />)}</g>)}</Clip>
      <Block at={[322, 600, 40, 80]} tone={pipe(600, 80)} angle={0} gap={9} w={6} line={6} p={build} />
      <Block at={[300, 584, 24, 112]} tone={pipe(584, 112)} angle={0} gap={9} w={6} line={6} p={build} />
      {/* crank on the back */}
      <path d="M720 640H800" stroke={INK} strokeWidth={18} />
      <path d={`M800 640L${hx} ${hy}`} stroke={INK} strokeWidth={24} strokeLinecap="round" /><path d={`M800 640L${hx} ${hy}`} stroke={PAPER} strokeWidth={8} strokeLinecap="round" />
      <Ball x={800} y={640} r={20} line={5} gap={7} /><Ball x={hx} y={hy} r={32} line={6} gap={7} w={5} />
      <Wash d={disc(hx, hy, 32)} p={p(cue("hand"), 10)} strength={0.6} />
      {jobs.map(([name, at], i) => {
        const x = [208, 500, 822][i], q = p(at, 12);
        return <g key={name}>
          <Block at={[x - [126, 126, 176][i], 1150, [252, 252, 352][i], 112]} tone={flat(0)} line={q > 0 ? 7 : 3} />
          <Wash d={rect(x - [126, 126, 176][i], 1150, [252, 252, 352][i], 112)} p={q} strength={0.55} />
          <Letters x={x + 2} y={1222} size={45} p={q}>{name}</Letters>
        </g>;
      })}
    </Sheet>
  );
};

/** The strip of films becomes a feed on a phone, which ends on a phone. */
const Phone = ({ x, y, w, children }: { x: number; y: number; w: number; children?: ReactNode }) => {
  const h = w * 1.9, r = w * 0.12;
  const body = (i: number) => `M${x + i + r} ${y + i}H${x + w - i - r}Q${x + w - i} ${y + i} ${x + w - i} ${y + i + r}V${y + h - i - r}Q${x + w - i} ${y + h - i} ${x + w - i - r} ${y + h - i}H${x + i + r}Q${x + i} ${y + h - i} ${x + i} ${y + h - i - r}V${y + i + r}Q${x + i} ${y + i} ${x + i + r} ${y + i}Z`;
  return <g>
    <Cut d={body(0)} box={[x, y, w, h]} tone={flat(0.85)} gap={8} w={7} cross={0.8} line={Math.max(2, w / 80)} />
    <path d={body(w * 0.045)} fill={PAPER} stroke={INK} strokeWidth={Math.max(1.5, w / 130)} />
    <Clip d={body(w * 0.05)}>{children}</Clip>
  </g>;
};
const Now = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const next = [cue("Tiny"), cue("one"), cue("You")].map((c) => p(c, 14));
  const shown = next[0] + next[1] + next[2];
  const w = 520, x = 280, y = 268, h = w * 1.9, page = 700;
  const left = clamp(1 - frame / cue("Tiny"));
  const close = p(cue("right") - 4, 20);
  return (
    <Sheet>
      {/* loose strip running through the phone */}
      <Block at={[70, 380, 940, 760]} tone={flat(0.3)} angle={0} gap={15} w={5} line={4} />
      {Array.from({ length: 13 }, (_, i) => { const sx = 70 + ((i * 84 + frame * 3) % 1092) - 76; return sx > 74 && sx < 958 ? <g key={i}>{[402, 1066].map((sy) => <rect key={sy} x={sx} y={sy} width={46} height={50} rx={8} fill={PAPER} stroke={INK} strokeWidth={4} />)}</g> : null; })}
      <g transform={`translate(540 760) scale(${1 + close * 0.04}) translate(-540 -760)`}>
        <Phone x={x} y={y} w={w}>
          <g transform={`translate(0 ${-shown * page})`}>
            {[<Factory key="f" t={frame + 60} />, <Meal key="m" t={frame} />, <Sea key="s" t={frame} />].map((film, i) => (
              Math.abs(shown - i) < 1.3 ? <g key={i} transform={`translate(0 ${i * page})`}><Picture x={x + 10} y={y + 300} w={w - 20}>{film}</Picture><path d={`M${x} ${y + 300}h${w}M${x} ${y + 300 + 368}h${w}`} stroke={INK} strokeWidth={5} /></g> : null
            ))}
            {shown > 1.8 && <g transform={`translate(0 ${3 * page})`}>
              <Wash d={rect(x, y - 20, w, h + 40)} p={next[2]} strength={0.32} />
              <Phone x={x + 125} y={y + 236} w={270}><Wash d={rect(x + 125, y + 236, 270, 520)} p={1} strength={0.32} />
                <Phone x={x + 193} y={y + 366} w={134}><Wash d={rect(x + 193, y + 366, 134, 260)} p={1} strength={0.32} /><Phone x={x + 228} y={y + 430} w={64} /></Phone>
              </Phone>
            </g>}
          </g>
          {/* a minute, running down */}
          {shown < 0.5 && <g opacity={1 - shown * 2}>
            <Letters x={x + w / 2 + 4} y={y + 170} size={46} color={SPOT}>UNDER 1 MIN</Letters>
            <rect x={x + 60} y={y + 206} width={w - 120} height={26} fill={PAPER} stroke={INK} strokeWidth={4} />
            <rect x={x + 64} y={y + 210} width={(w - 128) * (1 - left)} height={18} fill={SPOT} />
          </g>}
        </Phone>
      </g>
    </Sheet>
  );
};

export const scenes = [Legend, Basement, Franc, Programme, January, Machine, Now];
