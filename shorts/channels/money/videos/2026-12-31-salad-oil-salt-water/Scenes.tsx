import type { ReactNode } from "react";
import { useCurrentFrame } from "remotion";
import { Canvas, FONT, useCue, useProgress } from "../../../../src/kit";

const INK = "#14213A", OIL = "#F0A80E", OIL2 = "#F7BE3A", SEA = "#1F7A99", SEA2 = "#2C8FAF", STEEL = "#C9D2D8", PAPER = "#FFFDF4", GRID = "#DFE3DD", RED = "#C2331F", CASH = "#3F8F5B";
// One sheet of 20 x 30 cells for the whole film. The formula bar sits under it, like a waterline.
const X = 120, Y = 244, CW = 44.5, RH = 31, COLS = 20, ROWS = 30, W = CW * COLS, H = RH * ROWS;
const cx = (c: number) => X + c * CW, cy = (r: number) => Y + r * RH;
const clamp = (v: number) => Math.max(0, Math.min(1, v));

const T = ({ x, y, size, fill = INK, anchor = "middle", weight = 800, children }: {
  x: number; y: number; size: number; fill?: string; anchor?: "start" | "middle" | "end"; weight?: 500 | 800; children: ReactNode;
}) => <text x={x} y={y} fontFamily={FONT} fontSize={size} fontWeight={weight} fill={fill} textAnchor={anchor} dominantBaseline="central">{children}</text>;

const Cell = ({ c, r, w = 1, h = 1, fill }: { c: number; r: number; w?: number; h?: number; fill: string }) =>
  <rect x={cx(c)} y={cy(r)} width={w * CW} height={h * RH} fill={fill} stroke={INK} strokeOpacity={0.28} strokeWidth={1.5} />;

const Merged = ({ c, r, w, h, fill = "#FFFFFF", color, size = 50, children }: {
  c: number; r: number; w: number; h: number; fill?: string; color?: string; size?: number; children?: ReactNode;
}) => <g>
  <rect x={cx(c)} y={cy(r)} width={w * CW} height={h * RH} fill={fill} stroke={INK} strokeWidth={3} />
  <T x={cx(c + w / 2)} y={cy(r + h / 2) + 3} size={size} fill={color}>{children}</T>
</g>;

const Sheet = ({ formula, children }: { formula: string; children: ReactNode }) => {
  const frame = useCurrentFrame();
  return <Canvas>
    <rect x={70} y={200} width={940} height={1080} fill={INK} />
    <clipPath id="s"><rect x={X} y={Y} width={W} height={H} /></clipPath>
    {Array.from({ length: COLS }, (_, i) => <T key={i} x={cx(i + 0.5)} y={223} size={24} weight={500} fill={STEEL}>{String.fromCharCode(65 + i)}</T>)}
    {Array.from({ length: ROWS }, (_, i) => <T key={i} x={96} y={cy(i + 0.5)} size={22} weight={500} fill={STEEL}>{i + 1}</T>)}
    <rect x={X} y={Y} width={W} height={H} fill={PAPER} />
    <g clipPath="url(#s)">
      {Array.from({ length: COLS }, (_, i) => <line key={i} x1={cx(i)} x2={cx(i)} y1={Y} y2={Y + H} stroke={GRID} strokeWidth={2} />)}
      {Array.from({ length: ROWS }, (_, i) => <line key={i} x1={X} x2={X + W} y1={cy(i)} y2={cy(i)} stroke={GRID} strokeWidth={2} />)}
      {children}
    </g>
    <rect x={82} y={1188} width={916} height={80} fill="#FFFFFF" />
    <T x={108} y={1229} size={42} anchor="start" weight={500}>{formula.slice(0, 4 + Math.floor(frame * 1.1))}{frame % 16 < 9 ? "|" : ""}</T>
  </Canvas>;
};

/** A storage tank in section: `level` cells of liquid, the top `oil` of them oil. */
const Tank = ({ c, r, w, h, level, oil }: { c: number; r: number; w: number; h: number; level: number; oil: number }) => {
  const frame = useCurrentFrame();
  return <g>
    <rect x={cx(c)} y={cy(r)} width={w * CW} height={h * RH} fill="#EEF2F3" />
    {Array.from({ length: Math.ceil(level) }, (_, i) => {
      const part = Math.min(1, level - i);
      return Array.from({ length: w }, (_, k) => {
        const isOil = i >= level - oil, wave = (k + i * 2 + Math.floor(frame / 9)) % 5 === 0;
        return <Cell key={`${i}-${k}`} c={c + k} r={r + h - i - part} h={part} fill={isOil ? (wave ? OIL2 : OIL) : wave ? SEA2 : SEA} />;
      });
    })}
    <path d={`M ${cx(c)} ${cy(r)} V ${cy(r + h)} H ${cx(c + w)} V ${cy(r)}`} fill="none" stroke={INK} strokeWidth={9} />
    <path d={`M ${cx(c) - 8} ${cy(r)} H ${cx(c + w / 2) - 26} M ${cx(c + w / 2) + 26} ${cy(r)} H ${cx(c + w) + 8}`} stroke={INK} strokeWidth={12} />
  </g>;
};

/** An inspector, 3 cells wide, with a clipboard. */
const Inspector = ({ c, r }: { c: number; r: number }) => <g>
  <Cell c={c + 0.5} r={r} w={2} fill={RED} />
  <Cell c={c + 0.5} r={r + 1} w={2} h={1.5} fill="#E3B48C" />
  <Cell c={c} r={r + 2.5} w={3} h={3} fill={INK} />
  <Cell c={c + 1.6} r={r + 3} w={1.2} h={1.8} fill="#FFFFFF" />
  <Cell c={c + 0.4} r={r + 5.5} w={0.9} h={2} fill="#46546E" />
  <Cell c={c + 1.7} r={r + 5.5} w={0.9} h={2} fill="#46546E" />
</g>;

/** 100 cells of oil on paper, 6 in the tanks. */
const Hundred = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const drop = cue("held"), six = cue("six");
  const n = Math.min(100, 12 + Math.floor(clamp(frame / Math.max(1, cue("million"))) * 88));
  const lost = Math.floor(clamp((frame - drop) / Math.max(1, six - drop)) * 94);
  return <Sheet formula="=SUM(oil)   1 cell = $1 million">
    <Merged c={0} r={0} w={20} h={3} fill={lost ? SEA : OIL} color={lost ? "#FFFFFF" : INK} size={58}>{lost ? "In the tanks" : "On the receipts"}</Merged>
    {Array.from({ length: 100 }, (_, i) => {
      const on = i < n && i < 100 - lost;
      return <rect key={i} x={cx((i % 10) * 2) + 5} y={cy(3 + Math.floor(i / 10) * 2) + 5} width={CW * 2 - 10} height={RH * 2 - 10} fill={on ? OIL : "#FFFFFF"} stroke={on ? INK : "#A9B4B8"} strokeWidth={3} strokeDasharray={on ? undefined : "9 7"} />;
    })}
    <Merged c={0} r={23} w={20} h={7} size={lost >= 94 ? 170 - 25 * p(six, 10) : 126} color={lost ? RED : INK}>{`$${n - lost} million`}</Merged>
  </Sheet>;
};

/** Oil goes in the tanks, loans come out. */
const Loans = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const fill = clamp((frame + 8) / (cue("tanks") + 8)), lend = cue("borrowed");
  return <Sheet formula="=BORROW(against: oil)">
    <Merged c={0} r={0} w={20} h={3} fill={INK} color="#FFFFFF" size={56}>Allied, New Jersey</Merged>
    {[0, 1, 2].map((i) => <Tank key={i} c={1 + i * 6.5} r={5} w={5} h={11} level={Math.max(0.6, Math.min(1, fill * 1.8 - i * 0.4) * 10)} oil={20} />)}
    <T x={cx(10)} y={cy(17.5)} size={36} weight={500}>illustration</T>
    <Merged c={0} r={20} w={6} h={8} fill={OIL} size={62}>Allied</Merged>
    <Merged c={14} r={20} w={6} h={8} fill={frame >= lend ? CASH : "#FFFFFF"} color={frame >= lend ? "#FFFFFF" : INK} size={56}>Lenders</Merged>
    {frame < lend && <T x={cx(10)} y={cy(24)} size={120} fill="#A9B4B8">?</T>}
    {frame >= lend && [0, 1, 2].map((i) => {
      const t = ((frame - lend) / 34 + i / 3) % 1;
      return (frame - lend) / 34 + i / 3 >= 1 || i === 0 ? <g key={i} opacity={Math.min(1, t * 6, (1 - t) * 6) * p(lend, 5)}>
        <rect x={cx(12.2 - t * 6)} y={cy(22.8)} width={76} height={RH * 2.6} fill={CASH} stroke={INK} strokeWidth={4} /><T x={cx(12.2 - t * 6) + 38} y={cy(24.1) + 3} size={52} fill="#FFFFFF">$</T>
      </g> : null;
    })}
  </Sheet>;
};

/** The receipt, stamped, then as good as money. */
const Receipt = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const st = cue("vouched"), s = p(st - 4, 8), cash = p(cue("cash") - 6, 12), lines = clamp((frame + 10) / 34);
  return <Sheet formula="=IF(receipt, trust)">
    <rect x={cx(2)} y={cy(1)} width={16 * CW} height={21 * RH} fill="#FFFFFF" stroke={INK} strokeWidth={6} />
    <Merged c={2} r={1} w={16} h={3.5} fill={INK} color="#FFFFFF" size={58}>Warehouse receipt</Merged>
    <T x={cx(3)} y={cy(6.3)} size={52} anchor="start">Vegetable oil</T>
    <T x={cx(17)} y={cy(6.3)} size={52} anchor="end">{lines > 0.5 ? "stored" : ""}</T>
    {[0, 1, 2].map((i) => <rect key={i} x={cx(3)} y={cy(8.2 + i * 1.7)} width={14 * CW * clamp(lines * 3 - i)} height={12} fill={STEEL} />)}
    {s > 0 && <g transform={`translate(${cx(10)} ${cy(17)}) rotate(-5) scale(${1.6 - 0.6 * s})`} opacity={s}>
      <rect x={-300} y={-88} width={600} height={176} fill="#FFFFFF" stroke={RED} strokeWidth={11} />
      <T x={0} y={-34} size={54} fill={RED}>Vouched for by</T><T x={0} y={34} size={42} fill={RED}>American Express unit</T>
    </g>}
    <T x={cx(10)} y={cy(23)} size={34} weight={500}>illustration</T>
    <Merged c={0} r={24.5} w={20} h={5.5} fill={frame >= cue("Lenders") ? CASH : STEEL} color="#FFFFFF" size={cash > 0 ? 70 + 26 * cash : 70}>{cash > 0 ? "almost like cash" : frame >= cue("Lenders") ? "Lenders: OK" : ""}</Merged>
  </Sheet>;
};

/** Salt water, a skin of oil, and a stick that only meets the oil. */
const Floats = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const w = cue("salt"), stick = p(cue("pass") - 6, 22);
  const sea = p(w, 30) * 15;
  const surface = 28 - sea - 2, tip = surface + 1.4, ok = cue("check");
  return <Sheet formula="=CHECK(top of tank)">
    <Merged c={0} r={0} w={20} h={3} fill={INK} color="#FFFFFF" size={54}>Oil floats on water</Merged>
    <Tank c={2} r={10} w={12} h={18} level={sea + 2} oil={2} />
    {frame > w + 24 && <T x={cx(8)} y={cy(21)} size={76} fill="#FFFFFF">salt water</T>}
    <T x={cx(14.6)} y={cy(surface + 1)} size={66} anchor="start">oil</T>
    <line x1={cx(14.1)} x2={cx(14.5)} y1={cy(surface + 1)} y2={cy(surface + 1)} stroke={INK} strokeWidth={5} />
    {stick > 0 && <g>
      <rect x={cx(8) - 9} y={cy(tip) - 9 * RH - (1 - stick) * 240} width={18} height={9 * RH} fill={STEEL} stroke={INK} strokeWidth={4} />
      <rect x={cx(8) - 9} y={cy(tip) - RH * 1.3 - (1 - stick) * 240} width={18} height={RH * 1.3} fill={OIL} stroke={INK} strokeWidth={4} />
    </g>}
    {frame >= ok && <g opacity={p(ok, 6)}><Merged c={10} r={4} w={9} h={4} fill={OIL} size={62}>reads: oil</Merged></g>}
    <T x={cx(8)} y={cy(29.1)} size={34} weight={500}>illustration</T>
  </Sheet>;
};

/** One tankful, counted three times. */
const Pumped = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const go = cue("pumped") - 4, second = cue("ahead"), end = cue("counted");
  const a = p(go, 26), b = p(second + 14, 24);
  const levels = [9 * (1 - a), 9 * (a - b), 9 * b];
  const walk = p(go + 16, 26) + p(second + 28, 24);
  const seen = frame >= end ? 3 : walk >= 0.98 ? 2 : 1;
  const flowing = [a > 0 && a < 0.98, b > 0 && b < 0.98];
  return <Sheet formula="=COUNT(full tanks)">
    <Merged c={0} r={0} w={13} h={4} fill={INK} color="#FFFFFF" size={54}>Tanks counted full</Merged>
    <Merged c={13} r={0} w={7} h={4} fill={OIL} size={100}>{seen}</Merged>
    <Inspector c={2 + walk * 6.5} r={5.4} />
    {[0, 1, 2].map((i) => <Tank key={i} c={1 + i * 6.5} r={13.5} w={5} h={10} level={Math.max(0, levels[i])} oil={20} />)}
    {[0, 1].map((i) => <g key={i}>
      <path d={`M ${cx(3.5 + i * 6.5 + 0.6)} ${cy(23.6)} V ${cy(25.2)} H ${cx(10 + i * 6.5 - 0.6)} V ${cy(23.6)}`} fill="none" stroke={INK} strokeWidth={34} />
      <path d={`M ${cx(3.5 + i * 6.5 + 0.6)} ${cy(23.6)} V ${cy(25.2)} H ${cx(10 + i * 6.5 - 0.6)} V ${cy(23.6)}`} fill="none" stroke={flowing[i] ? OIL : STEEL} strokeWidth={20} strokeDasharray={flowing[i] ? "26 8" : undefined} strokeDashoffset={-frame * 5} />
    </g>)}
    <T x={cx(10)} y={cy(27.4)} size={54}>Same oil every time</T>
    <T x={cx(10)} y={cy(29)} size={34} weight={500}>illustration</T>
  </Sheet>;
};

const Sea = ({ from, tone = 0 }: { from: number; tone?: number }) => {
  const frame = useCurrentFrame();
  return <g>{Array.from({ length: COLS }, (_, c) => {
    const top = from + Math.round(Math.sin(c * 0.75 + frame / 11) * 1.1);
    return Array.from({ length: Math.max(0, ROWS - Math.floor(top)) }, (_, i) => <Cell key={`${c}-${i}`} c={c} r={Math.floor(top) + i} fill={i === 0 ? "#8CC7D8" : (c + i + tone) % 4 ? SEA : SEA2} />);
  })}</g>;
};

/** November 1963: six cells of oil on a small ocean. */
const Ocean = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const broke = cue("bankrupt"), oil = cue("6"), sea = cue("small");
  const s = p(broke - 3, 8), out = p(cue("court"), 12), rise = p(sea, 34);
  const level = 25 - rise * 10;
  return <Sheet formula="=FOUND(oil, water)">
    <Merged c={0} r={0} w={20} h={3.5} fill={INK} color="#FFFFFF" size={62}>{frame >= cue("court") ? "What the court described" : "1963"}</Merged>
    {out < 1 && <g opacity={1 - out}>
      <Merged c={3} r={9} w={14} h={9} fill={STEEL} size={110}>Allied</Merged>
      {s > 0 && <g transform={`translate(${cx(10)} ${cy(19)}) rotate(-6) scale(${1.5 - 0.5 * s})`} opacity={s}><rect x={-270} y={-70} width={540} height={140} fill="#FFFFFF" stroke={RED} strokeWidth={12} /><T x={0} y={3} size={100} fill={RED}>bankrupt</T></g>}
    </g>}
    <Sea from={level} />
    {Array.from({ length: 6 }, (_, i) => frame >= oil - 6 + i * 3 && <rect key={i} x={cx(4 + i * 2) + 4} y={cy(level - 1.2 + Math.sin((5 + i * 2) * 0.75 + frame / 11) * 1.1)} width={CW * 2 - 8} height={RH * 2 - 6} fill={OIL} stroke={INK} strokeWidth={4} />)}
    {frame >= oil && <g opacity={p(oil, 8)}><T x={cx(10)} y={cy(7)} size={116}>$6 million</T><T x={cx(10)} y={cy(10)} size={56}>of oil</T></g>}
    {rise > 0.7 && <g opacity={clamp((rise - 0.7) * 4)}><rect x={cx(1)} y={cy(20)} width={18 * CW} height={7 * RH} fill={INK} /><T x={cx(10)} y={cy(22.1)} size={66} fill="#FFFFFF">“a small ocean</T><T x={cx(10)} y={cy(24.8)} size={66} fill="#FFFFFF">of salt water”</T></g>}
  </Sheet>;
};

/** The settlement, the look inside, and the invitation afloat. */
const Lesson = () => {
  const frame = useCurrentFrame();
  const cue = useCue();
  const p = useProgress();
  const rec = cue("receipt"), look = cue("look"), sub = cue("Subscribe");
  const n = Math.max(4, Math.floor(clamp(frame / (cue("60") + 10)) * 60)), open = p(look - 4, 16), sw = p(sub - 4, 18);
  return <Sheet formula={frame < sub ? (frame < rec ? "=SETTLE(claims)" : "=LOOK(inside)") : "=SUBSCRIBE()"}>
    {frame < rec ? <g>
      <Merged c={0} r={0} w={20} h={3} fill={INK} color="#FFFFFF" size={50}>1 cell = $1 million offered</Merged>
      {Array.from({ length: n }, (_, i) => <rect key={i} x={cx((i % 10) * 2) + 5} y={cy(4 + Math.floor(i / 10) * 2.6) + 5} width={CW * 2 - 10} height={RH * 2.6 - 10} fill={CASH} stroke={INK} strokeWidth={3} />)}
      <Merged c={0} r={22} w={20} h={8} size={150}>{`$${n} million`}</Merged>
    </g> : <g>
      <Merged c={0} r={0} w={20} h={4} fill={INK} color="#FFFFFF" size={open > 0 ? 62 : 54}>{open > 0 ? "Inside the tank" : "On the receipt: full of oil"}</Merged>
      <Tank c={3} r={7} w={14} h={21} level={19} oil={2} />
      <rect x={cx(3)} y={cy(7) + 6} width={14 * CW * (1 - open)} height={21 * RH - 6} fill={STEEL} stroke={INK} strokeWidth={open < 1 ? 6 : 0} />
      {open === 0 && <T x={cx(10)} y={cy(17)} size={150}>OIL</T>}
      <T x={cx(10)} y={cy(29.1)} size={34} weight={500}>illustration</T>
      {open > 0.9 && <T x={cx(10)} y={cy(19)} size={90} fill="#FFFFFF">salt water</T>}
    </g>}
    {sw > 0 && <g>
      <rect x={X} y={Y} width={W} height={H} fill={PAPER} />
      <Sea from={30 - sw * 13} tone={1} />
      <g transform={`translate(0 ${Math.sin(frame / 13) * 12 - (1 - sw) * 500})`}>
        <Merged c={1} r={9.5} w={18} h={7} fill={OIL} size={138}>Subscribe</Merged>
      </g>
      {[0, 1, 2, 3, 4, 5].map((i) => { const t = ((frame - sub) / 70 + i / 6) % 1; return <Cell key={i} c={2 + i * 3} r={29 - t * 11} fill={OIL2} />; })}
    </g>}
  </Sheet>;
};

export const scenes = [Hundred, Loans, Receipt, Floats, Pumped, Ocean, Lesson];
