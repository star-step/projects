import type { ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { Canvas, useCue, useProgress } from "../../../../src/kit";

const LIME = "#C9F031", INK = "#17121F", VIOLET = "#5A1FD1", OLIVE = "#8DAE12", WHITE = "#FFFFFF"; // the palette in script.json
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** A word cut into the frame on a tilted slab that runs off the left edge. The last one whose frame has come is shown. */
const Cuts = ({ list, y = 340 }: { list: [number, string, string?][]; y?: number }) => {
  const frame = useCurrentFrame();
  const now = list.filter(([at]) => at <= frame).pop();
  if (!now) return null;
  const [at, text, fill = INK] = now, f = frame - at;
  const ems = [...text].reduce((sum, c) => sum + ("%MW".includes(c) ? 0.95 : " 1I".includes(c) ? 0.36 : 0.66), 0);
  const size = Math.min(210, 850 / ems), width = ems * size + 125;
  return (
    <g transform={`translate(${[-46, -14][f] ?? 0} ${y}) rotate(-3)`}>
      <rect x={-60} y={-size * 0.62} width={width + 60} height={size * 1.24} fill={fill} />
      <text x={70} y={size * 0.35} fontSize={size} fontWeight={800} letterSpacing="-0.03em" fill={fill === WHITE ? INK : WHITE}>{text}</text>
    </g>
  );
};
const Note = ({ x = 540, y, size = 40, anchor = "middle", fill = INK, children }: { x?: number; y: number; size?: number; anchor?: "start" | "middle" | "end"; fill?: string; children: ReactNode }) =>
  <text x={x} y={y} fontSize={size} fontWeight={800} textAnchor={anchor} fill={fill}>{children}</text>;

/** An open laptop, centred on its screen. `w` is the width of the screen. */
const Laptop = ({ x, y, w, children }: { x: number; y: number; w: number; children?: ReactNode }) => {
  const h = w * 0.64;
  return <g transform={`translate(${x} ${y})`}>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={w * 0.05} fill={INK} />
    <path d={`M${-w * 0.5} ${h / 2 + w * 0.02} H${w * 0.5} L${w * 0.58} ${h / 2 + w * 0.1} H${-w * 0.58} Z`} fill={INK} />
    {children}
  </g>;
};
/** The pins around a square chip. */
const Chip = ({ x, y, w, children }: { x: number; y: number; w: number; children?: ReactNode }) => (
  <g transform={`translate(${x} ${y})`}>
    {range(9).map((i) => { const t = (-0.4 + i * 0.1) * w, s = w * 0.035; return <g key={i} fill={INK}>
      <rect x={t - s / 2} y={-w * 0.56} width={s} height={w * 1.12} /><rect x={-w * 0.56} y={t - s / 2} width={w * 1.12} height={s} />
    </g>; })}
    <rect x={-w / 2} y={-w / 2} width={w} height={w} rx={w * 0.05} fill={VIOLET} />
    {children}
  </g>
);

/** 288 squares, one per gigabyte: first on one chip, then shared out over 36 laptops, eight each. */
const Squares = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const go = cue("36") - 8, apart = p(go, 16);
  return (
    <Canvas>
      <g opacity={1 - apart}><Chip x={540} y={860} w={700} /></g>
      <g opacity={apart}>{range(36).map((i) => <Laptop key={i} x={140 + (i % 6) * 160} y={515 + Math.floor(i / 6) * 138} w={118} />)}</g>
      {range(288).map((i) => {
        const k = p(go + (i % 8), 20), L = Math.floor(i / 8), j = i % 8;
        const x0 = 540 + ((i % 18) - 8.5) * 36, y0 = 860 + (Math.floor(i / 18) - 7.5) * 40;
        const x1 = 140 + (L % 6) * 160 + ((j % 4) - 1.5) * 25, y1 = 515 + Math.floor(L / 6) * 138 + (Math.floor(j / 4) - 0.5) * 28;
        const s = lerp(28, 19, k) * (1 + 0.1 * Math.sin(frame / 4 - (i % 18) * 0.5 - Math.floor(i / 18) * 0.4));
        return <rect key={i} x={lerp(x0, x1, k) - s / 2} y={lerp(y0, y1, k) - s / 2} width={s} height={s} rx={3} fill={LIME} />;
      })}
      <Cuts y={320} list={[[0, "1 AI CHIP", VIOLET], [cue("36"), "36 LAPTOPS"]]} />
      <Note y={1295} size={36}>1 square = 1 GB. Nvidia Rubin, 288 GB</Note>
    </Canvas>
  );
};

const Eight = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const y24 = cue("2024"), six = cue("16"), last = cue("Last"), eight = cue("8");
  return (
    <Canvas>
      <Cuts list={[[0, "BASIC IS BACK"], [y24, "2024"], [six, "16 GB", VIOLET], [last, "LAST YEAR"], [eight, "8 GB", VIOLET]]} />
      <Laptop x={540} y={835} w={800}>
        {range(16).map((i) => {
          const upper = i < 8, c = i % 4, r = Math.floor(i / 4), s = 104;
          const arrive = upper ? p(y24 + 4 + i * 2, 10) : 1, f = Math.max(0, frame - eight - (i % 4) * 2);
          const fall = upper ? f * f * 2.2 : 0;
          return fall > 1300 ? null : <rect key={i} x={-s / 2} y={-s / 2} width={s} height={s} rx={12} fill={upper ? LIME : WHITE}
            transform={`translate(${(c - 1.5) * 150 + (upper ? f * (c - 1.5) * 4 : 0)} ${(r - 1.5) * 118 + fall}) rotate(${upper ? f * (c - 1.5) * 3 : 0}) scale(${arrive * (1 + 0.05 * Math.sin(frame / 6 + i))})`} />;
        })}
      </Laptop>
      <Note y={1275} size={44}>{frame < y24 ? "1 square = 1 GB" : frame < eight ? "the minimum in every Mac" : "the new budget MacBook"}</Note>
    </Canvas>
  );
};

/** One thin chip lying flat, seen from above at an angle. */
const Slab = ({ y, fill, edge }: { y: number; fill: string; edge: string }) => (
  <g transform={`translate(540 ${y})`}>
    <path d="M-330 0 L0 110 L330 0 V24 L0 134 L-330 24 Z" fill={edge} />
    <path d="M0 -110 L330 0 L0 110 L-330 0 Z" fill={fill} stroke={edge} strokeWidth={4} />
  </g>
);
const Stack = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const ai = cue("AI"), fast = cue("fast"), stacked = cue("stacked"), twelve = cue("12"), wired = cue("wired");
  const layers = range(12).filter((i) => i === 0 || frame >= stacked + i * 3), down = p(wired, 16);
  const base = 1120, step = 46;
  return (
    <Canvas>
      <g opacity={frame < stacked ? 1 : 0}>
        {range(9).map((i) => { const go = frame >= fast - 20 ? 42 : 12, x = ((i * 271 + frame * go) % 1500) - 300; return <rect key={i} x={x} y={560 + i * 52} width={go * 6} height={14} rx={7} fill={i % 2 ? OLIVE : WHITE} />; })}
      </g>
      {layers.map((i) => <Slab key={i} y={base - i * step - (i ? (1 - p(stacked + i * 3, 9)) * 300 : 0) + (frame < stacked ? Math.sin(frame / 8) * 10 - 180 * (1 - p(stacked - 10, 10)) : 0)}
        fill={i % 2 ? "#7B46EA" : VIOLET} edge={INK} />)}
      {frame >= wired && range(7).map((i) => {
        const x = 540 + (i - 3) * 76, top = base - 11 * step + (i % 2 ? 34 : -20), len = 11 * step * down;
        const dot = (frame * 16 + i * 130) % (11 * step);
        return <g key={i}><path d={`M${x} ${top} v${len}`} stroke={WHITE} strokeWidth={10} strokeLinecap="round" />
          {down === 1 && <circle cx={x} cy={top + dot} r={15} fill={LIME} stroke={INK} strokeWidth={4} />}</g>;
      })}
      <Cuts y={310} list={[[0, "WHY?"], [ai, "AI", VIOLET], [fast, "FAST"], [stacked, "STACKED", VIOLET], [twelve, "12 LAYERS"], [wired, "WIRED", VIOLET]]} />
      <Note x={1010} y={1300} size={34} anchor="end">illustration</Note>
    </Canvas>
  );
};

const Silicon = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const room = cue("room"), one = cue("One"), three = cue("three"), ordinary = cue("ordinary"), micron = cue("Micron"), four = cue("four"), five = cue("five");
  const starts = [one, three, three + 5, four, five], s = 172;
  return (
    <Canvas>
      <Cuts list={[[0, "ALL THAT WIRING"], [room, "TAKES ROOM", VIOLET], [one, "1 GIGABYTE"], [three, "3X", VIOLET], [micron, "AND NEXT?"], [four, "NEARLY 4X", VIOLET], [five, "OVER 5X", VIOLET]]} />
      {frame < one ? <g transform="translate(540 850)">
        <rect x={-370} y={-370} width={740} height={740} rx={30} fill={INK} />
        {/* Memory gives way in the middle to the holes that the wiring goes through. */}
        {range(4).map((i) => { const k = p(room - 12, 18), h = lerp(330, 220, k); return <rect key={i} x={i % 2 ? 15 : -345} y={i < 2 ? -345 : 345 - h} width={330} height={h} rx={14} fill={VIOLET} />; })}
        {range(36).map((i) => <circle key={i} cx={((i % 12) - 5.5) * 58} cy={(Math.floor(i / 12) - 1) * 66} r={p(room - 10 + (i % 12), 8) * (18 + 2 * Math.sin(frame / 4 + i))} fill={WHITE} />)}
      </g> : <>
        <Note x={70} y={590} size={50} anchor="start">ordinary memory</Note>
        <rect x={70} y={620} width={s} height={s} rx={14} fill={INK} opacity={frame >= ordinary ? 1 : 0.55} />
        <Note x={70} y={930} size={50} anchor="start" fill={VIOLET}>AI memory</Note>
        {starts.map((at, i) => { const k = p(at, 10); return <g key={i}>
          <rect x={70 + i * 190} y={960} width={s} height={s} rx={14} fill="none" stroke={OLIVE} strokeWidth={5} strokeDasharray="14 12" strokeDashoffset={-frame} />
          <rect x={70 + i * 190 + s * (1 - k) / 2} y={960 + s * (1 - k) / 2} width={s * k} height={s * k} rx={14} fill={i < 3 ? VIOLET : "#8E5CF0"} />
        </g>; })}
        <Note x={70} y={1215} size={40} anchor="start">silicon needed for the same gigabyte</Note>
      </>}
    </Canvas>
  );
};

/** A slice of a disc between two shares of the whole, clockwise from the top. */
const slice = (a: number, b: number, r: number) => {
  const q = (t: number) => `${r * Math.sin(t * 2 * Math.PI)} ${-r * Math.cos(t * 2 * Math.PI)}`;
  return `M0 0 L${q(a)} A${r} ${r} 0 ${b - a > 0.5 ? 1 : 0} 1 ${q(b)} Z`;
};
const Wafer = ({ x, y, r, turn }: { x: number; y: number; r: number; turn: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn})`}>
    <circle r={r} fill={WHITE} stroke={INK} strokeWidth={8} />
    {range(49).map((i) => { const c = (i % 7) - 3, w = Math.floor(i / 7) - 3, g = r / 4; return Math.hypot(Math.abs(c) + 0.5, Math.abs(w) + 0.5) * g > r * 0.96 ? null :
      <rect key={i} x={c * g - g * 0.43} y={w * g - g * 0.43} width={g * 0.86} height={g * 0.86} rx={3} fill={VIOLET} />; })}
  </g>
);
const Three = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const three = cue("three"), ninety = cue("90"), silicon = cue("silicon"), ai = cue("AI"), cant = cue("can't");
  if (frame < silicon - 4) {
    const open = p(0, 26);
    return (
      <Canvas>
        <g transform={`translate(540 870) scale(${1 + 0.012 * Math.sin(frame / 7)})`}>
          <circle r={360} fill={WHITE} stroke={INK} strokeWidth={10} />
          {([[0, 0.38, VIOLET], [0.38, 0.67, INK], [0.67, 0.88, "#8E5CF0"]] as const).map(([a, b, c], i) =>
            <path key={i} d={slice(a * open, b * open, 360)} fill={c} stroke={LIME} strokeWidth={10} strokeLinejoin="round" />)}
          {([[0.19, "38%"], [0.525, "29%"], [0.775, "21%"]] as const).map(([m, t], i) =>
            <text key={i} x={215 * Math.sin(m * 2 * Math.PI)} y={-215 * Math.cos(m * 2 * Math.PI) + 24} fontSize={70} fontWeight={800} textAnchor="middle" fill={WHITE} opacity={p(20 + i * 5, 8)}>{t}</text>)}
        </g>
        <Cuts y={320} list={[[0, "JUST"], [three, "3 COMPANIES"], [ninety, "88%", VIOLET]]} />
        <Note y={1295} size={36}>share of DRAM sales, July to September 2026</Note>
      </Canvas>
    );
  }
  const k = p(ai - 10, 18), shake = frame >= cant && frame < cant + 16 ? Math.sin(frame * 2) * 9 : 0;
  return (
    <Canvas>
      <path d="M540 640 C540 840 290 780 290 960" fill="none" stroke={INK} strokeWidth={16} strokeDasharray="30 20" strokeDashoffset={-frame * 3} />
      <path d="M540 640 C540 840 790 780 790 900" fill="none" stroke={OLIVE} strokeWidth={16} strokeDasharray="30 20" />
      <Chip x={290} y={1060} w={330} />
      <g transform={`translate(${shake} 0)`}>
        <Laptop x={790} y={1060} w={370}><circle r={88} fill="none" stroke={WHITE} strokeWidth={8} strokeDasharray="22 16" strokeDashoffset={-frame} /></Laptop>
        {frame >= cant && <path d="M730 750 L850 870 M850 750 L730 870" stroke={VIOLET} strokeWidth={30} strokeLinecap="round" />}
      </g>
      <Wafer x={lerp(540, 290, k)} y={lerp(620, 1060, k)} r={lerp(150, 125, k)} turn={frame * 2} />
      <Cuts y={310} list={[[0, "1 SLICE"], [ai, "TO AI", VIOLET], [cant, "NOT HERE"]]} />
    </Canvas>
  );
};

/** A price tag that hops up a staircase, then finds a long flat step. */
const Flat = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const prices = cue("prices"), stopped = cue("stopped"), but = cue("But"), down = cue("down");
  const hop = Math.max(8, Math.floor((stopped - 6) / 4)), n = Math.min(4, Math.floor(frame / hop)), t = n < 4 ? (frame % hop) / hop : 0;
  const walk = p(stopped + 2, 34), x = n < 4 ? 130 + (n + t) * 125 : 630 + 230 * walk;
  const ground = n < 4 ? 1130 - (n + t) * 85 : 790, y = ground - Math.sin(t * Math.PI) * 90;
  return (
    <Canvas>
      <path d={`M0 1290 V1130 H192 ${range(4).map((i) => `V${1045 - i * 85} H${i === 3 ? 1080 : 317 + i * 125}`).join(" ")} V1290 Z`} fill={INK} />
      {frame >= stopped && <path d="M600 840 H1040" stroke={LIME} strokeWidth={14} strokeDasharray="34 22" strokeDashoffset={-frame * 2} />}
      <g transform={`translate(${x} ${y}) rotate(${Math.sin(frame / 6) * 5})`}>
        <path d="M-72 0 V-130 L0 -196 L72 -130 V0 Z" fill={VIOLET} stroke={WHITE} strokeWidth={8} strokeLinejoin="round" />
        <circle cy={-142} r={13} fill={WHITE} />
        <text y={-26} fontSize={92} fontWeight={800} textAnchor="middle" fill={WHITE}>$</text>
      </g>
      <Cuts y={320} list={[[0, "DECEMBER"], [prices, "PRICES"], [stopped, "FLAT", VIOLET], [but, "BUT"], [down, "NOT DOWN"]]} />
      <Note x={1030} y={1265} size={34} anchor="end" fill={WHITE}>illustration</Note>
    </Canvas>
  );
};

const Paddle = ({ x, y, tilt, fill, text }: { x: number; y: number; tilt: number; fill: string; text: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
    <rect x={-15} y={60} width={30} height={260} rx={12} fill={INK} />
    <circle r={120} fill={fill} stroke={INK} strokeWidth={10} />
    <text y={25} fontSize={72} fontWeight={800} textAnchor="middle" fill={fill === WHITE ? INK : WHITE}>{text}</text>
  </g>
);
const Phone = () => <g><rect x={-52} y={-190} width={104} height={190} rx={18} fill={INK} /><rect x={-40} y={-172} width={80} height={148} rx={6} fill={WHITE} /></g>;
const Tv = () => <g><path d="M-60 0 L-40 -40 M60 0 L40 -40" stroke={INK} strokeWidth={14} strokeLinecap="round" /><rect x={-125} y={-190} width={250} height={152} rx={12} fill={INK} /><rect x={-111} y={-176} width={222} height={124} rx={4} fill={WHITE} /></g>;
const Pad = () => <g><path d="M-70 -130 H70 C120 -130 130 -10 100 -4 C75 0 62 -46 40 -46 H-40 C-62 -46 -75 0 -100 -4 C-130 -10 -120 -130 -70 -130 Z" fill={INK} /><path d="M-62 -108 V-68 M-82 -88 H-42" stroke={WHITE} strokeWidth={13} /><circle cx={50} cy={-76} r={10} fill={WHITE} /><circle cx={74} cy={-100} r={10} fill={WHITE} /></g>;
const Outbid = () => {
  const cue = useCue(), p = useProgress(), frame = useCurrentFrame();
  const behind = cue("behind"), out = cue("outbid"), sub = cue("Subscribe"), line = cue("line"), use = cue("use");
  if (frame >= sub) {
    const bob = (i: number) => -Math.abs(Math.sin(frame / 7 + i)) * 22, come = (1 - p(sub, 22)) * 700;
    return (
      <Canvas>
        <text x={540} y={460} fontSize={200 * (frame - sub < 2 ? 1.06 : 1)} fontWeight={800} textAnchor="middle" letterSpacing="-0.04em" fill={VIOLET}>Subscribe</text>
        <Note y={570} size={56}>{frame >= use ? "the things you use" : "who else is in line?"}</Note>
        <rect x={0} y={1130} width={1080} height={18} fill={INK} />
        <Chip x={175} y={980} w={230}><text y={34} fontSize={100} fontWeight={800} textAnchor="middle" fill={WHITE}>AI</text></Chip>
        <g transform={`translate(${come} 0)`}>
          <g transform={`translate(400 ${1130 + bob(0)})`}><Phone /></g>
          <g transform={`translate(615 ${1130 + bob(1)})`}><Tv /></g>
          <g transform={`translate(885 ${1130 + bob(2)})`}><Pad /></g>
        </g>
        {frame >= line && <path d={`M960 1215 H${lerp(960, 330, p(line, 16))}`} stroke={VIOLET} strokeWidth={16} strokeLinecap="round" strokeDasharray="36 26" strokeDashoffset={-frame * 3} />}
      </Canvas>
    );
  }
  const up = p(out - 6, 10), wave = Math.sin(frame / 5) * 7;
  return (
    <Canvas>
      <Paddle x={300} y={lerp(790, 830, up)} tilt={-8 + wave} fill={WHITE} text="BID" />
      <Paddle x={780} y={lerp(925, 610, up)} tilt={6 - wave * 0.5} fill={VIOLET} text="BID" />
      <Laptop x={300} y={1120} w={360}><path d={frame >= out ? "M-60 50 Q0 0 60 50" : "M-60 30 H60"} stroke={WHITE} strokeWidth={14} fill="none" strokeLinecap="round" /><circle cx={-60} cy={-35} r={14} fill={WHITE} /><circle cx={60} cy={-35} r={14} fill={WHITE} /></Laptop>
      <Chip x={780} y={1090} w={330}><text y={50} fontSize={150} fontWeight={800} textAnchor="middle" fill={WHITE}>AI</text></Chip>
      <Cuts y={320} list={[[0, "YOUR LAPTOP"], [behind, "NOT BEHIND"], [out, "OUTBID", VIOLET]]} />
    </Canvas>
  );
};

export const scenes = [Squares, Eight, Stack, Silicon, Three, Flat, Outbid];
