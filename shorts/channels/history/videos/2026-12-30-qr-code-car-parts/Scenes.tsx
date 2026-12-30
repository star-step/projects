import { useId, type ReactNode } from "react";
import { useCurrentFrame } from "remotion";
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

/** Small capitals on a slip of paper. */
const Slip = ({ x, y, w, size, p = 1, wash = 0, children }: { x: number; y: number; w: number; size: number; p?: number; wash?: number; children: string }) => p <= 0 ? null : (
  <g transform={`translate(${x} ${y}) scale(${mix(0.8, 1, p)})`} opacity={clamp(p * 3)}>
    <rect x={-w / 2} y={-size * 0.86} width={w} height={size * 1.72} fill={PAPER} stroke={INK} strokeWidth={4} />
    <Wash d={rect(-w / 2, -size * 0.86, w, size * 1.72)} p={wash} strength={0.4} />
    <Letters x={size * 0.035} y={size * 0.35} size={size}>{children}</Letters>
  </g>
);

/* ---------- the code itself ---------- */

/** A real, scannable code. It says: MADE FOR CAR PARTS, 1994 */
const CODE = ["1111111010100011101111111", "1000001011010110001000001", "1011101000011110001011101", "1011101010000101101011101", "1011101000100110101011101", "1000001000001110101000001", "1111111010101010101111111", "0000000010001011000000000", "1011011101111000001001011", "1110110101110001101100001", "1011001111010010110010000", "0101010001000100111101110", "1110101110111101011011001", "0101100100011000110011010", "0110101000010100100111110", "1011000111010011011001011", "0010001011000110111110101", "0000000010100011100010100", "1111111010101001101011011", "1000001010110001100011010", "1011101000000000111110101", "1011101011001111011100011", "1011101011010010000110110", "1000001000001110000011100", "1111111011100101000111011"];
const N = CODE.length;
const inCorner = (r: number, c: number) => (r < 8 && c < 8) || (r < 8 && c > 16) || (r > 16 && c < 8);
const module = (r: number, c: number) => CODE[r][c] === "1";
/** The square before anyone had thought of the corners: data all over. */
const bare = (r: number, c: number) => (inCorner(r, c) ? module(8 + ((r * 5 + c) % 9), 8 + ((c * 3 + r) % 9)) : r > 15 && r < 21 && c > 15 && c < 21 ? module(r - 7, c - 7) : module(r, c));

const cells = (x: number, y: number, u: number, on: (r: number, c: number) => boolean) => {
  let d = "";
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (on(r, c)) {
    let n = 1;
    while (c + n < N && on(r, c + n)) n++;
    d += `M${x + c * u} ${y + r * u}h${n * u}v${u + 0.4}h${-n * u}Z`;
    c += n;
  }
  return d;
};
/** The code around its centre, on a paper label. `cut` from 0 to 1 cuts it corner to corner. */
const Code = ({ x, y, size, cut = 1, quiet = 2.4, label = true }: { x: number; y: number; size: number; cut?: number; quiet?: number; label?: boolean }) => {
  const u = size / N, q = u * quiet;
  return <g>
    {label && <rect x={x - size / 2 - q} y={y - size / 2 - q} width={size + 2 * q} height={size + 2 * q} fill={PAPER} stroke={INK} strokeWidth={Math.max(2, u / 4)} />}
    <path d={cells(x - size / 2, y - size / 2, u, (r, c) => module(r, c) && r + c <= cut * 2 * N)} fill={INK} />
  </g>;
};
/** One corner square, seven units wide, around its centre. */
const Corner = ({ x, y, u, color = INK }: { x: number; y: number; u: number; color?: string }) => (
  <g><path fillRule="evenodd" fill={color} d={rect(x - 3.5 * u, y - 3.5 * u, 7 * u, 7 * u) + rect(x - 2.5 * u, y - 2.5 * u, 5 * u, 5 * u)} /><path fill={color} d={rect(x - 1.5 * u, y - 1.5 * u, 3 * u, 3 * u)} /></g>
);
const RHYTHM = [1, 1, 3, 1, 1];
const STARTS = [0, 1, 2, 5, 6];

/** Lines of print, as short cut dashes; `seed` varies the words. */
const print = ([x, y, w, h]: Box, gap: number, seed = 1) => {
  let d = "";
  for (let r = 0; r * gap < h - gap * 0.4; r++) for (let px = 0, i = 0; px < w; i++) {
    const l = Math.min(gap * (0.7 + 1.7 * Math.abs(Math.sin(r * 7.3 + i * 3.1 + seed))), w - px);
    d += rect(x + px, y + r * gap, l, gap * 0.36);
    px += l + gap * 0.4;
  }
  return d;
};
/** A one-dimensional barcode. */
const bars = ([x, y, w, h]: Box, seed: number) => {
  let d = "", px = 0;
  const u = w / 74;
  for (let i = 0; px < w - 3 * u; i++) {
    const v = Math.abs(Math.sin(i * 12.9 + seed * 4.7)), b = u * (v > 0.75 ? 3 : v > 0.4 ? 2 : 1);
    d += rect(x + px, y, b, h);
    px += b + u * (Math.abs(Math.sin(i * 5.3 + seed)) > 0.6 ? 2 : 1);
  }
  return d;
};

const Gear = ({ x, y, r, turn }: { x: number; y: number; r: number; turn: number }) => {
  const teeth = 14;
  let d = "";
  for (let i = 0; i < teeth; i++) for (const [o, k] of [[0, 0.84], [0.13, 1], [0.4, 1], [0.53, 0.84]]) {
    const a = ((i + o) / teeth) * 2 * Math.PI + turn;
    d += `${d ? "L" : "M"}${x + Math.cos(a) * r * k} ${y + Math.sin(a) * r * k}`;
  }
  return <g>
    <Cut d={`${d}Z`} box={[x - r, y - r, 2 * r, 2 * r]} tone={ball(x, y, r)} gap={8} w={5} cross={0.5} line={5} />
    <circle cx={x} cy={y} r={r * 0.6} fill="none" stroke={INK} strokeWidth={4} />
    <circle cx={x} cy={y} r={r * 0.26} fill={PAPER} stroke={INK} strokeWidth={6} />
  </g>;
};
/** A piston on its rod, crown up, 180 wide. */
const Piston = ({ x, y }: { x: number; y: number }) => {
  const round: Tone = (px) => 0.12 + 1.2 * Math.abs((px - x) / 180 + 0.18) ** 1.2;
  return <g>
    <Block at={[x - 24, y + 150, 48, 220]} tone={round} angle={90} gap={8} w={5} line={5} />
    <Block at={[x - 90, y, 180, 170]} tone={round} angle={90} gap={8} w={6} line={5} />
    {[26, 50, 74].map((o) => <path key={o} d={`M${x - 90} ${y + o}h180`} stroke={INK} strokeWidth={8} />)}
    <Ball x={x} y={y + 122} r={22} line={4} />
  </g>;
};
/** A coil spring standing up, from its top. */
const Spring = ({ x, y }: { x: number; y: number }) => {
  const d = "M" + Array.from({ length: 17 }, (_, i) => `${x + (i % 2 ? 54 : -54)} ${y + i * 20}`).join("L");
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} stroke={INK} strokeWidth={19} /><path d={d} stroke={PAPER} strokeWidth={10} />
    <path d={`M${x - 62} ${y - 8}H${x + 62}`} stroke={INK} strokeWidth={15} />
  </g>;
};

/* ---------- scenes ---------- */

/** The code stays where it is; the menu around it becomes a box of parts. */
const Origin = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const swap = p(cue("car") - 8, 20), cy = mix(800, 830, swap);
  const rise = (d: number) => (1 - p(cue("car") - 2 + d, 18)) * 260;
  return (
    <Sheet>
      {swap < 1 && <g transform={`translate(0 ${-1250 * swap})`}>
        <path d="M150 300V470Q150 520 172 528V1110Q172 1140 184 1140T196 1110V528Q218 520 218 470V300M172 300V460M196 300V460" fill="none" stroke={INK} strokeWidth={11} strokeLinecap="round" />
        <Cut d="M880 1140V300Q950 380 940 700H912V1110Q912 1140 896 1140T880 1140Z" box={[880, 300, 70, 840]} tone={flat(0.4)} gap={8} w={5} line={6} />
        <Block at={[290, 235, 500, 1010]} tone={flat(0)} line={7} /><path d={rect(306, 251, 468, 978)} fill="none" stroke={INK} strokeWidth={2} />
        <Letters x={544} y={380} size={104}>MENU</Letters>
        <path d="M350 430H730" stroke={INK} strokeWidth={5} /><path d={print([350, 470, 380, 90], 30)} fill={INK} />
        <path d={print([350, 1080, 380, 120], 30, 4)} fill={INK} />
      </g>}
      {swap > 0 && <g transform={`translate(540 830) scale(${mix(0.55, 1, swap)}) translate(-540 -830)`} opacity={clamp(swap * 2.5)}>
        <Cut d="M200 560L300 450H880L820 560Z" box={[200, 450, 680, 110]} tone={flat(0.8)} gap={9} w={7} cross={0.8} line={5} />
        <g transform={`translate(0 ${rise(0)})`}><Spring x={362} y={330} /></g>
        <g transform={`translate(0 ${rise(4)})`}><Gear x={582} y={440} r={150} turn={frame / 40} /></g>
        <g transform={`translate(0 ${rise(8)})`}><Piston x={752} y={310} /></g>
        <Cut d="M850 560L930 460V1090L850 1220Z" box={[850, 460, 80, 760]} tone={flat(0.75)} angle={-60} gap={9} w={7} line={5} />
        <Block at={[200, 560, 650, 660]} tone={(x, y) => 0.18 + (x + y - 760) / 3200} gap={12} w={5} line={7} />
      </g>}
      <Code x={mix(540, 525, swap)} y={cy} size={360} cut={0.62 + frame / 60} />
      <Slip x={525} y={1148} w={470} size={56} p={p(cue("car") + 6, 14)} wash={1}>CAR PARTS</Slip>
      {swap <= 0 && <path d={`M${330} ${620 + 180 * (1 + Math.sin(frame / 9))}h420`} stroke={SPOT} strokeWidth={9} strokeLinecap="round" />}
    </Sheet>
  );
};

/** One box, six barcodes, one beam. */
const Barcodes = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const spots = Array.from({ length: 6 }, (_, i) => [130 + (i % 2) * 420, 360 + Math.floor(i / 2) * 226] as const);
  const from = cue("several"), pace = (cue("scanned") + 42 - from) / 6;
  const at = clamp((frame - from) / pace, 0, 5.99), i = Math.floor(at), on = frame >= from;
  const ease = clamp((at - i) * 3), prev = spots[Math.max(0, i - 1)], here = spots[i];
  const bx = mix(prev[0], here[0], ease) + 200, by = mix(prev[1], here[1], ease) + 78;
  const gun = mix(540, bx, 0.45), many = p(cue("twenty") - 4, 14);
  return (
    <Sheet>
      <Block at={[90, 320, 900, 740]} tone={(x, y) => 0.24 + (x + y) / 6500} gap={13} w={5} line={8} />
      <path d="M90 320L190 215H890L990 320Z" fill={PAPER} stroke={INK} strokeWidth={7} /><Clip d="M90 320L190 215H890L990 320Z"><path d={hatch([90, 222, 900, 92], flat(0.4), 0, 11, 4, 1)} fill={INK} /></Clip>
      <path d="M470 215L450 320H630L610 215Z" fill={PAPER} stroke={INK} strokeWidth={4} />
      <Slip x={540} y={268} w={mix(330, 800, many)} size={mix(50, 40, many)} p={1} wash={many}>{many > 0.1 ? "ABOUT 20 CHARACTERS EACH" : "ONE BOX"}</Slip>
      {spots.map(([x, y], k) => {
        const done = on && (k < i || (k === i && ease === 1));
        return <g key={k}>
          <rect x={x} y={y} width={400} height={196} fill={PAPER} stroke={INK} strokeWidth={5} />
          <path d={bars([x + 28, y + 22, 344, 116], k + 1)} fill={INK} />
          <path d={print([x + 60, y + 158, 280, 20], 26, k)} fill={INK} />
          <Wash d={rect(x, y, 400, 196)} p={done ? 1 : 0} strength={0.34} />
        </g>;
      })}
      {on && <path d={`M${gun} 1130L${bx - 185} ${by}H${bx + 185}Z`} fill={SPOT} opacity={0.2} style={{ mixBlendMode: "multiply" }} />}
      {on && <path d={`M${bx - 190} ${by}h380`} stroke={SPOT} strokeWidth={10} strokeLinecap="round" />}
      <g transform={`translate(${gun} 1130) rotate(${(bx - gun) / 14})`}>
        <Cut d="M-34 60H34L48 170H-48Z" box={[-48, 60, 96, 110]} tone={flat(0.6)} gap={8} w={6} line={5} />
        <Cut d="M-80 -14H80L62 72H-62Z" box={[-80, -14, 160, 86]} tone={(x) => 0.4 + x / 200} angle={0} gap={8} w={6} line={6} />
        <path d="M-66 -2H66" stroke={SPOT} strokeWidth={9} />
      </g>
    </Sheet>
  );
};

/** Stripes break into a square; the square is lost in a page of print. */
const Square = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const pack = clamp((frame - cue("packed") + 6) / 34), lost = p(cue("scanner") - 6, 22);
  const u = mix(29, 6.4, lost), cx = mix(540, 716, lost), cy = mix(790, 846, lost), s = u * N;
  const hunt = Math.max(0, frame - cue("scanner")) / 21, stops = [[330, 420], [700, 560], [290, 760], [560, 1080], [330, 1000], [720, 420], [500, 640], [320, 480], [560, 1080]];
  const k = Math.min(stops.length - 2, Math.floor(hunt)), e = clamp((hunt - k) * 2.2), sm = e * e * (3 - 2 * e);
  const hx = mix(stops[k][0], stops[k + 1][0], sm), hy = mix(stops[k][1], stops[k + 1][1], sm);
  return (
    <Sheet>
      {lost > 0 && <g opacity={clamp(lost * 2)}>
        <Block at={[110, 225, 860, 1030]} tone={flat(0)} line={7} />
        <path d={print([160, 275, 760, 60], 74, 9)} fill={INK} />
        <path d={print([160, 360, 360, 330], 34, 2)} fill={INK} /><path d={print([560, 360, 360, 330], 34, 5)} fill={INK} />
        <path d={print([160, 730, 360, 230], 34, 8)} fill={INK} /><path d={print([160, 990, 760, 240], 34, 3)} fill={INK} />
        <rect x={560} y={730} width={360} height={232} fill="none" stroke={INK} strokeWidth={3} />
      </g>}
      <g opacity={1 - clamp(lost * 2)}><Letters x={547} y={340} size={190} color={SPOT} p={clamp(0.25 + frame / 22)}>1994</Letters></g>
      <path d={cells(cx - s / 2, cy - s / 2, u, (r, c) => (r + 0.5 < pack * N ? bare(r, c) : bare(12, c)))} fill={INK} />
      {pack <= 0 && <path d={`M${cx - s / 2 - 30} ${cy + (s / 2 - 20) * Math.sin(frame / 10)}h${s + 60}`} stroke={SPOT} strokeWidth={9} strokeLinecap="round" />}
      {pack > 0 && pack < 1 && <path d={`M${cx - s / 2 - 30} ${cy - s / 2 + pack * s}h${s + 60}`} stroke={SPOT} strokeWidth={9} strokeLinecap="round" />}
      {lost > 0.9 && <g fill="none" stroke={SPOT} strokeWidth={13} strokeLinecap="round">
        <rect x={hx - 100} y={hy - 100} width={200} height={200} fill={SPOT} fillOpacity={0.14} stroke="none" />
        {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => <path key={`${a}${b}`} d={`M${hx + a * 100} ${hy + b * 50}V${hy + b * 100}H${hx + a * 50}`} />)}
      </g>}
    </Sheet>
  );
};

/** Three corners, then one of them with a line turning through its middle. */
const Corners = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress(), { words } = useTiming();
  const zoom = p(cue("Draw") - 6, 26), u = mix(33, 80, zoom), left = mix(540 - 12.5 * 33, 540 - 280, zoom), top = mix(320, 310, zoom);
  const cx = left + 3.5 * u, cy = top + 3.5 * u, lit = p(cue("three") - 4, 12);
  const line = p(cue("line"), 14), turn = 0.12 + Math.max(0, frame - cue("line")) / 46;
  const c = Math.cos(turn), s = Math.sin(turn), reach = 385 * line;
  const heard = words.slice(-5).map((w) => w.frame), colour = words.slice(-10, -5).map((w) => w.frame);
  const U = 118, sx = 540 - 3.5 * U;
  return (
    <Sheet>
      {zoom < 1 && <path d={cells(left, top, u, (r, k) => module(r, k) && !inCorner(r, k))} fill={INK} opacity={clamp(1 - zoom * 3)} />}
      {zoom < 1 && [[18, 0], [0, 18]].map(([a, b]) => <g key={a} opacity={clamp(1 - zoom * 3)}><Corner x={cx + a * u} y={cy + b * u} u={u} /><g opacity={lit}><Corner x={cx + a * u} y={cy + b * u} u={u} color={SPOT} /></g></g>)}
      <Corner x={cx} y={cy} u={u} /><g opacity={lit * (1 - zoom)}><Corner x={cx} y={cy} u={u} color={SPOT} /></g>
      {line > 0 && <g>
        <path d={`M${cx - c * reach} ${cy - s * reach}L${cx + c * reach} ${cy + s * reach}`} stroke={PAPER} strokeWidth={22} strokeLinecap="round" />
        <path d={`M${cx - c * reach} ${cy - s * reach}L${cx + c * reach} ${cy + s * reach}`} stroke={SPOT} strokeWidth={11} strokeLinecap="round" />
        <circle cx={cx} cy={cy} r={15} fill={SPOT} stroke={PAPER} strokeWidth={5} />
      </g>}
      {RHYTHM.map((n, i) => {
        const q = p(colour[i] - 3, 9), h = p(heard[i] - 3, 9), x = sx + STARTS[i] * U;
        return <g key={i} opacity={q}>
          <path d={rect(x, 1020, n * U, 100)} fill={i % 2 ? PAPER : INK} stroke={INK} strokeWidth={5} />
          <g opacity={h}><Letters x={x + (n * U) / 2 + 4} y={1232 + 14 * (1 - h)} size={110} color={SPOT}>{String(n)}</Letters></g>
        </g>;
      })}
    </Sheet>
  );
};

/** Three kinds of print under one line, and the pattern none of them makes. */
const Survey = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const y = 560 + 170 * Math.sin(frame / 22), show = [p(cue("magazines") - 14, 12), p(cue("leaflets") - 4, 12), p(cue("cardboard") - 4, 12)];
  const never = p(cue("never") - 4, 14), target = p(cue("pattern"), 14);
  const strip = [2, 1, 1, 2, 3, 2, 1, 4, 2, 2, 1, 3, 1, 2, 2, 1, 4, 1, 2, 3, 2, 2, 1, 1, 2, 4], total = strip.reduce((a, b) => a + b, 0);
  let d = "", at = 0;
  for (let k = 0; k < 4; k++) strip.forEach((n, i) => { if (i % 2 === 0) d += rect(80 + at * 22 - ((frame * 3) % (total * 22)), 912, n * 22, 90); at += n; });
  return (
    <Sheet>
      <g opacity={mix(0.3, 1, show[0])}>
        <Block at={[84, 270, 286, 520]} tone={flat(0)} line={6} /><path d={print([106, 300, 242, 50], 62, 3)} fill={INK} />
        <Ball x={227} y={470} r={86} gap={8} w={5} cross={0.4} /><path d={print([106, 590, 242, 180], 28, 6)} fill={INK} />
      </g>
      <g opacity={mix(0.3, 1, show[1])}>
        <Cut d="M400 290L540 270V790L400 770Z" box={[400, 270, 140, 520]} tone={flat(0.1)} gap={14} w={4} line={6} /><Cut d="M540 270L680 290V770L540 790Z" box={[540, 270, 140, 520]} tone={flat(0.4)} gap={14} w={4} line={6} />
        <path d={print([418, 320, 104, 430], 30, 1)} fill={INK} /><rect x={556} y={330} width={108} height={404} fill={PAPER} /><path d={print([560, 340, 100, 390], 44, 7)} fill={INK} />
      </g>
      <g opacity={mix(0.3, 1, show[2])}>
        <Cut d="M710 400L760 330H996L960 400Z" box={[710, 330, 286, 70]} tone={flat(0.3)} angle={0} gap={9} w={4} line={5} />
        <Cut d="M960 400L996 330V720L960 790Z" box={[960, 330, 36, 460]} tone={flat(0.8)} gap={8} w={6} line={5} />
        <Block at={[710, 400, 250, 390]} tone={flat(0.2)} gap={13} w={4} line={6} />
        <rect x={734} y={470} width={202} height={240} fill={PAPER} stroke={INK} strokeWidth={3} />
        <path d="M790 610V500M770 522L790 498L810 522M880 610V500M860 522L880 498L900 522M762 626H908" fill="none" stroke={INK} strokeWidth={9} /><path d={print([756, 650, 160, 40], 26, 2)} fill={INK} />
      </g>
      <path d={`M74 ${y}H1006`} stroke={PAPER} strokeWidth={18} /><path d={`M74 ${y}H1006`} stroke={SPOT} strokeWidth={9} strokeLinecap="round" />
      <Letters x={543} y={884} size={42}>ORDINARY PRINT</Letters>
      <Clip d={rect(80, 912, 920, 90)}><path d={d} fill={INK} /></Clip><path d={rect(80, 912, 920, 90)} fill="none" stroke={INK} strokeWidth={4} />
      <g opacity={mix(0.25, 1, target)}>
        {RHYTHM.map((n, i) => i % 2 === 0 && <path key={i} d={rect(80 + STARTS[i] * 58, 1066, n * 58, 120)} fill={SPOT} />)}
        <path d={rect(80, 1066, 406, 120)} fill="none" stroke={SPOT} strokeWidth={5} />
      </g>
      <Letters x={762} y={1118} size={54} color={SPOT} p={never}>ALMOST</Letters><Letters x={762} y={1186} size={68} color={SPOT} p={never}>NEVER</Letters>
      <Letters x={543} y={1256} size={32}>ILLUSTRATION</Letters>
    </Sheet>
  );
};

/** The lock on the patent opens and the code goes everywhere. */
const Free = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const open = p(cue("everyone") - 2, 12), out = (i: number) => p(cue("everyone") + 2 + i * 7, 16), free = p(cue("free") - 3, 12);
  const things: [number, number][] = [[230, 960], [540, 960], [850, 960]];
  const breathe = 5 * Math.sin(frame / 15);
  return (
    <Sheet>
      <g transform={`translate(540 ${mix(720, 435, p(cue("everyone") - 6, 16))}) scale(${mix(1.4, 1, p(cue("everyone") - 6, 16))}) translate(-540 -435)`}>
        <Block at={[230, 225, 620, 420]} tone={flat(0)} line={7} /><path d={rect(246, 241, 588, 388)} fill="none" stroke={INK} strokeWidth={2.5} />
        <Letters x={544} y={334} size={80} p={clamp(0.4 + frame / 20)}>PATENT</Letters><path d="M300 366H780" stroke={INK} strokeWidth={5} />
        <path d={print([290, 400, 240, 200], 32, 4)} fill={INK} />
        <g transform={`translate(690 ${520 + breathe * 0.6}) scale(0.84)`}>
          <path d="M-46 -20V-56A46 46 0 0 1 46 -56V-20" fill="none" stroke={INK} strokeWidth={20} transform={`translate(0 ${-8 * open}) rotate(${-34 * open} -46 -20)`} />
          <Block at={[-74, -26, 148, 120]} tone={flat(0.35)} gap={8} w={5} line={6} /><Wash d={rect(-74, -26, 148, 120)} p={1} strength={0.6} />
          <circle cx={0} cy={26} r={15} fill={INK} /><path d="M0 26V62" stroke={INK} strokeWidth={13} />
        </g>
      </g>
      {things.map(([x, y], i) => {
        const q = out(i);
        return q > 0 && <g key={i} transform={`translate(${mix(540, x, q)} ${mix(560, y, q) + breathe * (i - 1)}) scale(${mix(0.2, 1, q)})`} opacity={clamp(q * 3)}>
          {i === 0 && <g><Cut d="M-136 -120L-90 -190H140L130 -120Z" box={[-136, -190, 276, 70]} tone={flat(0.4)} angle={0} gap={9} w={5} line={5} /><Block at={[-136, -120, 266, 290]} tone={flat(0.3)} gap={12} w={5} line={6} /></g>}
          {i === 1 && <g><Cut d="M-128 -200H128V-150A20 20 0 0 0 128 -110V170H-128V-110A20 20 0 0 0 -128 -150Z" box={[-128, -200, 256, 370]} tone={flat(0)} line={6} /><path d="M-104 -130H104" stroke={INK} strokeWidth={4} strokeDasharray="14 10" /><Letters x={3} y={-150} size={40}>TICKET</Letters></g>}
          {i === 2 && <g><Cut d="M-120 -150H110L88 170H-98Z" box={[-120, -150, 230, 320]} tone={(px) => 0.15 + Math.abs(px + 30) / 190} angle={88} gap={10} w={5} line={6} /><Cut d="M-132 -190H122V-146H-132Z" box={[-132, -190, 254, 44]} tone={flat(0.6)} angle={0} gap={8} w={5} line={6} /></g>}
          <Code x={i === 2 ? -5 : i === 0 ? -3 : 0} y={i === 1 ? 20 : 24} size={i === 2 ? 136 : 165} />
        </g>;
      })}
      <Slip x={540} y={1222} w={560} size={62} p={free} wash={1}>FREE TO USE</Slip>
    </Sheet>
  );
};

/** A phone finds the corners; then the page itself becomes a code with an invitation in it. */
const Phone = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const beat = cue("rhythm"), gone = p(cue("Subscribe") - 8, 16);
  const wob = Math.sin(frame / 17) * 6, sweep = 700 + 190 * Math.sin(frame / 8), U = 44;
  const word = useTiming().words, start = word.findIndex((w) => w.text.startsWith("one")), heard = word.slice(start, start + 5).map((w) => w.frame);
  const found = [cue("hunts"), cue("that"), beat].map((f) => p(f - 2, 8));
  const u = 12.4, k = 9 * u;
  const M = 940 / 26, tick = Math.floor(frame / 7);
  let field = "";
  for (let r = 0; r < 29; r++) for (let c = 0; c < 26; c++) {
    const corner = (r < 8 && (c < 8 || c > 17)) || (r > 20 && c < 8), band = r > 9 && r < 19;
    if (corner || band) continue;
    const v = Math.abs(Math.sin(r * 12.99 + c * 78.23) * 43.7) % 1, flip = Math.abs(Math.sin(r * 3.7 + c * 9.1 + tick * 1.3) * 91.7) % 1 > 0.94;
    if ((v > 0.52) !== flip) field += rect(70 + c * M, 216 + r * M, M + 0.4, M + 0.4);
  }
  return (
    <Sheet>
      {gone < 1 && <g opacity={1 - gone} transform={`translate(540 740) scale(${1 - gone * 0.4}) translate(-540 -740)`}>
        <Cut d="M320 215H760Q825 215 825 280V1205Q825 1270 760 1270H320Q255 1270 255 1205V280Q255 215 320 215Z" box={[255, 215, 570, 1055]} tone={flat(0.85)} gap={8} w={7} cross={0.8} line={6} />
        <rect x={284} y={250} width={512} height={985} rx={36} fill={PAPER} stroke={INK} strokeWidth={4} />
        <rect x={470} y={272} width={140} height={22} rx={11} fill={INK} />
        <Letters x={543} y={384} size={48}>SCANNING</Letters>
        <g transform={`rotate(${wob} 540 700)`}>
          <Code x={540} y={700} size={25 * u} />
          {[[-1, -1], [1, -1], [-1, 1]].map(([a, b], i) => found[i] > 0 && <g key={i} opacity={found[i]}><Corner x={540 + a * k} y={700 + b * k} u={u} color={SPOT} />
            <rect x={540 + a * k - 58} y={700 + b * k - 58} width={116} height={116} fill="none" stroke={SPOT} strokeWidth={8} /></g>)}
        </g>
        <path d={`M310 ${sweep}H770`} stroke={SPOT} strokeWidth={8} strokeLinecap="round" />
        {RHYTHM.map((n, i) => { const q = p(heard[i] - 3, 8), x = 540 - 3.5 * U * 1.4 + STARTS[i] * U * 1.4, w = n * U * 1.4; return <g key={i}>
          <path d={rect(x, 1000, w, 80)} fill={i % 2 ? PAPER : q > 0.5 ? SPOT : INK} stroke={INK} strokeWidth={4} /><g opacity={q}><Letters x={x + w / 2 + 2} y={1160} size={64} color={SPOT}>{String(n)}</Letters></g></g>; })}
      </g>}
      {gone > 0 && <g opacity={gone}>
        <path d={field} fill={INK} />
        {[[3.5, 3.5], [22.5, 3.5], [3.5, 25.5]].map(([a, b], i) => <Corner key={i} x={70 + a * M} y={216 + b * M} u={M} color={SPOT} />)}
        <g transform={`translate(540 740) scale(${mix(0.7, 1 + 0.012 * Math.sin(frame / 10), gone)}) translate(-540 -740)`}>
          <Letters x={547} y={785} size={156}>Subscribe</Letters>
          {RHYTHM.map((n, i) => i % 2 === 0 && <path key={i} d={rect(155 + STARTS[i] * 110, 836, n * 110, 22)} fill={SPOT} />)}
        </g>
      </g>}
    </Sheet>
  );
};

export const scenes = [Origin, Barcodes, Square, Corners, Survey, Free, Phone];
