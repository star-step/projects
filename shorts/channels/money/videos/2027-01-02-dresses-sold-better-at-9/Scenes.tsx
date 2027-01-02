import type { ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { Canvas, FONT, useCue, useProgress } from "../../../../src/kit";

const BG = "#F6B7A9", GRID = "#E9A08F", HEAD = "#E58B78", WHITE = "#FFF8F3", INK = "#1F1747", VIOLET = "#3A1FB0", LILAC = "#C9BCF5", TEAL = "#0E7C7B", RED = "#C22F3D", AMBER = "#FFC145", MUTED = "#7C4250", NOTE = "#FFF0A8";
const HUES = [VIOLET, TEAL, RED, AMBER];
const clamp = (v: number) => Math.max(0, Math.min(1, v));

const T = ({ x, y, size, fill = INK, anchor = "middle", children }: {
  x: number; y: number; size: number; fill?: string; anchor?: "start" | "middle" | "end"; children: ReactNode;
}) => <text x={x} y={y + size * 0.05} fontFamily={FONT} fontSize={size} fontWeight={800} fill={fill} textAnchor={anchor} dominantBaseline="central">{children}</text>;

const Box = ({ x, y, w, h, fill = WHITE, color = INK, size = 60, children }: {
  x: number; y: number; w: number; h: number; fill?: string; color?: string; size?: number; children?: ReactNode;
}) => (
  <g>
    <rect x={x} y={y} width={w} height={h} fill={fill} stroke={INK} strokeWidth={4} />
    {children != null && <T x={x + w / 2} y={y + h / 2} size={size} fill={color}>{children}</T>}
  </g>
);

/** The selected cell: a border of marching dashes with a fill handle. */
const Selected = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }) => {
  const frame = useCurrentFrame();
  return <g>
    <rect x={x} y={y} width={w} height={h} fill="none" stroke={WHITE} strokeWidth={12} />
    <rect x={x} y={y} width={w} height={h} fill="none" stroke={INK} strokeWidth={12} strokeDasharray="26 16" strokeDashoffset={-frame * 2} />
    <rect x={x + w - 13} y={y + h - 13} width={26} height={26} fill={INK} stroke={WHITE} strokeWidth={4} />
  </g>;
};

/** Ten columns of 94, rows of 32, with column letters that light up under the subject. */
const Sheet = ({ lit = [], children }: { lit?: number[]; children: ReactNode }) => (
  <Canvas>
    {Array.from({ length: 13 }, (_, i) => <line key={`c${i}`} x1={70 + (i - 1) * 94} x2={70 + (i - 1) * 94} y1={0} y2={1920} stroke={GRID} strokeWidth={2} />)}
    {Array.from({ length: 61 }, (_, i) => <line key={`r${i}`} x1={0} x2={1080} y1={i * 32} y2={i * 32} stroke={GRID} strokeWidth={2} />)}
    <rect x={0} y={1312} width={1080} height={208} fill={BG} />
    <rect x={0} y={200} width={1080} height={56} fill={HEAD} />
    {Array.from({ length: 10 }, (_, i) => <g key={i}>
      {lit.includes(i) && <rect x={70 + i * 94} y={200} width={94} height={56} fill={INK} />}
      <T x={117 + i * 94} y={228} size={34} fill={lit.includes(i) ? WHITE : INK}>{"ABCDEFGHIJ"[i]}</T>
    </g>)}
    <line x1={0} x2={1080} y1={256} y2={256} stroke={INK} strokeWidth={4} />
    {children}
  </Canvas>
);

/** A dress made of wide cells; `u` is half the width of a cell, and (x, y) the middle of its shoulders. */
const ROWS = [5, 5, 4, 4, 3.5, 3, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8];
const Dress = ({ x, y, u, kind, flip = 1 }: { x: number; y: number; u: number; kind: number; flip?: number }) => {
  const hue = HUES[kind], trim = kind === 3 ? RED : AMBER, h = u * 1.15, rows = kind === 1 ? ROWS.slice(0, 15) : ROWS;
  const bar = (i: number, half: number, fill: string, key: string) => <rect key={key} x={-half * u} y={i * h} width={half * 2 * u} height={h + 0.6} fill={fill} />;
  return <g transform={`translate(${x} ${y}) scale(${flip} 1)`}>
    {[-1, 1].map((s) => <rect key={s} x={s * 3.4 * u - u * 0.6} y={-2 * h} width={u * 1.2} height={2.2 * h} fill={hue} />)}
    {(kind === 2 || kind === 1) && [-1, 1].map((s) => Array.from({ length: kind === 2 ? 8 : 3 }, (_, i) =>
      <rect key={`${s}${i}`} x={s * (5.6 + i * 0.32) * u - u * 0.95} y={i * h} width={u * 1.9} height={h + 0.6} fill={hue} />))}
    {rows.map((half, i) => bar(i, half, i === 5 ? trim : kind === 1 && i % 3 === 1 && i > 6 ? WHITE : hue, `r${i}`))}
    <rect x={-1.8 * u} y={0} width={3.6 * u} height={h * 1.2} fill={BG} />
    {kind === 3 && [8, 11, 14].flatMap((i, k) => [-3.5, 0, 3.5].map((c) => <rect key={`${i}${c}`} x={(c + (k % 2 ? 1.4 : 0) - 0.6) * u} y={i * h} width={1.2 * u} height={h} fill={RED} />))}
    {kind === 2 && bar(rows.length - 1, 8, AMBER, "hem")}
  </g>;
};

/** A shopper's head and shoulders in cells. (x, y) is the chin; s is a cell. */
const Shopper = ({ x, y, s, top, hair = INK, skin = "#C98A64" }: { x: number; y: number; s: number; top: string; hair?: string; skin?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-3} y={-7} width={6} height={2.2} fill={hair} /><rect x={-3.6} y={-6} width={1.4} height={5} fill={hair} /><rect x={2.2} y={-6} width={1.4} height={5} fill={hair} />
    <rect x={-2.3} y={-5} width={4.6} height={5} fill={skin} />
    <rect x={-1.5} y={-3.4} width={0.8} height={0.9} fill={INK} /><rect x={0.7} y={-3.4} width={0.8} height={0.9} fill={INK} />
    <rect x={-1} y={-1.5} width={2} height={0.5} fill={INK} /><rect x={-1} y={-0.05} width={2} height={1.1} fill={skin} />
    <rect x={-4} y={1} width={8} height={4} fill={top} />
  </g>
);

const LOW = [34, 44, 54, 74];

/** The tags go up by five, and the row of sold cells grows from 46 to 66. */
const Opening = () => {
  const frame = useCurrentFrame(), cue = useCue();
  const up = cue("5") - 3, grow = clamp((frame - up) / 16), sold = Math.round(46 + grow * 20), on = frame >= up;
  return (
    <Sheet lit={on ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : []}>
      <rect x={70} y={304} width={940} height={16} fill={INK} />
      {LOW.map((v, i) => {
        const x = 187 + i * 235, sway = Math.round(Math.sin(frame / 7 + i * 1.3) * 3) * 3;
        return <g key={v}>
          <path d={`M${x - 46} 372 L${x} 336 L${x + 46} 372 M${x} 336 V312`} stroke={INK} strokeWidth={8} fill="none" />
          <g transform={`rotate(${sway / 3} ${x} 312)`}><Dress x={x} y={398} u={12.4} kind={i} /></g>
          <Box x={x - 100} y={690} w={200} h={130} fill={on ? AMBER : WHITE} size={on ? 92 : 80}>{`$${on ? v + 5 : v}`}</Box>
        </g>;
      })}
      <T x={70} y={890} size={64} anchor="start">dresses sold</T>
      <T x={1010} y={890} size={110} anchor="end" fill={on ? VIOLET : INK}>{sold}</T>
      {Array.from({ length: 66 }, (_, i) => {
        const full = i < sold, c = i % 11, r = Math.floor(i / 11);
        return <rect key={i} x={70 + c * 85.45} y={960 + r * 54} width={85.45} height={54} fill={full ? (i >= 46 ? VIOLET : LILAC) : WHITE} stroke={INK} strokeWidth={3} />;
      })}
    </Sheet>
  );
};

/** One catalog page, three versions; then the customers are dealt a version at random. */
const Versions = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const three = cue("Three") - 3, mail = cue("mailed") - 4;
  const end = frame >= cue("Same") + 18, hue = [LILAC, AMBER, "#8FD3C8"];
  return (
    <Sheet lit={frame >= three ? [1, 5, 8] : [4, 5]}>
      {[1, 0, 2].map((k) => {
        const open = p(three + k * 2, 14), x = 540 + (k - 1) * 322 * open, s = 1.12 - 0.12 * open;
        return <g key={k} transform={`translate(${x} ${500}) scale(${s})`}>
          <rect x={-136} y={-200} width={272} height={400} fill={INK} />
          <rect x={-146} y={-210} width={272} height={400} fill={WHITE} stroke={INK} strokeWidth={4} />
          <rect x={-146} y={-210} width={272} height={62} fill={hue[k]} stroke={INK} strokeWidth={4} />
          <T x={-10} y={-179} size={38}>{frame >= three ? `version ${k + 1}` : "catalog"}</T>
          <Dress x={-10} y={-98} u={9.6} kind={0} />
          <rect x={-10 - 1.8 * 9.6} y={-98} width={3.6 * 9.6} height={9.6 * 1.38} fill={WHITE} />
          <Box x={-96} y={112} w={172} h={66} fill={end ? hue[k] : WHITE} size={end ? 46 : 38}>{end ? ["− $5", "price", "+ $5"][k] : "price"}</Box>
        </g>;
      })}
      <T x={70} y={776} size={44} anchor="start">customers</T>
      <T x={1010} y={776} size={34} anchor="end" fill={MUTED}>illustration</T>
      {Array.from({ length: 40 }, (_, i) => {
        const c = i % 10, r = Math.floor(i / 10), at = mail + ((i * 17) % 40) * 1.1, got = frame >= at, k = [0, 2, 1, 1, 0, 2, 2, 0, 1, 2, 1, 0][(i * 7 + r) % 12];
        return <g key={i}>
          <rect x={70 + c * 94} y={812 + r * 118} width={94} height={118} fill={got ? (frame < at + 3 ? INK : hue[k]) : WHITE} stroke={INK} strokeWidth={3} />
          <Shopper x={117 + c * 94} y={812 + r * 118 + 68 - (Math.floor((frame + i * 7) / 14) % 2) * 4} s={8.6} top={HUES[i % 3]} hair={i % 4 === 1 ? "#7A3B1E" : INK} skin={["#C98A64", "#8A5638", "#E9B995"][i % 3]} />
        </g>;
      })}
    </Sheet>
  );
};

/** The table of the test: four dresses, three prices each. */
const Table = () => {
  const frame = useCurrentFrame(), cue = useCue();
  const first = [cue("34") - 3, cue("39") - 3, cue("44") - 3], rest = cue("others") - 3;
  const now = frame >= first[2] ? 2 : frame >= first[1] ? 1 : 0;
  const x0 = 295, w = 238.3, y0 = 290, h = 246;
  return (
    <Sheet lit={frame >= rest ? [3, 5, 8] : [[3], [5], [8]][now]}>
      {LOW.map((v, r) => <g key={v}>
        <Box x={70} y={y0 + r * h} w={225} h={h} fill={BG} />
        <Dress x={182} y={y0 + r * h + 42 + (Math.floor((frame + r * 9) / 15) % 2) * 5} u={8.6} kind={r} />
        {[0, 1, 2].map((c) => {
          const at = r === 0 ? first[c] : rest + (r - 1) * 9 + c * 4, on = frame >= at;
          return <Box key={c} x={x0 + c * w} y={y0 + r * h} w={w} h={h} fill={on && frame < at + 3 ? LILAC : WHITE} size={r === 0 ? 98 : 84}>{on ? `$${v + c * 5}` : ""}</Box>;
        })}
      </g>)}
      {frame < rest ? <Selected x={x0 + now * w} y={y0} w={w} h={h} /> : <Selected x={x0} y={y0} w={w * 3} h={h * 4} />}
    </Sheet>
  );
};

/** One cell is one dress sold, six to a row. */
const Result = () => {
  const frame = useCurrentFrame(), cue = useCue();
  const cols = [[46, cue("46") - 12, LILAC, "low price"], [66, cue("66") - 14, VIOLET, "+ $5"], [45, cue("45") - 12, LILAC, "+ $10"]] as const;
  const base = 1196, cw = 48, ch = 64;
  return (
    <Sheet lit={frame >= cols[2][1] ? [7, 8, 9] : frame >= cols[1][1] ? [3, 4, 5, 6] : [0, 1, 2]}>
      <T x={70} y={306} size={40} anchor="start" fill={MUTED}>1 cell = 1 dress sold</T>
      {cols.map(([n, at, fill, label], k) => {
        const x = 70 + k * 326, seen = Math.round(clamp((frame - at) / 14) * n), rows = Math.ceil(seen / 6);
        return <g key={label}>
          {Array.from({ length: 66 }, (_, i) => i < n && <rect key={i} x={x + (i % 6) * cw} y={base - (Math.floor(i / 6) + 1) * ch} width={cw} height={ch} fill={i < seen ? (i >= seen - 2 && seen < n ? AMBER : fill) : "none"} stroke={i < seen ? INK : "none"} strokeWidth={3} />)}
          {seen > 0 && <T x={x + 144} y={base - rows * ch - 66} size={k === 1 ? 150 : 120} fill={k === 1 ? VIOLET : INK}>{seen}</T>}
          <T x={x + 144} y={1248} size={k ? 64 : 56}>{label}</T>
        </g>;
      })}
      <line x1={70} x2={1010} y1={base} y2={base} stroke={INK} strokeWidth={8} />
      {frame < cols[0][1] && <g>{[0, 1, 2, 3].map((i) => <Dress key={i} x={187 + i * 235} y={560 + (Math.floor((frame + i * 6) / 8) % 2) * 10} u={12.4} kind={i} />)}</g>}
    </Sheet>
  );
};

/** The four catalog prices; the last digits light up, and a shopper's cell gets a comment. */
const Nines = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const nine = cue("9") - 3, deal = cue("good") - 4, rise = p(-4, 12);
  return (
    <Sheet lit={frame >= nine ? [5, 6, 7, 8, 9] : []}>
      {[3, 4, 5, 7].map((d, i) => {
        const y = 290 + i * 132, on = frame >= nine + i * 3;
        return <g key={d}>
          <Box x={70} y={y} w={188} h={132} fill={BG} />
          <Dress x={164} y={y + 20} u={4.9} kind={i} />
          <Box x={258} y={y} w={282} h={132} size={112}>{`$${d}`}</Box>
          <Box x={540} y={y} w={470} h={132} fill={on ? AMBER : WHITE} size={on ? 138 : 112}>9</Box>
        </g>;
      })}
      {frame >= nine + 9 && <Selected x={540} y={290} w={470} h={528} />}
      {<g>
        <clipPath id="floor"><rect x={0} y={826} width={1080} height={474} /></clipPath>
        <g clipPath="url(#floor)"><Shopper x={250} y={1145 + Math.round((1 - rise) * 6) * 70 + (Math.floor(frame / 12) % 2) * 5} s={37} top={TEAL} /></g>
      </g>}
      {frame >= deal && <g>
        <path d="M455 1085 L400 1100 L455 1040 Z" fill={INK} />
        <Box x={455} y={910} w={555} h={250} fill={NOTE} size={92}>good deal!</Box>
        <path d="M966 912 H1008 V954 Z" fill={RED} />
      </g>}
    </Sheet>
  );
};

/** A flood of price cells, then two columns to scale: 100 and 118. */
const Grocery = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const count = cue("98") - 4, bars = cue("Those") - 4, high = cue("higher") - 3, pct = cue("18") - 4, sale = cue("sale") - 4;
  const n = Math.round(clamp((frame - count) / 20) * 98), S = 6, base = 1216, h9 = 100 + 18 * p(high, 10);
  const prices = ["2.49", "1.89", "3.00", "0.99", "5.25", "1.19", "4.50", "2.09", "3.79", "0.85", "1.59"];
  return (
    <Sheet lit={frame < bars ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : frame < high ? [0, 1, 2, 3] : [6, 7, 8, 9]}>
      {frame < bars && <g>
        {Array.from({ length: 90 }, (_, i) => {
          const c = i % 5, r = Math.floor(i / 5), v = prices[(i * 7 + Math.floor((frame + i * 3) / 9)) % 11];
          return r > 0 && r < 17 && <g key={i}>
            <rect x={70 + c * 188} y={278 + r * 60} width={188} height={60} fill={(i * 5 + Math.floor(frame / 5)) % 9 === 0 ? LILAC : WHITE} stroke={INK} strokeWidth={2} />
            <T x={164 + c * 188} y={308 + r * 60} size={36} fill={MUTED}>{v}</T>
          </g>;
        })}
        <T x={1010} y={308} size={34} anchor="end" fill={MUTED}>prices shown: illustration</T>
        {frame >= count && <Box x={70} y={578} w={940} h={360} fill={VIOLET} />}
        {frame >= count && <g><T x={540} y={700} size={210} fill={WHITE}>{n}</T><T x={540} y={862} size={92} fill={WHITE}>million prices</T></g>}
        {frame < count && <Box x={70} y={638} w={940} h={180} size={84}>a grocery chain</Box>}
      </g>}
      {frame >= bars && <g>
        <rect x={70} y={base - 100 * S} width={400} height={100 * S} fill={WHITE} stroke={INK} strokeWidth={4} />
        <rect x={610} y={base - h9 * S} width={400} height={h9 * S} fill={AMBER} stroke={INK} strokeWidth={4} />
        {Array.from({ length: 9 }, (_, i) => <g key={i}><line x1={70} x2={470} y1={base - (i + 1) * 60} y2={base - (i + 1) * 60} stroke={GRID} strokeWidth={2} /><line x1={610} x2={1010} y1={base - (i + 1) * 60} y2={base - (i + 1) * 60} stroke="#E09E1E" strokeWidth={2} /></g>)}
        <line x1={40} x2={1040} y1={base - 100 * S} y2={base - 100 * S} stroke={INK} strokeWidth={6} strokeDasharray="20 14" strokeDashoffset={-frame} />
        <T x={270} y={900} size={72}>other</T><T x={270} y={980} size={72}>prices</T>
        <T x={810} y={900} size={72}>ending</T><T x={810} y={980} size={72}>in 9</T>
        <line x1={40} x2={1040} y1={base} y2={base} stroke={INK} strokeWidth={8} />
        {frame >= pct && <g><T x={810} y={330} size={56}>up to</T><T x={810} y={420} size={140} fill={RED}>+18%</T></g>}
        {frame >= sale && <g>
          <Box x={70} y={290} w={430} h={236} fill={TEAL} />
          <T x={285} y={364} size={60} fill={WHITE}>9s on sale:</T><T x={245} y={452} size={82} fill={WHITE}>lower</T>
          <path d={`M420 ${418 + (Math.floor(frame / 6) % 2) * 8} v44 h-20 l32 36 l32 -36 h-20 v-44 Z`} fill={WHITE} />
        </g>}
      </g>}
    </Sheet>
  );
};

const Tag = ({ fill, angle, children }: { fill: string; angle: number; children: ReactNode }) => (
  <g transform={`rotate(${angle} 540 290)`}>
    <path d="M540 256 V400" stroke={INK} strokeWidth={8} />
    <path d="M90 520 L290 380 H790 L990 520 V900 H90 Z" fill={fill} stroke={INK} strokeWidth={8} />
    <circle cx={540} cy={430} r={24} fill={BG} stroke={INK} strokeWidth={8} />
    {children}
  </g>
);

/** The tag whispers; then it turns over, and its back is the invitation. */
const Ending = () => {
  const frame = useCurrentFrame(), cue = useCue();
  const say = cue("whisper") - 2, not = cue("without") - 2, sub = cue("Subscribe") - 4;
  const turn = Math.abs(Math.cos(clamp((frame - sub + 6) / 14) * Math.PI)), back = frame >= sub + 1, angle = Math.sin(frame / 11) * 1.6;
  const small = ["9", "99", "5", "10", "12", "24", "100", "7", "30", "365"];
  return (
    <Sheet lit={back ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : [4, 5]}>
      <g transform={`translate(540 0) scale(${Math.max(0.03, turn)} 1) translate(-540 0)`}>
        {back
          ? <Tag fill={VIOLET} angle={angle}><T x={540} y={690} size={168} fill={WHITE}>Subscribe</T></Tag>
          : <Tag fill={AMBER} angle={angle}><T x={540} y={680} size={290}>.99</T></Tag>}
      </g>
      {!back && frame >= say && <g>
        {[0, 1, 2].map((i) => <path key={i} d={`M${480 - i * 34} ${940 + i * 28} q${60 + i * 34} ${34} ${120 + i * 68} 0`} stroke={INK} strokeWidth={8} fill="none" opacity={(Math.floor(frame / 5) + i) % 3 ? 1 : 0.25} />)}
        <Box x={250} y={1060} w={580} h={180} fill={NOTE} size={112}>bargain</Box>
        <path d="M786 1062 H828 V1104 Z" fill={RED} />
        {frame >= not && <T x={920} y={1150} size={190} fill={RED}>?</T>}
      </g>}
      {back && Array.from({ length: 10 }, (_, i) => {
        const on = Math.floor((frame - sub) / 7) % 10 === i;
        return <Box key={i} x={70 + (i % 5) * 188} y={980 + Math.floor(i / 5) * 136} w={188} h={136} fill={on ? AMBER : WHITE} size={on ? 84 : 66}>{small[i]}</Box>;
      })}
    </Sheet>
  );
};

export const scenes = [Opening, Versions, Table, Result, Nines, Grocery, Ending];
