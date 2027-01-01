import type { ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { Canvas, FONT, useCue, useProgress } from "../../../../src/kit";

const INK = "#1B1A2E", ORANGE = "#EE7A24", DARK = "#B84E10", CREAM = "#FFF6E6", MAROON = "#A3123A", TEAL = "#1F7A78", PALE = "#F8DDB8", GREY = "#B9AFA2", RULE = "#E3D3BA";
// The sheet: 11 columns of 80 by 24 rows of 36.
const X = 126, Y = 340, CW = 80, RH = 36, W = 880, H = 864;
const cx = (c: number) => X + c * CW, ry = (r: number) => Y + r * RH;
const clamp = (v: number) => Math.max(0, Math.min(1, v));

const T = ({ x, y, size, fill = INK, anchor = "middle", weight = 800, children }: {
  x: number; y: number; size: number; fill?: string; anchor?: "start" | "middle" | "end"; weight?: 500 | 800; children: ReactNode;
}) => <text x={x} y={y} fontFamily={FONT} fontSize={size} fontWeight={weight} fill={fill} textAnchor={anchor} dominantBaseline="central">{children}</text>;

/** A merged range, placed by column and row. */
const Cell = ({ c, r, w, h, fill = CREAM, color = INK, size = 52, opacity = 1, children }: {
  c: number; r: number; w: number; h: number; fill?: string; color?: string; size?: number; opacity?: number; children?: ReactNode;
}) => (
  <g opacity={opacity}>
    <rect x={cx(c)} y={ry(r)} width={w * CW} height={h * RH} fill={fill} stroke={INK} strokeWidth={3} />
    {children != null && <T x={cx(c + w / 2)} y={ry(r + h / 2) + 3} size={size} fill={color}>{children}</T>}
  </g>
);

const Select = ({ c, r, w, h }: { c: number; r: number; w: number; h: number }) => {
  const frame = useCurrentFrame();
  return <g>
    <rect x={cx(c)} y={ry(r)} width={w * CW} height={h * RH} fill="none" stroke={MAROON} strokeWidth={9} strokeDasharray="24 12" strokeDashoffset={-frame * 1.5} />
    <rect x={cx(c + w) - 11} y={ry(r + h) - 11} width={22} height={22} fill={MAROON} stroke={CREAM} strokeWidth={4} />
  </g>;
};

/** A basketball rasterised into small wide cells; `turn` slides the seams. */
const Ball = ({ x, y, R, turn = 0 }: { x: number; y: number; R: number; turn?: number }) => {
  const w = R / 6, h = R / 9, out = [];
  for (let j = -9; j < 9; j++) for (let i = -6; i < 6; i++) {
    const u = (i + 0.5) / 6, v = (j + 0.5) / 9;
    if (u * u + v * v > 1) continue;
    const a = u * Math.cos(turn) - v * Math.sin(turn), b = u * Math.sin(turn) + v * Math.cos(turn);
    const seam = Math.abs(a) < 0.075 || Math.abs(b) < 0.075 || Math.abs(Math.hypot(a - 1.15, b) - 0.75) < 0.07 || Math.abs(Math.hypot(a + 1.15, b) - 0.75) < 0.07;
    out.push(<rect key={`${i},${j}`} x={x + i * w} y={y + j * h} width={w} height={h} fill={seam ? INK : u + v > 0.55 ? DARK : ORANGE} stroke={INK} strokeOpacity={0.25} strokeWidth={1.2} />);
  }
  return <g>{out}</g>;
};

/** Generic sheet window: formula bar on top, sheet tabs at the foot. */
const Sheet = ({ name, formula, tab, children }: { name: string; formula: string; tab: number; children: ReactNode }) => {
  const frame = useCurrentFrame();
  return (
    <Canvas>
      <defs><clipPath id="sheet"><rect x={X} y={Y} width={W} height={H} /></clipPath></defs>
      <rect x={74} y={204} width={932} height={1068} rx={18} fill={INK} />
      <rect x={92} y={222} width={130} height={64} rx={8} fill={ORANGE} />
      <T x={157} y={256} size={38}>{name}</T>
      <rect x={236} y={222} width={752} height={64} rx={8} fill={CREAM} />
      <T x={256} y={256} size={40} anchor="start" weight={500}>{"=" + formula.slice(0, 2 + Math.floor(frame * 0.9))}{frame % 24 < 13 ? "|" : ""}</T>
      <rect x={X} y={Y} width={W} height={H} fill={CREAM} />
      {Array.from({ length: 11 }, (_, i) => <T key={i} x={cx(i + 0.5)} y={316} size={26} weight={500} fill={PALE}>{"ABCDEFGHIJK"[i]}</T>)}
      {Array.from({ length: 24 }, (_, i) => <T key={i} x={100} y={ry(i + 0.5)} size={22} weight={500} fill={PALE}>{i + 1}</T>)}
      <g clipPath="url(#sheet)">
        {Array.from({ length: 10 }, (_, i) => <line key={i} x1={cx(i + 1)} x2={cx(i + 1)} y1={Y} y2={Y + H} stroke={RULE} strokeWidth={2} />)}
        {Array.from({ length: 23 }, (_, i) => <line key={i} x1={X} x2={X + W} y1={ry(i + 1)} y2={ry(i + 1)} stroke={RULE} strokeWidth={2} />)}
        {children}
      </g>
      {["team", "merger", "choice", "deal", "TV", "payments", "lesson"].map((t, i) => <g key={t}>
        <rect x={X + i * 126} y={1210} width={120} height={50} rx={6} fill={i === tab ? ORANGE : "#37355A"} />
        <T x={X + i * 126 + 60} y={1236} size={i === 5 ? 24 : 27} weight={i === tab ? 800 : 500} fill={i === tab ? INK : PALE}>{t}</T>
      </g>)}
    </Canvas>
  );
};

/** A ball bounces over an empty record; then the money is entered. */
const Opening = () => {
  const frame = useCurrentFrame(), cue = useCue();
  const t = (frame / 26) % 1, hop = 4 * t * (1 - t);
  const at = cue("300"), n = Math.round(clamp((frame - at + 4) / 22) * 300);
  return (
    <Sheet name="A1" formula="a team with no games" tab={0}>
      <rect x={cx(3.7) + hop * 25} y={ry(12.4)} width={3.6 * CW - hop * 50} height={RH * 0.6} fill={GREY} opacity={0.7} />
      <Ball x={cx(5.5)} y={ry(8.4) - hop * 130} R={145} turn={Math.sin(frame / 20) * 0.2} />
      <Cell c={0} r={13} w={7} h={5} fill={PALE} size={66}>NBA games</Cell>
      <Cell c={7} r={13} w={4} h={5} size={150}>0</Cell>
      <Cell c={0} r={18} w={4} h={6} fill={TEAL} color={CREAM} size={60}>money</Cell>
      <Cell c={4} r={18} w={7} h={6} fill={n ? ORANGE : CREAM} size={132}>{n ? `$${n}M` : "?"}</Cell>
      <Select c={n ? 4 : 7} r={n ? 18 : 13} w={n ? 7 : 4} h={n ? 6 : 5} />
    </Sheet>
  );
};

/** Six rows; four cells move across, two stay. */
const Merger = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const go = cue("four"), left = p(cue("left") - 2, 10);
  const teams = ["Nets", "Nuggets", "Pacers", "Spurs", "Kentucky", "St. Louis"];
  const hit = [0, 0, 0, 0, cue("Kentucky"), cue("Louis")];
  return (
    <Sheet name="B2" formula="move(teams, NBA)" tab={1}>
      <Cell c={0} r={0} w={5} h={4} fill={GREY} size={54}>rival league</Cell>
      <Cell c={6} r={0} w={5} h={4} fill={TEAL} color={CREAM} size={72}>NBA 1976</Cell>
      {teams.map((name, i) => {
        const m = i < 4 ? p(go + i * 6, 16) : 0;
        const lit = i >= 4 && frame >= hit[i] - 2;
        return <g key={name}>
          <rect x={cx(6)} y={ry(5 + i * 3.1)} width={5 * CW} height={2.6 * RH} fill="none" stroke={INK} strokeOpacity={i < 4 ? 0.45 : 0} strokeWidth={3} strokeDasharray="10 8" />
          <Cell c={m * 6} r={5 + i * 3.1} w={5} h={2.6} fill={lit ? MAROON : i < 4 && m > 0.5 ? ORANGE : PALE} color={lit ? CREAM : INK} size={60}>{name}</Cell>
        </g>;
      })}
      <g opacity={left}><T x={cx(8.5)} y={ry(5 + 4 * 3.1 + 2.85)} size={80} fill={MAROON}>left out</T></g>
      <Select c={0} r={17.4} w={5} h={5.7} />
    </Sheet>
  );
};

/** A television set made of cells. */
const Tv = ({ c, r, on }: { c: number; r: number; on: number }) => {
  const frame = useCurrentFrame(), w = CW / 2, h = RH * 0.75;
  return <g>
    <line x1={cx(c) + 4.5 * w} y1={ry(r)} x2={cx(c) + 2.5 * w} y2={ry(r) - 62} stroke={INK} strokeWidth={9} />
    <line x1={cx(c) + 4.5 * w} y1={ry(r)} x2={cx(c) + 6.5 * w} y2={ry(r) - 62} stroke={INK} strokeWidth={9} />
    {Array.from({ length: 72 }, (_, k) => {
      const i = k % 9, j = Math.floor(k / 9), screen = i > 0 && i < 7 && j > 0 && j < 7;
      const glow = (i * 3 + j * 5 + Math.floor(frame / 5)) % 4;
      return <rect key={k} x={cx(c) + i * w} y={ry(r) + j * h} width={w} height={h} stroke={INK} strokeOpacity={0.35} strokeWidth={1.5}
        fill={screen ? (on > 0.5 ? [ORANGE, "#FFC98F", CREAM, "#FFB066"][glow] : "#37355A") : i === 7 && (j === 2 || j === 4) ? CREAM : DARK} />;
    })}
  </g>;
};

/** Two offers side by side. */
const Choice = () => {
  const cue = useCue(), p = useProgress();
  const three = p(cue("3") - 2, 8), cash = p(cue("cash") - 2, 8), share = p(cue("share") - 2, 10), tv = p(cue("television") - 3, 6), louis = p(cue("Louis") - 6, 8);
  return (
    <Sheet name="C3" formula="compare(offers)" tab={2}>
      <Cell c={0} r={0} w={5} h={4} fill={GREY} size={66}>Kentucky</Cell>
      <Cell c={6} r={0} w={5} h={4} fill={MAROON} color={CREAM} size={66}>St. Louis</Cell>
      <Cell c={0} r={5} w={5} h={9} fill={three > 0 ? ORANGE : CREAM} size={150}>{three > 0 ? "$3M" : "?"}</Cell>
      <Cell c={0} r={14} w={5} h={4} fill={PALE} size={60}>paid once</Cell>
      <Cell c={6} r={5} w={5} h={3.5} fill={cash > 0 ? ORANGE : CREAM} size={62}>{cash > 0 ? "some cash" : "?"}</Cell>
      <g opacity={share}><T x={cx(8.5)} y={ry(10) + 4} size={90} fill={MAROON}>+ TV</T></g>
      <g opacity={0.35 + 0.65 * share}><Tv c={6.25} r={14} on={tv} /></g>
      <Cell c={0} r={20} w={5} h={4} fill={PALE} size={60}>the end</Cell>
      <Cell c={6} r={20.8} w={5} h={3.2} fill={tv > 0 ? TEAL : CREAM} color={CREAM} size={54}>{tv > 0 ? "a share of it" : ""}</Cell>
      {louis < 0.5 ? <Select c={0} r={5} w={5} h={9} /> : <Select c={6} r={5} w={5} h={19} />}
    </Sheet>
  );
};

/** Each team's TV money is a row of seven; one cell of each drops into the owners' row. */
const Deal = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const mark = cue("seventh"), drop = cue("TV"), long = p(cue("long") - 3, 10);
  return (
    <Sheet name="D4" formula="TV money / 7" tab={3}>
      <T x={cx(5.5)} y={ry(1.5)} size={52}>TV money, cut in 7</T>
      {["Nets", "Nuggets", "Pacers", "Spurs"].map((name, i) => {
        const r = 3 + i * 3.1;
        return <g key={name}>
          <T x={cx(1.9)} y={ry(r + 1.3)} size={60}>{name}</T>
          {Array.from({ length: 7 }, (_, k) => (frame / 1.5 > k + i) && k < 6 && <Cell key={k} c={4 + k} r={r} w={1} h={2.6} fill={PALE} />)}
          <rect x={cx(10)} y={ry(r)} width={CW} height={2.6 * RH} fill="none" stroke={MAROON} strokeWidth={4} strokeDasharray="8 7" />
        </g>;
      })}
      {[0, 1, 2, 3].map((i) => {
        const m = p(drop + i * 6, 18), r = 3 + i * 3.1, lit = frame >= mark + i * 3;
        return <g key={i}>
          {lit || frame > 10 ? <Cell c={10 - m * (6 - i * 1.7)} r={r + m * (16.4 - r)} w={1 + 0.6 * m} h={2.6} fill={lit ? MAROON : PALE} color={CREAM} size={46}>{lit ? "1/7" : undefined}</Cell> : null}
        </g>;
      })}
      <T x={cx(1.9)} y={ry(17.7)} size={56} fill={MAROON}>St. Louis</T>
      <Cell c={0} r={20} w={4} h={4} fill={PALE} size={54}>end date</Cell>
      <Cell c={4} r={20} w={7} h={4} fill={long > 0 ? ORANGE : CREAM} size={long > 0 ? 76 : 54}>{long > 0 ? "none" : ""}</Cell>
      <Select c={4} r={20} w={7} h={4} />
    </Sheet>
  );
};

/** To scale: one cell is 18.5 million dollars a year, so the later deal is fifty. */
const Growth = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const a = p(cue("20") - 4, 8), b = cue("2008"), end = cue("900") + 6;
  const n = Math.round(clamp((frame - b) / (end - b)) * 50), big = p(cue("900") - 2, 8), base = 20;
  return (
    <Sheet name="E5" formula="TV deal, per year" tab={4}>
      <T x={cx(3)} y={ry(1.4)} size={40} anchor="middle" weight={500}>1 block = $18.5M</T>
      <Cell c={1} r={base - 1.7} w={1} h={1.7} fill={TEAL} />
      {a > 0 && <g opacity={a}><T x={cx(1.9)} y={ry(base - 3.6)} size={80} fill={TEAL}>$18.5M</T></g>}
      {Array.from({ length: n }, (_, i) => <Cell key={i} c={5.5 + (i % 5)} r={base - 1.7 * (1 + Math.floor(i / 5))} w={1} h={1.7} fill={i % 2 ? ORANGE : "#F59A4F"} />)}
      <g opacity={big}>
        <Cell c={5.5} r={base - 11.2} w={5} h={4.2} fill={INK} color={CREAM} size={98}>$925M</Cell>
      </g>
      <line x1={X} x2={X + W} y1={ry(base)} y2={ry(base)} stroke={INK} strokeWidth={6} />
      <T x={cx(1.9)} y={ry(22)} size={80}>1978</T>
      <T x={cx(8)} y={ry(22)} size={80}>2008</T>
      {n === 0 ? <Select c={1} r={base - 1.7} w={1} h={1.7} /> : <Select c={5.5} r={base - 1.7 * Math.ceil(n / 5)} w={5} h={1.7 * Math.ceil(n / 5)} />}
    </Sheet>
  );
};

/** 37 yearly cells fill up; then the two sums, one cell to 10 million dollars. */
const Payments = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const s = cue("money"), e = cue("years") + 4, n = Math.round(clamp((frame - s) / (e - s)) * 37);
  const gone = p(10, 10), five = cue("500"), paid = p(five - 14, 10), m = Math.round(clamp((frame - five + 4) / 24) * 50);
  const ended = p(cue("end") - 2, 8);
  const bar = (count: number, r: number, fill: string) => Array.from({ length: count }, (_, i) =>
    <rect key={i} x={X + 15 + (i % 25) * 34} y={ry(r) + Math.floor(i / 25) * 48} width={34} height={48} fill={fill} stroke={INK} strokeWidth={2} />);
  return (
    <Sheet name="F6" formula="count(years paid)" tab={5}>
      <Cell c={0} r={0} w={11} h={3.4} fill={gone > 0 ? GREY : MAROON} color={gone > 0 ? INK : CREAM} size={60}>{gone > 0 ? "team: closed in 1976" : "team: St. Louis"}</Cell>
      {Array.from({ length: 37 }, (_, i) => <g key={i}>
        <rect x={X + 20 + (i % 10) * 84} y={ry(4) + Math.floor(i / 10) * 68} width={84} height={68} fill={i < n ? TEAL : CREAM} stroke={INK} strokeWidth={2.5} />
        {i < n && <T x={X + 62 + (i % 10) * 84} y={ry(4) + 36 + Math.floor(i / 10) * 68} size={44} fill={CREAM}>$</T>}
      </g>)}
      {n > 0 && <T x={cx(9.35)} y={ry(4) + 240} size={50}>{`${n} yrs`}</T>}
      {n > 20 && <g>
        <T x={X + 15} y={ry(13.3)} size={50} anchor="start">about $300M</T>
        {bar(Math.round(clamp((n - 20) / 17) * 30), 14.3, TEAL)}
      </g>}
      <g opacity={paid}>
        <T x={X + 15} y={ry(18.3)} size={50} anchor="start" fill={MAROON}>2014: $500M more</T>
        {bar(m, 19.3, ORANGE)}
      </g>
      <rect x={cx(0) + 15} y={ry(22.3)} width={0} height={0} />
      <g opacity={ended}><T x={cx(5.5)} y={ry(23)} size={46}>most payments end</T></g>
      {n > 0 && n < 37 && <rect x={X + 20 + ((n - 1) % 10) * 84} y={ry(4) + Math.floor((n - 1) / 10) * 68} width={84} height={68} fill="none" stroke={MAROON} strokeWidth={9} />}
    </Sheet>
  );
};

/** The clause, a shot that drops in, and the invitation painted across the cells. */
const Lesson = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const ever = p(cue("forever") - 2, 8), free = cue("free"), sub = cue("Subscribe");
  const t = clamp((frame - free + 24) / 24), fall = clamp((frame - free) / 14);
  const idle = frame < free - 24 ? Math.abs(Math.sin(frame / 8)) * 50 : 0;
  const bx = cx(1.6) + t * (cx(8.2) - cx(1.6)), by = ry(21) - idle - (ry(21) - ry(13)) * t - 4 * t * (1 - t) * 150 + fall * fall * 260;
  const open = clamp((frame - sub + 4) / 14);
  return (
    <Sheet name="G7" formula="price of forever" tab={6}>
      <Cell c={0} r={0} w={5} h={4.6} fill={PALE} size={66}>lasts</Cell>
      <Cell c={5} r={0} w={6} h={4.6} fill={ever > 0 ? ORANGE : CREAM} size={100}>{ever > 0 ? "forever" : ""}</Cell>
      <Cell c={0} r={4.6} w={5} h={4.6} fill={PALE} size={66}>looks</Cell>
      <Cell c={5} r={4.6} w={6} h={4.6} fill={frame >= free ? TEAL : CREAM} color={CREAM} size={100}>{frame >= free ? "free" : ""}</Cell>
      <Select c={5} r={frame >= free - 4 ? 4.6 : 0} w={6} h={4.6} />
      {open < 1 && <g>
        <Cell c={10} r={10} w={0.5} h={14} fill={INK} />
        <Cell c={9.6} r={10.4} w={0.4} h={6} fill={MAROON} />
        <ellipse cx={cx(8.2)} cy={ry(15)} rx={110} ry={20} fill="none" stroke={DARK} strokeWidth={12} />
        <Ball x={bx} y={by} R={72} turn={Math.sin(frame / 12) * 0.25} />
        <path d={`M ${cx(8.2) - 110} ${ry(15)} A 110 20 0 0 0 ${cx(8.2) + 110} ${ry(15)}`} fill="none" stroke={ORANGE} strokeWidth={13} />
        {Array.from({ length: 6 }, (_, i) => <line key={i} x1={cx(8.2) - 105 + i * 42} y1={ry(15) + 14} x2={cx(8.2) - 65 + i * 26} y2={ry(15) + 135 + fall * 14} stroke={INK} strokeWidth={4} />)}
      </g>}
      {Array.from({ length: 154 }, (_, i) => {
        const c = i % 11, r = Math.floor(i / 11);
        const wave = Math.sin(frame / 9 + c * 0.6 + r * 0.5) > 0.8;
        return open * 24 > c + r && <rect key={i} x={cx(c)} y={ry(10 + r)} width={CW} height={RH} fill={wave && (r < 3 || r > 10) ? ORANGE : MAROON} stroke={INK} strokeOpacity={0.35} strokeWidth={2} />;
      })}
      {open >= 0.9 && <T x={cx(5.5)} y={ry(17)} size={158} fill={CREAM}>Subscribe</T>}
    </Sheet>
  );
};

export const scenes = [Opening, Merger, Choice, Deal, Growth, Payments, Lesson];
