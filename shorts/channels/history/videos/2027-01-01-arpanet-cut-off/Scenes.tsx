import { useId, type ReactNode } from "react";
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

const Person = ({ x, y, h }: { x: number; y: number; h: number }) => (
  <g transform={`translate(${x} ${y}) scale(${h / 100})`} fill={INK}>
    <circle cy={-90} r={8} /><path d="M-12 -93Q-10 -103 0 -103T12 -93Z" /><path d="M-13 -78Q0 -84 13 -78L15 -44H9L10 0H2L0 -38L-2 0H-10L-9 -44H-15Z" />
  </g>
);

/** A strip of paper pasted on the plate, with a folded end. */
const Tag = ({ x, y, w, size, p = 1, wash = false, children }: { x: number; y: number; w: number; size: number; p?: number; wash?: boolean; children: string }) => {
  const h = size * 1.62, d = `M${-w / 2} ${-h / 2}H${w / 2}L${w / 2 - h * 0.22} 0L${w / 2} ${h / 2}H${-w / 2}L${-w / 2 + h * 0.22} 0Z`;
  return p <= 0 ? null : (
    <g transform={`translate(${x} ${y}) scale(${clamp(p * 1.15)} 1)`}>
      <path d={d} transform="translate(5 7)" fill={INK} /><path d={d} fill={wash ? SPOT : PAPER} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <Letters x={size * 0.035} y={size * 0.34} size={size} color={wash ? PAPER : INK}>{children}</Letters>
    </g>
  );
};

const PLATE: Box = [70, 200, 940, 1070];
const Frame = ({ children, box: [x, y, w, h] = PLATE }: { children: ReactNode; box?: Box }) => (
  <g><Clip d={rect(x, y, w, h)}>{children}</Clip><path d={rect(x, y, w, h)} fill="none" stroke={INK} strokeWidth={9} /><path d={rect(x - 13, y - 13, w + 26, h + 26)} fill="none" stroke={INK} strokeWidth={2.5} /></g>
);


/* ---------- things in this story ---------- */

/** A knife switch on its board, centred on 0 0. `open` is 0 (on) to 1 (off). */
const Switch = ({ open }: { open: number }) => (
  <g>
    <Block at={[-200, -290, 400, 580]} tone={(x, y) => 0.22 + (x + y + 490) / 2200} angle={90} gap={13} w={6} line={10} />
    <path d={rect(-172, -262, 344, 524)} fill="none" stroke={INK} strokeWidth={3} />
    {[[-150, -240], [150, -240], [-150, 240], [150, 240]].map(([x, y]) => <g key={`${x}${y}`}><circle cx={x} cy={y} r={13} fill={PAPER} stroke={INK} strokeWidth={5} /><path d={`M${x - 9} ${y + 6}L${x + 9} ${y - 6}`} stroke={INK} strokeWidth={4} /></g>)}
    <Block at={[-62, -190, 124, 80]} tone={column(-62, 124)} angle={90} gap={8} w={6} line={7} />
    <Block at={[-62, 120, 124, 90]} tone={column(-62, 124)} angle={90} gap={8} w={6} line={7} />
    <g transform={`translate(0 165) rotate(${58 * open})`}>
      <Block at={[-19, -345, 38, 345]} tone={column(-19, 38)} angle={90} gap={7} w={5} line={7} />
      <Cut d="M-34 -345Q-44 -420 -28 -470Q0 -500 28 -470Q44 -420 34 -345Z" box={[-44, -495, 88, 150]} tone={column(-44, 88)} angle={90} gap={7} w={7} line={8} />
      <circle r={24} fill={PAPER} stroke={INK} strokeWidth={8} /><circle r={7} fill={INK} />
    </g>
    <path d="M-62 -190V-112H-26V-190M62 -190V-112H26V-190" fill="none" stroke={INK} strokeWidth={6} />
  </g>
);

/** A desk terminal with somebody at it, feet at 0 0. */
const Desk = ({ x, y, live }: { x: number; y: number; live: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <Block at={[-10, -62, 88, 14]} tone={flat(0.6)} gap={6} w={4} line={5} /><path d="M0 -48V0M68 -48V0" stroke={INK} strokeWidth={6} />
    <Block at={[2, -132, 70, 68]} tone={flat(live > 0.5 ? 0 : 0.9)} gap={7} w={6} line={6} />
    <path d={rect(13, -121, 48, 46)} fill={SPOT} opacity={live * 0.75} />
    <Person x={-36} y={0} h={122} />
  </g>
);

/** A letter for a message, centred on 0 0. */
const Letter = ({ x, y, s = 1, fresh, label }: { x: number; y: number; s?: number; fresh: boolean; label: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d={rect(-64, -42, 128, 84)} transform="translate(5 7)" fill={INK} /><path d={rect(-64, -42, 128, 84)} fill={fresh ? SPOT : PAPER} stroke={INK} strokeWidth={6} />
    <path d="M-64 -42L0 -4L64 -42" fill="none" stroke={fresh ? PAPER : INK} strokeWidth={4} />
    <Letters x={1} y={33} size={31} color={fresh ? PAPER : INK}>{label}</Letters>
  </g>
);

const Leaf = ({ x, y, w, h, top, big, foot, size }: { x: number; y: number; w: number; h: number; top: string; big: string; foot?: string; size: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d={rect(-w / 2, 0, w, h)} transform="translate(8 11)" fill={INK} /><path d={rect(-w / 2, 0, w, h)} fill={PAPER} stroke={INK} strokeWidth={7} />
    <path d={hatch([-w / 2, 0, w, h * 0.24], flat(0.95), 0, 9, 8, 1)} fill={INK} /><path d={rect(-w / 2 + w * 0.06, h * 0.04, w * 0.88, h * 0.16)} fill={PAPER} stroke={INK} strokeWidth={4} />
    <Letters x={2} y={h * 0.165} size={h * 0.115}>{top}</Letters>
    <Letters x={0} y={h * 0.24 + (foot ? h * 0.48 : h * 0.55)} size={size} color={SPOT}>{big}</Letters>
    {foot && <Letters x={3} y={h * 0.93} size={h * 0.14}>{foot}</Letters>}
  </g>
);

/* ---------- scenes ---------- */

/** The switch is thrown and five desks go dark. */
const Thrown = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const open = p(cue("cut") - 3, 12), live = 1 - p(cue("cut") + 2, 6), warn = p(cue("warning") - 6, 12), xs = [140, 330, 520, 710, 900];
  const flow = { strokeDasharray: "26 12", strokeDashoffset: -frame * 4 };
  return (
    <Sheet>
      <path d="M540 200V420" stroke={SPOT} strokeWidth={14} {...flow} />
      {xs.map((x) => <path key={x} d={`M540 960V1020H${x + 37}V1120`} fill="none" stroke={live > 0.5 ? SPOT : INK} strokeWidth={live > 0.5 ? 12 : 4} {...(live > 0.5 ? flow : { strokeDasharray: "4 14", strokeLinecap: "round" as const })} />)}
      <g transform="translate(540 690)"><Switch open={open} /></g>
      {open > 0 && open < 1 && Array.from({ length: 11 }, (_, i) => { const a = i * 0.571, r = 40 + 90 * open; return <path key={i} d={`M${540 + Math.cos(a) * r * 0.6} ${540 + Math.sin(a) * r * 0.6}L${540 + Math.cos(a) * r} ${540 + Math.sin(a) * r}`} stroke={SPOT} strokeWidth={9} opacity={1 - open} />; })}
      {xs.map((x) => <Desk key={x} x={x} y={1252} live={live} />)}
      <path d="M70 1255H1010" stroke={INK} strokeWidth={7} />
      <Tag x={225} y={300} w={330} size={90}>1982</Tag>
      <Tag x={805} y={300} w={400} size={56} p={warn} wash>WARNING</Tag>
      <text x={855} y={940} textAnchor="middle" fontFamily={ROMAN} fontStyle="italic" fontWeight={700} fontSize={38} fill={INK}>illustration</text>
    </Sheet>
  );
};

const N = Array.from({ length: 400 }, (_, i) => { const r = 268 * Math.sqrt((i + 0.5) / 400), a = i * 2.399963; return [540 + r * Math.cos(a), 740 + r * Math.sin(a)]; });
const OTHERS: [number, number][] = [[175, 430], [905, 430], [175, 1060], [905, 1060]];
/** Exactly 400 machines inside one wall. Four other networks try to get in. */
const Walled = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const made = Math.round(mix(60, 400, clamp(frame / (cue("400") + 12)))), reach = p(cue("join") - 8, 22), near = cue("rules") - 6;
  return (
    <Sheet>
      <circle cx={549} cy={751} r={318} fill={INK} /><circle cx={540} cy={740} r={318} fill={PAPER} stroke={INK} strokeWidth={9} />
      <path d={hatch([222, 422, 636, 636], (x, y) => { const q = Math.hypot(x - 540, y - 740); return q > 290 && q < 318 ? 0.9 : 0; }, 45, 9, 7, 1)} fill={INK} /><circle cx={540} cy={740} r={290} fill={PAPER} stroke={INK} strokeWidth={5} />
      {N.slice(0, made).map(([x, y], i) => <path key={i} d={rect(x - 7, y - 7, 14, 14)} fill={(i * 7 + Math.floor(frame / 5)) % 23 === 0 ? SPOT : INK} />)}
      {OTHERS.map(([x, y], i) => {
        const on = p(near + i * 4, 14), a = Math.atan2(740 - y, 540 - x), gap = Math.hypot(740 - y, 540 - x) - 318, d = mix(84, gap - 10, reach), ex = x + Math.cos(a) * d, ey = y + Math.sin(a) * d;
        return on > 0 && <g key={i} opacity={clamp(on * 2)}>
          {reach > 0 && <path d={`M${x} ${y}L${ex} ${ey}`} stroke={SPOT} strokeWidth={13} />}
          <Ball x={x} y={y} r={84 * on} gap={10} w={5} line={7} tone={flat(0.25)} />
          {[0, 1, 2, 3, 4, 5, 6].map((k) => { const q = k ? 46 * on : 0, b = k * 1.047 + frame / 60; return <path key={k} d={rect(x + q * Math.cos(b) - 10, y + q * Math.sin(b) - 10, 20, 20)} fill={INK} stroke={PAPER} strokeWidth={4} />; })}
          {reach > 0.8 && <path d={`M${ex - 24} ${ey - 24}l48 48m0 -48l-48 48`} stroke={INK} strokeWidth={12} opacity={(reach - 0.8) * 5} />}
        </g>;
      })}
      <Tag x={540} y={275} w={540} size={76}>ARPANET</Tag>
      <Tag x={540} y={1215} w={860} size={54} p={p(cue("about") - 4, 14)} wash>ABOUT 400 COMPUTERS</Tag>
    </Sheet>
  );
};

/** Old book to new book, and the last leaf of 1982 torn away. */
const Deadline = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const go = p(cue("switch") - 6, 16), t = clamp((frame - cue("Year's") + 4) / 24), sway = 1.1 * Math.sin(frame / 14);
  const book = (x: number, word: string, fresh: boolean) => (
    <g transform={`translate(${x} 240)`}>
      <Cut d="M-150 0H120Q150 0 150 30V250H-120Q-150 250 -150 222Z" box={[-150, 0, 300, 250]} tone={(a, b) => 0.2 + (a + b + 150) / 1100} gap={11} w={5} line={8} />
      {fresh && <Wash d="M-150 0H120Q150 0 150 30V250H-120Q-150 250 -150 222Z" p={p(4, 16)} strength={0.6} />}
      <path d="M-150 222Q-148 196 -120 196H150" fill="none" stroke={INK} strokeWidth={5} /><path d={rect(-112, 46, 226, 118)} fill={PAPER} stroke={INK} strokeWidth={5} />
      <Letters x={3} y={98} size={44}>{word}</Letters><Letters x={3} y={146} size={38}>RULES</Letters>
    </g>
  );
  return (
    <Sheet>
      {book(260, "OLD", false)}{book(820, "NEW", true)}
      <path d={`M440 365H${mix(440, 610, go)}`} stroke={INK} strokeWidth={14} opacity={go > 0 ? 1 : 0} />{go > 0.5 && <path d="M585 322L645 365L585 408Z" fill={INK} />}
      <Clip d={rect(0, 400, 1080, 900)}><g transform={`rotate(${sway} 540 560)`}>
        <Leaf x={540} y={610} w={640} h={640} top="JANUARY" big="1" foot="1983" size={330} />
        <path d={rect(210, 572, 660, 46)} fill={INK} />{[290, 540, 790].map((x) => <circle key={x} cx={x} cy={595} r={11} fill={PAPER} />)}
        {t < 1 && <g transform={`translate(${1150 * t * t} ${-40 * clamp(t * 2)}) rotate(${12 * t} 540 930)`}><Leaf x={540} y={610} w={640} h={640} top="DECEMBER" big="31" foot="1982" size={330} /></g>}
      </g></Clip>
    </Sheet>
  );
};

/** Two lanes, one gate. The old lane is shut. */
const Gate = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const shut = cue("blocked") - 2, fall = clamp((frame - shut + 7) / 7) ** 2, V = 7, G = 640, at = (i: number, f: number) => 560 - i * 190 + V * f;
  const stopped = Array.from({ length: 12 }, (_, i) => i).filter((i) => at(i, shut) < G - 70);
  const post = (x: number) => <Block key={x} at={[x, 330, 62, 900]} tone={column(x, 62)} angle={90} gap={9} w={7} line={8} />;
  const end = frame > shut ? Math.max(0, 1 - (frame - shut) / 12) * 5 * Math.sin(frame * 2) : 0;
  return (
    <Sheet>
      <Clip d={rect(70, 200, 940, 1080)}>
        {[690, 1120].map((y) => <g key={y}><path d={hatch([70, y, 940, 46], flat(0.6), 0, 10, 6, 1)} fill={INK} /><path d={`M70 ${y}H1010`} stroke={INK} strokeWidth={8} /></g>)}
        {Array.from({ length: 12 }, (_, i) => <Letter key={`n${i}`} x={at(i, frame) + 60} y={626} s={1.25} fresh label="NEW" />)}
        {Array.from({ length: 12 }, (_, i) => {
          const k = stopped.indexOf(i), free = at(i, frame), x = k < 0 ? free : Math.min(free, G - 92 - k * 168);
          return <Letter key={`o${i}`} x={x} y={1056} s={1.25} fresh={false} label="OLD" />;
        })}
        <g transform={`translate(0 ${end})`}>
          {/* the old lane's grille waits in the lintel, then drops */}
          <Clip d={rect(G, 800, 190, 330)}><g transform={`translate(0 ${-330 * (1 - fall)})`}>
            {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${G + 14 + i * 36} 790h18v300l-9 30l-9 -30Z`} fill={INK} />)}{[850, 930, 1010].map((y) => <path key={y} d={`M${G} ${y}H${G + 190}`} stroke={INK} strokeWidth={14} />)}
          </g></Clip>
          {post(G - 20)}{post(G + 168)}
          <Block at={[G - 50, 330, 310, 110]} tone={flat(0.5)} gap={11} w={6} line={9} /><Block at={[G - 34, 752, 278, 56]} tone={flat(0.5)} gap={10} w={6} line={7} />
        </g>
      </Clip>
      <Tag x={310} y={270} w={470} size={60}>MID 1982</Tag>
      <Tag x={290} y={400} w={360} size={48} p={p(cue("one") - 4, 12)} wash>ONE DAY</Tag>
      <Tag x={290} y={880} w={440} size={54} p={p(shut, 10)} wash>BLOCKED</Tag>
      <text x={900} y={280} textAnchor="middle" fontFamily={ROMAN} fontStyle="italic" fontWeight={700} fontSize={38} fill={INK}>illustration</text>
    </Sheet>
  );
};

/** One leaf stamped OFF, then two more. */
const Again = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const leaf = (x: number, y: number, n: string, at: number) => {
    const q = p(at, 12), s = p(at + 7, 8);
    return q > 0 && <g transform={`translate(${x} ${y - 160 * (1 - q)}) rotate(${(x % 7) - 3 + 0.9 * Math.sin(frame / 13 + x)})`} opacity={clamp(q * 2)}>
      <Leaf x={0} y={0} w={330} h={350} top={n} big="" size={60} />
      {s > 0 && <g transform={`translate(0 214) rotate(-14) scale(${mix(1.7, 1, s)})`} opacity={s}><path d={rect(-122, -66, 244, 132)} fill="none" stroke={SPOT} strokeWidth={12} /><Letters x={5} y={36} size={100} color={SPOT}>OFF</Letters></g>}
    </g>;
  };
  const q = p(cue("convince") - 4, 14), two = p(cue("two") - 4, 12);
  return (
    <Sheet>
      {leaf(300, 240, "DAY 1", -30)}
      <Letters x={300} y={672} size={50}>MID 1982</Letters>
      {[640, 780, 920].map((x, i) => <g key={x} transform={`rotate(${1.6 * Math.sin(frame / 9 + i * 2)} ${x} 600)`}><Person x={x} y={600} h={200} /></g>)}
      <path d="M560 602H1000" stroke={INK} strokeWidth={7} />
      {[640, 780, 920].map((x, i) => <g key={x} opacity={p(cue("convince") - 4 + i * 4, 10)}><Letters x={x} y={372 - 12 * q} size={110} color={SPOT}>?</Letters></g>)}
      <path d="M70 722H1010" stroke={INK} strokeWidth={3} />
      {[300, 770].map((x) => <path key={x} d={rect(x - 165, 780, 330, 350)} fill="none" stroke={INK} strokeWidth={4} strokeDasharray="4 14" strokeLinecap="round" strokeDashoffset={-frame * 0.6} />)}
      {leaf(300, 780, "DAY 1", cue("again") - 8)}{leaf(770, 780, "DAY 2", cue("two") - 6)}
      <Letters x={540} y={1226} size={56} p={p(cue("autumn") - 4, 14)}>AUTUMN 1982</Letters>
      {two > 0 && <path d={`M${mix(540, 145, two)} 1252H${mix(540, 935, two)}`} stroke={SPOT} strokeWidth={10} />}
    </Sheet>
  );
};

const LATE = [6, 17];
/** The plug comes out, the machines go dark but two; then the badge. */
const Good = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const pull = p(cue("good") - 6, 18), swap = p(cue("Some") - 8, 16), pin = p(cue("badge") - 8, 16), say = clamp((frame - cue("survived") + 10) / 14), px = 205 * pull, late = p(cue("stragglers") - 8, 14);
  return (
    <Sheet>
      {swap < 1 && <g transform={`translate(${-1100 * swap} 0)`}>
        <Block at={[110, 390, 250, 330]} tone={(x, y) => 0.15 + (x + y - 500) / 1400} gap={12} w={5} line={9} /><path d={disc(235, 555, 96)} fill={PAPER} stroke={INK} strokeWidth={7} />
        <path d={rect(238, 508, 30, 24) + rect(238, 578, 30, 24)} fill={INK} />
        <path d={`M${560 + px} 555C${720 + px * 0.6} 555 760 640 830 640S960 560 1010 560`} fill="none" stroke={INK} strokeWidth={26} /><path d={`M${560 + px} 555C${720 + px * 0.6} 555 760 640 830 640S960 560 1010 560`} fill="none" stroke={PAPER} strokeWidth={8} strokeDasharray="5 12" />
        <g transform={`translate(${px} 0)`}>
          <Clip d={rect(268 - px, 480, 800, 150)}><Block at={[230, 510, 100, 20]} tone={pipe(510, 20)} angle={0} gap={5} w={4} line={5} /><Block at={[230, 580, 100, 20]} tone={pipe(580, 20)} angle={0} gap={5} w={4} line={5} /></Clip>
          <Cut d="M328 470H440Q500 480 520 525H566V585H520Q500 630 440 640H328Z" box={[328, 470, 240, 170]} tone={pipe(470, 170)} angle={0} gap={9} w={7} line={9} />
        </g>
        {Array.from({ length: 24 }, (_, i) => {
          const x = 130 + (i % 8) * 117, y = 830 + Math.floor(i / 8) * 125, on = LATE.includes(i) ? 1 : 1 - p(cue("good") + (i % 8) * 2, 6);
          return <g key={i}><Block at={[x - 36, y - 34, 72, 62]} tone={flat(on > 0.5 ? 0 : 1)} gap={7} w={7} line={6} /><path d={rect(x - 24, y - 22, 48, 38)} fill={SPOT} opacity={on * 0.8} /><path d={`M${x - 22} ${y + 38}H${x + 22}`} stroke={INK} strokeWidth={9} />
            {LATE.includes(i) && late > 0 && <circle cx={x} cy={y} r={mix(120, 60, late)} fill="none" stroke={SPOT} strokeWidth={8} opacity={late} />}</g>;
        })}
        <text x={540} y={1218} textAnchor="middle" fontFamily={ROMAN} fontStyle="italic" fontWeight={700} fontSize={38} fill={INK}>illustration</text>
      </g>}
      {swap > 0 && <g transform={`translate(${1100 * (1 - swap)} 0)`}>
        {/* a coat front, and the pin that lands on it */}
        <Cut d="M70 1275V520Q250 430 400 390L540 640L680 390Q830 430 1010 520V1275Z" box={[70, 390, 940, 885]} tone={(x, y) => 0.25 + Math.abs(x - 540) / 1500 + (y - 390) / 3500} angle={80} gap={14} w={6} line={9} />
        <path d="M400 390L330 560L420 600L540 900L660 600L750 560L680 390L540 640Z" fill={PAPER} stroke={INK} strokeWidth={8} strokeLinejoin="round" /><path d="M540 900V1275" stroke={INK} strokeWidth={8} />
        {pin > 0 && <g transform={`translate(540 ${mix(720, 860, pin)}) rotate(${mix(-40, -7, pin) + 1.5 * Math.sin(frame / 11)}) scale(${mix(1.2, 1, pin)})`} opacity={clamp(pin * 8)}>
          <circle cx={12} cy={16} r={330} fill={INK} /><circle r={330} fill={SPOT} stroke={INK} strokeWidth={10} /><circle r={290} fill="none" stroke={PAPER} strokeWidth={6} />
          <path d={hatch([-330, -330, 660, 660], (x, y) => { const q = Math.hypot(x, y); return q > 296 && q < 326 ? clamp((x + y) / 420) : 0; }, 45, 9, 6, 1)} fill={INK} />
          <Letters x={4} y={-40} size={210} color={PAPER} p={say > 0 ? 1 : 0}>I</Letters><Letters x={4} y={100} size={88} color={PAPER} p={say}>SURVIVED</Letters>
        </g>}
      </g>}
      <Tag x={540} y={280} w={860} size={66}>JANUARY 1, 1983</Tag>
    </Sheet>
  );
};

/** Packets reach a phone; then the switch from the start, still on. */
const StillOn = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const swap = p(cue("Subscribe") - 9, 14), sub = p(cue("Subscribe") - 3, 14), name = p(cue("Protocol") - 14, 16), addr = p(cue("address") - 10, 14), play = p(cue("video") - 6, 12), glow = p(cue("still") - 4, 12);
  const body = "M360 560Q360 520 400 520H680Q720 520 720 560V1220Q720 1260 680 1260H400Q360 1260 360 1220Z";
  return (
    <Sheet>
      {swap < 1 && <g transform={`translate(${-1100 * swap} 0)`}>
        <Cut d={body} box={[360, 520, 360, 740]} tone={column(360, 360)} angle={90} gap={8} w={7} line={10} />
        <path d={rect(388, 572, 304, 620)} fill={PAPER} stroke={INK} strokeWidth={6} /><circle cx={540} cy={1226} r={16} fill={PAPER} stroke={INK} strokeWidth={5} />
        <path d={hatch([388, 572, 304, 620], (x, y) => 0.12 + 0.2 * Math.sin(x / 70 + y / 110 + frame / 20), 45, 15, 5, 1)} fill={INK} />
        <g transform={`translate(540 880) scale(${0.72 + 0.28 * play + 0.015 * Math.sin(frame / 5)})`}><circle r={104} fill={play > 0 ? SPOT : PAPER} stroke={INK} strokeWidth={9} /><path d="M-34 -56L62 0L-34 56Z" fill={play > 0 ? PAPER : INK} /></g>
        {/* messages arrive from both sides and go in under the glass edge */}
        <Clip d={`M70 560H352V1260H70ZM730 560H1010V1260H730Z`}>
          {[0, 1, 2, 3].map((i) => { const u = ((frame * 5 + i * 130) % 520); return <g key={i}><Letter x={-20 + u} y={720 + (i % 2) * 330} fresh label="IP" /><Letter x={1100 - u} y={890 + (i % 2) * 260} fresh label="IP" /></g>; })}
        </Clip>
        <g opacity={clamp(name * 3)}><Tag x={540} y={285} w={930} size={61} p={name}>INTERNET PROTOCOL</Tag></g>
        <Tag x={540} y={420} w={600} size={66} p={addr} wash>IP ADDRESS</Tag>
      </g>}
      {swap > 0 && <g transform={`translate(${1100 * (1 - swap)} 0)`}>
        {Array.from({ length: 28 }, (_, i) => { const a = (i * Math.PI) / 14 + frame / 400, r = 378, L = r + (i % 2 ? 30 : 60) * (0.35 + 0.65 * glow) + 5 * Math.sin(frame / 5 + i); const c = Math.cos(a), s = Math.sin(a), h = 7; return <path key={i} d={`M${540 + c * r} ${860 + s * r}L${540 + c * (r + L) / 2 - s * h} ${860 + s * (r + L) / 2 + c * h}L${540 + c * L} ${860 + s * L}L${540 + c * (r + L) / 2 + s * h} ${860 + s * (r + L) / 2 - c * h}Z`} fill={glow > 0 ? SPOT : INK} />; })}
        <path d="M540 510V590M540 1130V1280" stroke={SPOT} strokeWidth={14} strokeDasharray="26 12" strokeDashoffset={-frame * 4} />
        <g transform="translate(540 870)"><Switch open={0} /></g>
        <Tag x={540} y={1215} w={270} size={60} p={glow} wash>ON</Tag>
        <Letters x={546} y={350} size={158} p={sub} color={SPOT}>Subscribe</Letters>
        <path d={`M${mix(540, 120, sub)} 392H${mix(540, 960, sub)}`} stroke={INK} strokeWidth={8} />
      </g>}
    </Sheet>
  );
};

export const scenes = [Thrown, Walled, Deadline, Gate, Again, Good, StillOn];
