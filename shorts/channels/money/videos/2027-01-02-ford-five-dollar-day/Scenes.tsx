import type { ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { Canvas, FONT, useCue, useProgress } from "../../../../src/kit";

const BG = "#CFE0C3", GRID = "#B4CAA6", HEAD = "#A9C298", WHITE = "#FBFDF6", INK = "#16201A", BLUE = "#1D3FA8", SKY = "#9DB8F2", RED = "#C93A22", GOLD = "#F2B632", MUTED = "#5E7358", BRICK = "#A8553B", SKIN = "#E3AE84";
// A sheet of 20 columns of 47 by 31 rows of 32, from (70, 290), under its formula bar.
const CW = 47, RH = 32;
const X = (c: number) => 70 + c * CW, Y = (r: number) => 290 + r * RH;
const clamp = (v: number) => Math.max(0, Math.min(1, v));

const T = ({ x, y, size, fill = INK, anchor = "middle", weight = 800, children }: {
  x: number; y: number; size: number; fill?: string; anchor?: "start" | "middle" | "end"; weight?: 500 | 800; children: ReactNode;
}) => <text x={x} y={y} fontFamily={FONT} fontSize={size} fontWeight={weight} fill={fill} textAnchor={anchor} dominantBaseline="central">{children}</text>;

const Cell = ({ c, r, w, h, fill = WHITE, color = INK, size = 48, children }: {
  c: number; r: number; w: number; h: number; fill?: string; color?: string; size?: number; children?: ReactNode;
}) => (
  <g>
    <rect x={X(c)} y={Y(r)} width={w * CW} height={h * RH} fill={fill} stroke={INK} strokeWidth={3} />
    {children != null && <T x={X(c + w / 2)} y={Y(r + h / 2) + 3} size={size} fill={color}>{children}</T>}
  </g>
);

/** The formula bar says what each scene works out, typed letter by letter. */
const Sheet = ({ formula, at = 0, children }: { formula: string; at?: number; children: ReactNode }) => {
  const frame = useCurrentFrame(), n = Math.max(0, Math.floor((frame - at) * 1.1) + 3);
  return (
    <Canvas>
      {Array.from({ length: 25 }, (_, i) => <line key={`c${i}`} x1={X(i - 2)} x2={X(i - 2)} y1={0} y2={1920} stroke={GRID} strokeWidth={2} />)}
      {Array.from({ length: 62 }, (_, i) => <line key={`r${i}`} x1={0} x2={1080} y1={Y(i - 10)} y2={Y(i - 10)} stroke={GRID} strokeWidth={2} />)}
      <rect x={0} y={1305} width={1080} height={215} fill={BG} />
      <rect x={0} y={196} width={1080} height={76} fill={WHITE} stroke={INK} strokeWidth={3} />
      <rect x={0} y={196} width={130} height={76} fill={HEAD} stroke={INK} strokeWidth={3} />
      <T x={85} y={236} size={42}>fx</T>
      <T x={156} y={236} size={42} fill={BLUE} anchor="start">{formula.slice(0, n) + (Math.floor(frame / 8) % 2 ? "|" : "")}</T>
      {children}
    </Canvas>
  );
};

/** A worker in a flat cap, built from blocks. Feet at (x, y), 10 s tall. */
const Worker = ({ x, y, s, shirt = BLUE, walk = false, arm = 0 }: { x: number; y: number; s: number; shirt?: string; walk?: boolean; arm?: number }) => {
  const frame = useCurrentFrame(), k = walk && Math.floor(frame / 4) % 2 ? 1 : 0;
  const b = (bx: number, by: number, w: number, h: number, fill: string) => <rect x={bx * s} y={by * s} width={w * s} height={h * s} fill={fill} />;
  return <g transform={`translate(${x} ${y})`}>
    {b(-1.5, -10, 3, 1, INK)}{b(-1.5, -9, 4, 0.6, INK)}{b(-1.2, -8.4, 2.6, 1.9, SKIN)}
    {b(-2, -6.4, 4, 3.4, shirt)}{b(-2.9, -6.2 + arm, 0.9, 2.6, shirt)}{b(2, -6.2 - arm, 0.9, 2.6, shirt)}
    {b(-1.7 - k * 0.5, -3, 1.4, 3 - k * 0.4, INK)}{b(0.3 + k * 0.5, -3, 1.4, 3, INK)}
  </g>;
};

/** An early car, in cells. */
const CAR = ["....KKKKKKK.....", "....K..K..K.....", "....K..K..K.....", "....K..K..KGKKK.", "..KKKKKKKKKKKKKY", "..KKKKKKKKKKKKK.", ".WWW.KKKKKK.WWW.", "WWGWWKKKKKKWWGWW", ".WWW........WWW."];
const CARFILL: Record<string, string> = { K: INK, G: HEAD, W: "#4A3B2C", Y: GOLD };
const Car = ({ x, y, u, parts = 9 }: { x: number; y: number; u: number; parts?: number }) => (
  <g transform={`translate(${x} ${y})`}>
    {CAR.flatMap((row, j) => j >= 9 - parts ? [...row].map((k, i) => k !== "." && <rect key={`${i},${j}`} x={i * u} y={j * u * 0.9} width={u + 0.5} height={u * 0.9 + 0.5} fill={CARFILL[k]} />) : [])}
  </g>
);

/** One worker drawn is 1,000 people, in both blocks. */
const Opening = () => {
  const frame = useCurrentFrame(), cue = useCue();
  const a = cue("hired") - 4, n = Math.round(8 + clamp((frame - a) / (cue("50,000") + 8 - a)) * 42), jobs = cue("14,000") - 4, m = Math.round(clamp((frame - jobs) / 14) * 14);
  return (
    <Sheet formula="=HIRED(1913)">
      <Cell c={0} r={0.5} w={12} h={4} fill={BLUE} color={WHITE} size={104}>{(n * 1000).toLocaleString("en-US")}</Cell>
      <Cell c={12} r={0.5} w={8} h={4} size={64}>hired</Cell>
      {Array.from({ length: 50 }, (_, i) => i < n && <Worker key={i} x={X(1 + (i % 10) * 2)} y={Y(8 + Math.floor(i / 10) * 3.1) - (frame + i * 5) % 24 / 8} s={8.4} />)}
      <T x={X(0)} y={Y(21.3)} size={40} anchor="start" fill={MUTED}>1 figure = 1,000 people</T>
      <g opacity={frame >= jobs ? 1 : 0.35}>
        <Cell c={0} r={22.5} w={6} h={6.6} fill={GOLD} size={64} />
        <T x={X(3)} y={Y(24.7)} size={70}>14,000</T>
        <T x={X(3)} y={Y(27.1)} size={58}>jobs</T>
        {Array.from({ length: 14 }, (_, i) => <g key={i}>
          <Cell c={6 + (i % 7) * 2} r={22.5 + Math.floor(i / 7) * 3.3} w={2} h={3.3} fill={i < m ? GOLD : WHITE} />
          {i < m && <Worker x={X(7 + (i % 7) * 2)} y={Y(25.6 + Math.floor(i / 7) * 3.3)} s={8.4} shirt={RED} />}
        </g>)}
      </g>
    </Sheet>
  );
};

/** Cars roll past; then the men at the line walk off it, one by one. */
const AssemblyLine = () => {
  const frame = useCurrentFrame(), cue = useCue();
  const go = cue("leaving") - 22, speed = frame * 5, fast = frame >= cue("fast") - 3, dull = frame >= cue("dull") - 3;
  return (
    <Sheet formula="=SPEED(assembly line)" at={cue("assembly")}>
      <Cell c={0} r={0.5} w={8} h={4.5} fill={GOLD} size={110}>1913</Cell>
      <Cell c={8} r={0.5} w={6} h={4.5} fill={fast ? BLUE : WHITE} color={WHITE} size={74}>{fast ? "fast" : ""}</Cell>
      <Cell c={14} r={0.5} w={6} h={4.5} fill={dull ? MUTED : WHITE} color={WHITE} size={74}>{dull ? "dull" : ""}</Cell>
      {[0, 1, 2, 3, 4].map((i) => {
        const t = Math.max(0, frame - go - (4 - i) * 6), home = X(2 + i * 4), gone = t > 0;
        const wx = home + t * 15;
        return wx < 1180 && <Worker key={i} x={wx} y={Y(15.4)} s={21} shirt={i % 2 ? RED : BLUE} walk={gone} arm={gone ? 0 : Math.floor((frame + i * 3) / 4) % 2 * 0.9} />;
      })}
      {[0, 1, 2, 3].map((i) => <Car key={i} x={((speed + i * 440) % 1760) - 420} y={Y(17)} u={21} />)}
      <rect x={0} y={Y(22.4)} width={1080} height={RH * 2.4} fill={INK} />
      {Array.from({ length: 26 }, (_, i) => <rect key={i} x={i * 50 - 100 + (speed % 50)} y={Y(23)} width={26} height={RH * 1.2} fill={GOLD} />)}
      {[1, 6, 11, 16].map((c) => <rect key={c} x={X(c)} y={Y(24.8)} width={CW * 2} height={RH * 6} fill={MUTED} />)}
    </Sheet>
  );
};

/** One job, filled 3.7 times: the last block is cut to seven tenths. */
const Turnover = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const pct = cue("370") - 3, start = cue("every") - 4, end = cue("times") - 4, gap = (end - start) / 3, H = 6.8;
  const hue = [BLUE, RED, GOLD, BLUE];
  return (
    <Sheet formula="=HIRED / JOBS">
      <Cell c={0} r={0.5} w={20} h={6} fill={frame >= pct ? RED : WHITE} color={WHITE} size={176}>{frame >= pct ? `${Math.round((0.2 + p(pct, 16) * 0.8) * 370)}%` : ""}</Cell>
      <Cell c={0} r={7.8} w={9} h={21.5} fill={WHITE} />
      <T x={X(4.5)} y={Y(10)} size={64}>one job</T>
      <rect x={X(1.5)} y={Y(26.5)} width={6 * CW} height={RH * 0.9} fill={INK} />
      {[0, 1, 2, 3].map((i) => {
        const at = start + i * gap, now = frame >= at && (i === 3 || frame < at + gap);
        const into = clamp((frame - at) / 8);
        return now && <Worker key={i} x={X(4.5) - Math.round((1 - into) * 3) * 26} y={Y(26.5)} s={36} shirt={hue[i]} walk={into < 1} />;
      })}
      {frame < start && <Worker x={X(4.5)} y={Y(26.5)} s={36} shirt={MUTED} arm={Math.floor(frame / 8) % 2 * 0.5} />}
      <line x1={X(11)} x2={X(20)} y1={Y(29.2)} y2={Y(29.2)} stroke={INK} strokeWidth={6} />
      {[1, 1, 1, 0.7].map((v, i) => {
        const on = frame >= start + i * gap, h = v * H * 0.84, top = 29.2 - i * H * 0.84 - h;
        return on && <g key={i}>
          <rect x={X(11)} y={Y(top)} width={9 * CW} height={h * RH} fill={hue[i]} stroke={INK} strokeWidth={3} />
          <T x={X(15.5)} y={Y(top + h / 2) + 3} size={68} fill={i === 2 ? INK : WHITE}>{i === 3 ? "70%" : "100%"}</T>
        </g>;
      })}
    </Sheet>
  );
};

/** Columns to scale: one dollar is 4 rows. */
const Pay = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const old = cue("2") - 3, neu = cue("5") - 3, hrs = cue("eight") - 3, not = cue("nine") - 6, base = 23.5, D = 3.7;
  const a = Math.round(p(old, 14) * 2.34 * D * 4) / 4, b = Math.round(p(neu, 12) * 5 * D * 4) / 4;
  const aH = frame >= old + 14 ? 2.34 * D : a, bH = frame >= neu + 12 ? 5 * D : b;
  return (
    <Sheet formula="=PAY(per day) * 2.1" at={cue("double") - 10}>
      <Cell c={0} r={0.5} w={9} h={3.6} fill={GOLD} size={66}>Jan 1914</Cell>
      {frame < old && <g>
        <Cell c={0} r={6} w={20} h={11} fill={frame >= cue("double") - 3 ? BLUE : WHITE} color={frame >= cue("double") - 3 ? WHITE : INK} size={frame >= cue("double") - 3 ? 124 : 104}>{frame >= cue("double") - 3 ? "more than 2×" : "pay per day"}</Cell>
        {[0, 1, 2, 3, 4].map((i) => <Worker key={i} x={X(2 + i * 4)} y={Y(28) - (Math.floor((frame + i * 4) / 8) % 2) * 8} s={27} shirt={i % 2 ? RED : BLUE} />)}
      </g>}
      {frame >= old && <g>
        <rect x={X(1)} y={Y(base - aH)} width={8 * CW} height={aH * RH} fill={SKY} stroke={INK} strokeWidth={3} />
        <rect x={X(11)} y={Y(base - bH)} width={8 * CW} height={bH * RH} fill={BLUE} stroke={INK} strokeWidth={3} />
        {aH > 5 && <T x={X(5)} y={Y(base - aH / 2)} size={108}>$2.34</T>}
        {bH > 10 && <T x={X(15)} y={Y(base - bH / 2)} size={210} fill={WHITE}>$5</T>}
        <line x1={X(0)} x2={X(20)} y1={Y(base)} y2={Y(base)} stroke={INK} strokeWidth={6} />
        <T x={X(5)} y={Y(base + 1.3)} size={46} fill={MUTED}>before</T>
        <T x={X(15)} y={Y(base + 1.3)} size={46} fill={MUTED}>after</T>
        {frame >= hrs && <g>
          {Array.from({ length: 9 }, (_, i) => <Cell key={i} c={1 + i * 8 / 9} r={base + 2.6} w={8 / 9} h={2.2} fill={SKY} size={30}>{i + 1}</Cell>)}
          {Array.from({ length: 9 }, (_, i) => i < 8 ? <Cell key={i} c={11 + i * 8 / 9} r={base + 2.6} w={8 / 9} h={2.2} fill={BLUE} color={WHITE} size={30}>{i + 1}</Cell>
            : frame < not && <Cell key={i} c={11 + i * 8 / 9} r={base + 2.6} w={8 / 9} h={2.2} fill={RED} color={WHITE} size={30}>9</Cell>)}
          <T x={X(5)} y={Y(base + 6.2)} size={54}>9 hours</T>
          <T x={X(15)} y={Y(base + 6.2)} size={54}>8 hours</T>
        </g>}
      </g>}
    </Sheet>
  );
};

/** The five dollars split where the bonus began; an investigator comes to the door. */
const Catch = () => {
  const frame = useCurrentFrame(), cue = useCue();
  const half = cue("half") - 3, bonus = frame >= cue("bonus") - 3, go = cue("investigators") - 6, knock = cue("visited"), ok = cue("qualified") - 4;
  const split = frame >= half ? 0.8 : 0, w = 2.34 / 5 * 19.2, step = clamp((frame - go) / (knock - go));
  return (
    <Sheet formula="=IF(qualified, $5, $2.34)">
      {split === 0 && <Cell c={0} r={0.5} w={20} h={7} fill={BLUE} color={WHITE} size={170}>$5</Cell>}
      {split > 0 && <g>
        <Cell c={0} r={0.5} w={w} h={7} fill={SKY} size={104}>$2.34</Cell>
        <Cell c={w + split} r={0.5} w={19.2 - w} h={7} fill={bonus ? GOLD : BLUE} color={bonus ? INK : WHITE} size={104}>$2.66</Cell>
        <T x={X(w / 2)} y={Y(9)} size={52}>wage</T>
        {bonus && <T x={X(w + split + (19.2 - w) / 2)} y={Y(9)} size={52}>bonus</T>}
      </g>}
      {/* the worker's house */}
      {Array.from({ length: 7 }, (_, i) => <rect key={i} x={X(13.5 - i)} y={Y(11 + i)} width={CW * (1 + i * 2)} height={RH + 1} fill={INK} />)}
      <rect x={X(8.5)} y={Y(18)} width={11 * CW} height={11 * RH} fill={BRICK} />
      {Array.from({ length: 10 }, (_, i) => <line key={i} x1={X(8.5)} x2={X(19.5)} y1={Y(19 + i)} y2={Y(19 + i)} stroke="#8C4430" strokeWidth={3} />)}
      <Cell c={9.7} r={20.5} w={3} h={8.5} fill={"#2F5D46"} />
      <circle cx={X(12.2)} cy={Y(25)} r={8} fill={GOLD} />
      <rect x={X(14.3)} y={Y(20.5)} width={4 * CW} height={4.6 * RH} fill={GOLD} stroke={INK} strokeWidth={6} />
      {frame >= knock && <clipPath id="pane"><rect x={X(14.3)} y={Y(20.5)} width={4 * CW} height={4.6 * RH} /></clipPath>}
      {frame >= knock && <g clipPath="url(#pane)"><Worker x={X(16.3)} y={Y(27.4)} s={20} shirt={RED} /></g>}
      <line x1={X(16.3)} x2={X(16.3)} y1={Y(20.5)} y2={Y(25.1)} stroke={INK} strokeWidth={5} />
      <rect x={0} y={Y(29)} width={1080} height={RH} fill={MUTED} />
      <Worker x={X(-5 + Math.round(step * 12))} y={Y(29)} s={29} shirt={MUTED} walk={step > 0 && step < 1} arm={step === 1 && frame < knock + 24 ? Math.floor(frame / 3) % 2 * 1.3 : 0} />
      {/* the checklist */}
      {frame >= go && <g>
        <Cell c={0} r={10.7} w={5.4} h={7} />
        {[0, 1, 2].map((i) => { const done = frame >= knock + 8 + i * ((ok - knock - 8) / 2); return <g key={i}>
          <rect x={X(0.6)} y={Y(11.7 + i * 2)} width={36} height={36} fill={done ? BLUE : BG} stroke={INK} strokeWidth={3} />
          {done && <path d={`M${X(0.6) + 7} ${Y(11.7 + i * 2) + 18} l8 9 l14 -18`} fill="none" stroke={WHITE} strokeWidth={6} />}
          <rect x={X(2)} y={Y(11.7 + i * 2) + 12} width={(i === 1 ? 2 : 2.8) * CW} height={12} fill={HEAD} />
        </g>; })}
      </g>}
    </Sheet>
  );
};

/** Columns to scale: 370, 54 and 16. */
const Stayed = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const a = cue("54") - 3, b = cue("16") - 3, base = 26.5, S = 21.5 / 370;
  return (
    <Sheet formula="=TURNOVER(by year)">
      {([[1913, 370, -20, RED], [1914, 54, a, GOLD], [1915, 16, b, BLUE]] as const).map(([year, v, at, fill], i) => {
        const h = v * S * p(at, 12), c = i * 7;
        return <g key={year}>
          <rect x={X(c)} y={Y(base - h)} width={6 * CW} height={h * RH} fill={fill} stroke={INK} strokeWidth={3} />
          {frame >= at && <T x={X(c + 3)} y={Y(base - h - 1.9)} size={i ? 112 : 92}>{v}%</T>}
          <T x={X(c + 3)} y={Y(base + 1.9)} size={64}>{year}</T>
        </g>;
      })}
      <line x1={X(0)} x2={X(20)} y1={Y(base)} y2={Y(base)} stroke={INK} strokeWidth={6} />
      {[0, 1, 2, 3, 4].map((i) => frame >= cue("stayed") - 6 + i * 4 && <Worker key={i} x={X(8.2 + i * 2.6)} y={Y(8.5) - (Math.floor((frame + i * 5) / 9) % 2) * 7} s={20} shirt={i % 2 ? RED : BLUE} />)}
      {frame >= cue("stayed") - 6 && <rect x={X(7)} y={Y(8.5)} width={13 * CW} height={RH * 0.6} fill={INK} />}
    </Sheet>
  );
};

/** The two cells swap places in the argument; then the car drives in, pulling the invitation. */
const Lesson = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const quote = cue("finest") - 8, cost = cue("Cutting") - 3, wage = cue("raising") - 3, sub = cue("Subscribe") - 4;
  const roll = p(sub, 26), u = Math.sin(frame / 3) * 2, down = p(cost, 14), up = p(wage, 14);
  const words = ["one of the finest", "cost-cutting moves", "we ever made"];
  return (
    <Sheet formula={frame < sub ? "=COSTS(after the raise)" : "=NEXT(story)"} at={frame < sub ? 0 : sub}>
      {frame < cost && <g>
        <Cell c={0} r={2} w={20} h={19} fill={WHITE} />
        {words.map((w, i) => frame >= quote + i * 16 - 6 && <T key={w} x={X(10)} y={Y(6.5 + i * 4.6)} size={i === 1 ? 88 : 84} fill={i === 1 ? RED : INK}>{w}</T>)}
        {frame < quote - 6 && <T x={X(10)} y={Y(11)} size={88}>Henry Ford:</T>}
        {frame >= quote - 6 && <T x={X(10)} y={Y(19)} size={46} fill={MUTED}>Henry Ford</T>}
        <Car x={X(4) + frame * 0.5} y={Y(22.4) + u * 0.5} u={28} />
      </g>}
      {frame >= cost && frame < sub && <g>
        <Cell c={0} r={1} w={9.5} h={4} fill={RED} color={WHITE} size={76}>costs</Cell>
        <Cell c={10.5} r={1} w={9.5} h={4} fill={BLUE} color={WHITE} size={76}>wages</Cell>
        {Array.from({ length: 10 }, (_, i) => { const w = i < 6 ? 3.5 : 9.5 - (i - 6) * 2; return <rect key={i} opacity={i < Math.round(down * 10) ? 1 : 0} x={X(4.75 - w / 2)} y={Y(7 + i * 2.1)} width={w * CW} height={2.1 * RH} fill={RED} stroke={INK} strokeWidth={3} />; })}
        {Array.from({ length: 10 }, (_, i) => { const w = i < 6 ? 3.5 : 9.5 - (i - 6) * 2; return <rect key={i} opacity={i < Math.round(up * 10) ? 1 : 0} x={X(15.25 - w / 2)} y={Y(25.9 - i * 2.1)} width={w * CW} height={2.1 * RH} fill={BLUE} stroke={INK} strokeWidth={3} />; })}
      </g>}
      {frame >= sub && <g>
        <g transform={`translate(${Math.round((roll - 1) * 24) * CW} 0)`}>
          <Cell c={0} r={2} w={20} h={11} fill={BLUE} color={WHITE} size={166}>Subscribe</Cell>
          {[6, 11].map((c) => <rect key={c} x={X(c)} y={Y(13)} width={CW} height={RH * 2.3} fill={INK} />)}
          <Car x={X(0) + 4} y={Y(13.5) + u} u={58} />
        </g>
        <rect x={0} y={Y(28.2)} width={1080} height={RH * 1.8} fill={MUTED} />
        {Array.from({ length: 9 }, (_, i) => <rect key={i} x={1180 - ((frame * 9 + i * 150) % 1350)} y={Y(28.9)} width={80} height={12} fill={BG} />)}
      </g>}
    </Sheet>
  );
};

export const scenes = [Opening, AssemblyLine, Turnover, Pay, Catch, Stayed, Lesson];
