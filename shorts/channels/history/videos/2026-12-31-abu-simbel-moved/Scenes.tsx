import { memo, useId, type ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { Canvas, useCue, useProgress } from "../../../../src/kit";
import { palette } from "./script.json"; // src/current imports this file, so its palette is not ready yet here
import { land } from "./land";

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

/** Small capitals in a cartouche, the ring that held a royal name. */
const Slip = ({ x, y, w, size, p = 1, wash = 0, children }: { x: number; y: number; w: number; size: number; p?: number; wash?: number; children: string }) => {
  const h = size * 1.8, ring = (g: number) => <rect x={-w / 2 + g} y={-h / 2 + g} width={w - 2 * g} height={h - 2 * g} rx={h / 2 - g} />;
  return p <= 0 ? null : (
    <g transform={`translate(${x} ${y}) scale(${mix(0.8, 1, p)})`} opacity={clamp(p * 3)}>
      <g fill={PAPER} stroke={INK} strokeWidth={6}>{ring(0)}</g>
      {wash > 0 && <g fill={SPOT} opacity={0.4 * wash}>{ring(3)}</g>}
      <g fill="none" stroke={INK} strokeWidth={2.5}>{ring(9)}</g>
      <Letters x={size * 0.035} y={size * 0.34} size={size}>{children}</Letters>
    </g>
  );
};

const loopy = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

/* ---------- the temple, 10 units to a metre: front 38 m wide and 33 m high, figures 20 m. Ground at y = 0 ---------- */

const FRONT = "M-190 0L-174 -330H174L190 0Z";

/** One seated colossus, 200 units high. The second from the left lost its upper half in antiquity. */
const Colossus = ({ x, broken = false }: { x: number; broken?: boolean }) => (
  <g transform={`translate(${x} 0)`}>
    <Cut d="M-35 0V-94H35V0Z" box={[-35, -94, 70, 94]} tone={flat(0.85)} angle={0} gap={3.4} w={2.6} line={1.6} />
    {!broken && <>
      <Cut d="M-9 -176L-11 -190Q-12 -204 0 -207Q12 -204 11 -190L9 -176Z" box={[-12, -207, 24, 32]} tone={column(-12, 24)} angle={90} gap={3} w={2} line={1.5} />
      <Cut d="M-33 -84V-134Q-32 -146 -14 -148H14Q32 -146 33 -134V-84Z" box={[-33, -148, 66, 64]} tone={(px, py) => 0.12 + 0.5 * Math.abs(px + 8) / 34 + (py + 90) / 400} angle={20} gap={3.6} w={2.2} line={1.8} />
      <Cut d="M-22 -140Q-23 -168 -12 -180Q0 -186 12 -180Q23 -168 22 -140H12V-152H-12V-140Z" box={[-23, -184, 46, 44]} tone={flat(0.75)} angle={0} gap={3} w={2} line={1.5} />
      <Cut d="M-11 -174Q0 -179 11 -174V-160Q9 -149 0 -147Q-9 -149 -11 -160Z" box={[-11, -178, 22, 32]} tone={(px) => (px > 3 ? 0.6 : 0)} angle={70} gap={3} w={1.6} line={1.4} />
      <path d="M-7 -166H-2M2 -166H7M-4 -155H4M0 -165V-159" stroke={INK} strokeWidth={1.4} /><path d="M-3 -147H3V-135H-3Z" fill={INK} />
      <path d="M-22 -134L-24 -96M22 -134L24 -96" stroke={INK} strokeWidth={1.6} />
    </>}
    {broken && <Cut d="M-32 -84L-30 -102L-16 -97L-4 -110L12 -99L24 -106L32 -84Z" box={[-32, -110, 64, 28]} tone={flat(0.6)} angle={30} gap={3.4} w={2.4} line={1.6} />}
    <Cut d="M-29 -72Q-29 -90 -16 -92H16Q29 -90 29 -72Z" box={[-29, -92, 58, 20]} tone={flat(0.3)} angle={90} gap={3.6} w={2} line={1.6} />
    <Cut d="M-27 -76H-3V-8L-2 0H-29L-27 -8Z" box={[-29, -76, 27, 76]} tone={column(-27, 24)} angle={90} gap={3} w={2.2} line={1.6} />
    <Cut d="M3 -76H27V-8L29 0H2L3 -8Z" box={[2, -76, 27, 76]} tone={column(3, 24)} angle={90} gap={3} w={2.2} line={1.6} />
  </g>
);

const Facade = memo(() => (
  <g>
    <Cut d={FRONT} box={[-190, -330, 380, 330]} tone={(x, y) => 0.42 + 0.16 * Math.sin(x / 21 + y / 13)} angle={0} gap={5} w={2.6} line={3.4} />
    <Cut d="M-176 -330H176L173 -304H-173Z" box={[-176, -330, 352, 26]} tone={flat(0.5)} angle={90} gap={5} w={3} line={2} />
    {Array.from({ length: 21 }, (_, i) => <path key={i} d={`M${-165 + i * 16.5 - 5} -276V-288Q${-165 + i * 16.5} -302 ${-165 + i * 16.5 + 5} -288V-276Z`} fill={PAPER} stroke={INK} strokeWidth={1.7} />)}
    <path d="M-178 -274H178M-179 -268H179M-180 -246H180" stroke={INK} strokeWidth={1.8} />
    {Array.from({ length: 26 }, (_, i) => <path key={i} d={`M${-168 + i * 13.4} -251${["v-11h5", "h7m-3 0v-10", "l4 -11l4 11z", "v-10m5 0v10"][i % 4]}`} fill="none" stroke={INK} strokeWidth={1.8} />)}
    <rect x={-13} y={-168} width={26} height={62} fill={INK} /><path d="M-5 -108V-140H5V-108Z" fill={PAPER} /><circle cx={0} cy={-150} r={7} fill={PAPER} />
    <Cut d="M-20 0V-92H20V0Z" box={[-20, -92, 40, 92]} tone={flat(0)} line={2.2} /><path d="M-12 0V-82H12V0Z" fill={INK} />
    <Colossus x={-140} /><Colossus x={-60} broken /><Colossus x={60} /><Colossus x={140} />
  </g>
));

const COLS = 8, ROWS = 6;
/** The front, sawn into a grid. `move` gives each block its place, tilt and visibility. */
const Blocks = ({ move, seam = 0 }: { move: (c: number, r: number) => { x: number; y: number; a?: number; o?: number }; seam?: number }) => {
  const id = useId().replace(/\W/g, ""), w = 380 / COLS, h = 330 / ROWS;
  return <>
    <defs>
      <g id={`${id}f`}><Facade /></g><clipPath id={`${id}t`}><path d={FRONT} /></clipPath>
      {Array.from({ length: COLS * ROWS }, (_, i) => <clipPath key={i} id={`${id}c${i}`}><rect x={-190 + (i % COLS) * w} y={-330 + Math.floor(i / COLS) * h} width={w} height={h} /></clipPath>)}
    </defs>
    {Array.from({ length: COLS * ROWS }, (_, i) => {
      const c = i % COLS, r = Math.floor(i / COLS), m = move(c, r), cx = -190 + (c + 0.5) * w, cy = -330 + (r + 0.5) * h;
      if (m.o === 0) return null;
      return <g key={i} transform={`translate(${m.x} ${m.y}) rotate(${m.a ?? 0} ${cx} ${cy})`} opacity={m.o ?? 1}>
        <g clipPath={`url(#${id}c${i})`}><use href={`#${id}f`} />
          {seam > 0 && <g clipPath={`url(#${id}t)`}><rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} fill="none" stroke={INK} strokeWidth={4 * seam} /></g>}</g>
      </g>;
    })}
  </>;
};

/** Cracked rock: upright broken strokes, darker low down. */
const rock: Tone = (x, y) => 0.24 + 0.2 * Math.sin(x / 47 + Math.sin(y / 90) * 2) + 0.16 * Math.sin(y / 38 + x / 160);
const Water = ({ top, bottom, x = 0, w = 1080, frame, wash = 0.5 }: { top: number; bottom: number; x?: number; w?: number; frame: number; wash?: number }) => {
  const h = bottom - top;
  if (h <= 0) return null;
  let edge = `M${x} ${top}`;
  for (let i = 0; i <= w; i += 15) edge += `L${x + i} ${(top + 7 * Math.sin((x + i) / 42 + frame / 7)).toFixed(1)}`;
  return <g>
    <Wash d={`${edge}V${bottom}H${x}Z`} p={1} strength={wash} />
    <path d={hatch([x, top + 12, w, h - 12], (px, py) => 0.5 + 0.45 * Math.sin(px / 70 + frame / 11 + py / 9), 0, 21, 5, 1)} fill={INK} opacity={0.55} />
    <path d={edge} fill="none" stroke={INK} strokeWidth={6} />
  </g>;
};
const Person = ({ x, y, h }: { x: number; y: number; h: number }) => (
  <g transform={`translate(${x} ${y}) scale(${h / 100})`} fill={INK}>
    <circle cy={-90} r={8} /><path d="M-12 -93Q-10 -103 0 -103T12 -93Z" /><path d="M-13 -78Q0 -84 13 -78L15 -44H9L10 0H2L0 -38L-2 0H-10L-9 -44H-15Z" />
  </g>
);
/** Italic note, as under an old plate. */
const Note = ({ x = 540, y, size = 40, p = 1, children }: { x?: number; y: number; size?: number; p?: number; children: string }) =>
  <text x={x} y={y} textAnchor="middle" fontFamily={ROMAN} fontStyle="italic" fontWeight={700} fontSize={size} fill={INK} opacity={p}>{children}</text>;

/* ---------- scenes ---------- */

const HILL = "M0 1240V640Q60 470 210 380Q360 262 540 252T860 366Q1010 450 1080 610V1240Z";
const VAULT = "M112 1240V900A428 560 0 0 1 968 900V1240Z";
const HillRock = memo(() => <Cut d={HILL} box={[0, 250, 1080, 990]} tone={rock} angle={82} gap={14} w={7} cross={0.55} line={7} />);
const VaultDark = memo(() => <path d={hatch([112, 330, 856, 910], flat(1), -45, 9, 7.5, 1) + hatch([112, 330, 856, 910], flat(0.8), 40, 12, 6, 1)} fill={INK} />);

/** The temple shivers apart along its joints; then the hill opens on an empty vault. */
const Hollow = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const at = cue("not"), apart = (1 - p(0, 26)) + Math.sin(Math.PI * clamp((frame - at + 4) / 44)) ** 0.8, open = p(cue("hollow") - 7, 16);
  return (
    <Sheet>
      <HillRock />
      {open > 0 && <Clip d={disc(540, 860, 760 * open)}><Clip d={VAULT}><rect width={1080} height={1920} fill={PAPER} /><Wash d={VAULT} p={1} strength={0.55} /><VaultDark /></Clip>
        <path d={VAULT} fill="none" stroke={PAPER} strokeWidth={34} /><path d={VAULT} fill="none" stroke={INK} strokeWidth={6} transform="translate(0 -14)" /><path d={VAULT} fill="none" stroke={INK} strokeWidth={6} /></Clip>}
      <g transform={`translate(540 1240) scale(${1.92 + 0.0006 * frame})`}>
        {apart > 0.01 && <path d={FRONT} fill={INK} />}
        <Blocks move={(c, r) => ({ x: (c - 3.5) * 9 * apart, y: (r - 5) * 11 * apart, a: (loopy(c * 7 + r) - 0.5) * 9 * apart })} />
      </g>
      <path d="M0 1243H1080" stroke={INK} strokeWidth={8} />
      <g opacity={open}><Slip x={540} y={420} w={330} size={58} p={open}>EMPTY</Slip></g>
    </Sheet>
  );
};

const CliffRock = memo(() => <Cut d="M0 1010V470L70 440L120 372L260 350L330 300L520 318L640 282L800 330L900 318L1000 380L1080 372V1010Z" box={[0, 282, 1080, 730]} tone={rock} angle={86} gap={14} w={7} cross={0.55} line={6} />);

/** The cliff beside the Nile, a dam in a roundel, and the water coming up. */
const Drown = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const ring = p(cue("1950s") - 6, 20), fill = p(cue("lake") - 4, 60), top = mix(1010, 440, fill);
  const wall = p(cue("Egypt") - 8, 24), boat = 180 + frame * 1.5;
  return (
    <Sheet>
      <CliffRock />
      <g transform="translate(540 1010) scale(1.36)"><Facade /></g>
      <Water top={top} bottom={1270} frame={frame} wash={0.52} />
      {/* a felucca riding the surface */}
      <g transform={`translate(${boat} ${top + 14 + 5 * Math.sin(frame / 9)}) rotate(${2 * Math.sin(frame / 13)})`}>
        <Cut d="M-14 -20L-8 -190L96 -30Z" box={[-14, -190, 110, 170]} tone={flat(0.2)} angle={60} gap={11} w={4} line={5} />
        <Cut d="M-86 -22H104L78 22H-58Z" box={[-86, -22, 190, 44]} tone={flat(0.85)} angle={0} gap={7} w={6} line={5} />
      </g>
      {ring > 0 && <g transform={`translate(${mix(1200, 790, ring)} ${mix(120, 400, ring)}) scale(${mix(0.3, 1, ring)})`}>
        <circle r={206} fill={PAPER} stroke={INK} strokeWidth={9} /><circle r={192} fill="none" stroke={INK} strokeWidth={3} />
        <Clip d={disc(0, 0, 190)}>
          <Water top={mix(76, -22, p(cue("dam"), 50))} bottom={110} x={-192} w={200} frame={frame} />
          <Water top={76} bottom={110} x={0} w={200} frame={frame} />
          <g transform={`translate(0 ${mix(215, 0, wall)})`}><Cut d="M-172 110L-48 -46H48L180 110Z" box={[-172, -46, 352, 156]} tone={(x) => 0.4 + x / 260} angle={28} gap={9} w={6} cross={0.5} line={6} /></g>
          <Block at={[-200, 108, 400, 100]} tone={flat(0.9)} angle={0} gap={8} w={7} line={5} />
        </Clip>
        <Slip x={0} y={-140} w={250} size={42} p={wall}>A DAM</Slip>
      </g>}
      <Slip x={260} y={1220} w={370} size={32}>ILLUSTRATION</Slip>
    </Sheet>
  );
};

/** A turning globe. A call goes out from Paris and answers come in to Egypt. */
const Globe = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const R = 400, X = 540, Y = 800, spin = -4 + frame * 0.14, tilt = 24;
  const rad = Math.PI / 180;
  const place = (lon: number, lat: number) => {
    const l = (lon - spin) * rad, f = lat * rad, t = tilt * rad;
    return [X + R * Math.cos(f) * Math.sin(l), Y - R * (Math.cos(t) * Math.sin(f) - Math.sin(t) * Math.cos(f) * Math.cos(l)), Math.sin(t) * Math.sin(f) + Math.cos(t) * Math.cos(f) * Math.cos(l)];
  };
  /** Points beyond the horizon are pushed to the rim, so every coast closes. */
  const coast = land.map((ring) => {
    const q = ring.map(([a, b]) => place(a, b));
    if (!q.some((v) => v[2] > 0)) return "";
    return "M" + q.map(([x, y, z]) => { if (z >= 0) return `${x.toFixed(1)} ${y.toFixed(1)}`; const k = R / Math.hypot(x - X, y - Y); return `${(X + (x - X) * k).toFixed(1)} ${(Y + (y - Y) * k).toFixed(1)}`; }).join("L") + "Z";
  }).join("");
  const line = (pts: number[][]) => { let d = "", on = false; for (const [a, b] of pts) { const [x, y, z] = place(a, b); if (z < 0) { on = false; continue; } d += `${on ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`; on = true; } return d; };
  /** Circle of angular radius `r` degrees around a place. */
  const ripple = (lon: number, lat: number, r: number) => line(Array.from({ length: 73 }, (_, i) => {
    const b = i * 5 * rad, d = r * rad, f = lat * rad, f2 = Math.asin(Math.sin(f) * Math.cos(d) + Math.cos(f) * Math.sin(d) * Math.cos(b));
    return [lon + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(f), Math.cos(d) - Math.sin(f) * Math.sin(f2)) / rad, f2 / rad];
  }));
  const ask = frame - cue("asked") + 8, reply = frame - cue("Dozens") + 6, answered = clamp(reply / 12);
  const [px, py] = place(2.3, 48.9), [ex, ey] = place(31.6, 22.3);
  return (
    <Sheet>
      <Letters x={547} y={300} size={92} p={clamp(0.45 + frame / 30)}>MARCH 8, 1960</Letters>
      <circle cx={X + 10} cy={Y + 14} r={R + 4} fill={INK} />
      <circle cx={X} cy={Y} r={R} fill={PAPER} stroke={INK} strokeWidth={8} />
      <Clip d={disc(X, Y, R)}>
        <path d={hatch([X - R, Y - R, 2 * R, 2 * R], (x, y) => 0.35 + 0.35 * ((x - X) / R) + 0.35 * ((y - Y) / R), 0, 12, 6, 1)} fill={INK} opacity={0.75} />
        <path d={coast} fill={PAPER} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <g fill="none" stroke={INK} strokeWidth={2} opacity={0.45}>{Array.from({ length: 12 }, (_, i) => <path key={i} d={line(Array.from({ length: 33 }, (_, j) => [i * 30, -80 + j * 5]))} />)}
          {[-60, -30, 0, 30, 60].map((b) => <path key={b} d={line(Array.from({ length: 73 }, (_, j) => [j * 5, b]))} />)}</g>
        {ask > 0 && [0, 1, 2, 3, 4].map((i) => { const r = (ask - i * 11) * 2; return r > 1 && r < 88 && answered < 1 ? <path key={i} d={ripple(2.3, 48.9, r)} fill="none" stroke={SPOT} strokeWidth={13} opacity={clamp((88 - r) / 20) * (1 - answered)} /> : null; })}
        {reply > 0 && [0, 1, 2, 3, 4, 5, 6].map((i) => { const r = 88 - (reply - i * 11) * 2.4; return r > 1 && r < 88 ? <path key={i} d={ripple(31.6, 22.3, r)} fill="none" stroke={SPOT} strokeWidth={mix(18, 9, r / 88)} opacity={clamp((88 - r) / 12)} /> : null; })}
      </Clip>
      <circle cx={px} cy={py} r={13} fill={INK} stroke={PAPER} strokeWidth={5} opacity={1 - answered} />
      <g opacity={(1 - answered) * p(cue("UNESCO") - 4, 10)}><path d={`M${px} ${py}L${px - 90} ${py - 105}`} stroke={INK} strokeWidth={5} /><Slip x={px - 110} y={py - 135} w={420} size={44}>UNESCO, PARIS</Slip></g>
      {answered > 0 && <g><circle cx={ex} cy={ey} r={20 + 4 * Math.sin(frame / 4)} fill={SPOT} stroke={PAPER} strokeWidth={6} />
        <path d={`M${ex} ${ey}L${ex + 40} ${ey + 130}`} stroke={INK} strokeWidth={5} opacity={answered} /><Slip x={ex + 20} y={ey + 150} w={390} size={44} p={answered}>ABU SIMBEL</Slip></g>}
      <Slip x={540} y={1254} w={mix(620, 780, answered)} size={48} wash={answered}>{answered > 0.5 ? "DOZENS OF COUNTRIES" : "A CALL FOR HELP"}</Slip>
    </Sheet>
  );
};

/** The saw runs, the front comes apart in numbered blocks, one is lifted beside a worker at the same scale. */
const Sawn = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const cut = clamp((frame + 6) / (cue("more") - 4)), apart = p(cue("more") - 4, 24), lift = p(cue("Some") - 8, 18);
  const saw = 26 * Math.sin(frame * 0.75), S = 2.05;
  const row = Math.min(4, Math.floor(cut * 5)), u = cut * 5 - row, sy = 1000 + (-330 + (row + 1) * 55) * S, dir = row % 2 ? -1 : 1, sx = 540 + dir * mix(-250, 250, clamp(u));
  const hang = Math.sin(frame / 14) * 1.4, by = mix(1750, 1235, lift) - 60 * p(cue("weighed"), 30);
  return (
    <Sheet>
      {lift < 1 && <g opacity={1 - clamp(lift * 1.6 - 0.6)}>
        <g transform={`translate(540 ${mix(1000, 960, apart)}) scale(${S * mix(1, 0.82, apart)})`}>
          <Blocks seam={apart} move={(c, r) => ({ x: (c - 3.5) * 14 * apart, y: (r - 2.5) * 20 * apart - 20 * apart, a: (loopy(c * 5 + r * 3) - 0.5) * 6 * apart })} />
          {apart === 0 && Array.from({ length: row + 1 }, (_, i) => { const q = i < row ? 1 : clamp(u), g = i % 2 ? -1 : 1; return <path key={i} d={`M${-184 * g} ${-330 + (i + 1) * 55}H${mix(-184, 184, q) * g}`} stroke={PAPER} strokeWidth={6} />; })}
          {apart === 0 && Array.from({ length: row + 1 }, (_, i) => { const q = i < row ? 1 : clamp(u), g = i % 2 ? -1 : 1; return <path key={i} d={`M${-184 * g} ${-330 + (i + 1) * 55}H${mix(-184, 184, q) * g}`} stroke={SPOT} strokeWidth={3} />; })}
        </g>
        {apart < 0.2 && <g transform={`translate(${sx + saw} ${sy}) scale(${dir * 0.75} 0.75)`} opacity={1 - apart * 5}>
          <path d={`M-190 0${Array.from({ length: 19 }, () => "l10 13l10 -13").join("")}V-34L-190 -84Z`} fill={PAPER} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <path d="M-170 -62L170 -24M-170 -44L170 -14" stroke={INK} strokeWidth={3} />
          <Cut d="M-184 8L-190 -96Q-250 -120 -282 -84Q-300 -40 -262 10Q-220 30 -184 8ZM-214 -14Q-250 0 -258 -40Q-258 -78 -214 -72Z" box={[-300, -112, 120, 132]} tone={flat(0.7)} angle={60} gap={8} w={5} line={5} />
        </g>}
        <path d="M60 1006H1020" stroke={INK} strokeWidth={7} opacity={1 - apart} />
        <Slip x={540} y={1190} w={880} size={56} p={p(cue("thousand") - 4, 12)} wash={1}>MORE THAN 1,000 BLOCKS</Slip>
      </g>}
      {lift > 0 && <g opacity={clamp(lift * 1.6)}>
        <g transform={`rotate(${hang} 430 200)`}>
          <path d={`M430 200V${by - 640}`} stroke={INK} strokeWidth={14} /><path d={`M430 ${by - 650}L240 ${by - 400}M430 ${by - 650}L620 ${by - 400}`} stroke={INK} strokeWidth={9} />
          <circle cx={430} cy={by - 652} r={28} fill={PAPER} stroke={INK} strokeWidth={11} />
          {/* 3.2 m by 2.6 m, at 140 px to a metre */}
          <Block at={[206, by - 404, 448, 364]} tone={(x, y) => 0.32 + 0.2 * Math.sin(x / 40 + y / 25) + (x - 206) / 1500} angle={-35} gap={13} w={6} line={9} />
          {/* a carved eye */}
          <g transform={`translate(430 ${by - 224})`} fill="none" stroke={INK} strokeLinecap="round" strokeLinejoin="round">
            <path d="M-150 6Q-40 -84 130 0Q-10 66 -150 6Z" fill={PAPER} strokeWidth={13} /><circle cx={-6} cy={-8} r={34} fill={INK} /><path d="M-160 -60Q-40 -140 160 -56" strokeWidth={22} />
          </g>
        </g>
        <Person x={840} y={1270} h={238} />
        <path d="M70 1273H1010" stroke={INK} strokeWidth={8} />
        <Slip x={780} y={330} w={450} size={46} p={p(cue("30") - 4, 12)} wash={1}>UP TO 30 TONS</Slip>
        <Note x={800} y={425} size={36} p={p(cue("30"), 12)}>illustration</Note>
      </g>}
    </Sheet>
  );
};

const Slope = memo(() => <Cut d="M0 1270V1246H470L520 1130L560 1040L640 900L690 790L720 734H1080V1270Z" box={[0, 730, 1080, 540]} tone={rock} angle={80} gap={13} w={7} cross={0.55} line={6} />);

/** Old place and new place at one scale, 8 px to a metre: a front 33 m high goes up 64 m. */
const Uphill = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const oldX = 236, oldY = 1246, newX = 876, newY = 734, s = 0.8;
  const start = 2, done = cue("200") - 2, high = p(cue("200") - 4, 16), date = p(cue("September") - 5, 14);
  const fly = (c: number, r: number) => { const n = (ROWS - 1 - r) * COLS + c; return clamp((frame - start - (n / 47) * (done - start - 34)) / 34); };
  const water = mix(1262, 800, clamp((frame - done + 10) / 90));
  return (
    <Sheet>
      <Slope />
      {frame > done - 10 && <Water top={water} bottom={1270} w={water > 1130 ? 520 : 600} frame={frame} />}
      <g transform={`translate(${oldX} ${oldY}) scale(${s})`}><path d={FRONT} fill="none" stroke={INK} strokeWidth={5} strokeDasharray="14 11" /></g>
      {frame > done - 10 && <Slope />}
      <g transform={`translate(${newX} ${newY}) scale(${s})`}>
        <path d={FRONT} fill="none" stroke={INK} strokeWidth={5} strokeDasharray="14 11" />
        <Blocks seam={1 - p(done, 12)} move={(c, r) => {
          const u = fly(c, r), e = u * u * (3 - 2 * u), dx = (oldX - newX) / s, dy = (oldY - newY) / s;
          return { x: dx * (1 - e), y: dy * (1 - e) - 150 * Math.sin(Math.PI * e), a: 16 * Math.sin(Math.PI * e) * (loopy(c + r * 9) - 0.5) };
        }} />
      </g>
      <g opacity={high}>
        <path d={`M590 ${oldY}V${mix(oldY, newY, high)}M560 ${oldY}H620M560 ${newY}H700`} stroke={SPOT} strokeWidth={10} />
        <path d={`M572 ${newY + 34}L590 ${newY + 4}L608 ${newY + 34}`} fill="none" stroke={SPOT} strokeWidth={10} />
        <Slip x={400} y={690} w={600} size={56} p={high} wash={1}>OVER 200 FEET</Slip>
      </g>
      <Slip x={540} y={278} w={820} size={72} p={date}>SEPTEMBER 1968</Slip>
      <Note x={400} y={790} size={36} p={high * (1 - clamp((820 - water) / 10))}>heights to scale</Note>
    </Sheet>
  );
};

const NEWHILL = "M0 1240V700Q90 520 230 430Q380 270 560 262T850 380Q1000 470 1080 650V1240Z";
const DOME = (t: number) => { const pts = Array.from({ length: 41 }, (_, i) => { const a = Math.PI * (i / 40) * t / 2; return [430 - 430 * Math.cos(a), 700 * Math.sin(a)]; }); return pts; };
const NewHillRock = memo(() => <Cut d={NEWHILL} box={[0, 260, 1080, 980]} tone={rock} angle={82} gap={14} w={7} cross={0.55} line={7} />);

/** Two halves of a dome meet over the temple; stones pour on until a cliff stands there. */
const Dome = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const arch = clamp((frame - 4) / (cue("dome") - 2)), pour = clamp((frame - cue("buried") + 6) / (cue("look") - cue("buried") + 6)), cliff = p(cue("look") - 4, 22);
  const left = DOME(arch).map(([x, y]) => `${(110 + x).toFixed(1)} ${(1240 - y).toFixed(1)}`), right = DOME(arch).map(([x, y]) => `${(970 - x).toFixed(1)} ${(1240 - y).toFixed(1)}`);
  const both = `M${left.join("L")}M${right.join("L")}`;
  const boulder = (x: number, y: number, r: number, k: number) => <path key={k} d={`M${Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * 6.283, q = r * (0.75 + 0.4 * loopy(k * 9 + i)); return `${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; }).join("L")}Z`} fill={PAPER} stroke={INK} strokeWidth={5} />;
  const stones: ReactNode[] = [];
  if (pour > 0) for (let k = 0; k < 190; k++) {
    const x = loopy(k) * 1080, inside = clamp(1 - ((x - 540) / 445) ** 2), shell = 1240 - 715 * Math.sqrt(inside) - (inside > 0 ? 26 : 0);
    const level = 1 - loopy(k + 500) , crest = 1240 - (980 * (1 - ((x - 540) / 760) ** 2)), y = mix(shell, Math.min(crest + 40, shell), 1 - level);
    const order = (1240 - y) / 1000, u = clamp((pour * 1.5 - order) / 0.4);
    if (u > 0) stones.push(boulder(x, mix(-60, y, u * u), 26 + 24 * loopy(k + 90), k));
  }
  return (
    <Sheet>
      <g transform="translate(540 1240) scale(1.3)"><Facade /></g>
      <Clip d={rect(0, 0, 1080, 1240)}>{stones}</Clip>
      <g fill="none"><path d={both} stroke={INK} strokeWidth={48} /><path d={both} stroke={PAPER} strokeWidth={36} /><path d={both} stroke={SPOT} strokeWidth={36} opacity={0.5} /><path d={both} stroke={INK} strokeWidth={36} strokeDasharray="4 34" /></g>
      <Slip x={540} y={738} w={510} size={41} p={p(cue("concrete") - 4, 12) * (1 - p(cue("buried"), 12))}>CONCRETE DOME</Slip>
      {cliff > 0 && <Clip d={rect(0, 1240 - 1000 * cliff, 1080, 1000)}><NewHillRock /><g transform="translate(540 1240) scale(1.3)"><Facade /></g></Clip>}
      <path d="M0 1243H1080" stroke={INK} strokeWidth={8} />
      <Slip x={250} y={236} w={360} size={31}>ILLUSTRATION</Slip>
    </Sheet>
  );
};

/** Twelve hundred small marks, one for each place; then blocks are lowered into a word. */
const List = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const from = cue("World") - 4, shown = Math.round(1200 * clamp((frame - from) / (cue("places") - from)) ** 1.6), sub = cue("Subscribe") - 12, gone = p(sub - 4, 14);
  let marks = "";
  for (let i = 0; i < shown; i++) { const x = 90 + (i % 40) * 22.6, y = 690 + Math.floor(i / 40) * 18.4; marks += `M${x.toFixed(1)} ${y.toFixed(1)}v-9l7.5 -5l7.5 5v9z`; }
  const small = p(cue("helped") - 6, 26);
  return (
    <Sheet>
      {gone < 1 && <g transform={`translate(0 ${-1300 * gone})`}>
        <g transform={`translate(${mix(540, 270, small)} ${mix(1160, 560, small)}) scale(${mix(2.1, 0.92, small)})`}><Facade /></g>
        <path d={`M70 ${mix(1163, 563, small)}H1010`} stroke={INK} strokeWidth={7} />
        <path d={marks} fill={SPOT} stroke={INK} strokeWidth={1.6} />
        <Slip x={540} y={626} w={780} size={50} p={p(cue("World") - 4, 12)}>WORLD HERITAGE LIST</Slip>
        <Slip x={735} y={420} w={500} size={120} p={p(cue("1,200") - 4, 12)}>1,200+</Slip>
      </g>}
      {frame > sub - 4 && <g>
        <g transform={`translate(540 ${mix(1500, 850, gone)}) scale(${1.45 + 0.03 * Math.sin(frame / 30)})`}><Facade /></g>
        <path d={`M40 ${mix(1500, 850, gone)}H1040`} stroke={INK} strokeWidth={8} />
        {"Subscribe".split("").map((ch, i) => {
          const u = clamp((frame - sub - 2 - i * 3) / 16), e = 1 - (1 - u) ** 3, x = 64 + i * 106, y = mix(-260, 930, e), sway = (1 - e) * 10 * Math.sin(i * 2 + frame / 3);
          const nod = 5 * Math.sin(frame / 10 - i * 0.6) * clamp((frame - sub - 60) / 20);
          return <g key={i} transform={`translate(0 ${nod}) rotate(${sway} ${x + 52} ${y})`}>
            {u < 1 && <path d={`M${x + 52} ${y - 900}V${y - 50}M${x + 52} ${y - 50}L${x + 8} ${y}M${x + 52} ${y - 50}L${x + 96} ${y}`} stroke={INK} strokeWidth={6} fill="none" />}
            <Block at={[x, y, 104, 240]} tone={flat(0)} line={6} /><Wash d={rect(x, y, 104, 240)} p={1} strength={0.3} />
            <text x={x + 52} y={y + 168} textAnchor="middle" fontFamily={ROMAN} fontWeight={700} fontSize={150} fill={INK}>{ch}</text>
          </g>;
        })}
      </g>}
    </Sheet>
  );
};

export const scenes = [Hollow, Drown, Globe, Sawn, Uphill, Dome, List];
