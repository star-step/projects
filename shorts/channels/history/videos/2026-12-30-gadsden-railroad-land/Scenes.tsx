import { useId, type ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { Canvas, useCue, useProgress } from "../../../../src/kit";
import { palette } from "./script.json"; // src/current imports this file, so its palette is not ready yet here
import * as map from "./map";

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

const Burst = ({ x, y, r, p }: { x: number; y: number; r: number; p: number }) => p <= 0 ? null : <g opacity={clamp((1 - p) * 3 + 0.35)}>
  {Array.from({ length: 16 }, (_, i) => {
    const a = (i * Math.PI) / 8, c = Math.cos(a), s = Math.sin(a), out = r * p * (i % 2 ? 0.72 : 1), inn = out * 0.35;
    return <path key={i} d={`M${x + c * inn} ${y + s * inn}L${x + c * out - s * 5} ${y + s * out + c * 5}L${x + c * (out + 9)} ${y + s * (out + 9)}L${x + c * out + s * 5} ${y + s * out - c * 5}Z`} fill={i % 2 ? INK : SPOT} />;
  })}
</g>;

/** Small capitals on a slip of paper. */
const Slip = ({ x, y, w, size, p = 1, wash = 0, children }: { x: number; y: number; w: number; size: number; p?: number; wash?: number; children: string }) => p <= 0 ? null : (
  <g transform={`translate(${x} ${y}) scale(${mix(0.8, 1, p)})`} opacity={clamp(p * 3)}>
    <rect x={-w / 2} y={-size * 0.86} width={w} height={size * 1.72} fill={PAPER} stroke={INK} strokeWidth={4} />
    <Wash d={rect(-w / 2, -size * 0.86, w, size * 1.72)} p={wash} strength={0.4} />
    <Letters x={size * 0.035} y={size * 0.35} size={size}>{children}</Letters>
  </g>
);

/* ---------- railway ---------- */

/** Where a point is after a share `t` of a route, and which way it faces. */
const along = (route: number[][], t: number) => {
  const steps = route.slice(1).map((q, i) => Math.hypot(q[0] - route[i][0], q[1] - route[i][1]));
  let left = clamp(t) * steps.reduce((a, b) => a + b, 0), i = 0;
  while (i < steps.length - 1 && left > steps[i]) left -= steps[i++];
  const [a, b] = [route[i], route[i + 1]], u = left / steps[i];
  return { x: mix(a[0], b[0], u), y: mix(a[1], b[1], u) };
};
const track = (route: number[][]) => "M" + route.map((q) => q.join(" ")).join("L");

/** A railway on a map: ink line with cross ties, laid from its first point. */
const Rails = ({ route, p, w = 5, color = INK }: { route: number[][]; p: number; w?: number; color?: string }) => {
  const id = useId().replace(/\W/g, "");
  if (p <= 0) return null;
  const d = track(route);
  return <g fill="none" strokeLinejoin="round">
    <mask id={id} maskUnits="userSpaceOnUse" x={0} y={0} width={1080} height={1920}><path d={d} stroke="white" strokeWidth={w * 8} pathLength={1} strokeDasharray={`${clamp(p)} 2`} /></mask>
    <g mask={`url(#${id})`}>
      <path d={d} stroke={PAPER} strokeWidth={w * 4.4} />
      <path d={d} stroke={color} strokeWidth={w * 3.4} strokeDasharray={`${w * 0.8} ${w * 2.2}`} />
      <path d={d} stroke={color} strokeWidth={w} />
    </g>
  </g>;
};

const Wheel = ({ x, r, turn, spokes = 12 }: { x: number; r: number; turn: number; spokes?: number }) => (
  <g transform={`translate(${x} ${-r})`}>
    <circle r={r - 5} fill={PAPER} stroke={INK} strokeWidth={10} />
    <circle r={r * 0.8} fill="none" stroke={INK} strokeWidth={2.5} />
    <g transform={`rotate(${turn})`}>{Array.from({ length: spokes }, (_, i) => <path key={i} d={`M0 0V${-r * 0.8}`} transform={`rotate(${(i * 360) / spokes})`} stroke={INK} strokeWidth={4} />)}</g>
    <circle r={r * 0.2} fill={INK} />
  </g>
);

/** An American locomotive of the period with its tender, facing right. Rails at y = 0, front near x = 330. */
const Engine = ({ x, y, s, run, wash = 1 }: { x: number; y: number; s: number; run: number; wash?: number }) => {
  const big = 78, turn = (run / s / big) * (180 / Math.PI), a = (turn * Math.PI) / 180;
  const px = Math.cos(a) * 38, py = Math.sin(a) * 38;
  const jolt = 1.2 * Math.sin(run / 23);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {Array.from({ length: 5 }, (_, i) => {
        const t = (run / 260 + i / 5) % 1, r = 22 + 62 * t;
        return <g key={i} opacity={clamp((1 - t) * 2.5) * clamp(t * 12)}><Ball x={196 - 330 * t + 10 * Math.sin(i * 3)} y={-370 - 150 * t} r={r} gap={8} w={4.5} line={3.5} /></g>;
      })}
      <g transform={`translate(0 ${jolt})`}>
        {/* tender */}
        <Block at={[-470, -178, 220, 110]} tone={pipe(-178, 110)} angle={0} gap={8} w={6} cross={0.5} line={5} />
        <Cut d="M-460 -178L-440 -214L-400 -204L-370 -224L-330 -208L-290 -218L-262 -178Z" box={[-460, -224, 200, 48]} tone={flat(0.95)} gap={7} w={7} cross={1} line={4} />
        <path d="M-476 -66H-190V-52H-476Z" fill={INK} />
        {/* cab */}
        <Block at={[-226, -282, 142, 204]} tone={flat(0.4)} angle={90} gap={9} w={5} line={5} />
        <rect x={-196} y={-256} width={82} height={78} fill={PAPER} stroke={INK} strokeWidth={5} /><path d="M-155 -256V-178" stroke={INK} strokeWidth={4} />
        <Cut d="M-250 -286Q-155 -324 -58 -286V-272H-250Z" box={[-250, -314, 192, 44]} tone={flat(0.9)} angle={0} gap={7} w={6} line={4} />
        {/* boiler, domes, stack */}
        <Cut d="M-22 -240V-262Q-22 -292 4 -292T30 -262V-240Z" box={[-22, -292, 52, 54]} tone={column(-22, 52)} angle={90} gap={7} w={6} line={4} />
        <Cut d="M76 -240V-254Q76 -278 98 -278T120 -254V-240Z" box={[76, -278, 44, 40]} tone={column(76, 44)} angle={90} gap={7} w={6} line={4} />
        <Cut d="M182 -236V-300L152 -352Q196 -372 240 -352L210 -300V-236Z" box={[152, -366, 88, 130]} tone={column(152, 88)} angle={90} gap={7} w={7} cross={0.5} line={5} />
        <Block at={[-86, -244, 336, 104]} tone={pipe(-244, 104)} angle={0} gap={7} w={7} cross={0.55} line={5} />
        {[0, 74, 146].map((b) => <path key={b} d={`M${b} -244V-140`} stroke={INK} strokeWidth={5} />)}
        <Block at={[240, -250, 22, 116]} tone={flat(0.9)} angle={90} gap={6} w={6} line={4} />
        <Cut d={disc(272, -276, 24)} box={[248, -300, 48, 48]} tone={flat(0.2)} gap={8} w={4} line={5} />
        <path d="M-226 -86H262V-68H-226Z" fill={INK} />
        <Cut d="M256 -84H284L352 -12H262Z" box={[256, -84, 96, 74]} tone={flat(0.5)} angle={62} gap={13} w={6} line={5} />
        <Block at={[176, -120, 74, 46]} tone={pipe(-120, 46)} angle={0} gap={7} w={6} line={4} />
        <Wash d={rect(-226, -282, 142, 204) + rect(-470, -178, 220, 110)} p={wash} strength={0.4} />
      </g>
      <Wheel x={-90} r={big} turn={turn} /><Wheel x={82} r={big} turn={turn} />
      <Wheel x={186} r={34} turn={turn * 2.3} spokes={8} /><Wheel x={240} r={34} turn={turn * 2.3} spokes={8} />
      {[-430, -368, -308, -250].map((w) => <Wheel key={w} x={w} r={31} turn={turn * 2.5} spokes={8} />)}
      <path d={`M${-90 + px} ${-big + py}H${82 + px}`} stroke={INK} strokeWidth={13} strokeLinecap="round" />
      <path d={`M${82 + px} ${-big + py}L212 -97`} stroke={INK} strokeWidth={9} strokeLinecap="round" />
    </g>
  );
};

/** Rails and sleepers seen from the side. */
const Bed = ({ y, from = 0, to = 1080 }: { y: number; from?: number; to?: number }) => <g>
  <path d={`M${from} ${y + 5}H${to}`} stroke={INK} strokeWidth={10} />
  {Array.from({ length: Math.ceil((to - from) / 48) }, (_, i) => <rect key={i} x={from + i * 48 + 6} y={y + 11} width={28} height={13} fill={INK} />)}
</g>;

/** Mountains far off, one light from the left. */
const Range = ({ y, peaks, h }: { y: number; peaks: number[]; h: number }) => <>{peaks.map((x, i) => {
  const r = h * (1 + 0.35 * Math.sin(i * 2.4));
  const left = `M${x - r * 1.5} ${y}L${x - r * 0.7} ${y - r * 0.48}L${x - r * 0.45} ${y - r * 0.55}L${x} ${y - r}`;
  return <g key={i}>
    <Cut d={`${left}L${x + r * 0.5} ${y - r * 0.6}L${x + r * 0.75} ${y - r * 0.5}L${x + r * 1.5} ${y}Z`} box={[x - r * 1.5, y - r, r * 3, r]} tone={(px, py) => (px > x + (py - y + r) * 0.25 ? 0.75 : 0.1)} angle={58} gap={10} w={5} line={4} />
  </g>;
})}</>;

const Cactus = ({ x, y, s }: { x: number; y: number; s: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <Cut d="M-20 0V-250Q-20 -274 0 -274T20 -250V-120H44V-178Q44 -194 58 -194T72 -178V-90H20V0ZM-20 -90H-70V-196Q-70 -210 -57 -210T-44 -196V-118H-20Z" box={[-72, -274, 146, 274]} tone={(px) => 0.4 + 0.5 * (((px + 72) % 40) / 40)} angle={90} gap={8} w={5} line={5} />
  </g>
);

/** A person seen from far away: hat or shawl, and a long garment. */
const Figure = ({ x, y, s, lean = 0 }: { x: number; y: number; s: number; lean?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${lean}) scale(${s})`} fill={INK}><circle cx={0} cy={-68} r={9} /><path d="M-10 -56Q0 -62 10 -56L16 -4Q0 2 -16 -4Z" /></g>
);

/* ---------- scenes ---------- */

/** Arizona, its lower slice in colour, and a train running over that slice. */
const Bottom = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const colour = p(cue("bottom") - 4, 16), away = 26 * p(cue("bottom"), 20);
  const x = mix(-60, 545, p(cue("Arizona") - 6, 50)) + frame * 0.6;
  return (
    <Sheet>
      <Cut d={map.arizonaBig} box={[112, 214, 856, 1012]} tone={(x, y) => 0.22 + 0.1 * Math.sin(x / 70 + y / 50)} gap={14} w={5} line={7} p={clamp(0.75 + frame / 40)} />
      <Slip x={560} y={470} w={600} size={82}>ARIZONA</Slip>
      <g transform={`translate(0 ${away})`}>
        <Cut d={map.purchaseBig} box={[112, 880, 860, 350]} tone={flat(0.3)} angle={45} gap={13} w={5} line={7} />
        <Wash d={map.purchaseBig} p={colour} strength={0.6} />
      </g>
      <Bed y={1090} />
      <Engine x={x} y={1090} s={0.82} run={x} />
    </Sheet>
  );
};

const MAP: Box = [70, 330, 940, 860];
const Region = ({ d, children }: { d: string; children: ReactNode }) => <>
  <Clip d={rect(...MAP)}>
    <path d={hatch(MAP, flat(0.5), 0, 15, 4, 1)} fill={INK} opacity={0.7} />
    <path d={d} fill={PAPER} stroke={INK} strokeWidth={9} strokeLinejoin="round" />
    <path d={d} fill={PAPER} stroke={PAPER} strokeWidth={2} />
    {children}
  </Clip>
  <path d={rect(...MAP)} fill="none" stroke={INK} strokeWidth={6} />
</>;

/** The border before the deal, and a railway plan that crosses it. */
const Wanted = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const line = clamp(0.35 + frame / 40), laid = clamp((frame - cue("southern") + 6) / 46), mexico = p(cue("Mexico") - 4, 14);
  return (
    <Sheet>
      <Letters x={543} y={280} size={62}>THE EARLY 1850s</Letters>
      <Region d={map.land}>
        <Wash d={map.purchase} p={mexico} strength={0.5} />
        <g fill="none">
          <path d={map.oldBorder} stroke={PAPER} strokeWidth={18} /><path d={map.mexicoEdge} stroke={PAPER} strokeWidth={18} />
          <path d={map.oldBorder} stroke={INK} strokeWidth={9} pathLength={1} strokeDasharray={`${line} 2`} />
          <path d={map.mexicoEdge} stroke={INK} strokeWidth={9} pathLength={1} strokeDasharray={`${line} 2`} />
        </g>
        <Rails route={map.route} p={laid} w={6} color={SPOT} />
      </Region>
      <Letters x={600} y={510} size={54} p={clamp(0.4 + frame / 20)}>UNITED STATES</Letters>
      <Slip x={560} y={1010} w={mix(330, 380, mexico)} size={mix(56, 66, mexico)} wash={mexico}>MEXICO</Slip>
      <path d={`M400 ${640}H${mix(400, 140, p(cue("Pacific") - 6, 16))}`} stroke={INK} strokeWidth={9} strokeLinecap="round" opacity={p(cue("Pacific") - 6, 6)} />
      <path d="M168 612L136 640L168 668" fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" opacity={p(cue("Pacific") + 4, 6)} />
      <Letters x={270} y={604} size={32} p={p(cue("Pacific") - 4, 12)}>TO THE PACIFIC</Letters>
      <Letters x={543} y={1250} size={32}>BORDER AND ROUTE SIMPLIFIED</Letters>
    </Sheet>
  );
};

/** The treaty is written, sealed and priced. */
const Treaty = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const seal = p(cue("signed") - 5, 8), price = p(cue("ten") - 3, 14), area = p(cue("nearly") - 3, 14), acre = p(cue("Just") - 3, 14);
  const up = p(cue("final") - 6, 22);
  const lines = 7, wrote = clamp(0.1 + frame / (cue("signed") - 4)) * lines, row = Math.min(lines - 1, Math.floor(wrote)), u = wrote - row;
  const squiggle = (n: number, share: number) => { let d = `M210 ${540 + n * 58}`; for (let x = 0; x <= 660 * share; x += 11) d += `L${210 + x} ${540 + n * 58 + 9 * Math.sin(x * 0.29 + n) * (0.6 + 0.4 * Math.sin(x * 0.07 + n * 2))}`; return d; };
  const nx = 210 + 660 * clamp(u), ny = 540 + row * 58 + 5 * Math.sin(frame * 1.3);
  return (
    <Sheet>
      <g transform={`translate(${540 * (1 - mix(1, 0.62, up))} ${mix(0, 90, up)}) scale(${mix(1, 0.62, up)})`}>
        <path d={rect(146, 246, 820, 1010)} fill={INK} opacity={0.28} />
        <Cut d="M130 230H950V1236Q880 1216 800 1238T640 1236T470 1238T300 1234T130 1240Z" box={[130, 230, 820, 1010]} tone={(x) => clamp((x - 860) / 160)} angle={90} gap={12} w={5} line={6} />
        <path d="M160 260H920" stroke={INK} strokeWidth={5} /><path d="M160 270H920" stroke={INK} strokeWidth={2} />
        <Letters x={545} y={362} size={66}>DECEMBER 30</Letters><Letters x={545} y={456} size={88} p={clamp(0.4 + frame / 40)}>1853</Letters>
        {Array.from({ length: row + 1 }, (_, n) => <path key={n} d={squiggle(n, n < row ? 1 : clamp(u))} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />)}
        {seal > 0 && <g transform={`translate(540 1066) scale(${mix(1.9, 1, seal)})`} opacity={clamp(seal * 3)}>
          <Cut d={"M" + Array.from({ length: 28 }, (_, i) => { const r = i % 2 ? 104 : 118, a = (i * Math.PI) / 14; return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }).join("L") + "Z"} box={[-120, -120, 240, 240]} tone={ball(0, 0, 118)} gap={9} w={6} cross={0.6} line={5} />
          <Wash d={disc(0, 0, 104)} p={1} strength={0.6} />
          <circle r={74} fill="none" stroke={INK} strokeWidth={5} /><path d="M-40 26H40M-30 26V-12M0 26V-12M30 26V-12M-46 -14L0 -44L46 -14Z" fill="none" stroke={INK} strokeWidth={8} strokeLinejoin="round" />
        </g>}
        {seal < 1 && <g transform={`translate(${nx} ${ny}) rotate(160)`} opacity={1 - seal}>
          <Cut d="M0 0L-10 -50C-50 -140 -40 -270 20 -360C60 -270 60 -140 10 -50Z" box={[-50, -360, 110, 360]} tone={(x) => 0.35 + x / 120} angle={-60} gap={9} w={4} line={4} /><path d="M0 0Q6 -180 20 -350" fill="none" stroke={INK} strokeWidth={5} />
        </g>}
      </g>
      {[[price, 905, "$10,000,000", 96, 1], [area, 1066, "NEARLY 30,000 SQ MILES", 50, 0], [acre, 1200, "JUST OVER 50¢ AN ACRE", 52, 1]].map(([q, y, text, size, wash], i) => (
        <g key={i} transform={`translate(${(1 - (q as number)) * (i % 2 ? 60 : -60)} 0)`}><Slip x={540} y={y as number} w={i ? 920 : 860} size={size as number} p={q as number} wash={wash as number}>{text as string}</Slip></g>
      ))}
    </Sheet>
  );
};

/** One homeland, seen from far off, parted by a line. */
const Homeland = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const line = p(cue("border") - 6, 16), part = p(cue("cut") - 2, 26) * 34;
  const land = <g>
    <circle cx={800} cy={370} r={62} fill={PAPER} stroke={INK} strokeWidth={5} />
    <path d={hatch([40, 200, 1000, 480], (_, y) => 0.5 - (y - 200) / 1100, 0, 18, 4, 1)} fill={INK} opacity={0.6} />
    <circle cx={800} cy={370} r={58} fill={PAPER} />
    <Range y={690} peaks={[180, 420, 700, 930]} h={165} />
    <Cut d="M0 690Q270 664 540 688T1080 680V1290H0Z" box={[0, 660, 1080, 630]} tone={(x, y) => 0.16 + 0.24 * Math.sin(x / 90 + y / 34) + (y - 690) / 2200} angle={4} gap={17} w={6} line={5} />
    <Cactus x={180} y={900} s={0.9} /><Cactus x={905} y={870} s={0.75} /><Cactus x={385} y={778} s={0.38} /><Cactus x={690} y={772} s={0.35} /><Cactus x={835} y={1190} s={1.05} />
    {[[300, 985], [640, 940]].map(([x, y], i) => <g key={i}>
      <Cut d={`M${x - 78} ${y}Q${x - 78} ${y - 96} ${x} ${y - 100}T${x + 78} ${y}Z`} box={[x - 78, y - 100, 156, 100]} tone={(px) => 0.35 + (px - x) / 170} angle={74} gap={9} w={5} cross={0.4} line={5} />
      <path d={`M${x - 20} ${y}V${y - 34}Q${x} ${y - 54} ${x + 20} ${y - 34}V${y}Z`} fill={INK} />
    </g>)}
    {[[410, 1000, 1], [436, 1006, 0.72], [740, 962, 0.95], [230, 1090, 1.1], [330, 1120, 1.1], [640, 1090, 1.1]].map(([x, y, s], i) => <Figure key={i} x={x + (i > 2 ? Math.sin(frame / 30 + i) * 10 : 0)} y={y} s={s} lean={2 * Math.sin(frame / 9 + i)} />)}
  </g>;
  const jag = "520 200L535 420L522 640L548 860L528 1080L540 1280";
  return (
    <Sheet>
      <Clip d={rect(70, 200, 940, 1080)}>
        <rect x={70} y={200} width={940} height={1080} fill={INK} opacity={part / 34 * 0.85} />
        <g transform={`translate(${-part} 0)`}><Clip d={`M0 200L${jag}L0 1280Z`}><rect width={1080} height={1920} fill={PAPER} />{land}</Clip></g>
        <g transform={`translate(${part} 0)`}><Clip d={`M1080 200L${jag}L1080 1280Z`}><rect width={1080} height={1920} fill={PAPER} />{land}</Clip></g>
        <g opacity={1 - part / 34}><path d={`M${jag}`} fill="none" stroke={SPOT} strokeWidth={14} pathLength={1} strokeDasharray={`${line} 2`} opacity={line > 0 ? 1 : 0} /></g>
      </Clip>
      <path d={rect(70, 200, 940, 1080)} fill="none" stroke={INK} strokeWidth={6} />
      <Slip x={290} y={262} w={390} size={40} p={p(cue("cut"), 12)} wash={1}>UNITED STATES</Slip>
      <Slip x={800} y={262} w={270} size={40} p={p(cue("cut") + 5, 12)}>MEXICO</Slip>
      <Slip x={540} y={1226} w={340} size={32}>ILLUSTRATION</Slip>
    </Sheet>
  );
};

/** The first line to the Pacific, far to the north, closed with a spike. */
const Elsewhere = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const east = clamp((frame - 8) / (cue("Utah") - 12)), hit = cue("Utah");
  const n = map.northRoute.findIndex((q) => q[0] === map.promontory[0]);
  const fromEast = map.northRoute.slice(0, n + 1), fromWest = map.northRoute.slice(n).reverse();
  const swing = frame < hit ? clamp((hit - frame) / 14) : clamp((frame - hit) / 16) * 0.8, sunk = p(hit - 1, 4);
  const flash = clamp((frame - hit) / 14);
  return (
    <Sheet>
      <Letters x={545} y={262} size={110} p={p(cue("eighteen") - 4, 22)}>1869</Letters>
      <g transform="translate(0 60)">
        <path d={map.usa} fill={INK} stroke={INK} strokeWidth={10} strokeLinejoin="round" />
        <path d={map.usa} fill={PAPER} stroke={PAPER} strokeWidth={2} />
        <Clip d={map.usa}><path d={hatch([70, 260, 940, 590], (x, y) => 0.24 + 0.12 * Math.sin(x / 60 + y / 40), -45, 13, 4, 1)} fill={INK} /></Clip>
        <Wash d={map.purchaseUsa} p={1} strength={0.95} />
        <Rails route={fromEast} p={east} w={5} /><Rails route={fromWest} p={east} w={5} />
        <Burst x={map.promontory[0]} y={map.promontory[1]} r={70} p={flash} />
        <Slip x={map.promontory[0] + 60} y={map.promontory[1] - 88} w={190} size={46} p={p(hit - 2, 10)} wash={1}>UTAH</Slip>
        <path d="M300 790L282 690" stroke={INK} strokeWidth={5} /><Slip x={256} y={822} w={364} size={31}>THE BOUGHT LAND</Slip>
      </g>
      {/* the last spike */}
      <Block at={[70, 1196, 940, 70]} tone={(x, y) => 0.4 + 0.3 * Math.sin(x / 50 + y / 6)} angle={0} gap={9} w={6} line={5} />
      <Block at={[70, 1164, 940, 34]} tone={pipe(1164, 34)} angle={0} gap={7} w={6} line={5} />
      <g transform={`translate(560 ${mix(0, 62, sunk)})`}><Cut d="M-34 1036H34V1062H16V1164H-16V1062H-34Z" box={[-34, 1036, 68, 128]} tone={column(-34, 68)} angle={90} gap={8} w={6} line={5} /><Wash d="M-34 1036H34V1062H16V1164H-16V1062H-34Z" p={1} strength={0.6} /></g>
      <Burst x={560} y={1092} r={100} p={flash} />
      <g transform={`translate(900 1064) rotate(${17 * swing})`}>
        <path d="M0 0H-330" stroke={INK} strokeWidth={18} strokeLinecap="round" /><path d="M-6 0H-320" stroke={PAPER} strokeWidth={8} strokeLinecap="round" />
        <Block at={[-374, -58, 66, 90]} tone={column(-374, 66)} angle={90} gap={8} w={7} cross={0.5} line={5} />
      </g>
      <Letters x={250} y={1090} size={28}>ROUTE</Letters><Letters x={250} y={1126} size={28}>SIMPLIFIED</Letters>
    </Sheet>
  );
};

/** Years go by on the station board before the first train pulls in. */
const Late = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const arrive = p(cue("eighteen") - 34, 58), year = Math.round(mix(1854, 1880, clamp(frame / (cue("eighty") - 2))));
  const x = mix(-420, 560, arrive), gap = p(cue("twenty-six") - 3, 14);
  return (
    <Sheet>
      <Clip d={rect(70, 200, 940, 1080)}>
      <path d={hatch([70, 200, 940, 560], (_, y) => 0.4 - (y - 200) / 1500, 0, 19, 4, 1)} fill={INK} opacity={0.55} />
      <Range y={900} peaks={[150, 520, 900]} h={190} />
      <Cut d="M70 900Q400 880 700 896T1010 890V1280H70Z" box={[70, 880, 940, 400]} tone={(x, y) => 0.2 + 0.2 * Math.sin(x / 80 + y / 30)} angle={3} gap={17} w={5} line={4} />
      <Cactus x={150} y={985} s={0.8} />
      {/* station */}
      <Block at={[716, 800, 260, 290]} tone={flat(0.35)} angle={90} gap={13} w={5} line={5} />
      <Cut d="M676 806L740 716H1000V806Z" box={[676, 716, 326, 92]} tone={flat(0.7)} angle={70} gap={9} w={6} line={5} />
      <rect x={890} y={930} width={62} height={160} fill={INK} /><rect x={752} y={930} width={90} height={76} fill={PAPER} stroke={INK} strokeWidth={5} /><path d="M797 930V1006" stroke={INK} strokeWidth={4} />
      <Slip x={850} y={690} w={280} size={50} wash={1}>TUCSON</Slip>
      <Block at={[250, 218, 580, 250]} tone={flat(0.6)} gap={9} w={6} cross={0.5} line={7} />
      <rect x={280} y={248} width={520} height={190} fill={PAPER} stroke={INK} strokeWidth={5} />
      <Letters x={546} y={410} size={180} color={year === 1880 ? SPOT : INK}>{String(year)}</Letters>
      <Slip x={540} y={570} w={620} size={60} p={gap} wash={1}>26 YEARS LATER</Slip>
      <Bed y={1160} from={70} to={1010} />
      <Engine x={x} y={1160} s={0.92} run={x} />
      </Clip>
      <path d={rect(70, 200, 940, 1080)} fill="none" stroke={INK} strokeWidth={6} />
    </Sheet>
  );
};

/** Today's map with a train on it, then a ticket. */
const Today = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const slant = p(cue("slanted") - 4, 20), up = p(cue("Subscribe") - 10, 18), bob = 4 * Math.sin(frame / 15);
  const cars = Array.from({ length: 9 }, (_, i) => along(map.route, 0.92 - frame / 330 + i * 0.026));
  const y = 760 - (1 - up) * 1250 + bob;
  const ticket = "M110 -330H970V-60A44 44 0 0 0 970 60V330H110V60A44 44 0 0 0 110 -60Z";
  return (
    <Sheet>
      {up < 1 && <g>
        <Letters x={543} y={280} size={62}>TODAY</Letters>
        <Region d={map.land}>
          <path d={map.states} fill="none" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <Wash d={map.purchase} p={1} strength={0.4} />
          <Rails route={map.route} p={1} w={4} />
          {cars.map((c, i) => <circle key={i} cx={c.x} cy={c.y} r={i ? 11 : 16} fill={i ? SPOT : INK} stroke={PAPER} strokeWidth={3} />)}
          <path d="M158 794L518 925" stroke={SPOT} strokeWidth={20} strokeLinecap="round" pathLength={1} strokeDasharray={`${slant} 2`} opacity={slant > 0 ? 1 : 0} />
        </Region>
        <Letters x={400} y={560} size={44}>ARIZONA</Letters><Letters x={862} y={540} size={29}>NEW MEXICO</Letters><Letters x={690} y={1090} size={56}>MEXICO</Letters>
        <g opacity={clamp(slant * 3)}><path d={`M280 ${1000 + bob}L322 ${885 + bob}M322 ${885 + bob}l-26 22M322 ${885 + bob}l8 32`} stroke={INK} strokeWidth={9} strokeLinecap="round" /></g>
        <Letters x={543} y={1250} size={32}>RAIL ROUTE SIMPLIFIED</Letters>
      </g>}
      {up > 0 && <g transform={`translate(0 ${y}) rotate(${-3 + (1 - up) * 10} 540 0)`}>
        <path d={ticket} transform="translate(14 18)" fill={INK} opacity={0.3 * up} />
        <Cut d={ticket} box={[110, -330, 860, 660]} tone={flat(0)} line={8} />
        <Clip d={ticket}><Wash d={rect(110, -330, 860, 150)} p={1} strength={0.55} /><path d={hatch([110, -330, 860, 150], flat(0.5), 0, 10, 4, 1)} fill={INK} opacity={0.5} /></Clip>
        <Slip x={540} y={-255} w={560} size={48}>ADMIT ONE</Slip>
        <Letters x={545} y={40} size={142}>Subscribe</Letters>
        <path d="M200 90H880M200 102H880" stroke={INK} strokeWidth={4} />
        <Bed y={262} from={160} to={920} />
        <Clip d={rect(150, 110, 780, 190)}><Engine x={mix(60, 700, clamp((frame - cue("Subscribe")) / 130))} y={262} s={0.36} run={frame * 5} /></Clip>
      </g>}
    </Sheet>
  );
};

export const scenes = [Bottom, Wanted, Treaty, Homeland, Elsewhere, Late, Today];
