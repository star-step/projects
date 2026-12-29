import type { ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { Canvas, useCue, useProgress, useTiming } from "../../../../src/kit";

const FELT = "#17352F", CREAM = "#FBF4E4", INK = "#2B2118", SAFFRON = "#FFB43A", RED = "#C8362B", SAGE = "#8FB0A5", GREEN = "#2F7D68", LINE = "#D9CCB0";

const T = ({ x, y, size, fill = INK, bold = true, anchor = "middle", o = 1, children }: {
  x: number; y: number; size: number; fill?: string; bold?: boolean; anchor?: "start" | "middle" | "end"; o?: number; children: ReactNode;
}) => (
  <text x={x} y={y} fontSize={size} fill={fill} fontWeight={bold ? 800 : 500} textAnchor={anchor} opacity={o} letterSpacing={size > 90 ? "-0.03em" : 0}>{children}</text>
);

const Pin = ({ x, y, color = RED }: { x: number; y: number; color?: string }) => (
  <g>
    <ellipse cx={x + 9} cy={y + 13} rx={17} ry={11} fill="#000" opacity={0.3} />
    <circle cx={x} cy={y} r={17} fill={color} />
    <circle cx={x - 5} cy={y - 6} r={5} fill="#fff" opacity={0.6} />
  </g>
);

/** Card dropped onto the felt and pinned: `p` goes from 0 (in the air) to 1 (landed). */
const Card = ({ x, y, w, h, p = 1, tilt = 0, fill = CREAM, pin = RED, children }: {
  x: number; y: number; w: number; h: number; p?: number; tilt?: number; fill?: string; pin?: string; children?: ReactNode;
}) => p <= 0 ? null : (
  <g opacity={Math.min(1, p * 2)} transform={`translate(${x + w / 2} ${y - (1 - p) * 90}) rotate(${tilt + (1 - p) * 5})`}>
    <rect x={-w / 2 + 10} y={14 + (1 - p) * 40} width={w} height={h} fill="#000" opacity={0.28} filter="url(#blur)" />
    <rect x={-w / 2} y={0} width={w} height={h} rx={6} fill={fill} />
    <g transform={`translate(${-w / 2} 0)`}>{children}</g>
    <Pin x={0} y={20} color={pin} />
  </g>
);

const Yarn = ({ d, p, color = RED, w = 8 }: { d: string; p: number; color?: string; w?: number }) =>
  p > 0 ? <path d={d} pathLength={1} strokeDasharray="1 2" strokeDashoffset={1 - p} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" /> : null;

/** Clay oil lamp, about 120 wide; (0, 0) is the middle of its rim. */
const Diya = ({ x, y, s = 1, o = 1 }: { x: number; y: number; s?: number; o?: number }) => {
  const f = useCurrentFrame();
  const lick = Math.sin(f / 3.1) * 3 + Math.sin(f / 1.7) * 2;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
      <circle cx={0} cy={-40} r={66 + lick} fill={SAFFRON} opacity={0.22} />
      <path d={`M0 ${-92 - lick * 2} C${26 + lick} -52 24 -8 0 -4 C-24 -8 ${-26 + lick} -52 0 ${-92 - lick * 2} Z`} fill="#F58A1F" />
      <path d={`M0 ${-58 - lick} C12 -36 12 -12 0 -8 C-12 -12 -12 -36 0 ${-58 - lick} Z`} fill="#FFE27A" />
      <path d="M-64 -4 Q0 12 64 -4 Q56 48 0 48 Q-56 48 -64 -4 Z" fill="#A8482B" />
      <path d="M-64 -4 Q0 14 64 -4 Q0 -16 -64 -4 Z" fill="#7C2F1B" />
      <path d="M-40 22 l12 9 l13 -7 l15 8 l15 -8 l13 7 l12 -9" fill="none" stroke={SAFFRON} strokeWidth={5} strokeLinejoin="round" />
    </g>
  );
};

const Board = ({ children }: { children: ReactNode }) => {
  const frame = useCurrentFrame();
  const { frames } = useTiming();
  return (
    <Canvas>
      <defs>
        <filter id="blur" x="-10%" y="-10%" width="120%" height="125%"><feGaussianBlur stdDeviation="10" /></filter>
        <pattern id="felt" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
          <path d="M0 3 H8 M5 10 H13" stroke="#fff" strokeWidth={1.4} opacity={0.05} />
        </pattern>
        <radialGradient id="lamp" cx="0.5" cy="0.36" r="0.75"><stop offset="0" stopColor="#2A5A4F" /><stop offset="1" stopColor={FELT} /></radialGradient>
      </defs>
      <rect width={1080} height={1920} fill="url(#lamp)" />
      <rect width={1080} height={1920} fill="url(#felt)" />
      <rect x={14} y={14} width={1052} height={1892} rx={10} fill="none" stroke="#7A5533" strokeWidth={28} />
      <g transform={`translate(540 740) scale(${1 + 0.018 * frame / frames}) translate(-540 -740)`}>{children}</g>
    </Canvas>
  );
};

/** Growth in percent, bars to scale on a labelled axis. */
const Drop = () => {
  const cue = useCue(), p = useProgress();
  const base = 1130, k = 46;
  const oct = 14.2 * k * (0.35 + 0.65 * p(0, 26)), nov = 2.8 * k * p(cue("28") - 8, 14);
  const lamp = p(cue("festival") - 8, 16);
  return (
    <Board>
      <Card x={80} y={215} w={920} h={1050}>
        <T x={460} y={104} size={58}>India’s industrial growth</T>
        <T x={460} y={154} size={36} bold={false}>percent, against a year earlier</T>
        {[0, 5, 10, 15].map((v) => (
          <g key={v}>
            <line x1={125} x2={870} y1={base - 215 - v * k} y2={base - 215 - v * k} stroke={v ? LINE : INK} strokeWidth={v ? 3 : 6} />
            <T x={105} y={base - 203 - v * k} size={36} bold={false} anchor="end">{v}%</T>
          </g>
        ))}
        <rect x={185} y={base - 215 - oct} width={270} height={oct} fill={GREEN} />
        <rect x={545} y={base - 215 - nov} width={270} height={nov} fill={RED} />
        <T x={320} y={base - 215 - 14.2 * k + 110} size={104} fill="#fff" o={p(cue("142") - 5, 8)}>14.2</T>
        <T x={680} y={base - 215 - 2.8 * k - 28} size={130} fill={RED} o={p(cue("28") - 2, 8)}>2.8</T>
        <T x={320} y={975} size={44}>October</T>
        <T x={680} y={975} size={44}>November</T>
        <T x={320} y={1015} size={32} bold={false}>2026</T>
        <T x={680} y={1015} size={32} bold={false}>2026</T>
      </Card>
      <Diya x={760} y={600 - (1 - lamp) * 120} s={1.35} o={lamp} />
    </Board>
  );
};

const Release = () => {
  const cue = useCue(), p = useProgress();
  const a = p(cue("compares") - 6, 16), b = p(cue("same") - 4, 16), r = p(cue("before") - 4, 12);
  return (
    <Board>
      <Card x={110} y={215} w={860} h={400} p={0.55 + 0.45 * p(0, 14)} tilt={-1.5}>
        <T x={430} y={110} size={50}>Ministry of Statistics, India</T>
        <line x1={60} x2={800} y1={140} y2={140} stroke={INK} strokeWidth={4} />
        <T x={430} y={200} size={40} bold={false}>Index of Industrial Production</T>
        <T x={430} y={320} size={78} fill={RED} o={p(cue("December") - 4, 8)}>28 December 2026</T>
      </Card>
      <Card x={90} y={710} w={400} h={360} p={a} tilt={1}>
        <rect width={400} height={96} rx={6} fill={GREEN} />
        <T x={200} y={78} size={46} fill="#fff">Nov 2026</T>
        <T x={200} y={225} size={116}>117.8</T>
        <T x={200} y={300} size={36} bold={false}>output index</T>
      </Card>
      <Card x={590} y={710} w={400} h={360} p={b} tilt={-1}>
        <rect width={400} height={96} rx={6} fill={SAGE} />
        <T x={200} y={78} size={46}>Nov 2025</T>
        <T x={200} y={225} size={116}>114.6</T>
        <T x={200} y={300} size={36} bold={false}>output index</T>
      </Card>
      <Yarn d="M290 730 Q540 690 790 730" p={b} />
      <T x={540} y={1190} size={110} fill={SAFFRON} o={r}>+2.8%</T>
      <T x={540} y={1250} size={38} fill={CREAM} bold={false} o={a}>index: 2022-23 = 100</T>
    </Board>
  );
};

/** A real month: `first` is the weekday of the 1st, with Monday as 0. */
const Month = ({ name, first, days, mark = 0 }: { name: string; first: number; days: number; mark?: number }) => (
  <g>
    <rect width={440} height={86} rx={6} fill={GREEN} />
    <T x={220} y={72} size={42} fill="#fff">{name}</T>
    {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <T key={i} x={46 + i * 58} y={126} size={28} fill={RED}>{d}</T>)}
    {Array.from({ length: days }, (_, i) => {
      const n = first + i;
      return <T key={i} x={46 + (n % 7) * 58} y={172 + Math.floor(n / 7) * 42} size={30} bold={false} o={mark === i + 1 ? 0 : 1}>{i + 1}</T>;
    })}
  </g>
);

const Switch = () => {
  const cue = useCue(), p = useProgress();
  const l25 = p(cue("Diwali") - 6, 16), l26 = p(cue("November") - 10, 22);
  // 20 October 2025 is a Monday in the fourth row, 8 November 2026 a Sunday in the second.
  const A = [85 + 46, 300 + 172 + 3 * 42 - 10], B = [555 + 46 + 6 * 58, 800 + 172 + 42 - 10];
  // The lamp follows the string down the gap between the calendars.
  const way = l26 * 960, x = way < 70 ? 470 + way : way < 570 ? 540 : way - 30, y = 250 + Math.min(500, Math.max(0, way - 70));
  return (
    <Board>
      <T x={85} y={272} size={64} fill={CREAM} anchor="start">Last year</T>
      <Card x={85} y={300} w={440} h={410} pin={SAFFRON}><Month name="October 2025" first={2} days={31} mark={20} /></Card>
      <Card x={555} y={300} w={440} h={410} pin={SAFFRON}><Month name="November 2025" first={5} days={30} /></Card>
      <T x={85} y={772} size={64} fill={CREAM} anchor="start" o={p(cue("This") - 6, 10)}>This year</T>
      <Card x={85} y={800} w={440} h={410} p={p(cue("This") - 6, 14)} pin={SAFFRON}><Month name="October 2026" first={3} days={31} /></Card>
      <Card x={555} y={800} w={440} h={410} p={p(cue("This") - 2, 14)} pin={SAFFRON}><Month name="November 2026" first={6} days={30} mark={8} /></Card>
      <Yarn d="M470 250 H540 V750 H930" p={l26} />
      <circle cx={A[0]} cy={A[1]} r={25} fill={SAFFRON} opacity={l25} /><T x={A[0]} y={A[1] + 11} size={32}>20</T>
      <circle cx={B[0]} cy={B[1]} r={25} fill={SAFFRON} opacity={l26} /><T x={B[0]} y={B[1] + 11} size={32} o={p(cue("This") - 2, 14)}>8</T>
      <Diya x={470} y={250} s={0.6} o={l25 * (1 - 0.65 * l26)} />
      <Diya x={x} y={y} s={0.6} o={l25} />
    </Board>
  );
};

const Tile = ({ x, y, m, yr, lamp, p }: { x: number; y: number; m: string; yr: string; lamp?: number; p: number }) => (
  <g>
    <Card x={x} y={y} w={300} h={290} p={p} pin={SAFFRON}>
      <rect width={300} height={84} rx={6} fill={yr === "2026" ? GREEN : SAGE} />
      <T x={150} y={72} size={36} fill={yr === "2026" ? "#fff" : INK}>{yr}</T>
      <T x={150} y={140} size={44}>{m}</T>
    </Card>
    {lamp !== undefined && <Diya x={x + 150} y={y + 236} s={0.68} o={lamp} />}
  </g>
);

const Compare = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const one = p(cue("compared") - 8, 16), top = p(cue("brilliant") - 5, 12);
  const two = p(cue("November") - 6, 14), low = p(cue("weak") - 5, 12);
  const sway = Math.sin(f / 14) * 1.2;
  return (
    <Board>
      <T x={85} y={262} size={50} fill={CREAM} anchor="start">October against October</T>
      <Tile x={85} y={300} m="October" yr="2026" p={1} />
      <Tile x={420} y={300} m="October" yr="2025" lamp={p(cue("festival") - 6, 12)} p={one} />
      <Yarn d="M235 320 Q402 296 570 320" p={one} />
      <Card x={750} y={330} w={260} h={220} p={top} tilt={3 + sway} fill={SAFFRON}><T x={130} y={128} size={82}>+14.2</T><T x={130} y={182} size={40} bold={false}>percent</T></Card>
      <T x={85} y={762} size={50} fill={CREAM} anchor="start" o={two}>November against November</T>
      <Tile x={85} y={800} m="November" yr="2026" lamp={p(cue("lost") - 4, 12)} p={two} />
      <Tile x={420} y={800} m="November" yr="2025" p={p(cue("November") + 2, 14)} />
      <Yarn d="M235 820 Q402 796 570 820" p={p(cue("November") + 8, 14)} />
      <Card x={750} y={830} w={260} h={220} p={low} tilt={-3 + sway} fill="#F3C9BE"><T x={130} y={128} size={82} fill={RED}>+2.8</T><T x={130} y={182} size={40} bold={false}>percent</T></Card>
      <T x={385} y={650} size={38} fill={SAFFRON} o={p(cue("festival") - 2, 10)}>holidays in last year’s month</T>
      <T x={385} y={1150} size={38} fill={SAFFRON} o={p(cue("working") - 2, 10)}>holidays in this year’s month</T>
    </Board>
  );
};

/** October and November index levels added up, bars from zero: 111.6 + 114.6 and 127.4 + 117.8. */
const Together = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const x0 = 60, k = 3.1, g = p(0, 24), h = p(cue("together") - 8, 16), mine = p(cue("Mining") - 6, 14);
  const row = (y: number, yr: string, a: number, b: number, c1: string, c2: string, dark: string) => (
    <g>
      <T x={x0} y={y - 16} size={42} anchor="start">{yr}</T>
      <rect x={x0} y={y} width={a * k * g} height={96} fill={c1} />
      <rect x={x0 + a * k + (1 - h) * 40} y={y} width={b * k * g} height={96} fill={c2} opacity={g} />
      <T x={x0 + a * k / 2} y={y + 64} size={46} fill={dark}>Oct {a}</T>
      <T x={x0 + a * k + b * k / 2 + (1 - h) * 40} y={y + 64} size={46} fill={dark}>Nov {b}</T>
    </g>
  );
  const drop = p(cue("shrank") - 4, 18);
  return (
    <Board>
      <Card x={80} y={215} w={920} h={640}>
        <T x={460} y={98} size={50}>Industrial output, two months</T>
        {row(180, "2025", 111.6, 114.6, SAGE, "#B5CCC4", INK)}
        {row(350, "2026", 127.4, 117.8, GREEN, "#3E967E", "#fff")}
        <line x1={x0} x2={x0 + 250 * k} y1={478} y2={478} stroke={INK} strokeWidth={5} />
        {[0, 50, 100, 150, 200, 250].map((v) => (
          <g key={v}><line x1={x0 + v * k} x2={x0 + v * k} y1={478} y2={492} stroke={INK} strokeWidth={4} /><T x={x0 + v * k} y={528} size={32} bold={false}>{v}</T></g>
        ))}
        <T x={460} y={590} size={34} bold={false}>index points added up, 2022-23 = 100</T>
      </Card>
      <T x={540} y={1010} size={150} fill={SAFFRON} o={p(cue("84") - 4, 8) * (1 - p(cue("But") - 6, 8))}>+8.4%</T>
      <T x={540} y={1090} size={50} fill={CREAM} o={p(cue("84") - 2, 8) * (1 - p(cue("But") - 6, 8))}>both months together</T>
      <T x={90} y={945} size={62} fill={SAFFRON} anchor="start" o={p(cue("But"), 10)}>+8.4% together</T>
      <T x={990} y={940} size={44} fill={CREAM} anchor="end" bold={false} o={p(cue("only") - 4, 10)}>but not only Diwali</T>
      <Card x={80} y={985} w={920} h={275} p={mine} fill="#F3E3CF">
        <g transform={`translate(${190 + Math.sin(f / 10) * 8} 78)`}>
          <path d="M-84 46 Q-60 -4 -30 22 Q-6 -24 24 16 Q56 -2 84 46 Z" fill={INK} />
          <path d="M-104 44 H104 L82 122 H-82 Z" fill="#7C6A58" />
          {[-52, 52].map((c) => <g key={c}><circle cx={c} cy={136} r={24} fill={INK} /><circle cx={c} cy={136} r={8} fill={LINE} /></g>)}
        </g>
        <path d="M50 240 H350" stroke={INK} strokeWidth={6} />
        <T x={450} y={112} size={56} anchor="start">Mining</T>
        <T x={450} y={222} size={112} fill={RED} anchor="start" o={p(cue("47") - 4, 8)}>−4.7%</T>
        <Yarn d="M830 90 V206 M796 172 L830 210 L864 172" p={drop} />
      </Card>
    </Board>
  );
};

const Chain = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const bank = p(cue("Reserve") - 6, 14), home = p(cue("feeds") - 6, 14);
  return (
    <Board>
      <Card x={90} y={225} w={560} h={290} p={0.6 + 0.4 * p(0, 14)} tilt={-1.5}>
        <g transform="translate(60 235)">
          <path d="M0 0 V-90 L52 -124 V-90 L104 -124 V-90 L156 -124 V0 Z" fill={GREEN} />
          <rect x={16} y={-160} width={24} height={90} fill={INK} />
          {[24, 72, 120].map((x) => <rect key={x} x={x} y={-56} width={24} height={26} fill={SAFFRON} />)}
          {[0, 1, 2].map((i) => { const t = ((f / 40 + i / 3) % 1); return <circle key={i} cx={28 + t * 26} cy={-166 - t * 26} r={7 + t * 9} fill={SAGE} opacity={0.8 * (1 - t)} />; })}
        </g>
        <T x={395} y={150} size={60}>Growth</T>
        <T x={395} y={220} size={52} o={p(cue("prices") - 6, 10)}>and prices</T>
      </Card>
      <Yarn d="M370 245 C700 230 860 360 700 612" p={bank} />
      <Card x={400} y={590} w={590} h={300} p={bank} tilt={1.2}>
        <g transform="translate(50 240)">
          <path d="M-6 -110 L84 -166 L174 -110 Z" fill={INK} />
          {[8, 52, 96, 140].map((x) => <rect key={x} x={x} y={-102} width={20} height={80} fill={INK} />)}
          <rect x={-8} y={-18} width={184} height={18} fill={INK} />
        </g>
        <T x={410} y={102} size={42}>Reserve Bank</T>
        <T x={410} y={222} size={120} fill={RED} o={p(cue("6") - 4, 8)}>6%</T>
        <T x={410} y={266} size={36} bold={false}>key rate</T>
      </Card>
      <Yarn d="M695 610 C610 530 340 510 350 760 Q352 880 370 982" p={home} />
      <Card x={90} y={960} w={560} h={290} p={home} tilt={-1}>
        <g transform="translate(50 240)">
          <path d="M-8 -84 L78 -164 L164 -84 Z" fill={RED} />
          <rect x={12} y={-86} width={132} height={86} fill={SAFFRON} />
          <rect x={62} y={-56} width={34} height={56} fill={INK} />
        </g>
        <T x={392} y={175} size={50}>Home loans</T>
      </Card>
    </Board>
  );
};

/** The lamp hangs on the string and pulls it down: a picture of the idea, with no data in it. */
const Bend = () => {
  const f = useCurrentFrame(), cue = useCue(), p = useProgress();
  const pull = p(cue("bend") - 8, 20), sub = p(cue("Subscribe") - 6, 14);
  const sag = 60 + pull * 200 + Math.sin(f / 11) * 7;
  const lx = 540 + Math.sin(f / 17) * 5, ly = 330 + sag;
  return (
    <Board>
      <Yarn d={`M120 330 Q330 ${330 + sag * 0.55} ${lx} ${ly} Q750 ${330 + sag * 0.55} 960 330`} p={1} w={10} />
      {[0, 1, 2, 3].map((i) => {
        const left = i < 2, t = i % 2 ? 0.66 : 0.33, u = 1 - t;
        const ax = left ? 120 : 960, cx = left ? 330 : 750, cy = 330 + sag * 0.55;
        const x = u * u * ax + 2 * u * t * cx + t * t * lx, y = u * u * 330 + 2 * u * t * cy + t * t * ly;
        return <g key={i} transform={`translate(${x} ${y})`}><path d="M-38 4 H38 V96 H-38 Z" fill={CREAM} /><rect x={-38} y={4} width={76} height={24} fill={GREEN} /><T x={0} y={82} size={48}>%</T><circle r={9} fill={INK} /></g>;
      })}
      <Pin x={120} y={330} /><Pin x={960} y={330} />
      <path d={`M${lx} ${ly} V${ly + 40}`} stroke={RED} strokeWidth={8} />
      <Diya x={lx} y={ly + 146} s={1.15} />
      <T x={540} y={272} size={34} fill={SAGE} bold={false}>illustration</T>
      <Card x={110} y={880} w={860} h={360} p={sub} tilt={-1.5} fill={SAFFRON}>
        <T x={430} y={190} size={154}>Subscribe</T>
        <T x={430} y={285} size={44} o={p(cue("trace") - 4, 10)}>and see what moved the number</T>
      </Card>
    </Board>
  );
};

export const scenes = [Drop, Release, Switch, Compare, Together, Chain, Bend];
