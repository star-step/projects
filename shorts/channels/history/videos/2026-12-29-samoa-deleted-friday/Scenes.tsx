import { useId, type ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { Canvas, useCue, useProgress } from "../../../../src/kit";
import { palette } from "./script.json"; // src/current imports this file, so its palette is not ready yet here
import { americanSamoa, lands, newZealand, samoa } from "./coast";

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

/* ---------- calendars, clocks, ships ---------- */

const PLATE: Box = [70, 200, 940, 1080];
const Border = () => <g fill="none" stroke={INK}><path d={rect(...PLATE)} strokeWidth={6} /><path d={rect(81, 211, 918, 1058)} strokeWidth={1.8} /></g>;

/** A page of a tear-off calendar, drawn around its centre, 560 x 480. */
const Page = ({ day, date, month = "DECEMBER 2011", wash = 0 }: { day: string; date: string; month?: string; wash?: number }) => (
  <g>
    <Block at={[-280, -240, 560, 480]} tone={flat(0)} line={6} />
    <Block at={[-280, -240, 560, 92]} tone={flat(0.55)} angle={0} gap={9} w={6} line={5} />
    <Wash d={rect(-280, -240, 560, 92)} p={1} strength={0.55} />
    <rect x={-205} y={-226} width={410} height={64} fill={PAPER} stroke={INK} strokeWidth={3} />
    <Letters x={3} y={-179} size={40}>{month}</Letters>
    <Letters x={12} y={108} size={290}>{date}</Letters>
    <Wash d={rect(-276, -146, 552, 382)} p={wash} strength={0.3} />
    <path d="M-250 142H250" stroke={INK} strokeWidth={3} />
    <Letters x={5} y={208} size={62}>{day}</Letters>
  </g>
);

/** `minutes` after twelve. */
const Clock = ({ x, y, r, minutes }: { x: number; y: number; r: number; minutes: number }) => {
  const hand = (turn: number, length: number, w: number) => {
    const a = turn * 2 * Math.PI, sx = Math.sin(a), cy = -Math.cos(a);
    return <path d={`M${x - sx * r * 0.14 - cy * w} ${y - cy * r * 0.14 + sx * w}L${x + sx * length} ${y + cy * length}L${x - sx * r * 0.14 + cy * w} ${y - cy * r * 0.14 - sx * w}Z`} fill={INK} stroke={INK} strokeWidth={3} strokeLinejoin="round" />;
  };
  return <g>
    <Ball x={x} y={y} r={r} gap={9} w={6} cross={0.5} line={6} />
    <circle cx={x} cy={y} r={r * 0.84} fill={PAPER} stroke={INK} strokeWidth={4} />
    {Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6, q = i % 3 ? 0.73 : 0.64; return <path key={i} d={`M${x + Math.sin(a) * r * q} ${y - Math.cos(a) * r * q}L${x + Math.sin(a) * r * 0.79} ${y - Math.cos(a) * r * 0.79}`} stroke={INK} strokeWidth={i % 3 ? 4 : 9} />; })}
    {hand(minutes / 720, r * 0.44, r * 0.05)}{hand(minutes / 60, r * 0.7, r * 0.034)}
    <circle cx={x} cy={y} r={r * 0.07} fill={INK} />
  </g>;
};

/** Rows of short swells, for open sea. */
const swell = ([x, y, w, h]: Box, t: number, gap = 34) => {
  let d = "";
  for (let r = 0; r * gap < h; r++) for (let c = -1; c * 120 < w; c++) {
    const px = x + c * 120 + ((r * 53) % 120) + 10 * Math.sin(t / 22 + r), py = y + r * gap;
    const l = 26 + 16 * Math.sin(r * 2.3 + c * 1.7);
    d += `M${px} ${py}q${l / 2} -9 ${l} 0q${-l / 2} -4 ${-l} 0Z`;
  }
  return d;
};

/** A schooner under way to the right; waterline at y = 0. */
const Schooner = ({ x, y, s, t }: { x: number; y: number; s: number; t: number }) => (
  <g transform={`translate(${x} ${y + 6 * Math.sin(t / 13)}) scale(${s}) rotate(${2.4 * Math.sin(t / 17)})`}>
    <path d="M-60 -40V-330M70 -40V-350M150 -52L250 -92" stroke={INK} strokeWidth={9} strokeLinecap="round" />
    <Cut d="M-66 -300L-190 -262C-176 -190 -180 -120 -196 -66L-66 -60Z" box={[-196, -300, 130, 240]} tone={(px) => 0.6 - (px + 196) / 240} angle={86} gap={9} w={4.5} line={4} />
    <Cut d="M64 -320L-46 -282C-32 -200 -34 -130 -48 -66L64 -60Z" box={[-48, -320, 112, 260]} tone={(px) => 0.6 - (px + 48) / 210} angle={86} gap={9} w={4.5} line={4} />
    <Cut d="M78 -336L240 -92C190 -86 130 -80 82 -66Z" box={[78, -336, 162, 270]} tone={(px) => 0.5 - (px - 78) / 400} angle={62} gap={10} w={4} line={4} />
    <Cut d="M-200 -58C-60 -34 80 -34 182 -62C164 -14 140 16 122 26H-150C-178 6 -194 -22 -200 -58Z" box={[-200, -62, 382, 90]} tone={(_, py) => 0.55 + (py + 60) / 130} angle={3} gap={8} w={6} cross={0.6} line={5} />
    <path d="M-192 -44C-60 -20 80 -20 172 -48" fill="none" stroke={PAPER} strokeWidth={6} />
  </g>
);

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

/* ---------- scenes ---------- */

/** December 2011, with one square cut out of it and torn in two. */
const Deleted = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const cut = clamp(0.12 + (frame / cue("deleted")) * 0.9), lift = p(cue("deleted") + 2, 24), tear = p(cue("never"), 22);
  const cell = (n: number) => { const i = n + 3; return [85 + (i % 7) * 130, 424 + Math.floor(i / 7) * 166] as const; }; // the 1st was a Thursday
  const [hx, hy] = cell(30);
  const k = mix(1, 3.3, lift), cx = mix(hx + 65, 540, lift), cy = mix(hy + 83, 760, lift) + 5 * Math.sin(frame / 14) * lift;
  const jag = "L6 -58L-7 -34L5 -12L-6 14L7 38L-4 60L0 83";
  const half = (left: boolean) => (
    <g transform={`translate(${(left ? -1 : 1) * tear * 40} ${tear * tear * 26}) rotate(${(left ? -1 : 1) * tear * 9})`}>
      <Clip d={left ? `M-70 -88H0V-83${jag}V88H-70Z` : `M70 -88H0V-83${jag}V88H70Z`}>
        <rect x={-65} y={-83} width={130} height={166} fill={PAPER} stroke={INK} strokeWidth={5} />
        <Wash d={rect(-65, -83, 130, 166)} p={clamp(0.3 + frame / 30)} strength={0.35} />
        <Letters x={2} y={-46} size={23}>FRIDAY</Letters>
        <Letters x={3} y={42} size={88}>30</Letters>
      </Clip>
      {tear > 0 && <path d={`M0 -83${jag}`} fill="none" stroke={INK} strokeWidth={2.5} />}
    </g>
  );
  return (
    <Sheet>
      <Letters x={543} y={290} size={78}>DECEMBER 2011</Letters>
      <path d="M85 326H995" stroke={INK} strokeWidth={6} /><path d="M85 336H995" stroke={INK} strokeWidth={2} />
      {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <Letters key={i} x={151 + i * 130} y={394} size={46}>{d}</Letters>)}
      {Array.from({ length: 31 }, (_, i) => i + 1).map((n) => {
        const [x, y] = cell(n);
        return n === 30
          ? <Block key={n} at={[x, y, 130, 166]} tone={flat(1)} gap={8} w={7} cross={1} line={4} />
          : <g key={n}><rect x={x} y={y} width={130} height={166} fill={PAPER} stroke={INK} strokeWidth={4} /><Letters x={x + 66} y={y + 102} size={58}>{String(n)}</Letters></g>;
      })}
      <g transform={`translate(${cx} ${cy}) scale(${k}) rotate(${-7 * lift})`}>
        {lift > 0 && <path d={rect(-58, -74, 130, 166)} fill={INK} opacity={0.25 * (1 - tear)} />}
        {half(true)}{half(false)}
      </g>
      {lift < 0.05 && <path d={rect(hx, hy, 130, 166)} fill="none" stroke={SPOT} strokeWidth={13} pathLength={1} strokeDasharray={`${cut} 2`} />}
    </Sheet>
  );
};

/** Midnight, and the page after the 29th is the 31st. */
const Midnight = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const toTwelve = p(-6, cue("midnight") + 12), flip = p(cue("jumped"), 20);
  const after = Math.max(0, frame - cue("jumped")) * 0.06;
  return (
    <Sheet>
      <Block at={PLATE} tone={(x, y) => 0.75 - Math.hypot(x - 540, y - 430) / 1700} angle={0} gap={13} w={7} line={2} />
      <Clock x={540} y={442} r={205} minutes={-14 * (1 - toTwelve) + after} />
      <g transform="translate(540 980)">
        {[24, 16, 8].map((o) => <rect key={o} x={-280 * 1.1 + o} y={-240 * 1.1 + o} width={616} height={528} fill={PAPER} stroke={INK} strokeWidth={3} />)}
        <g transform="scale(1.1)"><Page day="SATURDAY" date="31" wash={p(cue("Saturday"), 14)} /></g>
        {flip < 1 && <g transform={`translate(0 ${-264 - 200 * flip}) scale(${1 + 0.05 * flip} ${1 - flip}) rotate(${-4 * flip}) translate(0 264)`}>
          <g transform="scale(1.1)"><Page day="THURSDAY" date="29" /></g>
        </g>}
        {[-170, 170].map((x) => <g key={x}><circle cx={x} cy={-262} r={16} fill={PAPER} stroke={INK} strokeWidth={6} /><path d={`M${x} -262v-46`} stroke={INK} strokeWidth={9} strokeLinecap="round" /></g>)}
      </g>
      <Border />
    </Sheet>
  );
};

/** The Pacific as the date line ran until 2011. */
const Pacific = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const map: Box = [73, 320, 934, 836];
  const X = (lon: number) => 70 + ((lon - 140) * 940) / 56, Y = (lat: number) => 330 + (-8 - lat) * 19.6;
  // Along 180 degrees, then east around Fiji, Tonga and New Zealand; simplified.
  const line = `L${X(182.25)} ${Y(-8)}L${X(187)} ${Y(-14.4)}L${X(187.5)} ${Y(-15)}V${Y(-45)}L${X(184.4)} ${Y(-47.5)}V${Y(-50.5)}`;
  const drawn = clamp(0.12 + frame / (cue("date") + 6)), am = p(cue("American"), 24), nz = p(cue("New"), 16), dot = 1 + 0.12 * Math.sin(frame / 7);
  const sx = X(188), sy = Y(-13.75);
  return (
    <Sheet>
      <Letters x={543} y={284} size={56}>THE PACIFIC, 2011</Letters>
      <Clip d={rect(...map)}>
        <path d={swell(map, frame)} fill={INK} opacity={0.7} />
        <Wash d={`M${X(197)} ${Y(-8)}${line}H${X(197)}Z`} p={am} strength={0.3} />
        <Cut d={lands} box={[70, 330, 640, 740]} tone={(x, y) => 0.35 + 0.15 * Math.sin(x / 60) + (y - 330) / 3000} gap={10} w={5} line={4} />
        <Cut d={newZealand} box={[500, 820, 260, 340]} tone={flat(0.45)} gap={9} w={5} line={4} />
        <Wash d={newZealand} p={nz} strength={0.6} />
        <path d={`M${X(182.25)} ${Y(-8)}${line}`} fill="none" stroke={PAPER} strokeWidth={16} />
        <path d={`M${X(182.25)} ${Y(-8)}${line}`} fill="none" stroke={SPOT} strokeWidth={9} pathLength={1} strokeDasharray={`${drawn} 2`} />
      </Clip>
      <path d={rect(...map)} fill="none" stroke={INK} strokeWidth={5} />
      <circle cx={sx} cy={sy} r={24 * dot} fill="none" stroke={INK} strokeWidth={4} /><circle cx={sx} cy={sy} r={9} fill={INK} />
      <Slip x={894} y={sy + 76} w={190} size={42}>SAMOA</Slip>
      <Slip x={894} y={sy + 150} w={190} size={36} p={am} wash={1}>FRIDAY</Slip>
      <Slip x={490} y={800} w={320} size={34} p={clamp(0.4 + nz)}>NEW ZEALAND</Slip>
      <Slip x={490} y={864} w={250} size={36} p={nz} wash={1}>SATURDAY</Slip>
      <Letters x={543} y={1216} size={36} color={SPOT}>DATE LINE BEFORE THE JUMP</Letters>
      <Letters x={543} y={1262} size={28}>LINE SIMPLIFIED</Letters>
    </Sheet>
  );
};

/** Two weeks side by side: shops shut on one side while the other works. */
const Weeks = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const days = ["THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY"];
  const shut = (d: string) => d === "SATURDAY" || d === "SUNDAY";
  const lost = [0, p(cue("Friday") , 14), 0, p(cue("two"), 10), 0, 0, 0];
  const run = clamp(frame / 150);
  return (
    <Sheet>
      <Letters x={292} y={276} size={58}>SAMOA</Letters><Letters x={790} y={276} size={48}>NEW ZEALAND</Letters>
      {days.map((d, i) => {
        const y = 312 + i * 118, q = p(i * 3 - 16, 16), other = days[(i + 1) % 7];
        return <g key={d}>
          {[[d, 80], [other, 580]].map(([name, x]) => (
            <g key={name}>
              <Block at={[x as number, y, 420, 104]} tone={shut(name as string) ? flat(0.85) : flat(0)} angle={0} gap={9} w={8} line={5} p={q} />
              <Wash d={rect(x as number, y, 420, 104)} p={lost[i]} strength={shut(name as string) ? 0.3 : 0.5} />
              {shut(name as string)
                ? <Slip x={(x as number) + 210} y={y + 52} w={300} size={38} p={q}>{name as string}</Slip>
                : <Letters x={(x as number) + 212} y={y + 68} size={44} p={q}>{name as string}</Letters>}
            </g>
          ))}
          {lost[i] > 0 && <path d={`M508 ${y + 30}L572 ${y + 74}M572 ${y + 30}L508 ${y + 74}`} stroke={SPOT} strokeWidth={13} strokeLinecap="round" opacity={clamp(lost[i] * 2)} />}
        </g>;
      })}
      {/* the week going by */}
      <path d={`M540 ${mix(330, 1130, run) - 30}v44m-15 -17l15 17l15 -17`} fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" opacity={Math.floor((run * 800) / 118) === 1 || Math.floor((run * 800) / 118) === 3 ? 0 : 1} />
      <Block at={[232, 1172, 90, 56]} tone={flat(0.85)} angle={0} gap={9} w={8} line={4} /><Letters x={350} y={1215} size={40} anchor="start">CLOSED</Letters>
      <path d="M606 1182L650 1218M650 1182L606 1218" stroke={SPOT} strokeWidth={12} strokeLinecap="round" /><Letters x={680} y={1215} size={40} anchor="start">LOST</Letters>
    </Sheet>
  );
};

/** 1892: the other way, and the same date twice. */
const Fourth = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const first = p(cue("Fourth") - 4, 16), again = p(cue("twice"), 16);
  const small = (x: number, q: number) => q <= 0 ? null : (
    <g transform={`translate(${x} ${mix(480, 520, q)}) scale(${0.74 * mix(1.12, 1, q)})`} opacity={clamp(q * 3)}><Page day="JULY" date="4" month="1892" wash={1} /></g>
  );
  const t = Math.max(0, frame - cue("twice"));
  return (
    <Sheet>
      <Clip d={rect(...PLATE)}>
        <path d={hatch([70, 200, 940, 680], (_, y) => 0.42 - (y - 200) / 1900, 0, 17, 4, 1)} fill={INK} />
        <g opacity={1 - first}><Letters x={545} y={500} size={230} p={clamp(0.3 + frame / 40)}>1892</Letters></g>
        <Burst x={540} y={278} r={62} p={clamp(t / 16)} /><Burst x={190} y={278} r={62} p={clamp((t - 5) / 16)} /><Burst x={890} y={278} r={62} p={clamp((t - 9) / 16)} />
        {small(305, first)}{small(775, again)}
        <Cut d={`M60 890${Array.from({ length: 33 }, (_, i) => `L${60 + i * 30} ${890 + 6 * Math.sin(i * 0.8 + frame / 12)}`).join("")}V1290H60Z`} box={[70, 880, 940, 400]} tone={(x, y) => 0.42 + 0.26 * Math.sin(x / 70 + y / 21 + frame / 14)} angle={0} gap={14} w={7} line={4} />
        <Schooner x={-10 + frame * 4.1} y={1050} s={0.98} t={frame} />
        <Cut d={`M60 1080${Array.from({ length: 33 }, (_, i) => `L${60 + i * 30} ${1080 + 10 * Math.sin(i * 0.7 - frame / 11)}`).join("")}V1290H60Z`} box={[70, 1060, 940, 220]} tone={(x, y) => 0.5 + 0.3 * Math.sin(x / 60 - y / 18 + frame / 10)} angle={0} gap={13} w={8} line={5} />
      </Clip>
      <Border />
    </Sheet>
  );
};

/** Two clocks that agree, on two dates. */
const Neighbours = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const same = p(cue("same"), 14), late = p(cue("yesterday") - 4, 14), stay = p(cue("American"), 16);
  const lx = 70 + ((188.85 - 187) * 940) / 2.7;
  const minutes = 610 + frame * 0.5;
  const sea: Box = [73, 850, 934, 380];
  return (
    <Sheet>
      <Clock x={290} y={450} r={200} minutes={minutes} /><Clock x={790} y={450} r={200} minutes={minutes} />
      <g stroke={SPOT} strokeWidth={14} strokeLinecap="round" opacity={same}><path d="M514 434H566M514 466H566" /></g>
      <Slip x={290} y={748} w={400} size={56} wash={0}>TODAY</Slip>
      <Slip x={790} y={748} w={430} size={56} p={late} wash={1}>YESTERDAY</Slip>
      <Clip d={rect(...sea)}>
        <path d={swell(sea, frame)} fill={INK} opacity={0.7} />
        <Wash d={rect(lx, 850, 400, 380)} p={late} strength={0.28} />
        <g transform="translate(0 125)">
        <Cut d={samoa} box={[70, 860, 620, 260]} tone={(x, y) => 0.45 + 0.2 * Math.sin(x / 34 + y / 26)} gap={9} w={5} line={5} />
        <Cut d={americanSamoa} box={[760, 960, 260, 180]} tone={flat(0.5)} gap={7} w={5} line={5} />
        <Wash d={americanSamoa} p={stay} strength={0.6} />
        </g>
        <path d={`M${lx} 1240V840`} stroke={PAPER} strokeWidth={18} /><path d={`M${lx} 1240V840`} stroke={SPOT} strokeWidth={9} strokeDasharray="34 20" strokeDashoffset={-frame} />
      </Clip>
      <path d={rect(...sea)} fill="none" stroke={INK} strokeWidth={5} />
      <Slip x={300} y={1180} w={210} size={42}>SAMOA</Slip>
      <Slip x={866} y={920} w={256} size={36} p={clamp(0.5 + stay)}>AMERICAN</Slip>
      <Slip x={866} y={988} w={190} size={36} p={clamp(0.5 + stay)}>SAMOA</Slip>
    </Sheet>
  );
};

/** The rule inside a phone; then the lost page comes back with an invitation. */
const Rule = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const down = p(cue("Subscribe") - 12, 20), choose = p(cue("decision"), 14);
  const lines: [string, number, string][] = [["PACIFIC/APIA", 46, INK], ["THU 29 DEC 2011", 40, INK], ["", 0, INK], ["SAT 31 DEC 2011", 40, INK]];
  const scan = clamp(0.35 + frame / 50);
  const body = "M330 220H750Q810 220 810 280V1210Q810 1270 750 1270H330Q270 1270 270 1210V280Q270 220 330 220Z";
  const screen = "M336 246H744Q784 246 784 286V1204Q784 1244 744 1244H336Q296 1244 296 1204V286Q296 246 336 246Z";
  const bob = 5 * Math.sin(frame / 16);
  return (
    <Sheet>
      {down < 1 && <g>
        <Block at={[70, 330, 940, 830]} tone={(x) => 0.3 + Math.abs(x - 540) / 1600} angle={0} gap={15} w={5} line={4} />
        <Cut d={body} box={[270, 220, 540, 1050]} tone={flat(0.85)} gap={8} w={7} cross={0.8} line={6} />
        <path d={screen} fill={PAPER} stroke={INK} strokeWidth={4} />
        {lines.map(([text, size, color], i) => size > 0 && <Letters key={i} x={542} y={[360, 520, 0, 830][i]} size={size} color={color} p={clamp(scan * 3 - i * 0.6)}>{text}</Letters>)}
        <path d="M330 396H750" stroke={INK} strokeWidth={4} />
        <Letters x={542} y={456} size={30}>TIME ZONE RULE</Letters>
        <path d={rect(336, 570, 408, 180)} fill="none" stroke={SPOT} strokeWidth={7} strokeDasharray="22 14" strokeDashoffset={-frame * 1.2} />
        <Letters x={542} y={650} size={40} color={SPOT} p={p(cue("Friday"), 14)}>FRIDAY</Letters>
        <Letters x={542} y={708} size={40} color={SPOT} p={p(cue("Friday") + 6, 14)}>SKIPPED</Letters>
        {/* one finger-sized switch, thrown as the narrator says it is a decision */}
        <Letters x={542} y={950} size={32}>WHICH DAY IS IT?</Letters>
        <rect x={326} y={990} width={428} height={120} rx={60} fill={PAPER} stroke={INK} strokeWidth={6} />
        <Wash d={disc(mix(388, 692, choose), 1050, 48)} p={1} strength={0.75} />
        <circle cx={mix(388, 692, choose)} cy={1050} r={48} fill="none" stroke={INK} strokeWidth={5} />
        {choose === 0 && <Letters x={542} y={1066} size={44}>FRI</Letters>}{choose > 0.9 && <Letters x={542} y={1066} size={44}>SAT</Letters>}
      </g>}
      {down > 0 && <g transform={`translate(0 ${(down - 1) * 1300 + (down === 1 ? bob : 0)}) rotate(${(1 - down) * -8} 540 740)`}>
        <rect x={104} y={264} width={900} height={1000} fill={INK} opacity={0.3} />
        <Block at={[90, 240, 900, 1000]} tone={flat(0)} line={7} />
        <Block at={[90, 240, 900, 130]} tone={flat(0.55)} angle={0} gap={10} w={7} line={5} />
        <Wash d={rect(90, 240, 900, 130)} p={1} strength={0.55} />
        <rect x={220} y={264} width={640} height={82} fill={PAPER} stroke={INK} strokeWidth={4} />
        <Letters x={543} y={322} size={46}>FRIDAY 30</Letters>
        <Letters x={545} y={560} size={140}>Subscribe</Letters>
        <path d={`M170 620C300 590 420 650 540 618S800 590 910 622C800 604 660 636 540 630S300 604 170 620Z`} fill={SPOT} />
        {/* other things somebody once settled: the hour, the ruler, the coin */}
        <Clock x={265} y={930} r={125} minutes={610 + frame * 1.5} />
        <g transform="translate(540 930) rotate(-8)">
          <Block at={[-52, -220, 104, 440]} tone={flat(0.12)} angle={90} gap={16} w={5} line={5} />
          {Array.from({ length: 21 }, (_, i) => <path key={i} d={`M-52 ${-200 + i * 20}h${i % 5 ? 28 : 56}`} stroke={INK} strokeWidth={i % 5 ? 4 : 7} />)}
        </g>
        <g transform={`translate(815 930) scale(${Math.max(0.08, Math.abs(Math.cos(frame / 22)))} 1)`}>
          <Ball x={0} y={0} r={125} gap={10} w={5} line={7} /><circle r={102} fill={PAPER} stroke={INK} strokeWidth={4} /><Letters x={5} y={52} size={150}>1</Letters>
        </g>
      </g>}
    </Sheet>
  );
};

export const scenes = [Deleted, Midnight, Pacific, Weeks, Fourth, Neighbours, Rule];
