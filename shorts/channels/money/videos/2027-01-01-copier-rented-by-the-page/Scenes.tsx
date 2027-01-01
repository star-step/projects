import type { ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { Canvas, FONT, useCue, useProgress } from "../../../../src/kit";

const BG = "#12303F", LINE = "#234757", PAPER = "#F6F3EA", INK = "#0B1E28", ORANGE = "#FF9A62", MINT = "#8DE0B8", BLUE = "#4F8FA8", PALE = "#8FB0BD", RED = "#E5533D", SAND = "#D9CDB4", LIGHT = "#E4FF9A";
// The whole canvas is the sheet: 20 columns of 47 by 45 rows of 24, from (70, 200).
const CW = 47, RH = 24;
const cx = (c: number) => 70 + c * CW, ry = (r: number) => 200 + r * RH;
const clamp = (v: number) => Math.max(0, Math.min(1, v));

const T = ({ x, y, size, fill = PAPER, anchor = "middle", weight = 800, children }: {
  x: number; y: number; size: number; fill?: string; anchor?: "start" | "middle" | "end"; weight?: 500 | 800; children: ReactNode;
}) => <text x={x} y={y} fontFamily={FONT} fontSize={size} fontWeight={weight} fill={fill} textAnchor={anchor} dominantBaseline="central">{children}</text>;

const Cell = ({ c, r, w, h, fill = PAPER, color = INK, size = 52, opacity = 1, children }: {
  c: number; r: number; w: number; h: number; fill?: string; color?: string; size?: number; opacity?: number; children?: ReactNode;
}) => (
  <g opacity={opacity}>
    <rect x={cx(c)} y={ry(r)} width={w * CW} height={h * RH} fill={fill} stroke={INK} strokeWidth={3} />
    {children != null && <T x={cx(c + w / 2)} y={ry(r + h / 2) + 3} size={size} fill={color}>{children}</T>}
  </g>
);

const Ants = ({ c, r, w, h }: { c: number; r: number; w: number; h: number }) => {
  const frame = useCurrentFrame();
  return <rect x={cx(c)} y={ry(r)} width={w * CW} height={h * RH} fill="none" stroke={ORANGE} strokeWidth={9} strokeDasharray="22 12" strokeDashoffset={-frame * 1.6} />;
};

/** Grid lines bleed off every edge; there is no window. */
const Sheet = ({ children }: { children: ReactNode }) => (
  <Canvas>
    {Array.from({ length: 24 }, (_, i) => <line key={`c${i}`} x1={cx(i - 2)} x2={cx(i - 2)} y1={0} y2={1920} stroke={LINE} strokeWidth={2} />)}
    {Array.from({ length: 81 }, (_, i) => <line key={`r${i}`} x1={0} x2={1080} y1={ry(i - 9)} y2={ry(i - 9)} stroke={LINE} strokeWidth={2} />)}
    <rect x={0} y={1310} width={1080} height={210} fill={BG} />
    {children}
  </Canvas>
);

// . empty, L lid, G glass, B body, D dark trim, P panel, R red button, M mint button, F foot, S slot
const COPIER = [
  "..LLLLLLL.......",
  "..LLLLLLL.......",
  ".DGGGGGGGDPPPPP.",
  ".DGGGGGGGDPRPMP.",
  "BBBBBBBBBBPPPPPB",
  "BBBBBBBBBBBBBBBB",
  "BBBBBBBBBBBBBBBB",
  "BBBBBBBBBBSSSSSS",
  "BBBBBBBBBBSSSSSS",
  "BBBBBBBBBBBBBBBB",
  "BBBBBBBBBBBBBBBB",
  "DDDDDDDDDDDDDDDD",
  ".FF..........FF.",
];
const FILL: Record<string, string> = { L: BLUE, G: LIGHT, B: SAND, D: "#5C6B70", P: PAPER, R: RED, M: MINT, F: "#33444B", S: INK };
/** The machine as painted cells. A bright bar scans the glass. `s` scales one cell. */
const Copier = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => {
  const frame = useCurrentFrame(), scan = 2 + Math.floor((frame / 3) % 7);
  return <g transform={`translate(${x} ${y}) scale(${s})`}>
    {COPIER.flatMap((row, j) => [...row].map((k, i) => k !== "." && (
      <rect key={`${i},${j}`} x={i * CW} y={j * RH} width={CW} height={RH} stroke={INK} strokeOpacity={0.4} strokeWidth={2}
        fill={k === "G" ? (i === scan ? "#FFFFFF" : Math.abs(i - scan) === 1 ? LIGHT : "#6FA38C") : FILL[k]} />
    )))}
  </g>;
};

/** A sheet of paper with a few typed rows. */
const Page = ({ x, y, w, children }: { x: number; y: number; w: number; children?: ReactNode }) => {
  const h = w * 1.2;
  return <g>
    <rect x={x} y={y} width={w} height={h} fill={PAPER} stroke={INK} strokeWidth={3} />
    {children ?? [0.2, 0.38, 0.56, 0.74].map((t, i) => <rect key={t} x={x + w * 0.16} y={y + h * t} width={w * (i === 3 ? 0.4 : 0.68)} height={h * 0.07} fill={PALE} />)}
  </g>;
};

const Opening = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const no = cue("no") - 2, big = cue("15") - 3, gone = frame >= big;
  return (
    <Sheet>
      {!gone && <g>
        <Cell c={1} r={2} w={18} h={5} fill={BLUE} color={INK} size={62}>the experts' verdict</Cell>
        <Cell c={1} r={7} w={18} h={10} fill={frame >= no ? RED : PAPER} color={PAPER} size={126}>{frame >= no ? "NO FUTURE" : ""}</Cell>
        <Ants c={1} r={7} w={18} h={10} />
      </g>}
      {gone && <g>
        {Array.from({ length: 15 }, (_, i) => p(big + i, 5) > 0 && <Page key={i} x={cx(0.2) + (i % 5) * 98} y={ry(1) + Math.floor(i / 5) * 128 + (1 - p(big + i, 6)) * 60} w={90} />)}
        <g opacity={p(big, 8)}>
          <T x={cx(15.3)} y={ry(6)} size={230} fill={ORANGE}>15×</T>
          <T x={cx(15.3)} y={ry(12.5)} size={64}>the sales</T>
        </g>
      </g>}
      <Copier x={cx(1.4)} y={ry(21)} s={1.13 + Math.sin(frame / 5) * 0.003} />
      {[0, 1].map((i) => { const t = ((frame + i * 20) % 40) / 40; return <g key={i} opacity={t < 0.9 ? 1 : 0}><Page x={cx(15.2) + t * 75} y={ry(29.5) + t * 150} w={100} /></g>; })}
    </Sheet>
  );
};

const Passed = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const go = p(cue("IBM") - 4, 24), back = p(frame ? cue("passed") - 2 : 999, 20), cost = frame >= cue("costly") - 6, said = p(cue("consultants") - 4, 10), pass = frame >= cue("passed") - 2;
  const m = Math.round((go - back) * 9);
  return (
    <Sheet>
      <T x={cx(10)} y={ry(2)} size={100} fill={ORANGE}>1958</T>
      <Cell c={0} r={6} w={7} h={5} fill={MINT} size={70}>Haloid</Cell>
      <Cell c={9} r={5} w={11} h={6} fill={pass ? RED : BLUE} color={pass ? PAPER : INK} size={110}>{pass ? "PASS" : "IBM"}</Cell>
      <Copier x={cx(0.5 + m)} y={ry(13.5) + Math.sin(frame / 6) * 4} s={0.62} />
      <line x1={cx(0)} x2={cx(20)} y1={ry(23)} y2={ry(23)} stroke={PALE} strokeWidth={6} />
      <g opacity={said}>
        <rect x={cx(2)} y={ry(26)} width={16 * CW} height={18 * RH} fill={PAPER} stroke={INK} strokeWidth={4} />
        <T x={cx(3)} y={ry(29)} size={56} fill={INK} anchor="start">Report to IBM</T>
        {[0, 1, 2].map((i) => <rect key={i} x={cx(3)} y={ry(32 + i * 1.6)} width={p(cue("consultants") + i * 5, 14) * (i === 2 ? 8 : 14) * CW} height={13} fill={PALE} />)}
        {cost && <Cell c={3} r={37.5} w={14} h={5} fill={RED} color={PAPER} size={80}>far too costly</Cell>}
      </g>
    </Sheet>
  );
};

/** One block is 100 copies, here and two scenes later. */
const Rent = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const r95 = cue("95") - 2, two = cue("2,000") - 2, n = Math.round(clamp((frame - two) / 26) * 20), inc = frame >= cue("included") - 2;
  return (
    <Sheet>
      <Cell c={0} r={1} w={9} h={5} fill={BLUE} size={58}>each month</Cell>
      <Cell c={9} r={1} w={11} h={5} fill={frame >= 4 ? MINT : PAPER} size={72}>for rent</Cell>
      <Cell c={0} r={6} w={20} h={10} fill={frame >= r95 ? ORANGE : PAPER} size={210}>{frame >= r95 ? "$95" : ""}</Cell>
      {n === 0 && <Ants c={0} r={6} w={20} h={10} />}
      <Copier x={cx(0.3)} y={ry(19)} s={0.6} />
      <T x={cx(15)} y={ry(20.5)} size={48} fill={PALE}>copies</T>
      {[...String(n * 100).padStart(5, "0")].map((d, i) => <Cell key={i} c={10.5 + i * 1.8} r={22} w={1.8} h={4.4} fill={INK} color={PAPER} size={82}>{d}</Cell>)}
      {Array.from({ length: 20 }, (_, i) => <rect key={i} x={cx(i % 10 * 2)} y={ry(30 + Math.floor(i / 10) * 3.5)} width={2 * CW} height={3.5 * RH} fill={i < n ? MINT : "none"} stroke={i < n ? INK : PALE} strokeWidth={3} />)}
      <T x={cx(0)} y={ry(39.3)} size={44} fill={PALE} anchor="start" weight={500}>1 block = 100 copies</T>
      <g opacity={p(cue("included") - 2, 8)}>{inc && <Cell c={12} r={38} w={8} h={5} fill={MINT} size={60}>included</Cell>}</g>
    </Sheet>
  );
};

const Extra = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const start = cue("extra") - 3, k = frame < start ? 0 : 1 + Math.floor((frame - start) / 12), few = frame >= cue("few") - 2;
  const t = k ? ((frame - start) % 12) / 12 : 0;
  return (
    <Sheet>
      <T x={cx(10)} y={ry(2)} size={64}>after the first 2,000</T>
      {[...String(2000 + k).padStart(5, "0")].map((d, i) => <Cell key={i} c={4 + i * 2.4} r={5} w={2.4} h={6} fill={i === 4 ? ORANGE : INK} color={i === 4 ? INK : PAPER} size={120}>{d}</Cell>)}
      <Copier x={cx(0.2)} y={ry(15 + (k ? (1 - t) * 0.25 : 0))} s={0.98} />
      {Array.from({ length: Math.min(k, 9) }, (_, i) => {
        const q = i === k - 1 ? t : 1;
        return <Page key={i} x={cx(12.4) + q * 110 + (i % 3) * 7} y={ry(23) + q * 150 - i * 9} w={150} />;
      })}
      {k > 0 && <Cell c={1} r={32} w={9} h={4.5} fill={BLUE} size={48}>each extra copy</Cell>}
      {few && <g opacity={p(cue("few") - 3, 8)}>
        <Cell c={1} r={36.5} w={9} h={7.5} fill={ORANGE} size={124}>4–5¢</Cell>
      </g>}
    </Sheet>
  );
};

const Everything = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const a = cue("offices"), b = cue("10,000") + 12, n = Math.round(20 + clamp((frame - a) / (b - a)) * 80);
  const ten = frame >= cue("10,000") - 2, rent = p(cue("95") - 4, 8), sum = frame >= cue("400") - 4;
  return (
    <Sheet>
      <T x={cx(0)} y={ry(2.2)} size={100} anchor="start" fill={ten ? ORANGE : PAPER}>{(n * 100).toLocaleString("en-US")}</T>
      <T x={cx(20)} y={ry(2.5)} size={48} anchor="end" fill={PALE}>copies a month</T>
      {Array.from({ length: 100 }, (_, i) => <rect key={i} x={cx((i % 10) * 2)} y={ry(5 + Math.floor(i / 10) * 2)} width={2 * CW} height={2 * RH} fill={i < 20 ? MINT : i < n ? ORANGE : "none"} stroke={i < n ? INK : LINE} strokeWidth={3} />)}
      {ten && <g>
        <Cell c={6} r={5.5} w={8} h={3} fill={INK} color={MINT} size={46}>included</Cell>
        <Cell c={6} r={15} w={8} h={4} fill={INK} color={ORANGE} size={56}>8,000 extra</Cell>
      </g>}
      <g opacity={rent}>
        <Cell c={0} r={27} w={12} h={4} fill={MINT} size={54}>rent</Cell>
        <Cell c={12} r={27} w={8} h={4} size={66}>$95</Cell>
        <Cell c={0} r={31} w={12} h={4} fill={ORANGE} size={54}>8,000 × 4¢</Cell>
        <Cell c={12} r={31} w={8} h={4} size={66}>$320</Cell>
        <Cell c={0} r={35} w={9} h={8} fill={BLUE} size={64}>the bill</Cell>
        <Cell c={9} r={35} w={11} h={8} fill={sum ? LIGHT : PAPER} size={170}>{sum ? "$415" : ""}</Cell>
        <Ants c={9} r={35} w={11} h={8} />
      </g>
    </Sheet>
  );
};

/** Bars to scale: one cell of height is 20 million dollars. */
const Sales = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const name = frame >= cue("Xerox") - 2, s = cue("33") - 3, e = cue("500") - 3, base = 40;
  const bars = [[1959, 33, s], [1961, 66, s + (e - s) * 0.45], [1963, 176, s + (e - s) * 0.72], [1966, 500, e]];
  return (
    <Sheet>
      <Cell c={0} r={1} w={11} h={6} fill={name ? ORANGE : MINT} size={name ? 92 : 84}>{name ? "Xerox" : "Haloid"}</Cell>
      <T x={cx(0)} y={ry(9.5)} size={50} anchor="start" fill={PALE}>sales per year</T>
      {bars.map(([year, v, at], i) => {
        const h = Math.ceil(p(at, i === 3 ? 20 : 12) * v / 20 * 4) / 4, c = i * 5 + 0.5, full = Math.min(h, v / 20);
        return <g key={year}>
          {Array.from({ length: Math.ceil(full) }, (_, j) => { const top = Math.min(j + 1, full); return <rect key={j} x={cx(c)} y={ry(base - top)} width={4 * CW} height={(top - j) * RH} fill={i === 3 ? (j % 2 ? ORANGE : "#FFB489") : j % 2 ? MINT : "#A9EBCB"} stroke={INK} strokeWidth={2} />; })}
          {full > 0 && <T x={i === 3 ? cx(20) : cx(c + 2)} anchor={i === 3 ? "end" : "middle"} y={ry(base - full - 2)} size={i === 3 ? 82 : 66} fill={i === 3 ? ORANGE : PAPER}>{i === 3 ? "$500M+" : `$${v}M`}</T>}
          <T x={cx(c + 2)} y={ry(base + 2.3)} size={60}>{year}</T>
        </g>;
      })}
      <line x1={cx(0)} x2={cx(20)} y1={ry(base)} y2={ry(base)} stroke={PAPER} strokeWidth={6} />
      {frame < s && <Ants c={0} r={1} w={11} h={6} />}
    </Sheet>
  );
};

/** Pages pile up under one button; the last sheet out is the invitation. */
const Lesson = () => {
  const frame = useCurrentFrame(), cue = useCue(), p = useProgress();
  const more = cue("one") - 2, sub = cue("Subscribe") - 3, out = Math.round(p(sub, 22) * 22) / 22, k = frame < more ? 0 : 1 + Math.floor((frame - more) / 7);
  const down = k > 0 && (frame - more) % 7 < 3;
  return (
    <Sheet>
      {frame < sub && <g>
        <Cell c={1} r={1} w={11} h={5} fill={BLUE} size={56}>buy the machine?</Cell>
        <Cell c={12} r={1} w={7} h={5} fill={frame >= 6 ? RED : PAPER} color={PAPER} size={76}>{frame >= 6 ? "no" : ""}</Cell>
        <rect x={cx(1)} y={ry(9.5)} width={18 * CW} height={7 * RH} fill="#B65A2C" stroke={INK} strokeWidth={3} />
        <g transform={`translate(0 ${down ? 14 : 0})`}><Cell c={1} r={8.5} w={18} h={7} fill={k ? ORANGE : PALE} size={100}>1 more copy</Cell></g>
        {Array.from({ length: Math.min(k, 8) }, (_, i) => <Page key={i} x={cx(14.8) + (i % 2) * 10} y={ry(35) - i * 15} w={170} />)}
      </g>}
      {frame >= sub && <g>
        <clipPath id="out"><rect x={0} y={0} width={1080} height={ry(25)} /></clipPath>
        <g clipPath="url(#out)"><g transform={`translate(0 ${(1 - out) * 24 * RH})`}>
          <rect x={cx(0.5)} y={ry(1)} width={19 * CW} height={25 * RH} fill={PAPER} stroke={INK} strokeWidth={4} />
          {[0, 1, 2].map((i) => <rect key={i} x={cx(2)} y={ry(3.5 + i * 2)} width={(i === 2 ? 9 : 16) * CW} height={RH * 0.7} fill={PALE} />)}
          <T x={cx(10)} y={ry(14)} size={160} fill={INK}>Subscribe</T>
          {Array.from({ length: 16 }, (_, i) => <rect key={i} x={cx(2 + i)} y={ry(19)} width={CW} height={RH * 2} fill={Math.floor(frame / 4) % 16 === i ? RED : ORANGE} stroke={INK} strokeWidth={2} />)}
        </g></g>
      </g>}
      <Copier x={frame < sub ? cx(0.3) : cx(1.4)} y={ry(25)} s={frame < sub ? 0.9 : 1.13} />
    </Sheet>
  );
};

export const scenes = [Opening, Passed, Rent, Extra, Everything, Sales, Lesson];
